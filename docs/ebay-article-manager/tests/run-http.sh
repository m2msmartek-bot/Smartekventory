set -eu
mkdir -p /tmp/web/ebay /tmp/private-articles
cp -r /app/ebay/articles /tmp/web/ebay/
cp /app/tests/fixtures/auth.php /tmp/web/auth.php
cat > /tmp/web/test-login.php <<'PHP'
<?php
// Synthetic session fixture, only installed in the ephemeral test container.
require __DIR__.'/auth.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {http_response_code(405);exit;}
$_SESSION['ok']=true;$_SESSION['t']=time();
PHP
SMARTEKVENTORY_ARTICLES_DIR=/tmp/private-articles php -S 127.0.0.1:18774 -t /tmp/web >/tmp/php-test.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
php -r 'for($i=0;$i<100;$i++){if(@fsockopen("127.0.0.1",18774)){exit(0);}usleep(50000);}exit(1);'
php /app/tests/http-test.php
