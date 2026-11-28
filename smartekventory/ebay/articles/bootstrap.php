<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/auth.php';
if (!is_authed()) {
    http_response_code(401);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Bitte zuerst in Smartekventory anmelden und diese Ansicht erneut öffnen.');
}
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
if (empty($_SESSION['ebay_articles_csrf'])) { $_SESSION['ebay_articles_csrf'] = bin2hex(random_bytes(32)); }
$csrf = $_SESSION['ebay_articles_csrf'];
session_write_close();
require_once __DIR__ . '/core.php';

function check_write(string $csrf, array $input): void {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !is_string($input['csrf'] ?? null) || !hash_equals($csrf, $input['csrf'])) {
        http_response_code(403); exit('Ungültige Anfrage. Bitte Ansicht neu laden.');
    }
}

function store_directory(): string {
    $path = getenv('SMARTEKVENTORY_ARTICLES_DIR');
    if (!$path) { throw new RuntimeException('Privater Artikeldatenordner ist noch nicht eingerichtet.'); }
    return $path;
}
