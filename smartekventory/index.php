<?php
require_once __DIR__ . '/auth.php';
$cfg = require __DIR__ . '/config.php';

if (isset($_GET['logout'])) {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) { $p = session_get_cookie_params(); setcookie(session_name(), '', time() - 3600, $p['path'], $p['domain'] ?? '', $p['secure'], $p['httponly']); }
    session_destroy();
    header('Location: index.php'); exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Sperre nach zu vielen Fehlversuchen: 8 Versuche pro 15 Minuten und IP
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'x';
    $f = sys_get_temp_dir() . '/smv_' . md5($ip) . '.json';
    $st = @json_decode(@file_get_contents($f), true) ?: ['n' => 0, 't' => time()];
    if (time() - $st['t'] > 900) { $st = ['n' => 0, 't' => time()]; }
    if ($st['n'] >= 8) {
        $error = 'Zu viele Versuche. Bitte in 15 Minuten erneut probieren.';
    } elseif (!hash_equals($_SESSION['csrf'] ?? '', $_POST['csrf'] ?? '')) {
        $error = 'Die Seite war zu lange offen. Bitte erneut anmelden.';
    } else {
        $okUser = hash_equals($cfg['user'], (string)($_POST['user'] ?? ''));
        $okPass = password_verify((string)($_POST['pw'] ?? ''), $cfg['hash']);
        if ($okUser && $okPass) {
            session_regenerate_id(true);
            $_SESSION['ok'] = true; $_SESSION['t'] = time();
            @unlink($f);
            header('Location: index.php'); exit;
        }
        $st['n']++; @file_put_contents($f, json_encode($st));
        usleep(800000);
        $error = 'Benutzername oder Passwort stimmt nicht.';
    }
}

if (is_authed()) { require __DIR__ . '/app.php'; exit; }

$_SESSION['csrf'] = bin2hex(random_bytes(16));
?><!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Smartekventory</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3E%3Crect x='2' y='16' width='12' height='12' rx='2.5' fill='%23F2B705'/%3E%3Crect x='16' y='16' width='12' height='12' rx='2.5' fill='%230D2833'/%3E%3Crect x='9' y='2' width='12' height='12' rx='2.5' fill='%235DB4D3'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700&family=Instrument+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{--nav:#0D2833;--ink:#13232C;--mut:#5A6A73;--line:#DCE2E6;--accent:#F2B705;--bad:#BF3A2B;--badbg:#FBE9E6;--disp:'Bricolage Grotesque','Segoe UI',system-ui,sans-serif;--body:'Instrument Sans','Segoe UI',system-ui,sans-serif}
*{box-sizing:border-box}html,body{height:100%;margin:0}
body{background:var(--nav);font:15px/1.5 var(--body);color:var(--ink);display:grid;place-items:center;padding:20px}
.box{width:100%;max-width:380px;background:#fff;border-radius:14px;padding:30px 28px 26px;box-shadow:0 20px 50px rgba(0,0,0,.35)}
.brand{display:flex;align-items:center;gap:12px;font:700 24px/1 var(--disp);letter-spacing:-.01em;margin-bottom:6px;color:var(--nav)}
p.s{margin:0 0 22px;color:var(--mut)}
label{display:block;font-size:13px;font-weight:600;color:var(--mut);margin:0 0 5px}
input{width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:8px;font:inherit;background:#F4F6F7;color:var(--ink);margin-bottom:16px}
input:focus-visible{outline:2px solid var(--accent);outline-offset:1px;background:#fff}
button{width:100%;padding:12px;border:0;border-radius:8px;background:var(--nav);color:#fff;font:700 15px var(--body);cursor:pointer}
button:hover{opacity:.92}button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.err{background:var(--badbg);color:var(--bad);border-radius:8px;padding:10px 12px;font-size:14px;margin-bottom:16px}
</style></head><body>
<form class="box" method="post" action="index.php" autocomplete="on">
<div class="brand"><svg width="32" height="32" viewBox="0 0 30 30" aria-hidden="true"><rect x="2" y="16" width="12" height="12" rx="2.5" fill="#F2B705"/><rect x="16" y="16" width="12" height="12" rx="2.5" fill="#0D2833"/><rect x="9" y="2" width="12" height="12" rx="2.5" fill="#1F6F8B"/></svg>Smartekventory</div>
<p class="s">Bitte melde dich an.</p>
<?php if ($error): ?><div class="err" role="alert"><?= htmlspecialchars($error, ENT_QUOTES) ?></div><?php endif; ?>
<label for="user">Benutzername</label><input id="user" name="user" type="text" autocomplete="username" required autofocus>
<label for="pw">Passwort</label><input id="pw" name="pw" type="password" autocomplete="current-password" required>
<input type="hidden" name="csrf" value="<?= $_SESSION['csrf'] ?>">
<button type="submit">Anmelden</button>
</form></body></html>
