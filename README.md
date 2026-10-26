# Marktplatz-Werkzeuge

Private Werkzeugsammlung für Amazon, eBay und Artikeldateien.

## Artikeldatei prüfen

Voraussetzung: Python 3 mit Tkinter (bei der üblichen Windows-Installation enthalten).

1. `start_pruefer.bat` doppelklicken.
2. Eine CSV-Datei auswählen.
3. Den daneben erzeugten `*_pruefbericht.csv` in Excel öffnen.

Alternativ: `python artikelpruefer.py beispiele/artikel.csv`.

Der Prüfer erkennt Semikolon, Komma und Tab sowie UTF-8 und Windows-1252.
Die erste Zeile muss die Spaltenüberschriften enthalten. Unterstützte SKU-Spalten:
`SKU`, `seller-sku`, `item_sku`, `Artikelnummer`. EAN-Spalten: `EAN`, `GTIN`,
`Barcode`, `external_product_id`. Jeweils genau eine dieser Spalten verwenden.
GTINs müssen als Text mit führenden Nullen erhalten bleiben.

Geprüft werden fehlende und doppelte SKUs, fehlende und doppelte EANs/GTINs,
GTIN-Länge und Prüfziffer sowie abweichende Feldanzahl. Doppelte oder fehlende
EANs sind Hinweise, da etwa Parent-Zeilen und Befreiungen möglich sind.
SKU-Duplikate werden innerhalb der gesamten Datei geprüft; bei Exporten mit
mehreren Marktplätzen kann dieselbe SKU absichtlich mehrfach enthalten sein.

Die Quelldatei wird nicht geändert. Berichte werden nicht überschrieben.
Es gibt keinen Netzwerkzugriff und keinen Marktplatz-Upload.
Eine gültige Prüfziffer bestätigt weder GS1-Zuteilung noch Produktzugehörigkeit.
Dies ist keine vollständige Prüfung einer Amazon-Kategorievorlage.
Mehrzeilige Amazon-Uploadvorlagen müssen zuerst in eine einfache CSV mit einer
Kopfzeile umgewandelt werden. XLSX-Dateien werden nicht direkt unterstützt.

## Datenschutz und Zusammenarbeit

Echte Exporte und Berichte nur lokal in `daten/` bzw. `berichte/` speichern.
Keine Zugangsdaten, API-Schlüssel oder Kundendaten hochladen.
Nur erfundene Beispieldaten gehören ins Repository. Gitignore schützt nicht vor
manuellem Upload über die GitHub-Webseite.

## Nächste Ausbaustufen

- Spaltenzuordnung für tatsächliche PlentyONE-, Amazon- und eBay-Exporte.
- Titel- und Pflichtfeldregeln pro Marktplatz und Kategorie.
- Variantenprüfung anhand der aktuellen Amazon-Vorlage.
- Lieferantenlisten in definierte Importformate umwandeln.

Amazon-Angebote mit mehreren Varianten bevorzugt gesammelt per Feed anlegen.
Vor Upload aktuelle Kategorievorlage und Variantenstruktur prüfen; anschließend
Verarbeitungsbericht auswerten und tatsächlich angelegte Angebote kontrollieren.

## Tests

`python -m unittest discover -s tests -v`
