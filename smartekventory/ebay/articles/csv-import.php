<?php
declare(strict_types=1);

function csv_table(string $csv, string $delimiter): array {
    if (strlen($csv)>2000000 || !preg_match('//u',$csv) || str_contains($csv,"\0")) throw new InputError('CSV als UTF-8 speichern, höchstens 2 MB.');
    if(substr_count($csv,'"')%2!==0)throw new InputError('CSV enthält ein nicht abgeschlossenes Anführungszeichen.');
    if (!in_array($delimiter,[';',',',"\t"],true)) throw new InputError('Ungültiges Trennzeichen.');
    $csv=preg_replace('/^\xEF\xBB\xBF/','',$csv);
    $stream=fopen('php://temp','w+');fwrite($stream,$csv);rewind($stream);
    try {
        $headers=fgetcsv($stream,null,$delimiter,'"','');
        if (!$headers || count($headers)>80) throw new InputError('Kopfzeile fehlt oder hat zu viele Spalten.');
        $headers=array_map(fn($value)=>trim((string)$value),$headers);
        if (count(array_unique($headers))!==count($headers) || in_array('',$headers,true)) throw new InputError('Spaltennamen müssen eindeutig und gefüllt sein.');
        $rows=[];
        while (($row=fgetcsv($stream,null,$delimiter,'"',''))!==false) {
            if ($row===[null]) continue;
            if(count($row)!==count($headers)) throw new InputError('CSV-Zeile '.(count($rows)+2).' hat eine abweichende Spaltenzahl.');
            $rows[]=array_combine($headers,$row);
            if(count($rows)>500) throw new InputError('Für diesen Import höchstens 500 Artikel auswählen.');
        }
        if(!$rows)throw new InputError('Keine Artikelzeilen vorhanden.');
        return ['headers'=>$headers,'rows'=>$rows];
    } finally {fclose($stream);}
}

function csv_records(array $table,array $mapping): array {
    $fields=['sku','title','price','quantity','folder','description'];
    foreach($mapping as $field=>$column) {
        if(!in_array($field,$fields,true)||!is_string($column)||!in_array($column,$table['headers'],true))throw new InputError('Ungültige Spaltenzuordnung.');
    }
    foreach(['sku','title','price','quantity'] as $field)if(!isset($mapping[$field]))throw new InputError('Pflichtspalte zuordnen: '.$field);
    if(count(array_unique($mapping))!==count($mapping))throw new InputError('Eine CSV-Spalte darf nur einem Feld zugeordnet sein.');
    $records=[];$seen=[];
    foreach($table['rows'] as $index=>$row){
        $input=['kind'=>'article','status'=>'Entwurf','variants'=>[]];
        foreach($mapping as $field=>$column)$input[$field]=(string)$row[$column];
        try {$record=validate_record($input);}catch(InputError $error){throw new InputError('Zeile '.($index+2).': '.$error->getMessage());}
        if(isset($seen[$record['sku']]))throw new InputError('Doppelte SKU in der Datei: '.$record['sku']);
        $seen[$record['sku']]=true;$records[]=$record;
    }
    return $records;
}

function csv_digest(array $records): string {return hash('sha256',json_encode($records,JSON_THROW_ON_ERROR));}
function csv_check_duplicates(PDO $db,array $records): void {
    $query=$db->prepare("SELECT id FROM records WHERE kind='article' AND sku=?");
    foreach($records as $record){$query->execute([$record['sku']]);if($query->fetchColumn()!==false)throw new ConflictError('SKU bereits vorhanden: '.$record['sku'].'. Dieser Import legt nur neue Artikel an.');}
}
function csv_preview(PDO $db,array $records,string $csrf,int $now): array {
    csv_check_duplicates($db,$records);
    $expires=$now+1800;$digest=csv_digest($records);
    return ['count'=>count($records),'sample'=>array_map(fn($row)=>array_intersect_key($row,array_flip(['sku','title','price_cents','quantity','folder'])),array_slice($records,0,20)),
        'expires'=>$expires,'proof'=>hash_hmac('sha256',$digest.'|'.$expires,$csrf)];
}
function csv_commit(PDO $db,array $records,string $directory,string $csrf,int $expires,string $proof,int $now): array {
    $digest=csv_digest($records);
    if(!hash_equals(hash_hmac('sha256',$digest.'|'.$expires,$csrf),$proof))throw new InputError('Die Vorschau passt nicht mehr. Datei erneut prüfen.');
    $key='csv-'.hash('sha256',$proof);
    $lookup=$db->prepare('SELECT digest,result FROM requests WHERE key=?');$lookup->execute([$key]);
    if($previous=$lookup->fetch()){
        if(!hash_equals($digest,$previous['digest']))throw new ConflictError('Abweichender Importvorgang.');
        return json_decode($previous['result'],true,512,JSON_THROW_ON_ERROR);
    }
    if($expires<$now || $expires>$now+1800)throw new InputError('Vorschau abgelaufen. Datei erneut prüfen.');
    csv_check_duplicates($db,$records);
    $backup=create_backup($db,$directory);
    $db->exec('BEGIN IMMEDIATE');
    try {
        // Recheck under the SQLite write lock; another request may have won the race.
        $lookup->execute([$key]);
        if($previous=$lookup->fetch()){$db->exec('ROLLBACK');return json_decode($previous['result'],true,512,JSON_THROW_ON_ERROR);}
        csv_check_duplicates($db,$records);
        foreach($records as $index=>$record){
            $record['price']=number_format($record['price_cents']/100,2,'.','');
            $record['request_id']=$key.'-'.$index;
            save_record($db,$record,$directory,false);
        }
        $result=['imported'=>count($records),'backup'=>$backup['id']];
        $query=$db->prepare('INSERT INTO requests(key,digest,result) VALUES(?,?,?)');$query->execute([$key,$digest,json_encode($result,JSON_THROW_ON_ERROR)]);
        $db->exec('COMMIT');return $result;
    } catch(Throwable $error){$db->exec('ROLLBACK');throw $error;}
}
