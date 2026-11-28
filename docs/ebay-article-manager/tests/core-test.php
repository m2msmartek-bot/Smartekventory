<?php
declare(strict_types=1);
require '/app/ebay/articles/core.php';
function verify(bool $condition,string $name):void {if(!$condition)throw new RuntimeException($name);echo "OK $name\n";}
function rejects(callable $call,string $class,string $name):void {try{$call();}catch(Throwable $error){verify($error instanceof $class,$name);return;}throw new RuntimeException('Not rejected: '.$name);}
mkdir('/tmp/article-private');mkdir('/tmp/article-public');
$db=open_store('/tmp/article-private','/tmp/article-public');
$record=['kind'=>'article','sku'=>'TEST-001','title'=>'Fiktiver Artikel','price'=>'12,90','quantity'=>2,'status'=>'Entwurf','description'=>'<p>Beschreibung</p>','folder'=>'Test','variants'=>[['sku'=>'TEST-001-A','name'=>'Blau','price'=>'13.90','quantity'=>3]],'request_id'=>'test-request-000001'];
$first=save_record($db,$record,'/tmp/article-private');
verify($first===['id'=>1,'revision'=>1],'create');
verify(save_record($db,$record,'/tmp/article-private')===$first,'idempotent create');
verify(get_record($db,1)['price_cents']===1290,'exact cents');
verify(get_record($db,1)['variants'][0]['price_cents']===1390,'variants');
$list=list_records($db,['q'=>'TEST-001','folder'=>'Test']);
verify($list['total']===1 && !isset($list['rows'][0]['payload']) && !isset($list['rows'][0]['description']),'lightweight search');
$changed=$record;$changed['title']='Andere Eingabe';
rejects(fn()=>save_record($db,$changed,'/tmp/article-private'),ConflictError::class,'different replay rejected');
$changed += ['id'=>1,'revision'=>1];$changed['request_id']='test-request-000002';
verify(save_record($db,$changed,'/tmp/article-private')['revision']===2,'update');
$changed['request_id']='test-request-000003';
rejects(fn()=>save_record($db,$changed,'/tmp/article-private'),ConflictError::class,'stale write rejected');
verify($db->query('SELECT count(*) FROM history')->fetchColumn()===1,'history atomic');
$duplicate=$record;$duplicate['request_id']='test-request-000004';
rejects(fn()=>save_record($db,$duplicate,'/tmp/article-private'),PDOException::class,'duplicate SKU rejected');
verify(list_records($db,[])['total']===1,'duplicate rolled back');
rejects(fn()=>price_cents('1e5'),InputError::class,'scientific price rejected');
rejects(fn()=>price_cents('-1'),InputError::class,'negative price rejected');
rejects(fn()=>open_store('/tmp/article-public','/tmp/article-public'),RuntimeException::class,'public database rejected');
$template=['kind'=>'template','title'=>'Testvorlage','html'=>'<h1>{{title}}</h1>{{description}} {{price}}','request_id'=>'test-request-000005'];
$saved=save_record($db,$template,'/tmp/article-private');
verify($saved['id']===2,'template stored');
verify(str_contains(render_preview(['title'=>'<script>','price_cents'=>1290,'description'=>'<b>Test</b>'],$template['html']),'&lt;script&gt;'),'title escaped');
verify(list_records($db,['q'=>"' OR 1=1 --"])['total']===0,'search parameterized');
verify((int)$db->query('PRAGMA user_version')->fetchColumn()===2,'schema version');
open_store('/tmp/article-private','/tmp/article-public');
verify(list_records($db,['kind'=>'template'])['total']===1,'reopen preserves data');
