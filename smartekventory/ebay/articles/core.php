<?php
declare(strict_types=1);

final class InputError extends RuntimeException {}
final class ConflictError extends RuntimeException {}

function text_value(array $input, string $key, int $limit, bool $required = false): string {
    $value = $input[$key] ?? '';
    if (!is_string($value) || strlen($value) > $limit || str_contains($value, "\0")) {
        throw new InputError("Ungültiges Feld: $key");
    }
    if ($required && trim($value) === '') { throw new InputError("Pflichtfeld fehlt: $key"); }
    return $value;
}

function integer_value(mixed $value, int $max = 100000000): int {
    if (!(is_int($value) || (is_string($value) && preg_match('/^\d+$/D', $value))) || $value < 0 || $value > $max) {
        throw new InputError('Bitte eine gültige nichtnegative ganze Zahl eingeben.');
    }
    return (int)$value;
}

function price_cents(mixed $value): int {
    if (!is_string($value) || !preg_match('/^(\d{1,8})(?:[.,](\d{1,2}))?$/D', $value, $match)) {
        throw new InputError('Preis beispielsweise als 12,90 eingeben.');
    }
    return (int)$match[1] * 100 + (int)str_pad($match[2] ?? '', 2, '0');
}

function validate_record(array $input): array {
    $kind = $input['kind'] ?? '';
    if (!in_array($kind, ['article', 'template'], true)) { throw new InputError('Unbekannter Datensatztyp.'); }
    $result = ['kind'=>$kind, 'title'=>text_value($input, 'title', 240, true)];
    if ($kind === 'template') {
        $result['html'] = text_value($input, 'html', 2000000, true);
        return $result;
    }
    $result += [
        'sku'=>trim(text_value($input, 'sku', 120, true)),
        'price_cents'=>price_cents($input['price'] ?? null),
        'quantity'=>integer_value($input['quantity'] ?? null),
        'folder'=>trim(text_value($input, 'folder', 200)),
        'description'=>text_value($input, 'description', 2000000),
        'template_id'=>integer_value($input['template_id'] ?? 0),
        'status'=>text_value($input, 'status', 40, true),
    ];
    if (!in_array($result['status'], ['Entwurf', 'Bereit', 'Archiv'], true)) { throw new InputError('Ungültiger lokaler Status.'); }
    $variants = $input['variants'] ?? [];
    if (!is_array($variants) || !array_is_list($variants) || count($variants) > 200) { throw new InputError('Höchstens 200 Varianten erlaubt.'); }
    $result['variants'] = [];
    $skus = [];
    foreach ($variants as $variant) {
        if (!is_array($variant)) { throw new InputError('Ungültige Variante.'); }
        $sku = trim(text_value($variant, 'sku', 120, true));
        if (isset($skus[$sku]) || $sku === $result['sku']) { throw new InputError('Varianten-SKUs müssen innerhalb des Artikels eindeutig sein.'); }
        $skus[$sku] = true;
        $result['variants'][] = ['sku'=>$sku, 'name'=>text_value($variant, 'name', 240, true),
            'price_cents'=>price_cents($variant['price'] ?? null), 'quantity'=>integer_value($variant['quantity'] ?? null)];
    }
    return $result;
}

