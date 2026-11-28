<?php
// Read-only Shopify aggregate reports. The configuration directory denies HTTP access.
require_once __DIR__ . '/auth.php';
require_auth(true);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function fail_report($status, $message) {
    http_response_code($status);
    echo json_encode(['error' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}
$days = filter_input(INPUT_GET, 'days', FILTER_VALIDATE_INT);
if (!in_array($days, [7, 30, 90], true)) fail_report(400, 'Ungültiger Zeitraum.');
$configPath = __DIR__ . '/smk-shopify-private/config.php';
if (!$configPath || !is_file($configPath)) fail_report(503, 'Shopify ist noch nicht eingerichtet.');
$config = require $configPath;
if (!is_array($config) || empty($config['client_id']) || empty($config['client_secret'])) fail_report(503, 'Shopify ist noch nicht eingerichtet.');
function shopify_post($url, $body, $headers) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => $headers, CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 25, CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS]);
    $result = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($result === false || $status !== 200) fail_report(502, 'Shopify ist derzeit nicht erreichbar.');
    $json = json_decode($result, true);
    if (!is_array($json)) fail_report(502, 'Die Shopify-Antwort konnte nicht gelesen werden.');
    return $json;
}
$shop = 'dieballerei.myshopify.com';
$token = shopify_post('https://' . $shop . '/admin/oauth/access_token', http_build_query(['grant_type'=>'client_credentials', 'client_id'=>$config['client_id'], 'client_secret'=>$config['client_secret']]), ['Content-Type: application/x-www-form-urlencoded']);
if (empty($token['access_token'])) fail_report(502, 'Shopify-Zugang nicht verfügbar.');
$end = new DateTimeImmutable('today', new DateTimeZone('Europe/Berlin'));
$start = $end->modify('-' . ($days - 1) . ' days');
$shopifyql = 'FROM sales SHOW total_sales, net_sales, orders SINCE ' . $start->format('Y-m-d') . ' UNTIL ' . $end->format('Y-m-d');
$query = 'query Report($query: String!) { shopifyqlQuery(query: $query) { parseErrors tableData { rows } } }';
$response = shopify_post('https://' . $shop . '/admin/api/2026-10/graphql.json', json_encode(['query'=>$query, 'variables'=>['query'=>$shopifyql]]), ['Content-Type: application/json', 'X-Shopify-Access-Token: ' . $token['access_token']]);
$report = $response['data']['shopifyqlQuery'] ?? null;
if (!empty($response['errors']) || !is_array($report) || !empty($report['parseErrors']) || !isset($report['tableData']['rows'])) fail_report(502, 'Shopify-Bericht ist nicht verfügbar; App-Berechtigung prüfen.');
$rows = $report['tableData']['rows'];
if (!is_array($rows) || count($rows) > 1) fail_report(502, 'Unerwartetes Format des Shopify-Berichts.');
$row = $rows[0] ?? ['total_sales'=>0, 'net_sales'=>0, 'orders'=>0];
foreach (['total_sales','net_sales','orders'] as $field) if (!isset($row[$field]) || !is_numeric($row[$field])) fail_report(502, 'Unvollständiger Shopify-Bericht.');
echo json_encode(['shop'=>'DieBallerei','currency'=>'EUR','start'=>$start->format('Y-m-d'),'end'=>$end->format('Y-m-d'),'total_sales'=>(float)$row['total_sales'],'net_sales'=>(float)$row['net_sales'],'orders'=>(int)$row['orders'],'updated_at'=>gmdate('c')], JSON_UNESCAPED_UNICODE);
