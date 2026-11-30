// smartekventory.app-shell: veröffentlichte Änderungen, keine Geschäftsdaten.
export const RELEASES = [
  {date:'2026-11-30',title:'Dokumente, Blog und Änderungsprotokoll',items:[
    'Marken und Schutzrechte enthält nun einen Fahrplan für Namensauswahl, Recherche, Markenform, Klassen, Kosten und Einreichung.',
    'Hosting und Skalierung sowie Marken und Schutzrechte sind nun unter Planung & Wirtschaftlichkeit eingeordnet.',
    'Die Belegeinstellungen stehen gemeinsam mit Dokumentenbuilder1 und Dokumentenbuilder2 im Bereich Dokumente. Die Einstellungen gelten je nach Kontext für Mandant, Shop, Dokumentart, Sprache und Vorlage.',
    'Das Änderungsprotokoll ist zusätzlich unten im Bereich Inhalte direkt über die Navigation erreichbar.',
    'Der Blog enthält eine interne Rückschau auf nachvollziehbare Arbeiten vom 27. bis 30. November, mit Hinweisen zu Testansichten und offenen Aufgaben.'
  ],limits:'Für den 24. bis 26. November liegen in dieser Rückschau keine ausreichend detaillierten Tagesnachweise vor.'},
  {date:'2026-11-30',title:'Angebot, Kosten und Planung',items:[
    'Die Navigation trennt „Unser Angebot“ von der neuen Kategorie „Planung & Wirtschaftlichkeit“ mit Preisstrategie, Kosten pro Mandant, Werbung und Budget sowie Gewinn vor Steuern.',
    'Der letzte Datenimport und der Softwarestand werden getrennt angezeigt. Das Änderungsprotokoll wurde ergänzt.',
    'Unser Angebot zeigt ERP- und Geschäftsbereiche, Marktplätze, Shops, Versand und weitere Anbindungen. Die Seite wurde gestaltet und um OSS-Anbieter ergänzt: hellotax, AccountOne, countX / JTL Tax, AVASK und Amainvoice.',
    'Geplante Produktbereiche orientieren sich an sellerboard, simventory und easybill; Funktionsumfang und Verfügbarkeit sind noch festzulegen.',
    'Die Preisübersicht enthält Start, Wachstum und Pro sowie die einmaligen Einrichtungsgebühren von 199 €, 299 € und 499 € netto; individuelle Angebote werden separat vereinbart.',
    'Die Preisstrategie enthält den Marktvergleich, Konditionen und einen Rechner für Auftragsvolumen und Zusatzpakete.',
    'Der Kostenrechner erfasst Infrastruktur, Mandanten, variable Kosten, Zahlungsgebühren und kalkulatorische Einrichtung; Eingaben bleiben im jeweiligen Browser.',
    'Die Gewinnplanung zeigt das Ergebnis je Mandant mit Einrichtungsgebühr, auswählbaren Modulen, zusätzlichen Erlösen und Kosten sowie zehn fiktiven Mandantenbeispielen.',
    'Werbung und Budget dokumentiert einen Google- und Meta-Testplan. Das veränderbare Werbebudget ist auch in der Kosten- und Ergebnisplanung berücksichtigt; es wurde keine Kampagne gestartet.',
    'Hosting und Skalierung hält die vorläufige Infrastrukturplanung für zehn Mandanten, die Budgetannahmen, Lasttests und die weiteren Schritte fest.',
    'Marken und Schutzrechte fasst offene Prüfungen, Recherchehinweise und Registerlinks zusammen.'
  ],limits:'Preis-, Kosten-, Werbe- und Hostingwerte sind Planungsannahmen. Die Schutzrechtsübersicht ist keine rechtliche Freigabe; geplante Funktionen und Anbindungen sind nicht automatisch verfügbar.'},
  {date:'2026-11-28',title:'Belege und Rechnungssysteme',items:[
    'Beleg-Einstellungen und Briefpapier wurden mit Editoren eingebunden.',
    'Eine Rechnungssystem-Testansicht mit Beispieldaten wurde ergänzt; EasySmartek und ErpCorePro sind im Vergleichsbereich erreichbar.',
    'Briefpapier wurde als Dokumentenbuilder1 bezeichnet und Dokumentenbuilder2 für Belegvorlagen aus ErpCorePro ergänzt.'
  ],limits:'Die Rechnungssystem-Ansicht verwendet Testdaten; eine Anbindung und Produktivverfügbarkeit sind gesondert zu prüfen.'},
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
  const current=RELEASES[0].date.split('-').reverse().join('.');for(const id of ['change-date','release-date']){const label=document.getElementById(id);if(label)label.textContent=current;}
  const preview=document.getElementById('updates-preview');
  if(preview)preview.hidden=!['127.0.0.1','localhost'].includes(location.hostname);
}
if(typeof document!=='undefined')mountUpdates(document);
