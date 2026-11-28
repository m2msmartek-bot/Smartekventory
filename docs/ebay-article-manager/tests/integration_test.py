from importlib.util import spec_from_file_location, module_from_spec
from pathlib import Path
import unittest

spec = spec_from_file_location('integrate', Path(__file__).resolve().parents[1] / 'tools/integrate.py')
module = module_from_spec(spec)
spec.loader.exec_module(module)

class IntegrationTests(unittest.TestCase):
    def test_preserves_existing_sections(self):
        before = '<body><nav><div class="grp">eBay</div><button data-t="ebay_angebote">Angebote</button><div class="grp">Shopify</div></nav><main><section id="p_ebay_angebote">Altbestand</section></main></body>'
        after = module.integrate(before)
        self.assertIn('<section id="p_ebay_angebote">Altbestand</section>', after)
        self.assertIn('ebay/articles/index.php', after)
        self.assertLess(after.index('data-t="ebay_artikelverwaltung"'), after.index('<div class="grp">Shopify'))
        self.assertEqual(after.count('id="p_ebay_artikelverwaltung"'), 1)

    def test_duplicate_or_unrecognized_shell_rejected(self):
        before = '<body><div class="grp">eBay</div><main></main></body>'
        with self.assertRaises(ValueError): module.integrate(module.integrate(before))
        with self.assertRaises(ValueError): module.integrate('<body>Different shell</body>')

if __name__ == '__main__': unittest.main()
