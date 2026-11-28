# Smartekventory – eBay Artikel & Vorlagen in PHP

Stand: 28.11.2026. **Lokaler PHP-Teststand 0.4.0, nicht auf dem Server veröffentlicht.**
Der Server benötigt kein Python. Die ursprüngliche Python-Webversion bleibt separat als Referenz erhalten.

## Umgesetzt

- Eigenständiges Modul `ebay/articles/`, mit vorhandener Smartekventory-Anmeldung geschützt.
- Menüintegration unter **eBay → Artikel & Vorlagen**, im bestehenden Fenster per eingebettetem Bereich.
- Artikel anlegen, öffnen, bearbeiten und speichern; SKU, Titel, Preis in ganzen Cent, Bestand, lokaler Status, Ordnername.
- Varianten mit SKU, Bezeichnung, Preis und Bestand bearbeiten. Eindeutigkeit der Varianten-SKUs innerhalb eines Artikels; keine globale Varianten-SKU-Prüfung.
- Suche nach Titel/SKU, Ordnerfilter, 50 Datensätze pro Seite; keine Beschreibungen in Listenabfragen.
- HTML-Vorlagen speichern und Artikeln zuordnen; Platzhalter `{{title}}`, `{{sku}}`, `{{price}}`, `{{description}}`.
- Derselbe Renderer für eingebettete Vorschau und Browseransicht; Inhalte per Sandbox/CSP vom Anwendungskontext getrennt. JavaScript, Formulare und externe Schriften sind in der Vorlage gesperrt; HTTPS-Bilder erlaubt.
- Optimistische Revisionen gegen Überschreiben fremder Änderungen; atomare Speicherung von Datensatz, vorherigem Stand und Vorgangskennung. Wiederholung unveränderter Speichervorgänge mit derselben Kennung im offenen Editor.
- SQLite-Schema Version 2. Version 1 wird nach geprüfter automatischer Sicherung transaktional um die Bildtabelle ergänzt. Vorhandene unbekannte Datenbanken werden abgewiesen.

- Manuelle, konsistente SQLite-Sicherung inklusive WAL mit Integritätsprüfung und SHA-256-Nachweis; Sicherungsliste und Wiederherstellung als neue, separate Kopie. Keine automatische Aktivierung und kein Überschreiben vorhandener Kopien.

- CSV-Import mit Spaltenzuordnung, signierter und sitzungsgebundener Vorschau, expliziter Übernahme, vorgeschalteter Sicherung und einer gemeinsamen Datenbanktransaktion. Nur neue Artikel, maximal 500 Zeilen und 2 MB UTF-8 pro Datei. Unklarer Ausgang kann nach Neuladen im selben Tab unverändert wiederholt werden.

- Geschützte Artikelbilder (JPEG/PNG/WebP): Upload, Liste ohne Binärdaten, Ausblenden/Wiederanzeigen ohne Löschen. Bilddaten liegen in der privaten SQLite-Datenbank und sind in Sicherung/Wiederherstellung enthalten. `{{images}}` fügt aktive Bilder als eingebettete Daten in die Vorlage ein; die Standardvorlage zeigt sie automatisch.

## Voraussetzungen und Bereitstellung

1. Aktuelle `app.php` und bestehende Daten vor Serveränderungen sichern. Der vorhandene Snapshot stammt laut Abrufmanifest vom 27./28.11.; er darf eine neuere Live-Datei nicht ersetzen.
2. PHP mindestens 8.2, PDO_SQLite und lokales beschreibbares Dateisystem; ausgeführt wurden die Tests mit PHP 8.4. Keine zusätzliche Composer-Laufzeitabhängigkeit.
3. Privates Verzeichnis **außerhalb des tatsächlich vom Webserver ausgelieferten DocumentRoot** einrichten; Dienstkonto exklusiv berechtigen. Darin liegen SQLite, WAL und SHM. Keine Datenbank unter `/smartekventory/` ablegen. Netzwerkdateisysteme sind nicht geprüft.
4. `SMARTEKVENTORY_ARTICLES_DIR` als serverseitige Umgebungsvariable auf dieses private Verzeichnis setzen. Vorhandenes `auth.php` muss im Smartekventory-Hauptordner verfügbar sein. Keine Test-Anmeldung übernehmen.
5. Ausschließlich `ebay/articles/` in `/www/ERP/smartekventory/ebay/articles/` hochladen. Das FTP-Ziel stammt aus `ABRUF-MANIFEST.json`; der echte DocumentRoot und private Dateipfad müssen am Server noch bestätigt werden.
6. `preflight.php` hinter der Anmeldung prüft Voraussetzungen ohne Datenbankänderung und gibt keine Pfade/Zugangsdaten aus. Anschließend den Einstieg `ebay/articles/index.php` mit einem getrennten Testdatenordner prüfen.
7. Menüpatch mit `tools/integrate.py QUELLE ZIEL` **gegen einen frisch abgerufenen Stand** erzeugen und Diff prüfen. Das Werkzeug benötigt Python nur auf dem Entwickler-PC, nicht auf dem Server. `app.candidate.php` ist lediglich die lokale Referenz gegen den alten Snapshot, kein pauschaler Ersatz für die Live-Datei.
8. Nach Upload Anmeldung, direkte API-Zugriffe, Speichern/Neuladen, Konflikte und Vorschau auf dem konkreten Server prüfen. Erst danach über echte Bestandsübernahme entscheiden.

## Tatsächlich geprüft

