# Rechnungen (Testansicht)

Rechnungsprogramm im Smartekventory-Stil, angelehnt an den Funktionsumfang von easybill
(Dokumente, Kontakte, Artikel, Finanzen), aber mit eigenem Aufbau und **nur erfundenen Testdaten**.

- Aufruf: Menü „Vergleich → Rechnungen (Test)“ oder `rechnungen/index.php` (Anmeldung nötig).
- Daten liegen nur im Browser (localStorage), nichts auf dem Server, keine Bankdaten.
- Später: Testdaten durch die easybill-REST-API ersetzen (API-Schlüssel nur in einer Server-Datei unter `data/`, nie im Repo).
