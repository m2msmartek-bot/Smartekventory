"""Lokaler CSV-Prüfer. Python 3, keine zusätzlichen Pakete erforderlich."""
import argparse
import csv
import io
from pathlib import Path


def valid_gtin(value):
    if not value.isascii() or not value.isdigit() or len(value) not in (8, 12, 13, 14):
        return False
    total = sum(int(d) * (3 if i % 2 == 0 else 1)
                for i, d in enumerate(reversed(value[:-1])))
    return (10 - total % 10) % 10 == int(value[-1])


def inspect_file(path):
    raw = Path(path).read_bytes()
    try:
        content = raw.decode('utf-8-sig')
    except UnicodeDecodeError:
        content = raw.decode('cp1252')
    try:
        dialect = csv.Sniffer().sniff(content.splitlines()[0] if content else '', delimiters=';,\t')
    except csv.Error:
        raise ValueError('Trennzeichen nicht erkannt. CSV mit Semikolon, Komma oder Tab verwenden.')
    reader = csv.reader(io.StringIO(content, newline=''), dialect)
    headers = next(reader, [])
    normalized = [h.strip().casefold() for h in headers]
    if len(normalized) != len(set(normalized)):
        raise ValueError('Doppelte Spaltenüberschriften. Bitte eindeutig benennen.')
    aliases = {'sku': ('sku', 'seller-sku', 'item_sku', 'artikelnummer'),
               'ean': ('ean', 'gtin', 'barcode', 'external_product_id')}
    columns = {}
    for field, names in aliases.items():
        matches = [i for i, h in enumerate(normalized) if h in names]
        if len(matches) != 1:
            raise ValueError(f'Für {field.upper()} genau eine Spalte erforderlich: {", ".join(names)}')
        columns[field] = matches[0]
    findings, seen = [], {'sku': {}, 'ean': {}}
    count = 0
    def add(line, level, field, message):
        findings.append((line, level, field, message))
    for row in reader:
        line = reader.line_num
        if not any(cell.strip() for cell in row):
            continue
        count += 1
        if len(row) != len(headers):
            add(line, 'Fehler', 'Zeile', f'{len(row)} statt {len(headers)} Felder')
            continue
        for field, index in columns.items():
            value = row[index].strip()
            if not value:
                add(line, 'Hinweis' if field == 'ean' else 'Fehler', field.upper(),
                    'Wert fehlt; bei EAN mögliche GTIN-Befreiung oder Parent-Zeile prüfen.' if field == 'ean' else 'SKU fehlt.')
                continue
            if value in seen[field]:
                add(line, 'Fehler' if field == 'sku' else 'Hinweis', field.upper(),
                    f'Doppelt; erstes Vorkommen in Zeile {seen[field][value]}')
            else:
                seen[field][value] = line
            if field == 'ean' and not valid_gtin(value):
                add(line, 'Fehler', 'EAN/GTIN', 'Ungültige Länge, Zeichen oder Prüfziffer. Führende Nullen erhalten.')
    if not count:
        raise ValueError('Keine Artikelzeilen gefunden.')
    return count, findings


def run(path):
    path = Path(path)
    count, findings = inspect_file(path)
    output = path.with_name(path.stem + '_pruefbericht.csv')
    # Keine bestehenden Dateien überschreiben.
    n = 1
    while output.exists():
        output = path.with_name(f'{path.stem}_pruefbericht_{n}.csv')
        n += 1
    with output.open('x', encoding='utf-8-sig', newline='') as stream:
        writer = csv.writer(stream, delimiter=';')
        writer.writerow(('Zeile (Endzeile bei mehrzeiligen Feldern)', 'Stufe', 'Feld', 'Meldung'))
        writer.writerows(findings)
    return f'{count} Artikel geprüft. {len(findings)} Befunde.\nBericht: {output}'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('datei', nargs='?')
    args = parser.parse_args()
    if args.datei:
        try:
            print(run(args.datei))
        except (OSError, ValueError, csv.Error) as exc:
            parser.exit(2, f'Fehler: {exc}\n')
    else:
        import tkinter as tk
        from tkinter import filedialog, messagebox
        root = tk.Tk()
        root.withdraw()
        path = filedialog.askopenfilename(title='Artikel-CSV auswählen', filetypes=[('CSV / TSV', '*.csv *.tsv'), ('Alle Dateien', '*.*')])
        if path:
            try:
                messagebox.showinfo('Artikelprüfung', run(path))
            except (OSError, ValueError, csv.Error) as exc:
                messagebox.showerror('Prüfung fehlgeschlagen', str(exc))
        root.destroy()


if __name__ == '__main__':
    main()
