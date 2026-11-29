(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SmkIssues = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  function issueMatches(row, filters = {}) {
    return (!filters.severity || String(row.grad || '') === filters.severity) &&
      (!filters.code || String(row.code || '').trim() === filters.code) &&
      (!filters.inStock || Number(row.bestand) > 0);
  }
  function issueCounts(rows) {
    const counts = {error:0, warning:0, info:0, other:0};
    rows.forEach(row => {
      const severity = String(row.grad || '').trim().toLowerCase();
      const key = severity === 'fehler' ? 'error' : severity === 'warnung' ? 'warning' : severity === 'info' ? 'info' : 'other';
      counts[key]++;
    });
    return counts;
  }
  return {issueMatches, issueCounts};
});
