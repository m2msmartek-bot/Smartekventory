(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SmkInventoryFilters = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  function quantity(value) {
    if (value === null || value === undefined || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  function matches(value, choice, zeroChoice) {
    if (!choice || choice === 'all') return true;
    const n = quantity(value);
    if (n === null) return false;
    return choice === 'yes' || choice === 'positive' ? n > 0 : choice === zeroChoice ? n === 0 : true;
  }
  function isSummaryRow(row) {
    return String(row.sku || "").trim().toLowerCase() === "summe" &&
      !String(row.asin || "").trim() && !String(row.titel || "").trim();
  }
  function filterInventory(rows, filters = {}) {
    return rows.filter(row => matches(row.verf, filters.availability, 'none') &&
      matches(row.inb, filters.inbound, 'no') && matches(row.unf, filters.unsellable, 'no'));
  }
  return {filterInventory, isSummaryRow};
});
