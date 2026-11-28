<?php
declare(strict_types=1);
// Belege: gemeinsamer Speicher für Einstellungen und Briefpapier.
// Alles liegt in data/ als PHP-Datei mit Sperrkopf; ohne Anmeldung liefert der Webserver nur 404.
// Jede Änderung ist eine neue Revision (nichts wird überschrieben), mit Grund, Zeitpunkt und Wiederholschutz.

const BELEGE_PREFIX = "<?php http_response_code(404); exit; __halt_compiler();\n";
const BELEGE_MASKED = ['<redacted>', '[nicht erfasst]'];

final class BelegeError extends Exception {
    public int $status;
    public function __construct(int $status, string $message) { parent::__construct($message); $this->status = $status; }
}

function belege_dir(): string { return dirname(__DIR__) . '/data'; }

function belege_read(string $name, array $initial): array {
    $path = belege_dir() . '/' . $name;
    if (!is_file($path)) { return $initial; }
    $bytes = file_get_contents($path);
    if ($bytes === false || !str_starts_with($bytes, BELEGE_PREFIX)) { throw new BelegeError(503, 'Speicherdatei ' . $name . ' ist beschädigt. Bitte Sicherung einspielen.'); }
    $state = json_decode(substr($bytes, strlen(BELEGE_PREFIX)), true, 128, JSON_THROW_ON_ERROR);
    if (!is_array($state) || ($state['version'] ?? null) !== 1) { throw new BelegeError(503, 'Speicherdatei ' . $name . ' hat ein unbekanntes Format.'); }
    return $state;
}

