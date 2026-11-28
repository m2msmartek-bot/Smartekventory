<?php
// Nimmt umgewandelte Datensätze aus dem Tab "Daten" entgegen und legt sie in data/ ab.
// Nur mit Anmeldung, nur POST, nur mit gültigem Token, nur für die erlaubten Namen.
require_once __DIR__ . '/auth.php';
require_auth(true);
header('Content-Type: application/json; charset=utf-8');

function fail($code, $msg) { http_response_code($code); echo json_encode(['ok' => false, 'error' => $msg], JSON_UNESCAPED_UNICODE); exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { fail(405, 'Nur POST erlaubt'); }
$tok = $_SERVER['HTTP_X_TOKEN'] ?? '';
if (empty($_SESSION['up']) || !hash_equals($_SESSION['up'], $tok)) { fail(403, 'Token ungültig. Seite neu laden.'); }

// Name => Format (json = ein JSON-Dokument, lines = je Zeile ein Objekt)
$allowed = [
    'revenue' => 'json', 'kpi' => 'json', 'ads_campaigns' => 'json', 'ads_terms' => 'json', 'ads_sku' => 'json',
    'ads_daily' => 'json', 'fees_summary' => 'json', 'fees_daily' => 'json', 'inventory' => 'json', 'issues' => 'json',
    'fees_detail' => 'json', 'ads_sku_daily' => 'json', 'revenue_index' => 'json',
    'ebay_sales' => 'json', 'ebay_listings' => 'json', 'ebay_fees' => 'json',
    'ebay_ads_campaign' => 'json', 'ebay_ads_listing' => 'json', 'ebay_ads_keyword' => 'json', 'ebay_ads_term' => 'json',
    'sim' => 'lines', 'amz' => 'lines',
];
// Umsatz je Zeitraum: rev_<start>_<ende>, z. B. rev_2026-10-26_2026-11-24
$istZeitraum = static function ($n) { return (bool)preg_match('/^rev_\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}$/', $n); };

$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 40 * 1024 * 1024) { fail(413, 'Daten zu groß'); }
$in = json_decode($raw, true);
if (!is_array($in) || !isset($in['name'], $in['rows'])) { fail(400, 'Ungültige Anfrage'); }
$name = (string)$in['name'];
$zeitraum = $istZeitraum($name);
if (!$zeitraum && !isset($allowed[$name])) { fail(400, 'Unbekannter Datensatz'); }
$format = $zeitraum ? 'json' : $allowed[$name];
$rows = $in['rows'];
if (!is_array($rows)) { fail(400, 'Datensatz muss eine Liste oder ein Objekt sein'); }
if ($zeitraum) {
    if (!isset($rows['kpi'], $rows['rows']) || !is_array($rows['rows'])) { fail(400, 'Zeitraum-Datensatz unvollständig'); }
} elseif ($name === 'kpi') {
    if (!isset($rows['Umsatz'])) { fail(400, 'KPI-Datensatz unvollständig'); }
} elseif (array_values($rows) !== $rows) {
    fail(400, 'Datensatz muss eine Liste sein');
}
if ($format === 'lines' && count($rows) < 1) { fail(400, 'Keine Zeilen'); }

$flags = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES;
if ($format === 'lines') {
    $body = implode("\n", array_map(function ($r) use ($flags) { return json_encode($r, $flags); }, $rows));
    $ctype = 'text/plain; charset=utf-8';
} else {
    $body = json_encode($rows, $flags);
    $ctype = 'application/json; charset=utf-8';
}
if ($body === false) { fail(400, 'Daten nicht lesbar'); }

// Nach __halt_compiler() wird nichts mehr als PHP gelesen, die Daten können also keinen Code enthalten.
function write_data($file, $ctype, $body) {
    $head = "<?php require_once __DIR__.'/../auth.php'; require_auth(true); header('Content-Type: " . $ctype . "'); "
          . '$f=fopen(__FILE__,\'rb\'); fseek($f,__COMPILER_HALT_OFFSET__); fpassthru($f); __halt_compiler();';
    $tmp = $file . '.tmp' . bin2hex(random_bytes(4));
    if (file_put_contents($tmp, $head . $body, LOCK_EX) === false) { return false; }
    return rename($tmp, $file);
}

$dir = __DIR__ . '/data/';
if (!write_data($dir . $name . '.php', $ctype, $body)) { fail(500, 'Schreiben nicht möglich. Rechte auf data/ prüfen.'); }

// Stand je Datensatz merken
$mf = $dir . 'meta.php';
$meta = [];
if (is_file($mf)) {
    $c = file_get_contents($mf);
    $p = strpos($c, '__halt_compiler();');
    if ($p !== false) { $meta = json_decode(substr($c, $p + strlen('__halt_compiler();')), true) ?: []; }
}
$file = isset($in['file']) ? mb_substr(preg_replace('/[^\p{L}\p{N}._ -]/u', '', (string)$in['file']), 0, 80) : '';
$meta[$name] = ['t' => time(), 'n' => ($name === 'kpi' ? 1 : ($zeitraum ? count($rows['rows']) : count($rows))), 'file' => $file];
write_data($mf, 'application/json; charset=utf-8', json_encode($meta, $flags));

echo json_encode(['ok' => true, 'name' => $name, 'n' => $meta[$name]['n']]);
