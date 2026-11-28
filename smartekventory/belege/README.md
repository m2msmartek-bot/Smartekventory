# Belege: Einstellungen und Briefpapier

Menügruppe „Belege“ in Smartekventory (seit 28.11.2026), beide Seiten hinter der vorhandenen Anmeldung.

- `einstellungen.php` / `einstellungen.js`: Einstellungen mit Geltungsbereichen (Mandant, Shop, Dokumentart, Sprache, Vorlage) und Herkunftsanzeige. Kern aus ERP-PR #755 (`lib/settings-scope-resolution.ts`, `app/settings-scope-workspace.tsx`).
- `briefpapier.php` / `briefpapier.js`: Briefpapier-Editor mit Vorschau vor dem Speichern, neuen Profilen und Bildtausch. Kern aus ERP-PR #757 (`app/stationery-profile-editor.tsx`, `lib/stationery-profile.mjs`). Voreinstellungen für DieBallerei, Filtertueten24, Glandium, Rohrreinigungsschlauch24 und M&M Smartek.
- `api.php`, `belege-lib.php`: Lesen und Speichern. Schreiben nur mit Sitzungstoken, jede Änderung als neue Revision mit Grund, Zeitpunkt, erwarteter Revision (Konfliktschutz) und Anfragekennung (Wiederholschutz). Maskierte Werte wie `<redacted>` und Bankdaten im Briefpapier werden abgewiesen.

## Speicher

In `data/` (nicht in Git), mit Sperrkopf wie die Teamdaten: `belege-einstellungen-private.php`, `belege-briefpapier-private.php`, `belege-bild-<sha256>.php`.

## Nicht in Git

`vorlagen/*.png` (Logos und Dekoration der Marken) liegen nur auf dem Server und lokal. Für einen Neuaufbau aus der privaten Sicherung einspielen.

## Bauen

Die `.js`-Dateien sind gebündelt. Neu bauen mit `quellen/build.mjs` (esbuild) in einem ERP-Checkout, der PR #755 und #757 enthält; die beiden Einstiegsdateien aus `quellen/` nach `app/` legen. Die Voreinstellungen stammen aus `deploy/hetzner/einvoice-stationery.json` und werden `briefpapier.js` als `window.VORLAGEN` vorangestellt.

## Grenzen

Reine Ablage: Smartekventory erzeugt keine Rechnungen, die Werte werden noch nirgends angewandt. Ein gemeinsamer Zugang, daher Akteur „gemeinsamer-zugang“ im Protokoll. Lokal mit PHP 8.3 und Chrome geprüft (Anmeldung, Speichern, Wiederholung, Konflikt, Ablehnungen); auf dem Server am 28.11.2026 hochgeladen, Anmeldeschutz von außen bestätigt.

## Dokumentenbuilder2 (Belegvorlagen aus ErpCorePro)

- Seite `dokumentenbuilder2.php`, Bundle `dokumentenbuilder2.js` aus `quellen/belege-dokumentenbuilder2-entry.tsx`
  (nutzt `TemplateFields`, anpassbares Layout und `renderAdaptiveInvoice` aus mm-smart-erp, Zweig develop).
- Speicherung: `data/belege-vorlagen-private.php` über `api.php` (`?bereich=vorlagen`, Aktion `saveTemplate`, Revisionen, 409 bei Konflikt, keine echten IBANs).
- PDF-Vorschau im Browser mit Testdaten und Schrift `schrift/DejaVuSans.ttf` (Lizenz: `schrift/LICENSE_DEJAVU`).
- „Dokumentenbuilder1“ ist der bisherige Briefpapier-Editor (`briefpapier.php`).
