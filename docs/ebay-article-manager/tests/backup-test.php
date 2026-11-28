<?php
declare(strict_types=1);
require '/app/ebay/articles/core.php';require '/app/ebay/articles/backups.php';
function verify(bool $ok,string $name):void{if(!$ok)throw new RuntimeException($name);echo "OK $name\n";}
function rejects(callable $call,string $name):void{try{$call();}catch(Throwable $e){echo "OK $name\n";return;}throw new RuntimeException($name);}
mkdir('/tmp/backup-private');mkdir('/tmp/backup-public');
$dir='/tmp/backup-private';$db=open_store($dir,'/tmp/backup-public');
$article=['kind'=>'article','sku'=>'BACKUP-TEST','title'=>'Fiktiver Artikel','price'=>'3,90','quantity'=>2,'status'=>'Entwurf','description'=>'<p>Vorher</p>','request_id'=>'backup-test-create-0001'];
save_record($db,$article,$dir);
$db->exec('PRAGMA wal_autocheckpoint=0');
$backup=create_backup($db,$dir);
verify($backup['counts']['articles']===1,'backup includes WAL');
verify(checked_backup($dir,$backup['id'])['info']===$backup,'hash and integrity verified');
verify(count(list_backups($dir))===1,'backup list');
$article['id']=1;$article['revision']=1;$article['description']='<p>Nachher</p>';$article['request_id']='backup-test-update-0001';save_record($db,$article,$dir);
$copy=restore_backup_copy($dir,$backup['id'],'restore-test-request-0001');
verify($copy['active']===false,'restore never activates');
verify(get_record($db,1)['description']==='<p>Nachher</p>','active database unchanged');
verify(restore_backup_copy($dir,$backup['id'],'restore-test-request-0001')===$copy,'restore retry stable before opening copy');
$restored=open_store($dir.'/'.$copy['id'],'/tmp/backup-public');
verify(get_record($restored,1)['description']==='<p>Vorher</p>','restored previous data');
$restored=null;
rejects(fn()=>restore_backup_copy($dir,$backup['id'],'restore-test-request-0001'),'changed copy is not overwritten on retry');
$second=create_backup($db,$dir);
rejects(fn()=>restore_backup_copy($dir,$second['id'],'restore-test-request-0001'),'request cannot target another backup');
rejects(fn()=>checked_backup($dir,'../../escape'),'path traversal denied');
$file=checked_backup($dir,$backup['id'])['path'];file_put_contents($file,'broken');
rejects(fn()=>restore_backup_copy($dir,$backup['id'],'restore-test-request-0002'),'corruption denied before restore');
verify(get_record($db,1)['description']==='<p>Nachher</p>','active data preserved after error');
