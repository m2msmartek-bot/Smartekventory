<?php
// Belege · Einstellungen, abgesichert über die Smartekventory-Anmeldung.
require_once __DIR__ . '/../auth.php';
if (!is_authed()) { header('Location: ../index.php'); exit; }
if (empty($_SESSION['up'])) { $_SESSION['up'] = bin2hex(random_bytes(16)); }
?><!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Einstellungen · Belege · Smartekventory</title>
<link rel="stylesheet" href="belege.css?v=20261128-1">
</head><body>
<div id="root" data-token="<?= htmlspecialchars($_SESSION['up'], ENT_QUOTES, 'UTF-8') ?>"><p class="note">Einstellungen wird geladen …</p></div>
<noscript>Bitte JavaScript aktivieren.</noscript>
<script src="einstellungen.js?v=20261128-1"></script>
</body></html>
