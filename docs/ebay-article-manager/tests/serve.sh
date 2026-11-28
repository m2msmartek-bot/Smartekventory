set -eu
mkdir -p /tmp/web/ebay /tmp/private-articles
cp -r /app/ebay/articles /tmp/web/ebay/
cp /app/tests/fixtures/auth.php /tmp/web/auth.php
cat > /tmp/web/test-login.php <<'PHP'
<?php
require __DIR__.'/auth.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {http_response_code(405);exit;}
$_SESSION['ok']=true;$_SESSION['t']=time();
PHP
export SMARTEKVENTORY_ARTICLES_DIR=/tmp/private-articles
exec php -S 0.0.0.0:18774 -t /tmp/web
