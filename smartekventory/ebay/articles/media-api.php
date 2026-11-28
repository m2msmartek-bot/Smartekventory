<?php
declare(strict_types=1);
require __DIR__.'/bootstrap.php';require __DIR__.'/media.php';
header('Content-Type: application/json; charset=utf-8');
try{
    $db=open_store(store_directory(),$_SERVER['DOCUMENT_ROOT']);
    if($_SERVER['REQUEST_METHOD']==='GET'){
        if(isset($_GET['image'])){
            $id=integer_value($_GET['image']);$query=$db->prepare('SELECT mime,content FROM media WHERE id=?');$query->execute([$id]);$image=$query->fetch();
            if(!$image){http_response_code(404);exit;}
            header('Content-Type: '.$image['mime']);header("Content-Security-Policy: sandbox; default-src 'none'");
            header('Content-Disposition: inline; filename="article-image"');echo $image['content'];exit;
        }
        $result=['images'=>list_media($db,integer_value($_GET['article_id']??0))];
    }elseif($_SERVER['REQUEST_METHOD']==='POST'){
        check_write($csrf,$_POST);$article=integer_value($_POST['article_id']??0);
        if(($_POST['action']??'')==='upload'){
            $file=$_FILES['image']??[];
            if(($file['error']??-1)!==UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name']))throw new InputError('Upload fehlgeschlagen. PHP-Uploadlimit und Dateigröße prüfen.');
            if($file['size']>3000000)throw new InputError('Bild ist größer als 3 MB.');
            $result=upload_media($db,$article,$file['name'],file_get_contents($file['tmp_name']),text_value($_POST,'request_id',80,true));
        }elseif(($_POST['action']??'')==='visibility'){
            $active=integer_value($_POST['active']??2,1);
            $result=set_media_active($db,$article,integer_value($_POST['id']??0),integer_value($_POST['revision']??0),(bool)$active);
        }else throw new InputError('Unbekannte Bildaktion.');
    }else{http_response_code(405);exit;}
    echo json_encode($result,JSON_THROW_ON_ERROR);
}catch(ConflictError $error){http_response_code(409);echo json_encode(['error'=>$error->getMessage()]);
}catch(InputError $error){http_response_code(422);echo json_encode(['error'=>$error->getMessage()]);
}catch(Throwable $error){http_response_code(503);echo json_encode(['error'=>'Bildaktion nicht bestätigt. Liste neu laden oder Upload unverändert wiederholen.']);}
