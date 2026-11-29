# Smartekventory

Quellstand der eigenständigen PHP-Anwendung für Marktplatzberichte, Werbung, Bestand, Kalkulation und Teamansichten. Der Quelltext wurde am 28.11.2026 vom bestehenden Server gelesen. Dieses Verzeichnis ist eine Quellsicherung und kein vollständiges Backup oder automatisch deploybares Paket.

## Aufbau

- `app.php`, `index.php`, `auth.php`, `save.php`: Oberfläche, Anmeldung und Datenspeicherung.
- `convert.js`, `amazon-periods.js`: Import und Auswahl vorhandener Umsatzzeiträume.
- `shopify-*.php`, `shopify-ui.js`: Shopify-Ansichten und lesende Berichte.
- `team-*`: Teamansichten und Schnittstellen.
- `kalk/`: Kalkulator und ERP-Anbindung.
- `updates.js`, `updates.mjs`: Update-Anzeige.
- `belege/`: Einstellungen und Briefpapier (siehe `belege/README.md`).

## Nicht enthalten

Konfiguration einschließlich `config.php`, `kalk/api/erp-config.php` und `smk-shopify-private/`, Zugangsdaten, Passwort-Hashes, `data/`, Berichte, Rechnungen, Datenbanken und Sicherungen gehören nicht ins Git-Repository. Die älteren Serverhinweise `LIESMICH.txt` sind nicht Teil dieser Sicherung: Sie beschreiben einen veralteten Stand und Löschschritte. Weitere Serverdateien wie `smk-server-check.php` und `easybill2/` sind noch nicht inventarisiert. Daher ist diese Sicherung allein nicht zur Wiederherstellung ausreichend.

Vor einer Wiederherstellung sind Konfiguration, Dateischutz, Laufzeit und Daten aus gesonderten privaten Sicherungen zu prüfen. Keine Zugangsdaten in Git hinterlegen. Die Anwendung hat derzeit keine bestätigte 2FA-Implementierung.

## Daten und Betrieb

Amazon-Umsatzzeiträume entsprechen vorhandenen vollständigen Exporten; fehlende Zeiträume können nicht aus aggregierten Werten berechnet werden. Echt- und Testdaten getrennt halten. Änderungen zunächst lokal prüfen und den Server nur nach ausdrücklicher Freigabe aktualisieren.

## Lokale Erweiterung: kombinierbare Bestandsfilter

In der Inventurliste lassen sich Verfügbarkeit, Inbound und nicht verkaufbarer Bestand gemeinsam nach null oder positiven Mengen filtern. Die Suche wirkt zusätzlich; der vorhandene CSV-Export enthält alle gefilterten Zeilen. Grundlage ist der zuletzt importierte FBA-Inventurbericht; die Kennzahlen darüber zeigen weiterhin den gesamten importierten Bestand. Der Konverter der Quelldatei bestimmt, wie fehlende Felder behandelt werden.

Test: `node --test tests/inventory-filters.test.cjs` im Repository-Hauptverzeichnis.

## Lokale Erweiterung: Listing-Probleme

Die Meldungsliste bietet kombinierbare Filter für Schweregrad, Code und Bestand sowie einen Dialog für den importierten Meldungstext. Bei neuem Import bleibt der Meldungstext vollständig erhalten; bereits gespeicherte gekürzte Meldungen erfordern einen erneuten Import des Berichts. Fehler, Warnungen, Informationen und sonstige Schweregrade werden getrennt gezählt. Alle Zahlen betreffen weiterhin nur die nach Relevanz ausgewählten bis zu 300 offenen Meldungen aus dem Import, nicht alle Probleme im Konto. Die Daten werden nur gelesen und nicht bei Amazon geändert.

Test: `node --test tests/issues.test.cjs`.
