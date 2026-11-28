<?php
declare(strict_types=1);
$base='http://127.0.0.1:18774';
function request(string $path,string $method='GET',string $body='',string $cookie='',string $type='application/json'):array {
    global $base;
    $context=stream_context_create(['http'=>['method'=>$method,'ignore_errors'=>true,'header'=>"Content-Type: $type\r\nCookie: $cookie\r\n",'content'=>$body]]);
    $result=file_get_contents($base.$path,false,$context);
    return [$result,$http_response_header];
}
function check(bool $ok,string $name):void{if(!$ok)throw new RuntimeException($name);echo "OK $name\n";}
[$body,$headers]=request('/ebay/articles/api.php');check(str_contains($headers[0],'401'),'anonymous API denied');
[$body,$headers]=request('/ebay/articles/index.php');check(str_contains($headers[0],'401'),'anonymous page denied');
[$body,$headers]=request('/test-login.php','POST');
$cookie='';foreach($headers as $header)if(str_starts_with(strtolower($header),'set-cookie:'))$cookie=explode(';',substr($header,12))[0];
check($cookie!=='','fixture session');
[$body,$headers]=request('/ebay/articles/index.php','GET','',$cookie);
preg_match('/name="csrf" content="([a-f0-9]+)"/',$body,$match);$csrf=$match[1]??'';check(strlen($csrf)===64,'session CSRF');
$record=['kind'=>'article','sku'=>'HTTP-TEST','title'=>'<img src=x onerror=alert(1)>','price'=>'3,90','quantity'=>2,'status'=>'Entwurf','description'=>'<p>Test</p><script>parent.document.body.remove()</script>','request_id'=>'http-test-request-0001'];
[$body,$headers]=request('/ebay/articles/api.php','POST',json_encode($record),$cookie);check(str_contains($headers[0],'403'),'missing CSRF denied');
$record['csrf']=$csrf;
[$body,$headers]=request('/ebay/articles/api.php','POST',json_encode($record),$cookie);check(str_contains($headers[0],'200') && json_decode($body,true)['revision']===1,'authenticated write');
[$repeat]=request('/ebay/articles/api.php','POST',json_encode($record),$cookie);check($repeat===$body,'HTTP replay stable');
[$body,$headers]=request('/ebay/articles/api.php?kind=article','GET','',$cookie);check(json_decode($body,true)['total']===1,'one stored record');
$encoded=http_build_query(['csrf'=>$csrf,'record'=>json_encode($record)]);
[$embedded,$headers]=request('/ebay/articles/preview.php','POST',$encoded,$cookie,'application/x-www-form-urlencoded');
[$browser]=request('/ebay/articles/preview.php','POST',$encoded,$cookie,'application/x-www-form-urlencoded');
check($embedded===$browser,'embedded and browser preview identical');
check(str_contains(implode('\n',$headers),"sandbox; default-src 'none'") && !str_contains(implode('\n',$headers),'allow-scripts'),'preview sandbox without scripts');
check(str_contains($embedded,'&lt;img'),'title is escaped');
[$body,$headers]=request('/ebay/articles/preview.php','POST',$encoded,'','application/x-www-form-urlencoded');check(str_contains($headers[0],'401'),'anonymous preview denied');
$record['csrf']='wrong';[$body,$headers]=request('/ebay/articles/api.php','POST',json_encode($record),$cookie);check(str_contains($headers[0],'403'),'wrong CSRF denied');
[$body,$headers]=request('/ebay/articles/api.php','DELETE','',$cookie);check(str_contains($headers[0],'405'),'delete unsupported');
[$body,$headers]=request('/ebay/articles/backup-api.php');check(str_contains($headers[0],'401'),'anonymous backups denied');
[$body,$headers]=request('/ebay/articles/backup-api.php','POST',json_encode(['action'=>'create']),$cookie);check(str_contains($headers[0],'403'),'backup CSRF required');
[$body,$headers]=request('/ebay/articles/backup-api.php','POST',json_encode(['action'=>'create','csrf'=>$csrf]),$cookie);
$backup=json_decode($body,true);check(str_contains($headers[0],'200')&&$backup['counts']['articles']===1,'backup API snapshot');
[$body,$headers]=request('/ebay/articles/backup-api.php','POST',json_encode(['action'=>'restore-copy','csrf'=>$csrf,'id'=>$backup['id'],'request_id'=>'http-restore-request-0001']),$cookie);
check(str_contains($headers[0],'200')&&json_decode($body,true)['active']===false,'restore API separate copy');
[$body,$headers]=request('/ebay/articles/import-api.php');check(str_contains($headers[0],'401'),'anonymous import denied');
$import=['action'=>'preview','csv'=>"SKU;Titel;Preis;Bestand\nIMPORT-HTTP;Fiktiv;2,99;4",'delimiter'=>';','mapping'=>['sku'=>'SKU','title'=>'Titel','price'=>'Preis','quantity'=>'Bestand']];
[$body,$headers]=request('/ebay/articles/import-api.php','POST',json_encode($import),$cookie);check(str_contains($headers[0],'403'),'import CSRF required');
$import['csrf']=$csrf;[$body,$headers]=request('/ebay/articles/import-api.php','POST',json_encode($import),$cookie);$proof=json_decode($body,true);check(str_contains($headers[0],'200')&&$proof['count']===1,'HTTP import preview');
$import['action']='commit';$import['proof']=$proof['proof'];$import['expires']=$proof['expires'];
[$body,$headers]=request('/ebay/articles/import-api.php','POST',json_encode($import),$cookie);check(str_contains($headers[0],'200')&&json_decode($body,true)['imported']===1,'HTTP import commit');
[$repeat]=request('/ebay/articles/import-api.php','POST',json_encode($import),$cookie);check($repeat===$body,'HTTP import retry');
