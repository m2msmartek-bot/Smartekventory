// smartekventory.app-shell: veröffentlichte Änderungen, keine Geschäftsdaten.
export const RELEASES = [
  {date:'2026-11-27',title:'Änderungsprotokoll und Kalkulator für Amazon und eBay',items:[
    'Das Änderungsprotokoll ist unten links erreichbar, auch auf kleinen Bildschirmen.',
    'Der Kalkulator verwendet die Gestaltung und die Hell-/Dunkelansicht von Smartekventory. Eingebettet bleibt eine kompakte Rechnernavigation.',
    'eBay Eigenversand ergänzt Amazon FBA und Amazon Eigenversand. Eigene Preise, Gebühren, Bestellkosten und Werbeannahmen fließen in Marge, Monatsplan und Preisgrenzen ein.',
    'Gespeicherte Kalkulationen sowie JSON- und CSV-Ausgaben enthalten die gewählten Kanäle. Alte Amazon-Kalkulationen bleiben lesbar; neue Browserdaten werden separat gespeichert.'
  ],limits:'Gebühren sind manuelle Planungsannahmen. Gleiche Artikel einer Bestellung werden gleichmäßig verteilt; gemischte Warenkörbe müssen separat zugeordnet werden.'},
  {date:'2026-11-27',title:'Amazon-Zeitraumauswahl',items:[
    'Die Auswahl zeigt auch ältere Umsatzexporte ohne Zeitraumindex.',
    '7, 30 und 90 Tage sind nur bei einem passenden vollständigen Export aktiv. Beim Ladefehler bleibt der zuvor angezeigte Zeitraum erhalten.'
  ],limits:'Für 7 und 90 Tage fehlen derzeit passende Umsatzexporte. Der vorhandene Export deckt 26.10. bis 24.11.2026 ab.'},
  {date:'2026-11-27',title:'eBay-Daten und Gebührenimport',items:[
    'Umsatz-, Angebots-, Werbe- und Gebührenberichte wurden eingelesen.',
    'Transaktionsberichte mit Hinweiszeilen vor der Kopfzeile werden erkannt. Nicht überlappende Gebührenberichte lassen sich gemeinsam importieren.'
  ],limits:'Die gemeinsame Werbeübersicht für Basis- und Premiumberichte ist noch nicht vollständig abgestimmt. Unterschiedliche Berichtstypen sind nicht als vollständige Gesamtsumme zu behandeln.'}
];
export function mountUpdates(document) {
  const host=document.getElementById('updates-list');if(!host)return;
  host.replaceChildren();
  for(const release of RELEASES) {
    const card=document.createElement('article');card.className='card update-entry';
    const time=document.createElement('time');time.dateTime=release.date;time.textContent=release.date.split('-').reverse().join('.');
    const title=document.createElement('h2');title.textContent=release.title;
    const list=document.createElement('ul');for(const item of release.items){const li=document.createElement('li');li.textContent=item;list.append(li);}
    const note=document.createElement('p');note.className='note';note.textContent=release.limits;
    card.append(time,title,list,note);host.append(card);
  }
  const label=document.getElementById('change-date');if(label)label.textContent=RELEASES[0].date.split('-').reverse().join('.');
  const preview=document.getElementById('updates-preview');
  if(preview)preview.hidden=!['127.0.0.1','localhost'].includes(location.hostname);
}
if(typeof document!=='undefined')mountUpdates(document);
