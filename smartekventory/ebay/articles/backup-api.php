<?php
declare(strict_types=1);
require __DIR__.'/bootstrap.php';
require __DIR__.'/backups.php';
header('Content-Type: application/json; charset=utf-8');
try {
    $directory=store_directory();
    $db=open_store($directory,$_SERVER['DOCUMENT_ROOT']);
    if ($_SERVER['REQUEST_METHOD']==='GET') {
        $result=['backups'=>list_backups($directory)];
    } else {
        $input=json_decode(file_get_contents('php://input',false,null,0,10000),true,512,JSON_THROW_ON_ERROR);
        if(!is_array($input))throw new InputError('Ungültige Anfrage.');
        check_write($csrf,$input);
        $action=$input['action']??'';
        if($action==='create')$result=create_backup($db,$directory);
        elseif($action==='restore-copy')$result=restore_backup_copy($directory,text_value($input,'id',80,true),text_value($input,'request_id',80,true));
        else throw new InputError('Unbekannte Sicherungsaktion.');
    }
    echo json_encode($result,JSON_THROW_ON_ERROR);
} catch(InputError|ConflictError|JsonException $error){http_response_code(422);echo json_encode(['error'=>$error->getMessage()]);
} catch(Throwable $error){http_response_code(503);echo json_encode(['error'=>'Sicherung nicht abgeschlossen. Originaldaten bleiben erhalten. Speicherplatz, Datenordner und Serverprotokoll prüfen.']);}
