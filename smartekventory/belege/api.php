<?php
declare(strict_types=1);
// Belege-API: Einstellungen (Geltungsbereiche) und Briefpapier-Profile. Nur mit Anmeldung, Schreiben nur mit Sitzungstoken.
require_once __DIR__ . '/../auth.php';
require_auth(true);
require_once __DIR__ . '/belege-lib.php';

function belege_reply(int $status, array $value): void {
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    http_response_code($status);
    echo json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

const BELEGE_SETTINGS_FILE = 'belege-einstellungen-private.php';
const BELEGE_STATIONERY_FILE = 'belege-briefpapier-private.php';
const BELEGE_SETTINGS_INITIAL = ['version' => 1, 'revisions' => []];
const BELEGE_STATIONERY_INITIAL = ['version' => 1, 'profiles' => [], 'history' => []];

$method = $_SERVER['REQUEST_METHOD'] ?? '';
try {
    if ($method === 'GET') {
        session_write_close();
        if (isset($_GET['bild'])) {
            $png = belege_asset_read((string)$_GET['bild']);
            header('Content-Type: image/png');
            header('X-Content-Type-Options: nosniff');
            header('Cache-Control: private, max-age=86400, immutable');
            echo $png; exit;
        }
        $bereich = $_GET['bereich'] ?? '';
        if ($bereich === 'einstellungen') {
            $state = belege_read(BELEGE_SETTINGS_FILE, BELEGE_SETTINGS_INITIAL);
            $entries = array_values(array_filter(belege_settings_current($state), fn($r) => $r['entry']['state'] !== 'cleared'));
            $history = array_slice(array_reverse($state['revisions']), 0, 100);
            belege_reply(200, ['entries' => $entries, 'history' => $history, 'capabilities' => ['save' => true]]);
        }
        if ($bereich === 'briefpapier') {
            $state = belege_read(BELEGE_STATIONERY_FILE, BELEGE_STATIONERY_INITIAL);
            $history = array_map(fn($h) => array_diff_key($h, ['profile' => 1, 'assets' => 1]), array_slice(array_reverse($state['history']), 0, 100));
            belege_reply(200, ['profiles' => $state['profiles'], 'history' => $history]);
        }
        if ($bereich === 'vorlagen') {
            $state = belege_read(BELEGE_TEMPLATES_FILE, BELEGE_TEMPLATES_INITIAL);
            belege_reply(200, ['templates' => $state['templates'], 'history' => array_slice(array_reverse($state['history']), 0, 100)]);
        }
        throw new BelegeError(400, 'Unbekannter Bereich.');
    }
    if ($method !== 'POST') { throw new BelegeError(405, 'Methode nicht unterstützt.'); }
    $token = $_SERVER['HTTP_X_TOKEN'] ?? '';
    if (empty($_SESSION['up']) || !is_string($token) || !hash_equals($_SESSION['up'], $token)) { throw new BelegeError(403, 'Sitzungstoken ungültig. Bitte Seite neu laden.'); }
    session_write_close();
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') { throw new BelegeError(415, 'JSON-Anfrage erforderlich.'); }
    $raw = file_get_contents('php://input', false, null, 0, 6 * 1024 * 1024 + 1);
    if ($raw === false || strlen($raw) > 6 * 1024 * 1024) { throw new BelegeError(413, 'Anfrage zu groß (Bilder höchstens 4 MB).'); }
    try { $cmd = json_decode($raw, true, 64, JSON_THROW_ON_ERROR); } catch (JsonException $e) { throw new BelegeError(400, 'Anfrage ist kein gültiges JSON.'); }
    if (!is_array($cmd)) { throw new BelegeError(400, 'Anfrage ungültig.'); }
    $action = $cmd['action'] ?? '';
    if ($action === 'saveEntry') {
        $result = belege_locked('.belege-einstellungen.lock', function () use ($cmd) {
            $r = belege_settings_save(belege_read(BELEGE_SETTINGS_FILE, BELEGE_SETTINGS_INITIAL), $cmd);
            if (!$r['replayed']) { belege_write(BELEGE_SETTINGS_FILE, $r['state']); }
            return $r;
        });
        belege_reply(200, ['replayed' => $result['replayed'], 'entry' => $result['entry']]);
    }
    if ($action === 'uploadAsset') {
        $result = belege_locked('.belege-briefpapier.lock', fn() => belege_asset_store((string)($cmd['dataUrl'] ?? '')));
        belege_reply(200, $result);
    }
    if ($action === 'saveProfile') {
        $result = belege_locked('.belege-briefpapier.lock', function () use ($cmd) {
            $r = belege_stationery_save(belege_read(BELEGE_STATIONERY_FILE, BELEGE_STATIONERY_INITIAL), $cmd);
            if (!$r['replayed']) { belege_write(BELEGE_STATIONERY_FILE, $r['state']); }
            return $r;
        });
        $saved = null;
        foreach ($result['state']['profiles'] as $p) { if ($p['id'] === $cmd['id']) { $saved = $p; } }
        belege_reply(200, ['replayed' => $result['replayed'], 'profile' => $saved]);
    }
    if ($action === 'saveTemplate') {
        $result = belege_locked('.belege-vorlagen.lock', function () use ($cmd) {
            $r = belege_template_save(belege_read(BELEGE_TEMPLATES_FILE, BELEGE_TEMPLATES_INITIAL), $cmd);
            if (!$r['replayed']) { belege_write(BELEGE_TEMPLATES_FILE, $r['state']); }
            return $r;
        });
        $saved = null;
        foreach ($result['state']['templates'] as $t) { if ($t['id'] === $result['id']) { $saved = $t; } }
        belege_reply(200, ['replayed' => $result['replayed'], 'template' => $saved]);
    }
    throw new BelegeError(400, 'Unbekannte Aktion.');
} catch (BelegeError $e) {
    belege_reply($e->status, ['error' => $e->getMessage()]);
} catch (Throwable $e) {
    belege_reply(503, ['error' => 'Belegdaten konnten nicht sicher verarbeitet werden. Bitte Administrator kontaktieren.']);
}
