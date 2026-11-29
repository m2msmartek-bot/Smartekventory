<?php
declare(strict_types=1);
require_once __DIR__.'/auth.php';
require_auth();
if (empty($_SESSION['up'])) $_SESSION['up'] = bin2hex(random_bytes(32));
$token = $_SESSION['up'];
$dir = __DIR__.'/data'; $path = $dir.'/rechtstexte-private.php';
$prefix = "<?php http_response_code(404); exit; __halt_compiler();\n";
$types = ['AGB','Impressum','Datenschutz','Widerrufsbelehrung','Widerrufsformular','Versand und Zahlung','Sonstiges'];
$statuses = ['Entwurf','Zur Prüfung','Geprüft'];
$error = ''; $notice = ''; $entries = []; $selected = null;
$h = static fn($v) => htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
try {
    if (!is_dir($dir)) throw new RuntimeException('Der private Datenspeicher fehlt.');
    $lock = @fopen($dir.'/.rechtstexte.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) throw new RuntimeException('Der Datenspeicher ist gerade nicht verfügbar.');
    if (is_file($path)) {
        $raw = file_get_contents($path);
        if ($raw === false || !str_starts_with($raw,$prefix)) throw new RuntimeException('Das Speicherformat ist ungültig.');
        $state = json_decode(substr($raw,strlen($prefix)),true,64,JSON_THROW_ON_ERROR);
        if (!is_array($state) || ($state['version'] ?? null) !== 1 || !is_array($state['entries'] ?? null)) throw new RuntimeException('Der Speicherinhalt ist ungültig.');
        $entries = $state['entries'];
    }
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
        if (!hash_equals($token,(string)($_POST['token'] ?? ''))) { http_response_code(403); throw new RuntimeException('Sitzung abgelaufen. Bitte Seite neu laden.'); }
        $id = (string)($_POST['id'] ?? ''); $expected = (string)($_POST['revision'] ?? '');
        $item = ['type'=>trim((string)($_POST['type'] ?? '')), 'channel'=>trim((string)($_POST['channel'] ?? '')), 'country'=>trim((string)($_POST['country'] ?? '')), 'language'=>trim((string)($_POST['language'] ?? '')), 'source'=>trim((string)($_POST['source'] ?? '')), 'status'=>trim((string)($_POST['status'] ?? '')), 'content'=>trim((string)($_POST['content'] ?? ''))];
        if (!in_array($item['type'],$types,true) || !in_array($item['status'],$statuses,true) || $item['channel']==='' || $item['country']==='' || $item['language']==='' || $item['content']==='') throw new RuntimeException('Bitte Typ, Kanal, Land, Sprache und Text ausfüllen.');
        foreach (['channel','country','language','source'] as $key) if (strlen($item[$key]) > 200) throw new RuntimeException('Eine Angabe ist zu lang.');
        if (strlen($item['content']) > 200000) throw new RuntimeException('Der Text ist zu groß.');
        if ($id !== '') {
            if (!isset($entries[$id]) || !hash_equals((string)$entries[$id]['revision'],$expected)) { http_response_code(409); throw new RuntimeException('Dieser Text wurde zwischenzeitlich geändert. Bitte neu laden und Änderungen erneut prüfen.'); }
            $history = $entries[$id]['history'];
            $previous = $entries[$id]; unset($previous['history']); $history[] = $previous;
        } else { $id=bin2hex(random_bytes(16)); $history=[]; }
        $item['revision']=bin2hex(random_bytes(16)); $item['updated']=gmdate('c'); $item['history']=$history;
        $entries[$id]=$item;
        $encoded=$prefix.json_encode(['version'=>1,'entries'=>$entries],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
        $tmp=$dir.'/.rechtstexte-'.bin2hex(random_bytes(12)).'.php';
        if (file_put_contents($tmp,$encoded,LOCK_EX)!==strlen($encoded) || !rename($tmp,$path)) { @unlink($tmp); throw new RuntimeException('Speichern fehlgeschlagen.'); }
        header('Location: rechtliches.php?id='.rawurlencode($id).'&saved=1',true,303); exit;
    }
    $id=(string)($_GET['id'] ?? ''); if (isset($entries[$id])) $selected=$entries[$id]; else $id='';
    if (isset($_GET['saved'])) $notice='Gespeichert. Eine Veröffentlichung ist damit nicht erfolgt.';
    flock($lock,LOCK_UN); fclose($lock);
} catch (Throwable $e) { $error=$e instanceof JsonException ? 'Die gespeicherten Daten konnten nicht gelesen werden.' : $e->getMessage(); }
?><!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Rechtstexte · Smartekventory</title><link rel="stylesheet" href="rechnungen/rechnungen.css"><style>main{max-width:1200px;margin:auto;padding:24px}.layout{display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:20px}label{display:block;margin:12px 0}input,select,textarea{display:block;width:100%;box-sizing:border-box;padding:9px;margin-top:5px}textarea{min-height:300px;font:inherit}.list a{display:block;padding:10px;border-bottom:1px solid #ddd}.hint{padding:12px;background:#fff6dc;border-radius:6px}.error{color:#a21b1b}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:0 12px}@media(max-width:700px){.layout{grid-template-columns:1fr}}</style></head><body><main>
<h1>Rechtstexte</h1><p>AGB, Impressum und weitere Texte je Verkaufskanal verwalten.</p><p class="hint">Nur zur internen Verwaltung: Inhalte werden nicht automatisch geprüft, aktualisiert oder veröffentlicht. Vor Verwendung fachlich prüfen lassen und den jeweiligen Kanal kontrollieren.</p>
<?php if ($error): ?><p class="error" role="alert"><?= $h($error) ?></p><?php endif; ?><?php if ($notice): ?><p role="status"><?= $h($notice) ?></p><?php endif; ?>
<div class="layout"><aside class="card list"><h2>Dokumente</h2><a href="rechtliches.php">+ Neuer Text</a><?php foreach (array_reverse($entries,true) as $key=>$entry): ?><a href="?id=<?= $h($key) ?>"><strong><?= $h($entry['type'] ?? '') ?></strong><br><?= $h($entry['channel'] ?? '') ?> · <?= $h($entry['country'] ?? '') ?> · <?= $h($entry['language'] ?? '') ?><br><small><?= $h($entry['status'] ?? '') ?></small></a><?php endforeach; ?><?php if (!$entries): ?><p>Noch keine Texte gespeichert.</p><?php endif; ?></aside>
<section class="card"><h2><?= $selected ? 'Text bearbeiten' : 'Neuer Text' ?></h2><?php if (!$error): ?><form method="post"><input type="hidden" name="token" value="<?= $h($token) ?>"><input type="hidden" name="id" value="<?= $h($id) ?>"><input type="hidden" name="revision" value="<?= $h($selected['revision'] ?? '') ?>"><div class="fields"><label>Textart<select name="type"><?php foreach ($types as $v): ?><option <?= ($selected['type'] ?? '')===$v?'selected':'' ?>><?= $h($v) ?></option><?php endforeach; ?></select></label><label>Vertriebskanal<input name="channel" required maxlength="200" value="<?= $h($selected['channel'] ?? '') ?>" placeholder="z. B. eBay DE"></label><label>Land<input name="country" required maxlength="200" value="<?= $h($selected['country'] ?? '') ?>" placeholder="z. B. Deutschland"></label><label>Sprache<input name="language" required maxlength="200" value="<?= $h($selected['language'] ?? '') ?>" placeholder="z. B. Deutsch"></label><label>Quelle / Rechtsdienstleister<input name="source" maxlength="200" value="<?= $h($selected['source'] ?? '') ?>"></label><label>Prüfstatus<select name="status"><?php foreach ($statuses as $v): ?><option <?= ($selected['status'] ?? '')===$v?'selected':'' ?>><?= $h($v) ?></option><?php endforeach; ?></select></label></div><label>Text<textarea name="content" required><?= $h($selected['content'] ?? '') ?></textarea></label><button class="p" type="submit">Speichern</button></form><?php if ($selected): ?><p>Zuletzt gespeichert: <?= $h($selected['updated']) ?> · Frühere Versionen: <?= count($selected['history']) ?></p><details><summary>Versionsverlauf anzeigen</summary><?php foreach (array_reverse($selected['history']) as $old): ?><details><summary><?= $h($old['updated']) ?> · <?= $h($old['status']) ?></summary><p><?= $h($old['channel']) ?> · <?= $h($old['country']) ?> · <?= $h($old['language']) ?> · <?= $h($old['source']) ?></p><pre style="white-space:pre-wrap;overflow-wrap:anywhere"><?= $h($old['content']) ?></pre></details><?php endforeach; ?></details><?php endif; ?><?php endif; ?></section></div></main></body></html>
