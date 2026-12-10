// Stand-in for office.js in tests. It behaves like Excel's event API and logs
// every property the add-in touches, so tests can prove that ErgoPets never
// reads cell values, never loads ranges and never writes to the workbook.
(function () {
  const log = [];
  const handlers = { changed: [], selection: [] };
  const watch = (name, obj) => new Proxy(obj, {
    get(t, k) { if (typeof k === 'string') log.push(`${name}.${k}`); return t[k]; },
  });
  const worksheets = watch('worksheets', {
    onChanged: { add: (h) => { handlers.changed.push(h); return { remove() {} }; } },
    onSelectionChanged: { add: (h) => { handlers.selection.push(h); return { remove() {} }; } },
  });
  const workbook = watch('workbook', { worksheets });
  const context = watch('context', { workbook, sync: async () => {} });
  const host = (window.__MOCK_HOST__ ?? 'Excel');
  window.Office = {
    HostType: { Excel: 'Excel' },
    onReady: () => Promise.resolve({ host, platform: 'PC' }),
    context: {
      requirements: { isSetSupported: (n, v) => window.__MOCK_SUPPORTED__ ?? true },
      officeTheme: window.__MOCK_THEME__ ? { bodyBackgroundColor: window.__MOCK_THEME__ } : undefined,
    },
  };
  window.Excel = { run: async (cb) => cb(context) };
  const eventArgs = (name, fields) => watch(name, fields);
  window.__mock = {
    log,
    handlers,
    fireChange() {
      handlers.changed.forEach((h) => h(eventArgs('changeEvent', {
        address: 'B7', changeType: 'RangeEdited', type: 'WorksheetChanged', worksheetId: '{1}',
        details: { valueBefore: 'SECRET-BEFORE', valueAfter: 'SECRET-AFTER' },
        getRange: () => { log.push('changeEvent.getRange()'); },
      })));
    },
    fireSelect(address) {
      handlers.selection.forEach((h) => h(eventArgs('selectEvent', { address, type: 'WorksheetSelectionChanged', worksheetId: '{1}' })));
    },
  };
})();
