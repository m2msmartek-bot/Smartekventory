"""Headless checks against the disposable localhost PHP container only."""
import json
import struct
import zlib
from pathlib import Path
from uuid import uuid4
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:18775'
OUT = Path(__file__).resolve().parents[1] / 'test-results'
OUT.mkdir(exist_ok=True)
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    context = browser.new_context(viewport={'width':1366,'height':768})
    errors = []
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    assert context.request.post(BASE+'/test-login.php').ok
    page.goto(BASE+'/ebay/articles/index.php')
    page.get_by_text('Keine Einträge vorhanden.', exact=False).wait_for()
    csrf = page.locator('meta[name=csrf]').get_attribute('content')
    template = {'kind':'template','title':'TEST · Smartek Shop', 'html':'<!doctype html><html lang="de"><meta charset="utf-8"><style>body{font:16px/1.6 Arial;margin:0;color:#17313e}header{background:#064858;color:white;padding:30px}main{padding:28px}.price{background:#f1cb37;padding:16px;font-size:26px}</style><header>M&amp;M SMARTEK · TESTVORLAGE</header><main><h1>{{title}}</h1>{{description}}<p class="price">{{price}}</p><small>{{sku}}</small></main></html>'}
    response = context.request.post(BASE+'/ebay/articles/api.php',data={**template,'csrf':csrf,'request_id':str(uuid4())})
    assert response.ok, response.text()
    template_id = response.json()['id']
    template['html']=template['html'].replace('{{description}}','{{images}}{{description}}')
    response=context.request.post(BASE+'/ebay/articles/api.php',data={**template,'id':template_id,'revision':1,'csrf':csrf,'request_id':str(uuid4())})
    assert response.ok,response.text()
    article = {'kind':'article','title':'TESTARTIKEL · Anschlussset','sku':'SMARTEK-TEST-001','price':'12,90','quantity':12,'status':'Entwurf','folder':'Testartikel','template_id':template_id,'description':'<h2>Zum Testen der Bearbeitung</h2><p>Fiktives Produkt. Nicht veröffentlichen.</p>','variants':[{'sku':'SMARTEK-TEST-001-A','name':'Ausführung Blau','price':'12,90','quantity':5}]}
    response = context.request.post(BASE+'/ebay/articles/api.php',data={**article,'csrf':csrf,'request_id':str(uuid4())})
    assert response.ok, response.text()
    page.reload()
    page.get_by_role('button',name='Bearbeiten',exact=True).click()
    page.frame_locator('iframe[name="article-preview"]').get_by_text('Fiktives Produkt.',exact=False).wait_for()
    page.locator('input[name="title"]').fill('TESTARTIKEL · Anschlussset bearbeitet')
    page.get_by_role('button',name='Speichern',exact=True).click()
    page.get_by_text('Gespeichert · Revision 2',exact=True).wait_for()
    def chunk(kind,data):
        return struct.pack('!I',len(data))+kind+data+struct.pack('!I',zlib.crc32(kind+data)&0xffffffff)
    width,height=320,180
    scanlines=b''.join(b'\x00'+bytes([15+y//3,100,130])*width for y in range(height))
    png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',width,height,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(scanlines))+chunk(b'IEND',b'')
    page.locator('#article-media input[type=file]').set_input_files({'name':'synthetisches-testbild.png','mimeType':'image/png','buffer':png})
    page.get_by_role('button',name='Bild hochladen',exact=True).click()
    page.get_by_text('Bild gespeichert. Vorschau aktualisieren.',exact=True).wait_for()
    page.locator('#article-media .media-card').wait_for()
    image_url=page.locator('#article-media img').get_attribute('src')
    anonymous=playwright.request.new_context()
    assert anonymous.get(BASE+'/ebay/articles/'+image_url).status==401
    anonymous.dispose()
    page.get_by_role('button',name='Ausblenden',exact=True).click()
    page.get_by_role('button',name='Wieder anzeigen',exact=True).wait_for()
    page.get_by_role('button',name='Wieder anzeigen',exact=True).click()
    page.get_by_role('button',name='Ausblenden',exact=True).wait_for()
    page.get_by_role('button',name='Aktualisieren',exact=True).click()
    frame = page.frame_locator('iframe[name="article-preview"]')
    frame.get_by_role('heading',name='TESTARTIKEL · Anschlussset bearbeitet').wait_for()
    assert frame.locator('img').evaluate('(image)=>image.complete && image.naturalWidth===320')
    embedded = frame.locator('html').inner_html()
    with page.expect_popup() as popup_info:
        page.get_by_role('button',name='Browseransicht',exact=True).click()
    popup = popup_info.value
    popup.wait_for_load_state()
    assert popup.locator('html').inner_html() == embedded
    popup.close()
    page.locator('iframe[name="article-preview"]').scroll_into_view_if_needed()
    page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
    page.screenshot(path=str(OUT/'image-preview-visible.png'))
    for width,height in [(1000,650),(1366,768),(1920,1080)]:
        page.set_viewport_size({'width':width,'height':height})
        for mode in ['light','dark']:
            page.emulate_media(color_scheme=mode)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width,mode)
            page.screenshot(path=str(OUT/f'editor-{width}-{mode}.png'),full_page=True)
    page.get_by_role('button',name='Zur Übersicht',exact=True).click()
    page.get_by_text('TESTARTIKEL · Anschlussset bearbeitet',exact=True).wait_for()
    page.get_by_role('button',name='Sicherungen',exact=True).click()
    page.get_by_text('Noch keine Sicherungen vorhanden.',exact=True).wait_for()
    page.get_by_role('button',name='Sicherung erstellen',exact=True).click()
    page.get_by_text('Sicherung geprüft: 1 Artikel, 1 Vorlagen.',exact=True).wait_for()
    page.once('dialog',lambda dialog:dialog.accept())
    page.get_by_role('button',name='Als separate Kopie wiederherstellen',exact=True).click()
    page.get_by_text('Kopie geprüft: 1 Artikel. Nicht aktiviert.',exact=False).wait_for()
    page.screenshot(path=str(OUT/'backups.png'),full_page=True)
    page.get_by_role('button',name='Sicherungen',exact=True).click()
    page.set_viewport_size({'width':1366,'height':768});page.emulate_media(color_scheme='light')
    page.screenshot(path=str(OUT/'article-list.png'),full_page=True)
    page.get_by_role('button',name='HTML-Vorlagen',exact=True).click()
    page.get_by_role('button',name='Bearbeiten',exact=True).click()
    page.frame_locator('iframe[name="article-preview"]').get_by_text('Fiktiver Beschreibungstext.',exact=True).wait_for()
    page.screenshot(path=str(OUT/'template-editor.png'),full_page=True)
    page.get_by_role('button',name='Zur Übersicht',exact=True).click()
    page.get_by_role('button',name='Artikel',exact=True).click()
    page.get_by_role('button',name='CSV-Import',exact=True).click()
    page.locator('#csv-import input[type=file]').set_input_files({'name':'synthetic.csv','mimeType':'text/csv','buffer':b'SKU;Titel;Preis;Bestand\nCSV-UI-001;Fiktiver Importartikel;9,90;3'})
    page.get_by_role('button',name='Spalten lesen',exact=True).click()
    page.get_by_text('1 Artikelzeilen erkannt.',exact=False).wait_for()
    page.get_by_role('button',name='Import prüfen',exact=True).click()
    page.get_by_text('1 neue Artikel geprüft.',exact=False).wait_for()
    page.screenshot(path=str(OUT/'csv-preview.png'),full_page=True)
    lost = {'done':False}
    def lose_first_reply(route):
        if route.request.post_data_json.get('action') == 'commit' and not lost['done']:
            response = route.fetch()
            assert response.ok, response.text()
            lost['done'] = True
            route.abort()
        else:
            route.continue_()
    page.route('**/import-api.php',lose_first_reply)
    page.once('dialog',lambda dialog:dialog.accept())
    page.get_by_role('button',name='Geprüfte Artikel übernehmen',exact=True).click()
    page.get_by_text('Übernahme unverändert wiederholen.',exact=False).wait_for()
    page.once('dialog',lambda dialog:dialog.accept())
    page.reload()
    page.get_by_text('Ein Importausgang ist noch offen.',exact=False).wait_for()
    page.get_by_role('button',name='Geprüfte Artikel übernehmen',exact=True).click()
    page.get_by_text('1 Artikel übernommen.',exact=False).wait_for()
    assert context.request.get(BASE+'/ebay/articles/api.php?kind=article').json()['total'] == 2
    page.screenshot(path=str(OUT/'csv-complete.png'),full_page=True)
    assert not errors, errors
    (OUT/'browser-result.json').write_text(json.dumps({'passed':True,'data':'synthetic only','preview_identical':True,'image_upload_hide_show_and_protected_access':True,'backup_restore_copy':True,'csv_import_lost_response_reload_retry':True,'viewports':[1000,1366,1920],'color_modes':['light','dark'],'page_errors':errors},indent=2),encoding='utf-8')
    browser.close()
print('PASS: edit/save/reload, variant display, templates, identical browser preview, six layout checks')
