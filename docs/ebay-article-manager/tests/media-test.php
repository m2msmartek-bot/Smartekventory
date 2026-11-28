<?php
declare(strict_types=1);
require '/app/ebay/articles/core.php';require '/app/ebay/articles/backups.php';require '/app/ebay/articles/media.php';
function ok(bool $condition,string $name):void{if(!$condition)throw new RuntimeException($name);echo "OK $name\n";}
function rejects(callable $fn,string $name):void{try{$fn();}catch(Throwable $error){echo "OK $name\n";return;}throw new RuntimeException($name);}
mkdir('/tmp/media-data');mkdir('/tmp/media-public');$db=open_store('/tmp/media-data','/tmp/media-public');
$article=['kind'=>'article','sku'=>'MEDIA-TEST','title'=>'Fiktiver Bildartikel','price'=>'1','quantity'=>1,'status'=>'Entwurf','request_id'=>'media-test-article-0001'];save_record($db,$article,'/tmp/media-data');
$png=base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1sAAAAASUVORK5CYII=');
$info=check_image($png);ok($info['mime']==='image/png'&&$info['width']===1,'PNG header and dimensions');
rejects(fn()=>check_image('<svg><script>alert(1)</script></svg>'),'SVG denied');
rejects(fn()=>check_image($png.'<?php echo 1;'),'appended data denied');
rejects(fn()=>check_image(substr($png,0,40)),'truncated file denied');
$upload=upload_media($db,1,'Test.png',$png,'media-upload-request-0001');
ok($upload['id']===1,'image stored');
ok(upload_media($db,1,'Test.png',$png,'media-upload-request-0001')===$upload,'upload retry stable');
rejects(fn()=>upload_media($db,1,'Other.png',$png,'media-upload-request-0001'),'upload request conflict');
$list=list_media($db,1);ok(count($list)===1&&!isset($list[0]['content']),'image list excludes BLOB');
ok(str_contains(media_gallery($db,1),'data:image/png;base64,'),'preview embeds image');
set_media_active($db,1,1,1,false);ok(media_gallery($db,1)==='','hidden image excluded');
rejects(fn()=>set_media_active($db,1,1,1,true),'stale visibility rejected');
set_media_active($db,1,1,2,true);ok(count(list_media($db,1))===1,'reveal preserves file');
$backup=create_backup($db,'/tmp/media-data');ok($backup['counts']['images']===1,'backup counts image');
$copy=restore_backup_copy('/tmp/media-data',$backup['id'],'restore-media-request-0001');
$restored=open_store('/tmp/media-data/'.$copy['id'],'/tmp/media-public');
ok(media_gallery($restored,1)===media_gallery($db,1),'restored image bytes identical');
for($i=2;$i<=20;$i++)upload_media($db,1,'Test.png',$png,'media-limit-request-'.str_pad((string)$i,4,'0',STR_PAD_LEFT));
rejects(fn()=>upload_media($db,1,'Test.png',$png,'media-limit-request-0021'),'image count limit');
mkdir('/tmp/old-media-data');$old=open_store('/tmp/old-media-data','/tmp/media-public');save_record($old,$article,'/tmp/old-media-data');
$old->exec('DROP TABLE media; PRAGMA user_version=1;');$old=null;
$migrated=open_store('/tmp/old-media-data','/tmp/media-public');
ok((int)$migrated->query('PRAGMA user_version')->fetchColumn()===2 && get_record($migrated,1)['sku']==='MEDIA-TEST','v1 migration preserves articles');
$prior=list_backups('/tmp/old-media-data');ok(count($prior)===1&&$prior[0]['counts']['articles']===1,'backup before v1 migration');
open_store('/tmp/old-media-data','/tmp/media-public');ok(count(list_backups('/tmp/old-media-data'))===1,'migration not repeated');
