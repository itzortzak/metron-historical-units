// Portable UTF-8 research exports. Numbers remain unrounded, with decimal dots.
export const EXPORT_SCHEMA = 1;

/** Protect text cells against spreadsheet formula interpretation.
 * @param {unknown} value
 */
export function csvCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Non-finite export number");
    return String(value);
  }
  if (typeof value === "boolean") return String(value);
  let text = typeof value === "string" ? value : JSON.stringify(value);
  if (/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/u.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

/** @param {string[]} columns @param {Record<string, unknown>[]} rows */
export function toCsv(columns, rows) {
  return "\uFEFF" + [columns.map(csvCell).join(","), ...rows.map(row=>columns.map(key=>csvCell(row[key])).join(","))].join("\r\n") + "\r\n";
}

/** @param {string} kind @param {unknown} payload */
export function toJson(kind, payload) {
  return JSON.stringify({schema_version:EXPORT_SCHEMA, application:"METRON", edition:"v3 development", kind, generated_at:new Date().toISOString(), data:payload},null,2)+"\n";
}
