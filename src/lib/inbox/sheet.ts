// A list of amounts the assistant put together: how it reads when copied, and as a spreadsheet file.
// The total is always added up here, never by the AI.

import { money, total } from "@/lib/inbox/details";

export type SheetRow = { person: string; label: string; amount: number | null; date: string };
export type Sheet = { title: string; rows: SheetRow[] };

export const sheetTotal = (sheet: Sheet) => total(sheet.rows.map((r) => r.amount));
export const sheetBlanks = (sheet: Sheet) => sheet.rows.filter((r) => r.amount === null).length;

export function sheetText(sheet: Sheet): string {
  return [
    sheet.title,
    ...sheet.rows.map((r) => `${r.person}: ${r.label}, ${r.amount === null ? "______" : money(r.amount)} (${r.date})`),
    `Total: ${money(sheetTotal(sheet))}${sheetBlanks(sheet) ? " so far, blanks not included" : ""}`,
  ].join("\n");
}

// Names and labels come from other people's messages, so a cell that a spreadsheet would run as a formula
// is made plain text.
function cell(value: string): string {
  const safe = /^\s*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function sheetCsv(sheet: Sheet): string {
  const rows = [
    ["Person", "Item", "Date", "Amount"].map(cell),
    ...sheet.rows.map((r) => [cell(r.person), cell(r.label), cell(r.date), r.amount === null ? "" : r.amount.toFixed(2)]),
    [cell("Total"), "", "", sheetTotal(sheet).toFixed(2)],
  ];
  return rows.map((r) => r.join(",")).join("\r\n");
}
