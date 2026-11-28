<?php
// Gemeinsame Anmeldeprüfung für Seite und Daten
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('smartekventory');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
if (session_status() !== PHP_SESSION_ACTIVE) { session_start(); }
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
function is_authed() {
    return !empty($_SESSION['ok']) && (time() - ($_SESSION['t'] ?? 0)) < 12 * 3600;
}
function require_auth($asData = false) {
    if (is_authed()) { return; }
    if ($asData) { http_response_code(401); header('Content-Type: text/plain; charset=utf-8'); exit('Nicht angemeldet'); }
    header('Location: index.php'); exit;
}
