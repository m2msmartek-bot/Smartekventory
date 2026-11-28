<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
function reply(array $value,int $status=200): never { http_response_code($status);echo json_encode($value,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);exit; }
$https=(!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off');
$host=explode(':',$_SERVER['HTTP_HOST']??'')[0];
if(!$https&&!in_array($host,['127.0.0.1','localhost'],true))reply(['error'=>'ERP-Anbindung benötigt HTTPS.','code'=>'HTTPS_REQUIRED'],400);
// Anmeldung über die Smartekventory-Sitzung statt über Basic Auth.
require_once __DIR__.'/../../auth.php';
if(!is_authed())reply(['error'=>'Bitte in Smartekventory anmelden.','code'=>'HOST_LOGIN_REQUIRED'],401);
session_write_close();
session_name('mms_calculator_erp');
session_set_cookie_params(['lifetime'=>0,'path'=>rtrim(dirname($_SERVER['SCRIPT_NAME']),'/').'/','secure'=>$https,'httponly'=>true,'samesite'=>'Strict']);
ini_set('session.use_strict_mode','1');session_start();
if(isset($_SESSION['last'])&&time()-$_SESSION['last']>3600)$_SESSION=[];
$_SESSION['last']=time();$_SESSION['csrf']??=bin2hex(random_bytes(32));
require __DIR__.'/erp-bridge.php';
$config=require __DIR__.'/erp-config.php';
$transport=new ErpCurl($config,$_SESSION['upstreamCookies']??[]);
$bridge=new ErpBridge($config,$transport,$_SESSION['erpState']??[]);
$method=$_SERVER['REQUEST_METHOD']??'GET';
try {
    if($method==='GET'&&($_GET['action']??'status')==='status') {
        try{$result=$bridge->status();}catch(ErpError $e){$result=['connected'=>false,'label'=>$config['label'],'error'=>$e->getMessage(),'code'=>$e->errorCode];}
    } elseif($method==='POST') {
        $origin=($https?'https':'http').'://'.($_SERVER['HTTP_HOST']??'');
        if(($_SERVER['HTTP_ORIGIN']??'')!==$origin||!hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_CALCULATOR_CSRF']??''))throw new ErpError('CSRF','Anfrageherkunft nicht bestätigt. Bitte Seite neu laden.',403);
        if(strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json')throw new ErpError('CONTENT_TYPE','JSON erforderlich.',415);
        $body=file_get_contents('php://input',false,null,0,16001);
        if(strlen($body)>16000)throw new ErpError('INPUT','Anfrage zu groß.',413);
        try{$input=json_decode($body,true,20,JSON_THROW_ON_ERROR);}catch(Throwable $e){throw new ErpError('INPUT','Anfrage ist kein gültiges JSON.',400);}
        if(!is_array($input))throw new ErpError('INPUT','Anfrage fehlt.',400);
        $action=$input['action']??'';
        if($action==='login'){$transport=new ErpCurl($config,[]);$bridge=new ErpBridge($config,$transport,[]);}
        $result=match($action) {
            'login'=>$bridge->login($input), 'mfa'=>$bridge->login($input,true),
            'logout'=>$bridge->logout(), 'search'=>$bridge->search($input),
            'product'=>$bridge->product($input), 'costs'=>$bridge->costs($input), 'verifyCost'=>$bridge->verifyCost($input),
            default=>throw new ErpError('ACTION','Unbekannte Aktion.',400),
        };
        unset($input,$body);
        if($action==='logout'){$_SESSION['upstreamCookies']=[];session_regenerate_id(true);}
        elseif(($action==='login'||$action==='mfa')&&($result['connected']??false))session_regenerate_id(true);
    } else throw new ErpError('METHOD','Methode nicht erlaubt.',405);
    $_SESSION['erpState']=$bridge->state();
    if(($action??'')!=='logout')$_SESSION['upstreamCookies']=$transport->cookies();
    reply($result+['csrf'=>$_SESSION['csrf']]);
} catch(ErpError $e) {
    $_SESSION['erpState']=$bridge->state();$_SESSION['upstreamCookies']=$transport->cookies();
    if($e->errorCode==='ERP_SCOPE_CHANGED'||$e->errorCode==='ERP_LOGIN_REQUIRED')$_SESSION['upstreamCookies']=[];
    reply(['error'=>$e->getMessage(),'code'=>$e->errorCode],$e->status);
} catch(Throwable $e) { reply(['error'=>'Die ERP-Anbindung konnte nicht bestätigt werden. Bitte Hosting und ERP-Erreichbarkeit prüfen.','code'=>'BRIDGE_UNAVAILABLE'],503); }
