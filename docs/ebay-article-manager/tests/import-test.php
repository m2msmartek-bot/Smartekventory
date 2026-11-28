<?php
declare(strict_types=1);
require '/app/ebay/articles/core.php';require '/app/ebay/articles/backups.php';require '/app/ebay/articles/csv-import.php';
function ok(bool $value,string $name):void{if(!$value)throw new RuntimeException($name);echo "OK $name\n";}
function rejects(callable $fn,string $name):void{try{$fn();}catch(Throwable $e){echo "OK $name\n";return;}throw new RuntimeException($name);}
mkdir('/tmp/import-data');mkdir('/tmp/import-web');$db=open_store('/tmp/import-data','/tmp/import-web');
$csv="\xEF\xBB\xBFSKU;Titel;Preis;Menge;Text\nA;Test A;12,90;2;\"<p>Text; mit Trennzeichen\nund Zeile</p>\"\nB;Test B;0;0;Text";
$mapping=['sku'=>'SKU','title'=>'Titel','price'=>'Preis','quantity'=>'Menge','description'=>'Text'];
$records=csv_records(csv_table($csv,';'),$mapping);ok(count($records)===2&&$records[0]['price_cents']===1290,'quoted multiline and decimal CSV');
$preview=csv_preview($db,$records,'session',1000);ok($preview['count']===2&&list_records($db,[])['total']===0,'preview does not write');
rejects(fn()=>csv_commit($db,$records,'/tmp/import-data','other-session',$preview['expires'],$preview['proof'],1001),'preview bound to session');
$changed=$records;$changed[0]['title']='Changed';rejects(fn()=>csv_commit($db,$changed,'/tmp/import-data','session',$preview['expires'],$preview['proof'],1001),'preview bound to input');
rejects(fn()=>csv_commit($db,$records,'/tmp/import-data','session',$preview['expires'],$preview['proof'],3000),'expired preview denied');
$result=csv_commit($db,$records,'/tmp/import-data','session',$preview['expires'],$preview['proof'],1001);
ok($result['imported']===2&&list_records($db,[])['total']===2,'batch committed');
ok(checked_backup('/tmp/import-data',$result['backup'])['info']['counts']['articles']===0,'preimport backup');
ok(csv_commit($db,$records,'/tmp/import-data','session',$preview['expires'],$preview['proof'],9999)===$result,'completed import replay after expiry');
rejects(fn()=>csv_preview($db,$records,'session',1000),'existing SKUs denied');
rejects(fn()=>csv_records(csv_table("SKU;Titel;Preis;Menge\nA;X;1;1\nA;Y;1;1",';'),array_diff_key($mapping,['description'=>true])),'duplicate CSV SKUs denied');
rejects(fn()=>csv_table("A;A\n1;2",';'),'duplicate header denied');
rejects(fn()=>csv_table("A;B\n1",';'),'wrong column count denied');
rejects(fn()=>csv_table("A;B\n1;\"Text",';'),'unclosed quoted field denied');
rejects(fn()=>csv_table("A\n".str_repeat("x\n",501),';'),'row limit');
$fresh=$records;foreach($fresh as &$record)$record['sku']='NEW-'.$record['sku'];unset($record);
$preview2=csv_preview($db,$fresh,'session',1000);
$db->exec("CREATE TRIGGER injected_failure BEFORE INSERT ON records WHEN NEW.sku='NEW-B' BEGIN SELECT RAISE(ABORT,'synthetic failure'); END");
rejects(fn()=>csv_commit($db,$fresh,'/tmp/import-data','session',$preview2['expires'],$preview2['proof'],1001),'midbatch failure');
ok(list_records($db,[])['total']===2,'entire batch rolled back');
$db->exec('DROP TRIGGER injected_failure');
ok(csv_commit($db,$fresh,'/tmp/import-data','session',$preview2['expires'],$preview2['proof'],1001)['imported']===2,'retry succeeds after rollback');