function install_media_schema(PDO $db): void {
    $db->exec("CREATE TABLE media(id INTEGER PRIMARY KEY, article_id INTEGER NOT NULL REFERENCES records(id), name TEXT NOT NULL, mime TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL, bytes INTEGER NOT NULL, sha256 TEXT NOT NULL, content BLOB NOT NULL, active INTEGER NOT NULL DEFAULT 1, revision INTEGER NOT NULL DEFAULT 1, created TEXT NOT NULL);
        CREATE INDEX media_article ON media(article_id,active,id); PRAGMA user_version=2;");
}

function open_store(string $directory, string $documentRoot): PDO {
    $real = realpath($directory);
    $public = realpath($documentRoot);
    if ($real === false || $public === false || !is_dir($real) || !is_writable($real)
        || $real === $public || str_starts_with($real, $public . DIRECTORY_SEPARATOR)) {
        throw new RuntimeException('Privaten Datenordner außerhalb des Web-Verzeichnisses konfigurieren.');
    }
    $db = new PDO('sqlite:' . $real . '/articles.sqlite3', null, null, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
    $version = (int)$db->query('PRAGMA user_version')->fetchColumn();
    if ($version > 2) { throw new RuntimeException('Neuere Datenbankversion: Programm aktualisieren.'); }
    if ($version === 0) {
        $db->exec('BEGIN IMMEDIATE');
        try {
            if ($db->query("SELECT count(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")->fetchColumn() > 0) {
                throw new RuntimeException('Keine automatische Übernahme einer unbekannten Datenbank.');
            }
            $db->exec("CREATE TABLE records(id INTEGER PRIMARY KEY, kind TEXT NOT NULL, sku TEXT, title TEXT NOT NULL, folder TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT '', price_cents INTEGER NOT NULL DEFAULT 0, quantity INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL, updated TEXT NOT NULL, payload TEXT NOT NULL);
                CREATE UNIQUE INDEX sku_unique ON records(sku) WHERE kind='article';
                CREATE INDEX list_index ON records(kind,updated,id);
                CREATE INDEX folder_index ON records(kind,folder,status);
                CREATE TABLE history(id INTEGER PRIMARY KEY, record_id INTEGER NOT NULL REFERENCES records(id), revision INTEGER NOT NULL, payload TEXT NOT NULL, created TEXT NOT NULL);
                CREATE TABLE requests(key TEXT PRIMARY KEY, digest TEXT NOT NULL, result TEXT NOT NULL);
                PRAGMA user_version=1;");
            install_media_schema($db);
            $db->exec('COMMIT');
        } catch (Throwable $error) { $db->exec('ROLLBACK'); throw $error; }
    }
    if ($version === 1) {
        require_once __DIR__.'/backups.php';
        create_backup($db,$directory);
        $db->exec('BEGIN IMMEDIATE');
        try {
            if ((int)$db->query('PRAGMA user_version')->fetchColumn() === 1) { install_media_schema($db); }
            $db->exec('COMMIT');
        } catch(Throwable $error) { $db->exec('ROLLBACK'); throw $error; }
    }
    return $db;
}

function get_record(PDO $db, int $id): array {
    $query = $db->prepare('SELECT id,revision,updated,payload FROM records WHERE id=?');
    $query->execute([$id]);
    $row = $query->fetch();
    if (!$row) { throw new InputError('Datensatz nicht gefunden.'); }
    return ['id'=>(int)$row['id'], 'revision'=>(int)$row['revision'], 'updated'=>$row['updated']] + json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
}

function list_records(PDO $db, array $input): array {
    $kind = $input['kind'] ?? 'article';
    if (!in_array($kind, ['article', 'template'], true)) { throw new InputError('Ungültige Liste.'); }
    $search = text_value($input, 'q', 240);
    $folder = text_value($input, 'folder', 200);
    $page = integer_value($input['page'] ?? 0, 100000);
    $where = 'kind=?'; $params = [$kind];
    if ($search !== '') { $where .= ' AND (instr(lower(title),lower(?))>0 OR instr(lower(sku),lower(?))>0)'; array_push($params, $search, $search); }
    if ($folder !== '') { $where .= ' AND folder=?'; $params[] = $folder; }
    $query = $db->prepare('SELECT count(*) FROM records WHERE ' . $where); $query->execute($params);
    $total = (int)$query->fetchColumn();
    $query = $db->prepare('SELECT id,kind,sku,title,folder,status,price_cents,quantity,revision,updated FROM records WHERE ' . $where . ' ORDER BY updated DESC,id DESC LIMIT 50 OFFSET ?');
    foreach ($params as $index=>$value) { $query->bindValue($index+1, $value); }
    $query->bindValue(count($params)+1, $page*50, PDO::PARAM_INT); $query->execute();
    return ['rows'=>$query->fetchAll(), 'total'=>$total, 'page'=>$page,
        'folders'=>$db->query("SELECT folder,count(*) AS count FROM records WHERE kind='article' GROUP BY folder ORDER BY folder")->fetchAll()];
}

function save_record(PDO $db, array $input, string $directory, bool $ownTransaction = true): array {
    $key = text_value($input, 'request_id', 80, true);
    if (!preg_match('/^[a-zA-Z0-9-]{16,80}$/D', $key)) { throw new InputError('Ungültige Vorgangskennung.'); }
    $record = validate_record($input);
    $id = integer_value($input['id'] ?? 0);
    $revision = integer_value($input['revision'] ?? 0);
    $payload = json_encode($record, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    $digest = hash('sha256', json_encode([$id,$revision,$record], JSON_THROW_ON_ERROR));
    if ($ownTransaction) { $db->exec('BEGIN IMMEDIATE'); }
    try {
        $query = $db->prepare('SELECT digest,result FROM requests WHERE key=?'); $query->execute([$key]);
        if ($old = $query->fetch()) {
            if (!hash_equals($old['digest'], $digest)) { throw new ConflictError('Vorgangskennung wurde für andere Daten verwendet.'); }
            if ($ownTransaction) { $db->exec('ROLLBACK'); } return json_decode($old['result'], true, 512, JSON_THROW_ON_ERROR);
        }
        if ($id) {
            $previous = get_record($db, $id);
            if ($previous['kind'] !== $record['kind'] || $previous['revision'] !== $revision) { throw new ConflictError('Zwischenzeitlich geändert. Eingaben sichern und Datensatz neu laden.'); }
        } elseif ($revision !== 0) { throw new ConflictError('Neuer Datensatz hat keine Revision.'); }
        if (($record['template_id'] ?? 0) > 0 && get_record($db, $record['template_id'])['kind'] !== 'template') { throw new InputError('Vorlage nicht gefunden.'); }
        // A transaction-local undo snapshot is committed atomically with the change.
        $now = gmdate('Y-m-d\TH:i:s\Z');
        if ($id) {
            $query=$db->prepare('INSERT INTO history(record_id,revision,payload,created) SELECT id,revision,payload,? FROM records WHERE id=?'); $query->execute([$now,$id]);
            $query=$db->prepare('UPDATE records SET sku=?,title=?,folder=?,status=?,price_cents=?,quantity=?,revision=revision+1,updated=?,payload=? WHERE id=?');
            $query->execute([$record['sku']??null,$record['title'],$record['folder']??'',$record['status']??'',$record['price_cents']??0,$record['quantity']??0,$now,$payload,$id]);
        } else {
            $query=$db->prepare('INSERT INTO records(kind,sku,title,folder,status,price_cents,quantity,revision,updated,payload) VALUES(?,?,?,?,?,?,?,1,?,?)');
            $query->execute([$record['kind'],$record['sku']??null,$record['title'],$record['folder']??'',$record['status']??'',$record['price_cents']??0,$record['quantity']??0,$now,$payload]); $id=(int)$db->lastInsertId();
        }
        $result=['id'=>$id,'revision'=>$revision+1];
        $query=$db->prepare('INSERT INTO requests(key,digest,result) VALUES(?,?,?)'); $query->execute([$key,$digest,json_encode($result,JSON_THROW_ON_ERROR)]);
        if ($ownTransaction) { $db->exec('COMMIT'); } return $result;
    } catch (Throwable $error) { if ($ownTransaction) { $db->exec('ROLLBACK'); } throw $error; }
}

function render_preview(array $record, string $template): string {
    $escape = fn(string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    return strtr($template, ['{{title}}'=>$escape($record['title']), '{{sku}}'=>$escape($record['sku']??''),
        '{{price}}'=>number_format(($record['price_cents']??0)/100,2,',','.') . ' EUR', '{{description}}'=>$record['description']??'', '{{images}}'=>$record['images_html']??'']);
}
