<?php
// ErpCorePro (eigenes Rechnungssystem) in Smartekventory einbinden.
// ErpCorePro läuft als eigene Next.js-Anwendung; hier wird nur seine Adresse gespeichert und angezeigt.
require_once __DIR__ . '/../auth.php';
if (!is_authed()) { header('Location: ../index.php'); exit; }
if (empty($_SESSION['up'])) { $_SESSION['up'] = bin2hex(random_bytes(16)); }
$file = __DIR__ . '/../data/erpcorepro-private.php';
$prefix = "<?php http_response_code(404); exit; __halt_compiler();\n";
$url = '';
if (is_file($file)) { $raw = (string) file_get_contents($file); if (strpos($raw, $prefix) === 0) { $d = json_decode(substr($raw, strlen($prefix)), true); $url = is_array($d) ? (string) ($d['url'] ?? '') : ''; } }
$msg = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($_SESSION['up'], (string) ($_POST['token'] ?? ''))) { http_response_code(403); exit('Ungültige Anfrage'); }
    $new = trim((string) ($_POST['url'] ?? ''));
    if ($new !== '' && (!filter_var($new, FILTER_VALIDATE_URL) || !preg_match('#^https://#i', $new))) { $msg = 'Bitte eine vollständige https-Adresse eingeben.'; }
    else {
        @mkdir(dirname($file), 0750, true);
        $tmp = $file . '.tmp';
        file_put_contents($tmp, $prefix . json_encode(['url' => $new, 'geaendert' => date('c')], JSON_UNESCAPED_SLASHES), LOCK_EX);
        rename($tmp, $file);
        $url = $new; $msg = $new === '' ? 'Adresse entfernt.' : 'Adresse gespeichert.';
    }
}
$h = function ($s) { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); };
?><!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>ErpCorePro · Smartekventory</title>
<link rel="stylesheet" href="../rechnungen/rechnungen.css?v=20261128-1">
<style>main{padding:16px 22px}.frame{width:100%;height:calc(100vh - 150px);border:1px solid var(--line);border-radius:8px;background:#fff}</style>
</head><body><main>
<form method="post" class="bar">
  <input type="hidden" name="token" value="<?= $h($_SESSION['up']) ?>">
  <label class="f" style="flex:1;min-width:320px"><span>Adresse von ErpCorePro</span><input name="url" type="url" placeholder="https://…" value="<?= $h($url) ?>"></label>
  <button class="p" type="submit">Speichern</button>
  <?php if ($url !== ''): ?><a href="<?= $h($url) ?>" target="_blank" rel="noopener">In neuem Tab öffnen</a><?php endif; ?>
  <span class="mut"><?= $h($msg) ?></span>
</form>
<?php if ($url !== ''): ?>
<iframe class="frame" src="<?= $h($url) ?>" title="ErpCorePro"></iframe>
<p class="mut">Bleibt die Fläche leer, erlaubt ErpCorePro keine Einbettung. Dann „In neuem Tab öffnen“ nutzen.</p>
<?php else: ?>
<div class="card"><h2>ErpCorePro ist noch nicht verbunden</h2>
<p>ErpCorePro ist unser eigenes ERP mit Rechnungsmodul (Repo mm-smart-erp). Es läuft als eigene Anwendung und nicht auf diesem Webspace.</p>
<p>Sobald ErpCorePro erreichbar ist, oben die Adresse eintragen. Dann erscheint es hier.</p>
<h2>Rechnungsfunktionen im Code</h2><ul>
<li>Belege anlegen, festschreiben, Original abrufen</li><li>Gutschriften und Stornos mit Vorschau</li><li>Belegkette Angebot → Auftrag → Rechnung</li>
<li>Nummernkreise, Zahlungen, Rechnungsentwürfe aus Aufträgen</li><li>E-Rechnung ZUGFeRD und XRechnung mit Prüfung und Archiv</li><li>Briefpapier-Profile je Marke</li></ul></div>
<?php endif; ?>
</main></body></html>
