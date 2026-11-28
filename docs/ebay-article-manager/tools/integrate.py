"""Prepare a narrow navigation patch against a fresh Smartekventory app.php copy."""
from pathlib import Path
import argparse

def integrate(source: str) -> str:
    if 'data-t="ebay_artikelverwaltung"' in source:
        raise ValueError('Article navigation already exists; inspect instead of overwriting')
    anchor = '<div class="grp">eBay</div>'
    if source.count(anchor) != 1 or source.count('</main>') != 1 or source.count('</body>') != 1:
        raise ValueError('Unexpected shell structure; manual review required')
    button = '<button type="button" data-t="ebay_artikelverwaltung" data-titel="eBay · Artikel &amp; Vorlagen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 3h16v18H4zM8 7h8M8 11h8M8 15h5"/></svg>Artikel &amp; Vorlagen</button>'
    pane = '<section class="pane" id="p_ebay_artikelverwaltung" hidden><iframe title="eBay · Artikel und Vorlagen" id="ebay-articles-frame" style="width:100%;height:calc(100vh - 150px);min-height:560px;border:0" data-src="ebay/articles/index.php"></iframe></section>'
    return source.replace(anchor, anchor + button, 1).replace('</main>', pane + '</main>', 1).replace('</body>', '<script src="ebay/articles/integration.js"></script></body>', 1)

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    if args.destination.exists():
        raise SystemExit('Destination exists; refusing to replace it')
    args.destination.write_text(integrate(args.source.read_text(encoding='utf-8-sig')), encoding='utf-8')
