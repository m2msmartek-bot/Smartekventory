<?php
declare(strict_types=1);
require __DIR__.'/bootstrap.php';
require __DIR__.'/media.php';
check_write($csrf, $_POST);
// Same document for the embedded preview and the optional standalone view.
// Untrusted template HTML never shares the authenticated application's origin.
header("Content-Security-Policy: sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data: https:; font-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'self'");
header('Content-Type: text/html; charset=utf-8');
try {
    $input = json_decode(text_value($_POST, 'record', 2200000, true), true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($input)) { throw new InputError('Ungültige Vorschau.'); }
    $record = validate_record($input);
    if ($record['kind'] === 'template') { echo render_preview(['title'=>'TESTARTIKEL · Vorschau','sku'=>'TEST-001','price_cents'=>1290,'description'=>'<p>Fiktiver Beschreibungstext.</p>'], $record['html']); }
    else {
        $articleId=integer_value($input['id']??0);
        if($articleId){
            $db=open_store(store_directory(),$_SERVER['DOCUMENT_ROOT']);
            if(get_record($db,$articleId)['kind']!=='article')throw new InputError('Artikel fehlt.');
            $record['images_html']=media_gallery($db,$articleId);
        }
        $template = '<!doctype html><html lang="de"><meta charset="utf-8"><style>body{font:16px/1.6 Arial,sans-serif;margin:32px;color:#172b38}header{background:#064858;color:white;padding:24px}main{padding:24px;border:1px solid #ddd}.price{font-size:26px}</style><header><h1>{{title}}</h1></header><main>{{description}}<p class="price">{{price}}</p><small>{{sku}}</small></main></html>';
        $template=str_replace('<main>{{description}}','<main>{{images}}{{description}}',$template);
        if ($record['template_id']) {
            $db = open_store(store_directory(), $_SERVER['DOCUMENT_ROOT']);
            $selected = get_record($db, $record['template_id']);
            if ($selected['kind'] !== 'template') { throw new InputError('Ungültige Vorlage.'); }
            $template = $selected['html'];
        }
        echo render_preview($record, $template);
    }
} catch (Throwable $error) { http_response_code(422); echo 'Vorschau nicht möglich. Eingaben und Vorlagenzuordnung prüfen.'; }
