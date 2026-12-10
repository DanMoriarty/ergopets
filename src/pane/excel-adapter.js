// The only code that talks to Excel. It listens for two *signals*:
//   - a worksheet changed  -> onEdit()            (no address, no values)
//   - the selection moved  -> onSelect(address)   (address text only, e.g. "B7")
// It never reads cell values, never loads ranges and never writes to the
// workbook. Event args are not inspected beyond `address`.

export const REQUIRED_SET = ['ExcelApi', '1.9'];

export async function connectExcel({ onEdit, onSelect }) {
  const Office = globalThis.Office;
  if (!Office || typeof Office.onReady !== 'function') return { mode: 'browser' };
  const info = await Office.onReady();
  if (!info || info.host !== Office.HostType.Excel) return { mode: 'browser' };
  if (!Office.context.requirements.isSetSupported(...REQUIRED_SET)) return { mode: 'excel-no-events' };
  await globalThis.Excel.run(async (context) => {
    const sheets = context.workbook.worksheets;
    sheets.onChanged.add(async () => { onEdit(); });
    sheets.onSelectionChanged.add(async (e) => { onSelect(String(e.address || '')); });
    await context.sync();
  });
  return { mode: 'excel' };
}
