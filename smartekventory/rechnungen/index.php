<?php
// Rechnungen (Testansicht): Aufbau wie ein Rechnungsprogramm, nur mit Testdaten.
// Später werden die Testdaten durch Daten aus der easybill-REST-API ersetzt.
require_once __DIR__ . '/../auth.php';
if (!is_authed()) { header('Location: ../index.php'); exit; }
?><!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Rechnungssystem EasySmartek · Smartekventory</title>
<link rel="stylesheet" href="rechnungen.css?v=20261128-1">
</head><body>
<div id="app"><p class="mut" style="padding:20px">Wird geladen …</p></div>
<noscript>Bitte JavaScript aktivieren.</noscript>
<script src="rechnungen.js?v=20261128-1"></script>
</body></html>
