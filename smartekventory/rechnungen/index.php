<?php
// Rechnungen (Testansicht): Aufbau wie ein Rechnungsprogramm, nur mit Testdaten.
// Später werden die Testdaten durch Daten aus der easybill-REST-API ersetzt.
require_once __DIR__ . '/../auth.php';
if (!is_authed()) { header('Location: ../index.php'); exit; }
?><!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Rechnungssystem EasySmartek · Smartekventory</title>
<link rel="stylesheet" href="rechnungen.css?v=20261128-2"><link rel="stylesheet" href="letterhead.css?v=20261128-2">
<style>.settings-nav{margin:2px 0 4px 9px}.settings-nav summary{list-style:none;cursor:pointer;padding:7px 9px;display:flex;justify-content:space-between;border-radius:7px;font-size:13px;font-weight:600}.settings-nav summary::-webkit-details-marker{display:none}.settings-nav summary:hover{background:#f1f6f8}.settings-links{border-left:1px solid #dce7eb;margin-left:11px;padding-left:5px}.settings-links a{font-size:12px}.settings-action{display:inline-block;padding:9px 14px;background:#1f6f8b;color:#fff;border-radius:6px;text-decoration:none;font-weight:600}.settings-panel{max-width:800px}.settings-panel p{line-height:1.6}.settings-nav summary:focus-visible{outline:3px solid #f2b705;outline-offset:2px}.paper{container-type:inline-size;overflow:hidden}.stationery-layer{position:absolute;inset:0;pointer-events:none;z-index:0}.stationery-shape,.stationery-text{position:absolute;display:block}.stationery-layer img{object-fit:fill}.paper>:not(.stationery-layer):not(.ft){position:relative;z-index:1}.paper>.ft{z-index:1}</style></head><body>
<div id="app"><p class="mut" style="padding:20px">Wird geladen …</p></div>
<noscript>Bitte JavaScript aktivieren.</noscript>
<script src="settings-core.js?v=20261128-3"></script>
<script src="paginate.js?v=20261128-3"></script>
<script src="builder-background-preview.js?v=20261128-2"></script>
<script src="builder-background-controls.js?v=20261128-1"></script>
<script src="stationery-presets.js?v=20261128-1"></script>
<script src="rechnungen.js?v=20261128-12"></script>
</body></html>
