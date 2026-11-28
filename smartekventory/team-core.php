<?php
declare(strict_types=1);
final class TeamError extends RuntimeException { public int $status; public function __construct(string $message,int $status=400){parent::__construct($message);$this->status=$status;} }
function team_initial(): array {return ['version'=>1,'messages'=>[],'tickets'=>[],'requests'=>[]];}
function team_due($value): ?string {
    if($value===null||$value==='')return null;
    if(!is_string($value)||!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D',$value,$m)||!checkdate((int)$m[2],(int)$m[3],(int)$m[1]))throw new TeamError('Fälligkeitsdatum ist ungültig.');
    return $value;
}
function team_apply(array $state,array $command,?string $raw=null): array {
    $id=$command['requestId']??null;
    if(!is_string($id)||!preg_match('/^[a-f0-9-]{36}$/D',$id))throw new TeamError('Ungültige Anfragekennung.');
    $digest=hash('sha256',$raw??json_encode($command,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR));
    if(isset($state['requests'][$id])){if(!hash_equals($state['requests'][$id],$digest))throw new TeamError('Anfragekennung bereits für andere Daten verwendet.',409);return ['state'=>$state,'replayed'=>true];}
    $type=$command['type']??''; $now=gmdate('c');
    if($type==='message.create'){
        $text=$command['text']??null;if(!is_string($text)||trim($text)===''||strlen($text)>8000)throw new TeamError('Nachricht eingeben (höchstens 8000 Bytes).');
        if(count($state['messages'])>=10000)throw new TeamError('Nachrichtenlimit erreicht. Bitte Administrator kontaktieren.',409);
        $state['messages'][]=['id'=>bin2hex(random_bytes(16)),'text'=>trim($text),'author'=>'Gemeinsamer Zugang','at'=>$now];
    }elseif($type==='ticket.create'){
        $title=$command['title']??null;$description=$command['description']??null;$priority=$command['priority']??null;
        if(!is_string($title)||trim($title)===''||strlen($title)>300||!is_string($description)||strlen($description)>8000||!in_array($priority,['niedrig','normal','hoch'],true))throw new TeamError('Titel, Beschreibung oder Priorität ungültig.');
        if(count($state['tickets'])>=10000)throw new TeamError('Ticketlimit erreicht. Bitte Administrator kontaktieren.',409);
        $due=team_due($command['dueDate']??null);
        $state['tickets'][]=['id'=>bin2hex(random_bytes(16)),'title'=>trim($title),'description'=>trim($description),'priority'=>$priority,'dueDate'=>$due,'status'=>'offen','revision'=>1,'author'=>'Gemeinsamer Zugang','createdAt'=>$now,'updatedAt'=>$now];
    }elseif($type==='ticket.update'){
        $ticketId=$command['id']??null;$revision=$command['expectedRevision']??null;$title=$command['title']??null;$description=$command['description']??null;$priority=$command['priority']??null;$due=team_due($command['dueDate']??null);
        if(!is_string($ticketId)||!preg_match('/^[a-f0-9]{32}$/D',$ticketId)||!is_int($revision)||!is_string($title)||trim($title)===''||strlen($title)>300||!is_string($description)||strlen($description)>8000||!in_array($priority,['niedrig','normal','hoch'],true))throw new TeamError('Ticketangaben ungültig.');
        $found=false;foreach($state['tickets'] as &$ticket){if($ticket['id']!==$ticketId)continue;$found=true;if($ticket['revision']!==$revision)throw new TeamError('Ticket wurde geändert. Bitte neu laden.',409);$ticket['title']=trim($title);$ticket['description']=trim($description);$ticket['priority']=$priority;$ticket['dueDate']=$due;$ticket['revision']++;$ticket['updatedAt']=$now;break;}unset($ticket);if(!$found)throw new TeamError('Ticket nicht gefunden.',404);
    }elseif($type==='ticket.status'){
        $ticketId=$command['id']??null;$status=$command['status']??null;$revision=$command['expectedRevision']??null;
        if(!is_string($ticketId)||!preg_match('/^[a-f0-9]{32}$/D',$ticketId)||!is_int($revision)||!in_array($status,['offen','in_bearbeitung','erledigt'],true))throw new TeamError('Ticketangaben ungültig.');
        $found=false;foreach($state['tickets'] as &$ticket){if($ticket['id']!==$ticketId)continue;$found=true;if($ticket['revision']!==$revision)throw new TeamError('Ticket wurde geändert. Bitte neu laden.',409);$ticket['status']=$status;$ticket['revision']++;$ticket['updatedAt']=$now;break;}unset($ticket);if(!$found)throw new TeamError('Ticket nicht gefunden.',404);
    }else throw new TeamError('Unbekannte Aktion.');
    if(count($state['requests'])>=20000)throw new TeamError('Speicherlimit erreicht. Bitte Administrator kontaktieren.',409);
    $state['requests'][$id]=$digest;return ['state'=>$state,'replayed'=>false];
}
