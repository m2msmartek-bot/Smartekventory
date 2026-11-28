<?php
declare(strict_types=1);

final class ErpError extends RuntimeException {
    public int $status;
    public string $errorCode;
    public function __construct(string $code, string $message, int $status = 502) {
        parent::__construct($message); $this->errorCode=$code; $this->status=$status;
    }
}

final class ErpCurl {
    private array $config;
    private array $cookies;
    public function __construct(array $config, array $cookies = []) { $this->config=$config; $this->cookies=$cookies; }
    public function cookies(): array { return $this->cookies; }
    public function __invoke(string $path, string $method='GET', ?array $form=null, array $binding=[]): array {
        if (!extension_loaded('curl')) throw new ErpError('CURL_MISSING','PHP-cURL ist auf diesem Hosting nicht aktiviert.',503);
        if (!preg_match('~^https://[a-z0-9.-]+$~D',$this->config['origin']) || str_starts_with($path,'//') || !str_starts_with($path,'/')) throw new ErpError('CONFIG','ERP-Ziel ist ungültig.',503);
        $route=parse_url($path,PHP_URL_PATH);
        $allowed=['/login','/login/mfa','/api/session-scope','/api/article-master','/api/article-sales','/api/commerce'];
        if (!in_array($route,$allowed,true) || !in_array($method,['GET','POST'],true) || ($method==='POST'&&!in_array($route,['/login','/login/mfa'],true))) throw new ErpError('METHOD','Dieser ERP-Aufruf ist nicht freigegeben.',405);
        $handle=curl_init($this->config['origin'].$path); $body=''; $headers=[];
        $requestHeaders=['Accept: '.(str_starts_with($route,'/api/')?'application/json':'text/html'),'Cache-Control: no-store'];
        if ($binding) { $requestHeaders[]='X-ERP-Actor-Binding: v1'; $requestHeaders[]='X-ERP-Expected-Actor: '.$binding['actorId']; }
        if ($method==='POST') { $requestHeaders[]='Origin: '.$this->config['origin']; $requestHeaders[]='Content-Type: application/x-www-form-urlencoded'; }
        curl_setopt_array($handle,[CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>8,CURLOPT_TIMEOUT=>25,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,
            CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_COOKIEFILE=>'',CURLOPT_HTTPHEADER=>$requestHeaders,
            CURLOPT_USERAGENT=>'MMSmartek-Produktkalkulator/2.0',CURLOPT_REFERER=>$this->config['origin'].$route,
            CURLOPT_WRITEFUNCTION=>static function($h,string $chunk) use (&$body): int { if(strlen($body)+strlen($chunk)>4000000) return 0; $body.=$chunk;return strlen($chunk); },
            CURLOPT_HEADERFUNCTION=>static function($h,string $line) use (&$headers): int { $part=explode(':',$line,2);if(count($part)===2)$headers[strtolower(trim($part[0]))]=trim($part[1]);return strlen($line); },
        ]);
        foreach($this->cookies as $cookie) if(is_string($cookie)&&strlen($cookie)<20000) curl_setopt($handle,CURLOPT_COOKIELIST,$cookie);
        if($method==='POST') { curl_setopt($handle,CURLOPT_POST,true);curl_setopt($handle,CURLOPT_POSTFIELDS,http_build_query($form??[])); }
        $ok=curl_exec($handle);$status=(int)curl_getinfo($handle,CURLINFO_RESPONSE_CODE);$this->cookies=curl_getinfo($handle,CURLINFO_COOKIELIST)?:[];
        if($ok===false) throw new ErpError('ERP_UNREACHABLE','ERP Core Pro ist nicht erreichbar oder die TLS-Prüfung ist fehlgeschlagen. Es wurden keine Artikeldaten übernommen.',503);
        return ['status'=>$status,'body'=>$body,'headers'=>$headers];
    }
}

