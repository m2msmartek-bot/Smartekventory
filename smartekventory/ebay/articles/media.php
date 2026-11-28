<?php
declare(strict_types=1);

function check_image(string $content): array {
    if(strlen($content)>3000000 || strlen($content)<12)throw new InputError('Bild muss kleiner als 3 MB sein.');
    $info=@getimagesizefromstring($content);
    $types=[IMAGETYPE_JPEG=>'image/jpeg',IMAGETYPE_PNG=>'image/png',IMAGETYPE_WEBP=>'image/webp'];
    if(!$info || !isset($types[$info[2]]) || $info[0]<1 || $info[1]<1 || $info[0]>10000 || $info[1]>10000 || $info[0]*$info[1]>20000000)throw new InputError('JPEG, PNG oder WebP bis 20 Megapixel verwenden.');
    $valid=match($info[2]){
        IMAGETYPE_JPEG=>str_starts_with($content,"\xFF\xD8")&&str_ends_with($content,"\xFF\xD9"),
        IMAGETYPE_PNG=>str_starts_with($content,"\x89PNG\r\n\x1A\n")&&str_ends_with($content,"\0\0\0\0IEND\xAE\x42\x60\x82"),
        IMAGETYPE_WEBP=>substr($content,0,4)==='RIFF'&&substr($content,8,4)==='WEBP'&&unpack('V',substr($content,4,4))[1]+8===strlen($content),
    };
    if(!$valid)throw new InputError('Bilddatei ist unvollständig oder hat unerwartete Zusatzdaten.');
    return ['mime'=>$types[$info[2]],'width'=>$info[0],'height'=>$info[1],'bytes'=>strlen($content),'sha256'=>hash('sha256',$content)];
}

function list_media(PDO $db,int $article): array {
    if(get_record($db,$article)['kind']!=='article')throw new InputError('Bilder gehören zu einem Artikel.');
    $query=$db->prepare('SELECT id,name,mime,width,height,bytes,active,revision FROM media WHERE article_id=? ORDER BY id');$query->execute([$article]);return $query->fetchAll();
}

function upload_media(PDO $db,int $article,string $name,string $content,string $key): array {
    if(!preg_match('/^[a-zA-Z0-9-]{16,80}$/D',$key))throw new InputError('Ungültige Uploadkennung.');
    $name=text_value(['name'=>$name],'name',240,true);$info=check_image($content);
    $digest=hash('sha256',json_encode(['upload',$article,$name,$info['sha256']],JSON_THROW_ON_ERROR));
    $db->exec('BEGIN IMMEDIATE');
    try{
        $lookup=$db->prepare('SELECT digest,result FROM requests WHERE key=?');$lookup->execute([$key]);
        if($previous=$lookup->fetch()){
            if(!hash_equals($digest,$previous['digest']))throw new ConflictError('Uploadkennung ist bereits anders belegt.');
            $db->exec('ROLLBACK');return json_decode($previous['result'],true,512,JSON_THROW_ON_ERROR);
        }
        if(get_record($db,$article)['kind']!=='article')throw new InputError('Artikel fehlt.');
        $query=$db->prepare('SELECT count(*) AS count,COALESCE(sum(bytes),0) AS bytes FROM media WHERE article_id=?');$query->execute([$article]);$usage=$query->fetch();
        if($usage['count']>=20 || $usage['bytes']+$info['bytes']>12000000)throw new InputError('Höchstens 20 Bilder und 12 MB pro Artikel, einschließlich ausgeblendeter Bilder.');
        $query=$db->prepare('INSERT INTO media(article_id,name,mime,width,height,bytes,sha256,content,created) VALUES(?,?,?,?,?,?,?,?,?)');
        foreach([$article,$name,$info['mime'],$info['width'],$info['height'],$info['bytes'],$info['sha256']] as $i=>$value)$query->bindValue($i+1,$value);
        $query->bindValue(8,$content,PDO::PARAM_LOB);$query->bindValue(9,gmdate('c'));$query->execute();
        $result=['id'=>(int)$db->lastInsertId(),'revision'=>1];
        $query=$db->prepare('INSERT INTO requests(key,digest,result) VALUES(?,?,?)');$query->execute([$key,$digest,json_encode($result,JSON_THROW_ON_ERROR)]);
        $db->exec('COMMIT');return $result;
    }catch(Throwable $error){$db->exec('ROLLBACK');throw $error;}
}

function set_media_active(PDO $db,int $article,int $id,int $revision,bool $active): array {
    $db->exec('BEGIN IMMEDIATE');
    try{
        $query=$db->prepare('SELECT revision,active FROM media WHERE id=? AND article_id=?');$query->execute([$id,$article]);$row=$query->fetch();
        if(!$row)throw new InputError('Bild nicht gefunden.');
        if((int)$row['revision']!==$revision)throw new ConflictError('Bild wurde zwischenzeitlich geändert. Liste neu laden.');
        if((bool)$row['active']!==$active){$query=$db->prepare('UPDATE media SET active=?,revision=revision+1 WHERE id=?');$query->execute([(int)$active,$id]);$revision++;}
        $db->exec('COMMIT');return ['id'=>$id,'revision'=>$revision];
    }catch(Throwable $error){$db->exec('ROLLBACK');throw $error;}
}

function media_gallery(PDO $db,int $article): string {
    $query=$db->prepare('SELECT mime,content,name FROM media WHERE article_id=? AND active=1 ORDER BY id');$query->execute([$article]);$html='';
    while($row=$query->fetch()){
        $alt=htmlspecialchars($row['name'],ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');
        $html.='<img style="max-width:100%;height:auto" alt="'.$alt.'" src="data:'.$row['mime'].';base64,'.base64_encode($row['content']).'">';
    }
    return $html;
}
