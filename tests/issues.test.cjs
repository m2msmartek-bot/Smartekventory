const test = require('node:test');
const assert = require('node:assert/strict');
const {conv} = require('../smartekventory/convert.js');
const {issueMatches, issueCounts} = require('../smartekventory/issues.js');
test('issues import keeps the complete message and tolerates absent optional columns', () => {
  const message = 'A'.repeat(200) + ' Ende';
  const csv = 'ASIN;SKU;Produktname;Bestand;Schweregrad;Code;Meldung;Removal-Risiko;Relevanz (Brutto-Umsatz 6 Monate in EUR)\nB012;SKU-1;Artikel;2;Info;123;'+message+';Nein;12,50';
  const issue = conv.issues(csv).issues[0];
  assert.equal(issue.msg, message);
  assert.equal(issue.rel, 12.5);
  assert.equal(issue.asin, 'B012');
});
test('severity, code and positive stock filters combine', () => {
  const rows = [{grad:'Warnung',code:'123',bestand:2},{grad:'Warnung',code:'123',bestand:0},{grad:'Info',code:'123',bestand:1},{grad:'Warnung',code:'456',bestand:2}];
  const f={severity:'Warnung',code:'123',inStock:true};
  assert.deepEqual(rows.filter(x=>issueMatches(x,f)), [rows[0]]);
  assert.equal(issueMatches({grad:'Info', code:'123'}, {inStock:true}), false);
});
test('separates errors, warnings, info and unknown severities', () => {
  assert.deepEqual(issueCounts([{grad:'Fehler'},{grad:'Warnung'},{grad:'Info'},{grad:''}]), {error:1, warning:1, info:1, other:1});
});
