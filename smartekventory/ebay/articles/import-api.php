<?php
declare(strict_types=1);
require __DIR__.'/bootstrap.php';require __DIR__.'/backups.php';require __DIR__.'/csv-import.php';
header('Content-Type: application/json; charset=utf-8');
try {
    if($_SERVER['REQUEST_METHOD']!=='POST'){http_response_code(405);header('Allow: POST');exit;}
    $raw=file_get_contents('php://input',false,null,0,4200001);
    if(strlen($raw)>4200000)throw new InputError('Importanfrage zu groß.');
    $input=json_decode($raw,true,512,JSON_THROW_ON_ERROR);
    if(!is_array($input))throw new InputError('Ungültige Anfrage.');
    check_write($csrf,$input);
    $table=csv_table(text_value($input,'csv',2000000,true),text_value($input,'delimiter',1,true));
    $action=$input['action']??'';
    if($action==='columns')$result=['headers'=>$table['headers'],'count'=>count($table['rows'])];
    else {
        if(!is_array($input['mapping']??null))throw new InputError('Spaltenzuordnung fehlt.');
        $records=csv_records($table,$input['mapping']);
        $directory=store_directory();$db=open_store($directory,$_SERVER['DOCUMENT_ROOT']);
        if($action==='preview')$result=csv_preview($db,$records,$csrf,time());
        elseif($action==='commit')$result=csv_commit($db,$records,$directory,$csrf,integer_value($input['expires']??0,PHP_INT_MAX),text_value($input,'proof',64,true),time());
        else throw new InputError('Unbekannte Importaktion.');
    }
    echo json_encode($result,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
} catch(ConflictError $error){http_response_code(409);echo json_encode(['error'=>$error->getMessage()]);
} catch(InputError|JsonException $error){http_response_code(422);echo json_encode(['error'=>$error->getMessage()]);
} catch(Throwable $error){http_response_code(503);echo json_encode(['error'=>'Import nicht bestätigt. Dieselbe Anfrage erneut prüfen; bei unklarem Ausgang unverändert wiederholen.']);}