- PHP-Syntaxprüfung der Moduldateien.
- 19 Kernprüfungen in einem temporären, netzlosen PHP-Container: Speicherung, Revision, Centpreise, Varianten, Dubletten, Verlauf, erneutes Öffnen, schmale Listen und parametrisierte Suche.
- 22 HTTP-Prüfungen mit synthetischer Anmeldung: Zugriffsschutz, CSRF, Speichern/Wiederholen, verbotene Methoden und identische Vorschauantworten.
- 18 zusätzliche Bild-/Migrationstests: Dateikopf/Abmessungen, SVG/Zusatzdaten/abgeschnittene Datei abweisen, Upload-Wiederholung, Konflikte, Bildliste, Sichtbarkeit, Prüfsumme nach Wiederherstellung, 20-Bilder-Grenze sowie einmalige Migration mit Vorsicherung. Browser mit künstlichem PNG: Upload, anonymer Bildzugriff abgewiesen, Aus-/Einblenden und dieselbe Bildvorschau im Browser.
- 17 Importprüfungen einschließlich mehrzeiliger Felder, Dubletten, Sitzungs-/Inhaltsbindung, abgelaufener Vorschau, Sicherung, Wiederholung und absichtlich ausgelöstem Fehler mitten im Import (vollständiger Rollback). Browserprüfung: Server antwortet nach erfolgreichem Import nicht, Seite wird neu geladen, Wiederholung erzeugt keine Dublette.
- 12 zusätzliche Sicherungs-/Wiederherstellungsprüfungen: WAL, Prüfsumme, Unversehrtheit des aktiven Bestands, vorheriger Inhalt in neuer Kopie, Wiederholung und beschädigte Sicherungen.
- Kopfloser Chromium-Test mit fiktivem Artikel und Testvorlage: Bearbeiten/Speichern, Rückkehr zur Liste, Variantenanzeige, Vorlageneditor und gleiche HTML-Dokumente in Vorschau/Browserfenster.
- Layout in 1000×650, 1366×768 und 1920×1080, jeweils hell/dunkel, ohne horizontales Überlaufen; zwölf Screenshots unter `test-results/`. Kein Windows-DPI- oder Lasttest.
- Integrationstests prüfen Position unter eBay, Erhalt bestehender Ansichten und Abbruch bei doppelter/unbekannter Struktur.
- **Nicht geprüft:** Zielserver, dessen PHP-Version/SQLite/Dateirechte, öffentliche HTTPS-Bereitstellung, echte Konten, echte Artikel oder 70.000 Datensätze.

## Noch offen bis zum vollständigen Ersatz

Dies ist keine vollständige Portierung der bisherigen Desktop-/Python-Anwendung.

1. Serverprüfung, frischer Shell-Abgleich, Upload und authentifizierte Abnahme.
2. Automatische Sicherung, Aufbewahrung und sichere Aktivierung einer Wiederherstellungskopie ergänzen. Manuelle Sicherung und geprüfte Wiederherstellung in einen neuen privaten Ordner sind bereits umgesetzt. Verlauf anzeigen/zurücknehmen ist noch nicht implementiert.
3. Übernahme der bisherigen SQLite-/DEWABIT-Exportdaten einschließlich Variantenstrukturen. Der neue CSV-Import deckt bislang SKU, Titel, Preis, Bestand, Ordner und Beschreibung ab; andere Spalten werden nach ausdrücklichem Hinweis ausgelassen. Keine Originaldaten in dieser Fassung übernommen.
4. Dokumente, Bildreihenfolge/Thumbnails/Bildbearbeitung, hierarchische Ordnerverwaltung, umfangreiche Variantenattribute und Sammelbearbeitung. Bildupload ist bereits umgesetzt; derzeit höchstens 3 MB je Bild, 20 Bilder und 12 MB je Artikel einschließlich ausgeblendeter Bilder. PHP-Uploadgrenzen können niedriger sein. Prüfung von Dateikopf/Abmessungen/Dateiende, kein vollständiges serverseitiges Dekodieren/Neukodieren; Originalmetadaten bleiben erhalten. Upload-Wiederholkennung verbleibt im offenen Editor, nicht über Browserneustarts.
5. Visueller Beschreibungseditor: derzeit HTML-Eingabe mit fertiger Vorschau. Keine Behauptung eines bereits portierten WYSIWYG-Editors.
6. Versand/Rücknahme, Merkmale, GPSR, weitere bisherige Fachfelder und bewiesene Datenparität zum Original.
7. Feine persönliche Berechtigungen: derzeit bestehende gemeinsame Smartekventory-Anmeldung, keine Übernahme der persönlichen Rollen aus dem Python-Dienst.
8. Wiederaufnahme unklarer Speichervorgänge nach Browserneustart; aktuell verbleibt die Wiederholkennung nur im offenen Editor. Vor dem Schließen wird bei offenen Änderungen gewarnt.
9. Vollständige Last-/Mehrbenutzer-/Wiederherstellungsprüfungen. eBay-Anbindung und KI weiterhin später.

## Paketinhalt

Das Uploadpaket enthält nur PHP-/JS-/CSS-Moduldateien und diese Hinweise. Keine Authentifizierungsdatei, keine Test-Loginroute, keine Datenbank, keine Zugangsdaten und keine vollständige `app.php`.
Die Testwerkzeuge und der Menüpatch bleiben im Entwicklungsordner.

### Hinweis zu Bildern in Vorlagen

Bilder werden im privaten Test-HTML als data-URLs eingebettet. Das ist noch keine eBay-taugliche Veröffentlichung oder Bereitstellung öffentlicher Bild-URLs. Externe Medien und Dokumente sind nicht automatisch enthalten. Die Vorlage selbst wird nicht umgeschrieben, wenn {{images}} fehlt.