function belege_write(string $name, array $state): void {
    $dir = belege_dir();
    $data = BELEGE_PREFIX . json_encode($state, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    $temp = $dir . '/.belege-' . bin2hex(random_bytes(12)) . '.php';
    if (file_put_contents($temp, $data, LOCK_EX) !== strlen($data) || !rename($temp, $dir . '/' . $name)) {
        @unlink($temp);
        throw new BelegeError(503, 'Speichern fehlgeschlagen. Bitte Schreibrechte für data/ prüfen.');
    }
}

/** Führt $fn unter exklusiver Sperre aus. */
function belege_locked(string $lockName, callable $fn) {
    $dir = belege_dir();
    if (!is_dir($dir)) { throw new BelegeError(503, 'Ordner data/ fehlt. Bitte Einrichtung prüfen.'); }
    $lock = @fopen($dir . '/' . $lockName, 'c');
    if (!$lock || !flock($lock, LOCK_EX)) { throw new BelegeError(503, 'Speicher gerade gesperrt. Bitte gleich erneut versuchen.'); }
    try { return $fn(); } finally { flock($lock, LOCK_UN); fclose($lock); }
}

function belege_masked(mixed $v): bool {
    if (is_string($v)) { foreach (BELEGE_MASKED as $m) { if (str_contains($v, $m)) { return true; } } return false; }
    if (is_array($v)) { foreach ($v as $x) { if (belege_masked($x)) { return true; } } }
    return false;
}

function belege_text(mixed $v, int $max, string $label): string {
    if (!is_string($v)) { throw new BelegeError(400, $label . ' fehlt.'); }
    $v = trim($v);
    if ($v === '' || mb_strlen($v) > $max) { throw new BelegeError(400, $label . ' muss 1 bis ' . $max . ' Zeichen lang sein.'); }
    return $v;
}

function belege_request_id(mixed $v): string {
    if (!is_string($v) || !preg_match('/^[A-Za-z0-9_-]{8,80}$/', $v)) { throw new BelegeError(400, 'Anfragekennung fehlt. Bitte Seite neu laden.'); }
    return $v;
}

/* ---------------- Einstellungen ---------------- */

// Spiegel des Schlüsselkatalogs aus settings-scope-resolution.ts (Typprüfung hier serverseitig wiederholt).
const BELEGE_SETTING_KINDS = [
    'document.title' => ['text', 200, ['tenant', 'brand', 'documentType', 'language', 'template']],
    'document.introText' => ['text', 8000, ['tenant', 'brand', 'documentType', 'language', 'template']],
    'document.footerText' => ['text', 8000, ['tenant', 'brand', 'documentType', 'language', 'template']],
    'document.fileNamePattern' => ['text', 200, ['tenant', 'brand', 'documentType', 'language', 'template']],
    'document.paymentTermDays' => ['int', [0, 365], ['tenant', 'brand', 'documentType', 'language', 'template']],
    'output.pdfWithLetterhead' => ['bool', null, ['tenant', 'brand', 'documentType', 'language', 'template']],
    'output.pdfWithoutLetterhead' => ['bool', null, ['tenant', 'brand', 'documentType', 'language', 'template']],
    'numbering.minDigits' => ['int', [1, 18], ['tenant', 'documentType']],
    'calculation.chfRappenRounding' => ['bool', null, ['tenant']],
    'calculation.grossByDefault' => ['bool', null, ['tenant', 'brand']],
    'currency.code' => ['enum', ['EUR', 'CHF', 'USD', 'GBP'], ['tenant', 'brand']],
    'mail.readReceipt' => ['bool', null, ['tenant', 'brand']],
    'mail.senderAddress' => ['text', 254, ['tenant', 'brand', 'template']],
    'renderer.version' => ['enum', ['1.0'], ['tenant']],
];
const BELEGE_DOC_TYPES = ['invoice', 'proforma', 'proforma-cancellation', 'offer', 'credit', 'cancellation', 'credit-cancellation', 'order', 'order-confirmation', 'dunning', 'reminder', 'delivery-note', 'letter', 'purchase-order'];

function belege_scope(mixed $s, array $levels): array {
    if (!is_array($s) || !in_array($s['level'] ?? null, ['tenant', 'brand', 'documentType', 'language', 'template'], true)) { throw new BelegeError(400, 'Ungültige Ebene.'); }
    $level = $s['level'];
    if (!in_array($level, $levels, true)) { throw new BelegeError(400, 'Diese Einstellung ist auf der gewählten Ebene nicht einstellbar.'); }
    $need = ['brand' => $level === 'brand', 'documentType' => in_array($level, ['documentType', 'language'], true), 'language' => $level === 'language', 'templateId' => $level === 'template'];
    $out = ['level' => $level];
    foreach ($need as $f => $required) {
        $has = array_key_exists($f, $s);
        if ($has !== $required) { throw new BelegeError(400, 'Feld ' . $f . ' passt nicht zur Ebene.'); }
        if ($required) { $out[$f] = $s[$f]; }
    }
    $id = '/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/';
    if ($need['brand'] && (!is_string($out['brand']) || !preg_match($id, $out['brand']))) { throw new BelegeError(400, 'Ungültiger Shop-Schlüssel.'); }
    if ($need['documentType'] && !in_array($out['documentType'], BELEGE_DOC_TYPES, true)) { throw new BelegeError(400, 'Ungültige Dokumentart.'); }
    if ($need['language'] && !in_array($out['language'], ['de', 'en'], true)) { throw new BelegeError(400, 'Ungültige Sprache.'); }
    if ($need['templateId'] && (!is_string($out['templateId']) || !preg_match($id, $out['templateId']))) { throw new BelegeError(400, 'Ungültige Vorlagen-ID.'); }
    return $out;
}

function belege_scope_key(string $key, array $scope): string {
    return $key . '|' . $scope['level'] . '|' . ($scope['brand'] ?? '') . '|' . ($scope['documentType'] ?? '') . '|' . ($scope['language'] ?? '') . '|' . ($scope['templateId'] ?? '');
}

function belege_setting_value(string $key, mixed $value): string|int|bool {
    [$type, $arg] = BELEGE_SETTING_KINDS[$key];
    if ($type === 'bool') { if (!is_bool($value)) { throw new BelegeError(400, 'Wert muss Ja oder Nein sein.'); } return $value; }
    if ($type === 'int') { if (!is_int($value) || $value < $arg[0] || $value > $arg[1]) { throw new BelegeError(400, 'Wert muss eine ganze Zahl von ' . $arg[0] . ' bis ' . $arg[1] . ' sein.'); } return $value; }
    if ($type === 'enum') { if (!in_array($value, $arg, true)) { throw new BelegeError(400, 'Wert ist nicht zulässig.'); } return $value; }
    if (!is_string($value) || mb_strlen($value) > $arg) { throw new BelegeError(400, 'Text ist zu lang (höchstens ' . $arg . ' Zeichen).'); }
    if (belege_masked($value)) { throw new BelegeError(400, 'Maskierte Platzhalter wie <redacted> werden nicht als Wert gespeichert.'); }
    return $value;
}

/** Aktueller Stand: höchste Revision je Eintrag. */
function belege_settings_current(array $state): array {
    $cur = [];
    foreach ($state['revisions'] as $r) { $cur[belege_scope_key($r['key'], $r['scope'])] = $r; }
    return $cur;
}

function belege_settings_save(array $state, array $cmd): array {
    $requestId = belege_request_id($cmd['requestId'] ?? null);
    foreach ($state['revisions'] as $r) {
        if (($r['requestId'] ?? '') === $requestId) { return ['state' => $state, 'entry' => $r, 'replayed' => true]; }
    }
    $key = $cmd['key'] ?? null;
    if (!is_string($key) || !isset(BELEGE_SETTING_KINDS[$key])) { throw new BelegeError(400, 'Unbekannte Einstellung.'); }
    $scope = belege_scope($cmd['scope'] ?? null, BELEGE_SETTING_KINDS[$key][2]);
    $expected = $cmd['expectedRevision'] ?? null;
    if (!is_int($expected) || $expected < 0) { throw new BelegeError(400, 'Erwartete Revision fehlt.'); }
    $sk = belege_scope_key($key, $scope);
    $current = belege_settings_current($state)[$sk]['revision'] ?? 0;
    if ($expected !== $current) { throw new BelegeError(409, 'Der Eintrag wurde inzwischen geändert (jetzt Revision ' . $current . '). Bitte neu laden und erneut speichern.'); }
    $entry = $cmd['entry'] ?? null;
    if (!is_array($entry)) { throw new BelegeError(400, 'Eintrag fehlt.'); }
    if (($entry['state'] ?? null) === 'set') { $entry = ['state' => 'set', 'value' => belege_setting_value($key, $entry['value'] ?? null)]; }
    elseif (($entry['state'] ?? null) === 'cleared') {
        if ($current === 0) { throw new BelegeError(400, 'Auf dieser Ebene ist kein Override gespeichert.'); }
        $entry = ['state' => 'cleared'];
    } else { throw new BelegeError(400, 'Ungültiger Eintragszustand.'); }
    $reason = belege_text($cmd['reason'] ?? null, 300, 'Grund der Änderung');
    if (belege_masked($reason)) { throw new BelegeError(400, 'Grund enthält einen maskierten Platzhalter.'); }
    $row = ['key' => $key, 'scope' => $scope, 'entry' => $entry, 'revision' => $current + 1, 'basedOnRevision' => $current, 'reason' => $reason, 'actorId' => 'gemeinsamer-zugang', 'createdAt' => (int)round(microtime(true) * 1000), 'requestId' => $requestId];
    $state['revisions'][] = $row;
    return ['state' => $state, 'entry' => $row, 'replayed' => false];
}

/* ---------------- Briefpapier ---------------- */

function belege_asset_name(string $sha): string { return 'belege-bild-' . $sha . '.php'; }

function belege_asset_store(string $dataUrl): array {
    if (!preg_match('#^data:image/png;base64,([A-Za-z0-9+/=]+)$#', $dataUrl, $m)) { throw new BelegeError(400, 'Bitte ein PNG-Bild hochladen.'); }
    $bytes = base64_decode($m[1], true);
    if ($bytes === false || strlen($bytes) < 60 || strlen($bytes) > 4 * 1024 * 1024) { throw new BelegeError(400, 'Bild muss zwischen 60 Byte und 4 MB groß sein.'); }
    if (substr($bytes, 0, 8) !== "\x89PNG\r\n\x1a\n") { throw new BelegeError(400, 'Datei ist kein gültiges PNG.'); }
    $size = @getimagesizefromstring($bytes);
    if (!$size || $size[0] < 1 || $size[1] < 1 || $size[0] > 6000 || $size[1] > 6000) { throw new BelegeError(400, 'Bildgröße nicht lesbar oder größer als 6000 Pixel.'); }
    $sha = hash('sha256', $bytes);
    $path = belege_dir() . '/' . belege_asset_name($sha);
    if (!is_file($path)) {
        $data = BELEGE_PREFIX . $bytes;
        $temp = belege_dir() . '/.belege-' . bin2hex(random_bytes(12)) . '.php';
        if (file_put_contents($temp, $data, LOCK_EX) !== strlen($data) || !rename($temp, $path)) { @unlink($temp); throw new BelegeError(503, 'Bild konnte nicht gespeichert werden.'); }
    }
    return ['sha256' => $sha, 'bytes' => strlen($bytes), 'width' => $size[0], 'height' => $size[1]];
}

function belege_asset_read(string $sha): string {
    if (!preg_match('/^[0-9a-f]{64}$/', $sha)) { throw new BelegeError(400, 'Ungültige Bildkennung.'); }
    $path = belege_dir() . '/' . belege_asset_name($sha);
    $bytes = is_file($path) ? file_get_contents($path) : false;
    if ($bytes === false || !str_starts_with($bytes, BELEGE_PREFIX)) { throw new BelegeError(404, 'Bild nicht gefunden.'); }
    $png = substr($bytes, strlen(BELEGE_PREFIX));
    if (hash('sha256', $png) !== $sha) { throw new BelegeError(503, 'Bild ist beschädigt (Prüfsumme stimmt nicht).'); }
    return $png;
}

function belege_profile_check(mixed $p): array {
    if (!is_array($p) || ($p['schema'] ?? null) !== 'stationery-profile-v2') { throw new BelegeError(400, 'Profil hat ein unbekanntes Format.'); }
    if (count($p['elements'] ?? []) > 24 || count($p['overlays'] ?? []) > 16) { throw new BelegeError(400, 'Zu viele Bausteine (höchstens 24 Bilder/Flächen, 16 Textfelder).'); }
    if (strlen(json_encode($p)) > 200000) { throw new BelegeError(400, 'Profil ist zu groß.'); }
    if (belege_masked($p)) { throw new BelegeError(400, 'Profil enthält maskierte Platzhalter wie <redacted>.'); }
    if (preg_match('/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}\b/', json_encode($p, JSON_UNESCAPED_UNICODE))) { throw new BelegeError(400, 'Bankdaten gehören nicht ins Briefpapier, sondern in die Fußspalten der Belegvorlage.'); }
    return $p;
}

function belege_stationery_save(array $state, array $cmd): array {
    $requestId = belege_request_id($cmd['requestId'] ?? null);
    foreach ($state['history'] as $h) {
        if (($h['requestId'] ?? '') === $requestId) { return ['state' => $state, 'replayed' => true]; }
    }
    $id = $cmd['id'] ?? null;
    if (!is_string($id) || !preg_match('/^[a-z0-9][a-z0-9-]{1,63}$/', $id)) { throw new BelegeError(400, 'Ungültige Profilkennung.'); }
    $name = belege_text($cmd['name'] ?? null, 80, 'Profilname');
    foreach ($state['profiles'] as $other) {
        if ($other['id'] !== $id && mb_strtolower($other['name']) === mb_strtolower($name)) { throw new BelegeError(409, 'Ein anderes Profil heißt schon „' . $name . '“.'); }
    }
    $profile = belege_profile_check($cmd['profile'] ?? null);
    $assets = $cmd['assets'] ?? [];
    if (!is_array($assets) || count($assets) > 24) { throw new BelegeError(400, 'Bildliste ungültig.'); }
    foreach ($assets as $an => $sha) {
        if (!is_string($an) || !preg_match('/^[a-z][a-z0-9-]{0,31}$/', $an) || !is_string($sha) || !is_file(belege_dir() . '/' . belege_asset_name($sha))) { throw new BelegeError(400, 'Bild „' . $an . '“ ist nicht hochgeladen.'); }
    }
    foreach ($profile['elements'] ?? [] as $el) {
        if (($el['type'] ?? '') === 'image' && !isset($assets[$el['asset'] ?? ''])) { throw new BelegeError(400, 'Für den Baustein „' . ($el['asset'] ?? '?') . '“ fehlt das Bild.'); }
    }
    $template = $cmd['template'] ?? null;
    if ($template !== null && (!is_string($template) || !preg_match('/^[a-z0-9-]{1,64}$/', $template))) { throw new BelegeError(400, 'Ungültige Vorlage.'); }
    $expected = $cmd['expectedRevision'] ?? null;
    $current = 0; $index = null;
    foreach ($state['profiles'] as $i => $p) { if ($p['id'] === $id) { $current = $p['revision']; $index = $i; } }
    if ($expected !== $current) { throw new BelegeError(409, 'Das Profil wurde inzwischen geändert (jetzt Revision ' . $current . '). Bitte neu laden.'); }
    $reason = isset($cmd['reason']) && is_string($cmd['reason']) && trim($cmd['reason']) !== '' ? mb_substr(trim($cmd['reason']), 0, 300) : 'ohne Angabe';
    $now = (int)round(microtime(true) * 1000);
    $row = ['id' => $id, 'name' => $name, 'template' => $template, 'profile' => $profile, 'assets' => $assets, 'revision' => $current + 1, 'updatedAt' => $now];
    if ($index === null) { $state['profiles'][] = $row; } else { $state['profiles'][$index] = $row; }
    $state['history'][] = ['id' => $id, 'name' => $name, 'revision' => $current + 1, 'basedOnRevision' => $current, 'reason' => $reason, 'actorId' => 'gemeinsamer-zugang', 'createdAt' => $now, 'requestId' => $requestId, 'profile' => $profile, 'assets' => $assets];
    return ['state' => $state, 'replayed' => false];
}

// ---------- Dokumentenbuilder2: Belegvorlagen mit anpassbarem Layout (aus ErpCorePro) ----------
const BELEGE_TEMPLATES_FILE = 'belege-vorlagen-private.php';
const BELEGE_TEMPLATES_INITIAL = ['version' => 1, 'templates' => [], 'history' => []];
const BELEGE_TEMPLATE_TYPES = ['invoice', 'credit', 'cancellation', 'delivery-note', 'offer', 'order-confirmation', 'reminder', 'proforma'];

function belege_template_check(mixed $f): array {
    if (!is_array($f)) { throw new BelegeError(400, 'Vorlage fehlt.'); }
    $json = json_encode($f, JSON_UNESCAPED_UNICODE);
    if ($json === false || strlen($json) > 60000) { throw new BelegeError(400, 'Vorlage ist zu groß.'); }
    belege_text($f['name'] ?? null, 200, 'Vorlagenname');
    if (!in_array($f['documentType'] ?? null, BELEGE_TEMPLATE_TYPES, true)) { throw new BelegeError(400, 'Belegart ungültig.'); }
    if (!in_array($f['language'] ?? null, ['de', 'en'], true)) { throw new BelegeError(400, 'Sprache ungültig.'); }
    if (!is_string($f['primaryColor'] ?? null) || !preg_match('/^#[0-9A-Fa-f]{6}$/', $f['primaryColor'])) { throw new BelegeError(400, 'Primärfarbe ungültig.'); }
    if (belege_masked($f)) { throw new BelegeError(400, 'Vorlage enthält maskierte Platzhalter wie <redacted>.'); }
    if (preg_match('/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}\b/', $json)) { throw new BelegeError(400, 'Echte Bankdaten nicht in die Vorlage schreiben; Platzhalter wie {{issuer.bank.iban}} verwenden.'); }
    $logo = $f['logoImageId'] ?? '';
    if (!is_string($logo) || ($logo !== '' && (!preg_match('/^[0-9a-f]{64}$/', $logo) || !is_file(belege_dir() . '/' . belege_asset_name($logo))))) { throw new BelegeError(400, 'Logo ist nicht hochgeladen.'); }
    return $f;
}

function belege_template_save(array $state, array $cmd): array {
    $requestId = belege_request_id($cmd['requestId'] ?? null);
    foreach ($state['history'] as $h) { if (($h['requestId'] ?? '') === $requestId) { return ['state' => $state, 'replayed' => true, 'id' => $h['id']]; } }
    $fields = belege_template_check($cmd['fields'] ?? null);
    $id = $cmd['id'] ?? null;
    $current = 0; $index = null;
    if ($id !== null) {
        if (!is_string($id) || !preg_match('/^v[0-9a-f]{12}$/', $id)) { throw new BelegeError(400, 'Ungültige Vorlagenkennung.'); }
        foreach ($state['templates'] as $i => $t) { if ($t['id'] === $id) { $current = $t['revision']; $index = $i; } }
        if ($index === null) { throw new BelegeError(404, 'Vorlage nicht gefunden.'); }
    } else { $id = 'v' . bin2hex(random_bytes(6)); }
    if (($cmd['expectedRevision'] ?? null) !== $current) { throw new BelegeError(409, 'Die Vorlage wurde inzwischen geändert (jetzt Revision ' . $current . '). Bitte neu laden.'); }
    foreach ($state['templates'] as $t) {
        if ($t['id'] !== $id && mb_strtolower($t['fields']['name']) === mb_strtolower(trim($fields['name']))) { throw new BelegeError(409, 'Eine andere Vorlage heißt schon „' . trim($fields['name']) . '“.'); }
    }
    $reason = isset($cmd['reason']) && is_string($cmd['reason']) && trim($cmd['reason']) !== '' ? mb_substr(trim($cmd['reason']), 0, 300) : 'ohne Angabe';
    $now = (int)round(microtime(true) * 1000);
    $row = ['id' => $id, 'revision' => $current + 1, 'fields' => $fields, 'updatedAt' => $now];
    if ($index === null) { $state['templates'][] = $row; } else { $state['templates'][$index] = $row; }
    $state['history'][] = ['id' => $id, 'name' => trim($fields['name']), 'revision' => $current + 1, 'reason' => $reason, 'actorId' => 'gemeinsamer-zugang', 'createdAt' => $now, 'requestId' => $requestId];
    return ['state' => $state, 'replayed' => false, 'id' => $id];
}