final class ErpBridge {
    private array $config;
    private $transport;
    private array $state;
    public function __construct(array $config, callable $transport, array $state=[]) { $this->config=$config;$this->transport=$transport;$this->state=$state; }
    public function state(): array { return $this->state; }
    private function call(string $path,string $method='GET',?array $form=null,array $scope=[]): array { return ($this->transport)($path,$method,$form,$scope); }
    private function text($value,string $label,int $max=200): string {
        if(!is_string($value)||trim($value)===''||strlen($value)>$max||preg_match('/[\x00-\x1f\x7f]/',$value))throw new ErpError('INPUT',$label.' fehlt oder ist ungültig.',400);
        return trim($value);
    }
    private function upstreamError(array $r): void {
        $s=$r['status'];
        if($s===401||($s>=300&&$s<400)) { $this->state=[];throw new ErpError('ERP_LOGIN_REQUIRED','Bitte im Kalkulator bei ERP Core Pro anmelden. Eine vorhandene ERP-Anmeldung in einem anderen Browserfenster wird nicht übertragen.',401); }
        if($s===403) {
            $value=json_decode($r['body'],true);
            if(is_array($value)&&($value['code']??null)==='TENANT_BOUNDARY_REJECTED')throw new ErpError('ERP_TENANT_BOUNDARY','ERP Core Pro ist erreichbar, hat aber die Zuordnung von Sitzung und Mandant abgelehnt (TENANT_BOUNDARY_REJECTED). Bitte im Kalkulator beim ERP anmelden; bleibt die Meldung nach der Anmeldung bestehen, muss die ERP-Mandantenzuordnung geprüft werden.',403);
            throw new ErpError('ERP_FORBIDDEN','Dein ERP-Benutzer hat für diese Artikel-, Kanal- oder Einkaufspreise keine Leseberechtigung.',403);
        }
        if($s===429)throw new ErpError('ERP_RATE_LIMIT','ERP Core Pro begrenzt die Abrufe. Bitte später erneut versuchen.',429);
        if($s<200||$s>=300) {
            $code=json_decode($r['body'],true)['code']??'';
            throw new ErpError('ERP_UNAVAILABLE','ERP Core Pro antwortet mit HTTP '.$s.($code==='SHARED_HTTP_UNAVAILABLE'?' (SHARED_HTTP_UNAVAILABLE)':'').'. Der bisherige Kalkulationsstand wurde nicht ersetzt.',503);
        }
    }
    private function json(string $path,array $params=[],?array $scope=null): array {
        $r=$this->call($path.($params?'?'.http_build_query($params):''),'GET',null,$scope??[]);$this->upstreamError($r);
        if(!str_contains(strtolower($r['headers']['content-type']??''),'application/json'))throw new ErpError('ERP_FORMAT','ERP Core Pro hat kein JSON geliefert.');
        try{$value=json_decode($r['body'],true,64,JSON_THROW_ON_ERROR);}catch(Throwable $e){throw new ErpError('ERP_FORMAT','ERP-Antwort ist nicht lesbar.');}
        if(!is_array($value))throw new ErpError('ERP_FORMAT','ERP-Antwort ist unvollständig.');
        if($scope!==null)$this->assertScope($value,$scope);
        return $value;
    }
    private function assertScope(array $value,array $scope): void {
        $w=$value['workspace']??[];$old=$scope['workspace']??[];
        if(($value['actorId']??null)!==$scope['actorId']||($w['id']??null)!==$old['id']||($w['role']??null)!==$old['role']||($w['canWrite']??null)!==$old['canWrite']||!is_int($w['revision']??null)||$w['revision']<$old['revision']) {
            $this->state=[];throw new ErpError('ERP_SCOPE_CHANGED','ERP-Benutzer, Arbeitsbereich oder Berechtigung haben sich geändert. Bitte erneut anmelden und laden.',409);
        }
    }
    private function scope(): array {
        $s=$this->json('/api/session-scope',['workspaceId'=>$this->config['workspaceId']]);
        if(($s['kind']??null)!=='guiSessionScope-v1'||($s['workspace']['id']??null)!==$this->config['workspaceId']||!is_string($s['actorId']??null)||preg_match('/[\r\n]/',$s['actorId'])||!is_int($s['workspace']['revision']??null)||!is_string($s['workspace']['role']??null)||!is_bool($s['workspace']['canWrite']??null))throw new ErpError('ERP_SCOPE','Der konfigurierte ERP-Arbeitsbereich konnte nicht bestätigt werden.',409);
        if(isset($this->state['scope']))$this->assertScope($s,$this->state['scope']);
        return $s;
    }
    public function status(): array {
        try { $s=$this->scope();$this->state['scope']=$s;return ['connected'=>true,'displayName'=>$s['displayName']??'ERP-Benutzer','workspace'=>$s['workspace']['id'],'label'=>$this->config['label']]; }
        catch(ErpError $e) { if($e->errorCode!=='ERP_LOGIN_REQUIRED')throw $e;return ['connected'=>false,'label'=>$this->config['label']]; }
    }
    private function csrf(string $page): string {
        $doc=new DOMDocument();$before=libxml_use_internal_errors(true);$doc->loadHTML('<?xml encoding="utf-8" ?>'.$page);libxml_clear_errors();libxml_use_internal_errors($before);
        $xp=new DOMXPath($doc);$node=$xp->query('//input[@name="csrf"]')->item(0);
        if(!$node||!$node->getAttribute('value'))throw new ErpError('ERP_LOGIN_FORMAT','Das ERP-Anmeldeformular konnte nicht bestätigt werden. Bitte direkt im ERP prüfen.',503);
        return $node->getAttribute('value');
    }
    public function login(array $input,bool $mfa=false): array {
        $route=$mfa?'/login/mfa':'/login';
        if(!$mfa)$this->state=[];
        if($mfa&&($this->state['step']??'')!=='mfa')throw new ErpError('ERP_LOGIN_EXPIRED','Anmeldung bitte erneut beginnen.',401);
        $form=$this->call($route);$this->upstreamError($form);
        if($mfa&&str_contains($form['body'],'Authenticator einrichten'))throw new ErpError('ERP_MFA_SETUP','Bitte die erstmalige Authenticator-Einrichtung direkt in ERP Core Pro abschließen und danach hier anmelden.',409);
        $post=['csrf'=>$this->csrf($form['body'])];
        if($mfa)$post['code']=$this->text($input['code']??null,'Authenticator-Code',32);
        else {$post['login']=$this->text($input['login']??null,'ERP-Benutzername');if(!is_string($input['password']??null)||strlen($input['password'])<1||strlen($input['password'])>1000)throw new ErpError('INPUT','ERP-Passwort fehlt oder ist zu lang.',400);$post['password']=$input['password'];}
        $r=$this->call($route,'POST',$post);unset($post);
        $location=$r['headers']['location']??'';
        if($r['status']===303&&$location==='/login/mfa') { $this->state['step']='mfa';return ['connected'=>false,'step'=>'mfa']; }
        if($r['status']===303&&$location==='/oberflaeche') { unset($this->state['scope']);$s=$this->scope();$this->state=['scope'=>$s];return ['connected'=>true,'displayName'=>$s['displayName']??'ERP-Benutzer','workspace'=>$s['workspace']['id'],'label'=>$this->config['label']]; }
        if($r['status']>=500)$this->upstreamError($r);
        throw new ErpError('ERP_LOGIN_REJECTED',$mfa?'ERP-Anmeldung nicht bestätigt. Authenticator-Code und laufende Anmeldung prüfen.':'ERP-Anmeldung nicht bestätigt. Benutzername und Passwort prüfen.',401);
    }
    public function logout(): array { $this->state=[];return ['connected'=>false,'label'=>$this->config['label']]; }
    private function read(string $path,array $params,array $scope): array { return $this->json($path,['workspaceId'=>$scope['workspace']['id']]+$params,$scope); }
    private function fold(string $value): string { return function_exists('mb_strtolower')?mb_strtolower($value,'UTF-8'):strtolower($value); }
    private function nativeProduct(array $p): array {
        if(($p['kind']??null)!=='moduleCurrentProduct-v1')return $p;
        if(($p['completeProduct']??null)!==false||!in_array($p['facet']??null,['articles.details','articles.overview'],true)||!is_array($p['identity']??null)||!is_array($p['value']??null))throw new ErpError('ERP_PRODUCT_FORMAT','ERP-Artikelprojektion ist nicht für diesen Lesezugriff bestimmt.');
        return $p['identity']+$p['value'];
    }
    private function productSummary(array $p): array {
        $p=$this->nativeProduct($p);
        foreach(['id','sku','name','unit'] as $k)if(!is_string($p[$k]??null))throw new ErpError('ERP_PRODUCT_FORMAT','ERP-Artikeldaten sind unvollständig.');
        if(!is_bool($p['active']??null)||!is_int($p['price']??null)||$p['price']<0||$p['price']>100000000)throw new ErpError('ERP_PRICE_FORMAT','Der ERP-Verkaufspreis muss als Brutto-Centbetrag vorliegen.');
        return ['id'=>$p['id'],'sku'=>$p['sku'],'name'=>$p['name'],'unit'=>$p['unit'],'active'=>$p['active'],'salePriceCents'=>$p['price'],'taxRate'=>isset($p['vatRate'])&&in_array((string)$p['vatRate'],['0','7','19'],true)?(string)$p['vatRate']:null];
    }
    public function search(array $input): array {
        $query=$this->text($input['query']??null,'SKU oder ASIN',180);$kind=$input['kind']??'sku';
        if(!in_array($kind,['sku','asin'],true)||($kind==='asin'&&!preg_match('/^[A-Z0-9]{10}$/D',strtoupper($query))))throw new ErpError('INPUT','Bitte eine SKU oder eine ASIN mit zehn Zeichen eingeben.',400);
        if($kind==='asin')$query=strtoupper($query);
        $scope=$this->scope();$found=[];$asins=[];$warnings=[];
        if($kind==='sku') {
            $r=$this->read('/api/article-master',['q'=>$query,'searchScope'=>'sku','limit'=>25,'offset'=>0],$scope);
            if(!is_array($r['page']['items']??null))throw new ErpError('ERP_PRODUCT_FORMAT','ERP-Artikelsuche liefert kein bestätigtes Format.');
            foreach($r['page']['items'] as $p)if($this->fold($p['sku']??'')===$this->fold($query))$found[$p['id']]=$this->productSummary($p);
            if(($r['page']['hasMore']??false)||($r['page']['filtered']??count($r['page']['items']))>25)throw new ErpError('ERP_AMBIGUOUS','Zu viele passende ERP-Artikel. Bitte die genaue SKU verwenden.',409);
        }
        try {
            $links=$this->read('/api/article-sales',['view'=>'links','q'=>$query,'offset'=>0],$scope);
            if(!is_array($links['links']['items']??null))throw new ErpError('ERP_LINK_FORMAT','ERP-Kanalzuordnung liefert kein bestätigtes Format.');
            if(($links['links']['filtered']??0)>count($links['links']['items']))throw new ErpError('ERP_AMBIGUOUS','Die Kanalzuordnung ist nicht vollständig. Bitte eine eindeutigere SKU verwenden.',409);
            foreach($links['links']['items'] as $link) {
                if(($link['active']??false)!==true)continue;
                $amazon=preg_match('/amazon/i',$link['platform']??'')===1;
                $matches=$kind==='asin'?$amazon&&strtoupper($link['externalId']??'')===$query:$this->fold($link['externalSku']??'')===$this->fold($query);
                if(!$matches||!is_string($link['productId']??null))continue;
                $id=$link['productId'];if(!isset($found[$id])){$detail=$this->read('/api/article-master',['productId'=>$id],$scope);$found[$id]=$this->productSummary($detail['product']??[]);}
                if($amazon&&preg_match('/^[A-Z0-9]{10}$/D',strtoupper($link['externalId']??'')))$asins[$id][]=strtoupper($link['externalId']);
            }
        }catch(ErpError $e){if($kind==='asin'||$e->errorCode!=='ERP_FORBIDDEN'||!$found)throw $e;$warnings[]='Marktplatz-SKUs konnten mangels Leserechten nicht zusätzlich durchsucht werden.';}
        if(count($found)>25)throw new ErpError('ERP_AMBIGUOUS','Mehr als 25 Varianten gefunden. Suche eingrenzen.',409);
        foreach($found as $id=>&$row)$row['asins']=array_values(array_unique($asins[$id]??[]));unset($row);
        $end=$this->scope();$this->assertScope($end,$scope);
        $this->state=['scope'=>$end,'query'=>['kind'=>$kind,'value'=>$query],'candidates'=>array_keys($found)];
        return ['matches'=>array_values($found),'query'=>['kind'=>$kind,'value'=>$query],'warnings'=>$warnings];
    }
    private function selected(array $input): array {
        $id=$this->text($input['productId']??null,'ERP-Artikel-ID',80);
        if(!in_array($id,$this->state['candidates']??[],true))throw new ErpError('ERP_SELECTION','Diese Auswahl gehört nicht mehr zur aktuellen Suche. Bitte erneut suchen.',409);
        $scope=$this->scope();$this->assertScope($scope,$this->state['scope']);return [$id,$scope];
    }
    public function product(array $input): array {
        [$id,$scope]=$this->selected($input);$raw=$this->read('/api/article-master',['productId'=>$id],$scope);$p=$this->nativeProduct($raw['product']??[]);
        if(($p['id']??null)!==$id||!is_int($raw['productRevision']??null))throw new ErpError('ERP_PRODUCT_FORMAT','Die ERP-Variante konnte nicht bestätigt werden.');
        $summary=$this->productSummary($p);if($summary['unit']!=='Stk')throw new ErpError('ERP_UNIT','Dieser Artikel wird im ERP in '.$summary['unit'].' geführt. Eine Stückkalkulation würde den Preis falsch übernehmen. Bitte eine Stückvariante wählen.',409);
        $d=$p['details']??[];$dimensions=[];
        foreach(['lengthMm'=>'length','widthMm'=>'width','heightMm'=>'height'] as $source=>$target)if(isset($d[$source])&&is_numeric($d[$source])&&$d[$source]>=0)$dimensions[$target]=(float)$d[$source]/10;
        if(isset($d['grossGrams'])&&is_numeric($d['grossGrams'])&&$d['grossGrams']>=0)$dimensions['weight']=(float)$d['grossGrams'];
        return ['product'=>$summary+['productRevision'=>$raw['productRevision'],'dimensions'=>$dimensions],
            'source'=>['system'=>'ERP Core Pro','workspaceId'=>$scope['workspace']['id'],'productId'=>$id,'productRevision'=>$raw['productRevision'],'capturedAt'=>gmdate('c'),'priceBasis'=>'EUR gross cents','purchaseBasis'=>'SupplierProduct.cost EUR net cents'],
            'query'=>$this->state['query']];
    }
    public function costs(array $input): array {
        [$id,$scope]=$this->selected($input);$cursor=$input['cursor']??'-1';
        if(!is_string($cursor)||!preg_match('/^(?:-1|0|[1-9][0-9]{0,18})$/D',$cursor))throw new ErpError('INPUT','Ungültige Einkaufspreisseite.',400);
        $r=$this->read('/api/commerce',['kind'=>'supplierProducts','limit'=>100,'after'=>$cursor],$scope);
        if(!is_array($r['records']??null)||!is_bool($r['complete']??null))throw new ErpError('ERP_COST_FORMAT','ERP-Lieferantenpreise liefern kein bestätigtes Format.');
        $next=$r['nextCursor']??null;if(!$r['complete']&&(!is_string($next)||$next===$cursor||!preg_match('/^(?:0|[1-9][0-9]{0,18})$/D',$next)))throw new ErpError('ERP_COST_CURSOR','ERP-Lieferantenpreise sind unvollständig.');
        $options=[];
        foreach($r['records'] as $record) {
            $v=$record['value']??[];if(($v['productId']??null)!==$id||($v['active']??false)!==true)continue;
            if(!is_int($v['cost']??null)||$v['cost']<0||$v['cost']>100000000||!is_string($v['id']??null)||!is_string($v['supplierId']??null))throw new ErpError('ERP_COST_FORMAT','Ein ERP-Einkaufspreis hat keine bestätigte Centbasis.');
            $options[]=['id'=>$v['id'],'supplierId'=>$v['supplierId'],'supplierSku'=>(string)($v['supplierSku']??''),'purchaseCostCents'=>$v['cost'],'minimumQty'=>$v['minimumQty']??null,'revision'=>$record['revision']??null];
        }
        return ['options'=>$options,'complete'=>$r['complete'],'nextCursor'=>$next,'scanned'=>count($r['records'])];
    }
    public function verifyCost(array $input): array {
        [$id,$scope]=$this->selected($input);$costId=$this->text($input['costId']??null,'Lieferantenartikel-ID',200);
        $r=$this->read('/api/commerce',['kind'=>'supplierProducts','id'=>$costId],$scope);
        $records=$r['records']??[];$row=$records[0]??[];$v=$row['value']??[];
        if(count($records)!==1||($v['id']??null)!==$costId||($v['productId']??null)!==$id||($v['active']??false)!==true||!is_int($v['cost']??null)||$v['cost']<0||$v['cost']>100000000||!is_string($v['supplierId']??null))throw new ErpError('ERP_COST_CHANGED','Der ausgewählte Einkaufspreis fehlt, ist inaktiv oder gehört zu einer anderen Variante. Bitte erneut laden.',409);
        return ['option'=>['id'=>$v['id'],'supplierId'=>$v['supplierId'],'supplierSku'=>(string)($v['supplierSku']??''),'purchaseCostCents'=>$v['cost'],'minimumQty'=>$v['minimumQty']??null,'revision'=>$row['revision']??null]];
    }
}
