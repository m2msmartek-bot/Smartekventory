<?php
declare(strict_types=1);

function backup_root(string $directory): string {
    $parent = realpath($directory);
    if ($parent === false) { throw new RuntimeException('Privates Datenverzeichnis fehlt.'); }
    $path = $parent . '/backups';
    if (is_link($path)) { throw new RuntimeException('Sicherungsordner darf keine Verknüpfung sein.'); }
    if (!is_dir($path) && !mkdir($path, 0700)) { throw new RuntimeException('Sicherungsordner nicht verfügbar.'); }
    return $path;
}

function backup_name(string $id): string {
    if (!preg_match('/^backup-[0-9]{8}T[0-9]{6}Z-[a-f0-9]{16}$/D', $id)) { throw new InputError('Ungültige Sicherungskennung.'); }
    return $id . '.sqlite3';
}

function inspect_snapshot(string $path): array {
    if (!is_file($path) || is_link($path)) { throw new InputError('Sicherung nicht gefunden.'); }
    // VACUUM-created backups have no WAL. Never open an uploaded file here.
    $uri = 'sqlite:file:' . str_replace('%2F', '/', rawurlencode($path)) . '?mode=ro';
    $copy = new PDO($uri, null, null, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
    $copy->exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;');
    $version=(int)$copy->query('PRAGMA user_version')->fetchColumn();
    if (!in_array($version,[1,2],true)
        || $copy->query('PRAGMA integrity_check')->fetchColumn() !== 'ok'
        || $copy->query('PRAGMA foreign_key_check')->fetch() !== false) {
        throw new InputError('Sicherung ist beschädigt oder hat eine unbekannte Version.');
    }
    $counts=['articles'=>(int)$copy->query("SELECT count(*) FROM records WHERE kind='article'")->fetchColumn(),
        'templates'=>(int)$copy->query("SELECT count(*) FROM records WHERE kind='template'")->fetchColumn(),
        'history'=>(int)$copy->query('SELECT count(*) FROM history')->fetchColumn()];
    if($version===2)$counts['images']=(int)$copy->query('SELECT count(*) FROM media')->fetchColumn();
    return $counts;
}

function create_backup(PDO $db, string $directory): array {
    $root = backup_root($directory);
    $id = 'backup-' . gmdate('Ymd\THis\Z') . '-' . bin2hex(random_bytes(8));
    $path = $root . '/' . backup_name($id);
    // SQLite provides a coherent snapshot including committed WAL data.
    $query = $db->prepare('VACUUM INTO ?'); $query->execute([$path]);
    chmod($path,0600);
    $counts = inspect_snapshot($path);
    $result = ['id'=>$id,'created'=>gmdate('c'),'bytes'=>filesize($path),'sha256'=>hash_file('sha256',$path),'counts'=>$counts];
    $metadata = fopen($root . '/' . $id . '.json', 'x');
    if ($metadata === false) { throw new RuntimeException('Sicherungsnachweis nicht erstellt.'); }
    try {
        $json = json_encode($result, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
        if (fwrite($metadata,$json) !== strlen($json) || !fflush($metadata)) { throw new RuntimeException('Sicherungsnachweis unvollständig.'); }
        if (function_exists('fsync')) { fsync($metadata); }
    } finally { fclose($metadata); }
    chmod($root . '/' . $id . '.json',0600);
    return $result;
}

function checked_backup(string $directory, string $id): array {
    $file = backup_root($directory) . '/' . backup_name($id);
    $meta = substr($file,0,-8) . '.json';
    if (!is_file($meta) || is_link($meta)) { throw new InputError('Sicherungsnachweis fehlt.'); }
    $info = json_decode(file_get_contents($meta), true, 512, JSON_THROW_ON_ERROR);
    if (!is_file($file) || is_link($file) || ($info['id']??null)!==$id
        || !hash_equals($info['sha256']??'',hash_file('sha256',$file))) { throw new InputError('Prüfsumme der Sicherung stimmt nicht.'); }
    $counts = inspect_snapshot($file);
    if ($counts !== $info['counts']) { throw new InputError('Sicherungsinhalt stimmt nicht.'); }
    return ['path'=>$file,'info'=>$info];
}

function list_backups(string $directory): array {
    $rows=[];
    foreach (glob(backup_root($directory) . '/backup-*.json') ?: [] as $file) {
        if (is_link($file)) { continue; }
        $info = json_decode(file_get_contents($file),true);
        if (is_array($info) && isset($info['id'],$info['created'],$info['bytes'],$info['counts'])) {
            $rows[]=['id'=>$info['id'],'created'=>$info['created'],'bytes'=>$info['bytes'],'counts'=>$info['counts']];
        }
    }
    usort($rows,fn(array $a,array $b):int=>strcmp($b['id'],$a['id']));
    return array_slice($rows,0,100);
}

function restore_backup_copy(string $directory, string $id, string $request): array {
    if (!preg_match('/^[a-zA-Z0-9-]{16,80}$/D',$request)) { throw new InputError('Ungültige Wiederherstellungskennung.'); }
    $backup = checked_backup($directory,$id);
    $root = realpath($directory) . '/restored-' . hash('sha256',$request);
    $result = ['id'=>basename($root),'backup'=>$id,'sha256'=>$backup['info']['sha256'],'counts'=>$backup['info']['counts'],'active'=>false];
    if (file_exists($root)) {
        if (is_link($root) || !is_file($root.'/restore.json')) { throw new ConflictError('Unvollständige Wiederherstellung vorhanden. Original bleibt unverändert.'); }
        $previous = json_decode(file_get_contents($root.'/restore.json'),true,512,JSON_THROW_ON_ERROR);
        if ($previous!==$result || is_link($root.'/articles.sqlite3') || !hash_equals($result['sha256'],hash_file('sha256',$root.'/articles.sqlite3'))) {
            throw new ConflictError('Wiederherstellungskennung wurde bereits anders verwendet.');
        }
        return $previous;
    }
    if (!mkdir($root,0700)) { throw new RuntimeException('Wiederherstellungsverzeichnis nicht verfügbar.'); }
    if (!copy($backup['path'],$root.'/articles.sqlite3')) { throw new RuntimeException('Kopie konnte nicht erstellt werden.'); }
    chmod($root.'/articles.sqlite3',0600);
    if (!hash_equals($result['sha256'],hash_file('sha256',$root.'/articles.sqlite3'))) { throw new RuntimeException('Kopie hat eine abweichende Prüfsumme.'); }
    inspect_snapshot($root.'/articles.sqlite3');
    $json=json_encode($result,JSON_THROW_ON_ERROR);
    if (file_put_contents($root.'/restore.json',$json,LOCK_EX)!==strlen($json)) { throw new RuntimeException('Wiederherstellungsnachweis fehlt.'); }
    chmod($root.'/restore.json',0600);
    return $result;
}
