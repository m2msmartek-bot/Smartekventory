#!/bin/sh
set -eu
D=$(mktemp -d)
trap 'kill "$PID" 2>/dev/null || true; rm -rf "$D"' EXIT
cp /app/smartekventory/rechtliches.php /app/smartekventory/auth.php "$D/"
mkdir "$D/data"
printf '%s\n' '<?php require __DIR__."/auth.php"; $_SESSION["ok"]=true; $_SESSION["t"]=time(); echo "ok";' > "$D/login.php"
php -S 127.0.0.1:18999 -t "$D" > "$D/log" 2>&1 & PID=$!
sleep 1
[ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:18999/rechtliches.php)" = 302 ]
curl -s -c "$D/cookies" http://127.0.0.1:18999/login.php >/dev/null
curl -s -b "$D/cookies" http://127.0.0.1:18999/rechtliches.php > "$D/page"
TOKEN=$(sed -n 's/.*name="token" value="\([^"]*\)".*/\1/p' "$D/page")
[ -n "$TOKEN" ]
[ "$(curl -s -o /dev/null -w '%{http_code}' -b "$D/cookies" -d 'token=bad&type=AGB' http://127.0.0.1:18999/rechtliches.php)" = 403 ]
curl -s -D "$D/headers" -o /dev/null -b "$D/cookies" --data-urlencode "token=$TOKEN" --data-urlencode 'type=AGB' --data-urlencode 'status=Entwurf' --data-urlencode 'channel=Testshop' --data-urlencode 'country=DE' --data-urlencode 'language=Deutsch' --data-urlencode 'content=<script>Test</script>' http://127.0.0.1:18999/rechtliches.php
 grep -q '303 See Other' "$D/headers"
URL=$(sed -n 's/^Location: \(.*\)\r$/\1/p' "$D/headers")
curl -s -b "$D/cookies" "http://127.0.0.1:18999/$URL" > "$D/page"
grep -q '&lt;script&gt;Test&lt;/script&gt;' "$D/page"
[ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:18999/data/rechtstexte-private.php)" = 404 ]
ID=$(sed -n 's/.*name="id" value="\([^"]*\)".*/\1/p' "$D/page")
REV=$(sed -n 's/.*name="revision" value="\([^"]*\)".*/\1/p' "$D/page")
[ -n "$ID" ] && [ -n "$REV" ]
[ "$(curl -s -o /dev/null -w '%{http_code}' -b "$D/cookies" --data-urlencode "token=$TOKEN" --data-urlencode "id=$ID" --data-urlencode 'revision=stale' --data-urlencode 'type=AGB' --data-urlencode 'status=Entwurf' --data-urlencode 'channel=Testshop' --data-urlencode 'country=DE' --data-urlencode 'language=Deutsch' --data-urlencode 'content=neu' http://127.0.0.1:18999/rechtliches.php)" = 409 ]
echo 'Rechtstexte HTTP checks passed'
