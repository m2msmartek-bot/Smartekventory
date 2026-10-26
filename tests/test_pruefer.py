import tempfile
import unittest
from pathlib import Path
from artikelpruefer import inspect_file, valid_gtin, run


class PrueferTests(unittest.TestCase):
    def test_checkdigit(self):
        self.assertTrue(valid_gtin('4006381333931'))
        self.assertTrue(valid_gtin('012345678905'))
        for value in ('4006381333932', '123', '４００６３８１３３３９３１', '1e12'):
            self.assertFalse(valid_gtin(value))

    def test_report_and_source_preserved(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'artikel.csv'
            content = 'SKU;EAN;Titel\nA;4006381333931;"Text; mit Trennzeichen"\nA;4006381333932;Test\n;;Test\n'
            path.write_text(content, encoding='utf-8-sig')
            count, findings = inspect_file(path)
            self.assertEqual(count, 3)
            self.assertEqual(len(findings), 4)
            run(path)
            run(path)
            self.assertEqual(len(list(Path(directory).glob('*pruefbericht*.csv'))), 2)
            self.assertEqual(path.read_text(encoding='utf-8-sig'), content)

    def test_encoding_and_delimiter(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'artikel.csv'
            path.write_bytes('Artikelnummer,GTIN,Titel\r\nA,4006381333931,Größe\r\n'.encode('cp1252'))
            self.assertEqual(inspect_file(path), (1, []))

    def test_missing_header_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'artikel.csv'
            path.write_text('Titel;Preis\nTest;2\n')
            with self.assertRaises(ValueError):
                inspect_file(path)


if __name__ == '__main__':
    unittest.main()
