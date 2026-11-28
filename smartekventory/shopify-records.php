<?php
require_once __DIR__ . '/auth.php';
require_auth(true);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function records_fail($status, $message) { http_response_code($status); echo json_encode(['error'=>$message], JSON_UNESCAPED_UNICODE); exit; }
$kind = $_GET['kind'] ?? '';
$after = $_GET['after'] ?? null;
if (!in_array($kind, ['orders','products'], true) || ($after !== null && (!is_string($after) || strlen($after) > 2048))) records_fail(400, 'Ungültige Anfrage.');
$configPath = __DIR__ . '/smk-shopify-private/config.php';
if (!is_file($configPath)) records_fail(503, 'Shopify ist noch nicht eingerichtet.');
$config = require $configPath;
if (!is_array($config) || empty($config['client_id']) || empty($config['client_secret'])) records_fail(503, 'Shopify ist noch nicht eingerichtet.');
function records_post($url, $body, $headers) {
  $ch = curl_init($url);
  curl_setopt_array($ch, [CURLOPT_POST=>true, CURLOPT_POSTFIELDS=>$body, CURLOPT_HTTPHEADER=>$headers, CURLOPT_RETURNTRANSFER=>true, CURLOPT_CONNECTTIMEOUT=>8, CURLOPT_TIMEOUT=>25, CURLOPT_FOLLOWLOCATION=>false, CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS]);
  $body = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  if ($body === false || $status !== 200) records_fail(502, 'Shopify ist derzeit nicht erreichbar.');
  $json = json_decode($body, true);
  if (!is_array($json)) records_fail(502, 'Die Shopify-Antwort konnte nicht gelesen werden.');
  return $json;
}
$root = 'https://dieballerei.myshopify.com';
$token = records_post($root.'/admin/oauth/access_token', http_build_query(['grant_type'=>'client_credentials','client_id'=>$config['client_id'],'client_secret'=>$config['client_secret']]), ['Content-Type: application/x-www-form-urlencoded']);
if (empty($token['access_token'])) records_fail(502, 'Shopify-Zugang nicht verfügbar.');
$queries = [
 'orders'=>'query Orders($after: String) { orders(first: 25, after: $after, sortKey: CREATED_AT, reverse: true) { nodes { name createdAt displayFinancialStatus displayFulfillmentStatus currentTotalPriceSet { shopMoney { amount currencyCode } } lineItems(first: 50) { nodes { title sku quantity } pageInfo { hasNextPage } } } pageInfo { hasNextPage endCursor } } }',
 'products'=>'query Products($after: String) { productVariants(first: 50, after: $after) { nodes { title sku price inventoryQuantity product { title status } } pageInfo { hasNextPage endCursor } } }'
];
$response = records_post($root.'/admin/api/2026-10/graphql.json', json_encode(['query'=>$queries[$kind], 'variables'=>['after'=>$after]]), ['Content-Type: application/json','X-Shopify-Access-Token: '.$token['access_token']]);
$field = $kind === 'orders' ? 'orders' : 'productVariants';
if (!empty($response['errors']) || !isset($response['data'][$field]['nodes'], $response['data'][$field]['pageInfo'])) records_fail(502, 'Shopify-Daten nicht verfügbar. Bitte App-Berechtigungen prüfen.');
echo json_encode($response['data'][$field], JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
