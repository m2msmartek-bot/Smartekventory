<?php
declare(strict_types=1);
require __DIR__.'/bootstrap.php';
header('Content-Type: application/json; charset=utf-8');
try {
    $directory = store_directory();
    $db = open_store($directory, $_SERVER['DOCUMENT_ROOT']);
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $result = isset($_GET['id']) ? get_record($db, integer_value($_GET['id'])) : list_records($db, $_GET);
    } elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $raw = file_get_contents('php://input', false, null, 0, 2200001);
        if (strlen($raw) > 2200000) { throw new InputError('Anfrage ist zu groß.'); }
        $input = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($input)) { throw new InputError('Ungültige Anfrage.'); }
        check_write($csrf, $input);
        $result = save_record($db, $input, $directory);
    } else { http_response_code(405); header('Allow: GET, POST'); exit; }
    echo json_encode($result, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
} catch (ConflictError $error) { http_response_code(409); echo json_encode(['error'=>$error->getMessage()]);
} catch (InputError | JsonException $error) { http_response_code(422); echo json_encode(['error'=>$error->getMessage()]);
} catch (PDOException $error) {
    http_response_code(409);
    echo json_encode(['error'=>'Speichern oder Laden nicht möglich. SKU auf Dubletten prüfen und erneut laden.']);
} catch (Throwable $error) { http_response_code(503); echo json_encode(['error'=>'Artikelverwaltung noch nicht betriebsbereit. Privaten Datenordner und PHP-SQLite prüfen.']); }
