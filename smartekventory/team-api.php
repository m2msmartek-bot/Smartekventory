<?php
declare(strict_types=1);
require_once __DIR__.'/auth.php';
require_auth(true);
require_once __DIR__.'/team-core.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
function team_reply(int $status,array $value): void {http_response_code($status);echo json_encode($value,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);exit;}
$method=$_SERVER['REQUEST_METHOD']??'';
if(!in_array($method,['GET','POST'],true))team_reply(405,['error'=>'Methode nicht unterstützt.']);
if($method==='POST'){
 $token=$_SERVER['HTTP_X_TOKEN']??'';
 if(empty($_SESSION['up'])||!is_string($token)||!hash_equals($_SESSION['up'],$token))team_reply(403,['error'=>'Sitzungstoken ungültig. Bitte Seite neu laden.']);
 if(strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json')team_reply(415,['error'=>'JSON-Anfrage erforderlich.']);
 $raw=file_get_contents('php://input',false,null,0,16385);
 if($raw===false||strlen($raw)>16384)team_reply(413,['error'=>'Anfrage zu groß.']);
 try{$cmd=json_decode($raw,true,32,JSON_THROW_ON_ERROR);}catch(JsonException $e){team_reply(400,['error'=>'Anfrage ist kein gültiges JSON.']);}
 if(!is_array($cmd)||!isset($cmd['type']))team_reply(400,['error'=>'Anfrage ungültig.']);
}
session_write_close();
$dir=__DIR__.'/data';$path=$dir.'/team-private.php';$lockPath=$dir.'/.team.lock';
if(!is_dir($dir))team_reply(503,['error'=>'Teamdaten-Speicher fehlt. Bitte Einrichtung prüfen.']);
$lock=@fopen($lockPath,'c');if(!$lock||!flock($lock,LOCK_EX))team_reply(503,['error'=>'Teamdaten derzeit gesperrt. Bitte erneut versuchen.']);
try{
 $prefix="<?php http_response_code(404); exit; __halt_compiler();\n";
 if(is_file($path)){$bytes=file_get_contents($path);if($bytes===false||!str_starts_with($bytes,$prefix))throw new RuntimeException('Speicherformat ungültig');$state=json_decode(substr($bytes,strlen($prefix)),true,64,JSON_THROW_ON_ERROR);if(!is_array($state)||($state['version']??null)!==1||!is_array($state['messages']??null)||!is_array($state['tickets']??null)||!is_array($state['requests']??null))throw new RuntimeException('Speicherinhalt ungültig');}
 else $state=team_initial();
 $replayed=false;
 if($method==='POST'){
  $result=team_apply($state,$cmd,$raw);$state=$result['state'];$replayed=$result['replayed'];
  if(!$replayed){$data=$prefix.json_encode($state,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);$temp=$dir.'/.team-'.bin2hex(random_bytes(12)).'.php';if(file_put_contents($temp,$data,LOCK_EX)!==strlen($data)||!rename($temp,$path)){@unlink($temp);throw new RuntimeException('Speichern fehlgeschlagen');}}
 }
 $messages=array_slice($state['messages'],-200);$tickets=array_slice($state['tickets'],-500);$counts=['offen'=>0,'in_bearbeitung'=>0,'erledigt'=>0];foreach($state['tickets'] as $ticket){if(isset($counts[$ticket['status']??'']))$counts[$ticket['status']]++;}
 flock($lock,LOCK_UN);fclose($lock);team_reply(200,['messages'=>$messages,'tickets'=>$tickets,'counts'=>$counts,'totalTickets'=>count($state['tickets']),'totalMessages'=>count($state['messages']),'replayed'=>$replayed,'identity'=>'Gemeinsamer Zugang']);
}catch(TeamError $e){flock($lock,LOCK_UN);fclose($lock);team_reply($e->status,['error'=>$e->getMessage()]);}
catch(Throwable $e){flock($lock,LOCK_UN);fclose($lock);team_reply(503,['error'=>'Teamdaten konnten nicht sicher verarbeitet werden. Bitte Administrator kontaktieren.']);}
