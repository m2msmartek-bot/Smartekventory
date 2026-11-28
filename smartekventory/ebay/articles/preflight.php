<?php
declare(strict_types=1);
require __DIR__.'/bootstrap.php';
header('Content-Type: application/json; charset=utf-8');
$directory = getenv('SMARTEKVENTORY_ARTICLES_DIR');
$real = $directory ? realpath($directory) : false;
$public = realpath($_SERVER['DOCUMENT_ROOT']);
$private = $real !== false && $public !== false && $real !== $public && !str_starts_with($real,$public.DIRECTORY_SEPARATOR);
echo json_encode(['php_supported'=>PHP_VERSION_ID>=80200,'pdo_sqlite'=>extension_loaded('pdo_sqlite'),
    'private_directory_configured'=>$private,'private_directory_writable'=>$private && is_writable($real),
    'status'=>'Prerequisite checks only; no production acceptance or database changes performed.'],JSON_THROW_ON_ERROR);
