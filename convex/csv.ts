// Shared CSV parsing for visit and project equipment imports.

export const MAX_CSV_LENGTH = 1_000_000;
export const MAX_CSV_ROWS = 500;

export type ParsedCsv = {
  headers: string[];
  rows: string[][];
  errors: string[];
};

export function parseCsv(csv: string): ParsedCsv {
  const errors: string[] = [];
  if (csv.length > MAX_CSV_LENGTH)
    return {
      headers: [],
      rows: [],
      errors: ["File must be smaller than 1 MB."],
    };
  const records: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < csv.length; i += 1) {
    const char = csv[i];
    if (quoted) {
      if (char === '"' && csv[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') {
      if (cell.length > 0)
        errors.push(`Unexpected quote near character ${i + 1}.`);
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && csv[i + 1] === "\n") i += 1;
      row.push(cell);
      cell = "";
      if (row.some((value) => value.trim() !== "")) records.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) errors.push("A quoted value is not closed.");
  row.push(cell);
  if (row.some((value) => value.trim() !== "")) records.push(row);
  const headers = (records.shift() ?? []).map((header) => header.trim());
  if (headers.length === 0 || headers.every((header) => !header))
    errors.push("Add a header row and at least one equipment row.");
  if (headers.some((header) => !header))
    errors.push("Every column needs a heading.");
  if (
    new Set(headers.map((header) => header.toLowerCase())).size !==
    headers.length
  )
    errors.push("Column headings must be unique.");
  if (records.length === 0) errors.push("Add at least one equipment row.");
  if (records.length > MAX_CSV_ROWS)
    errors.push(
      `Import no more than ${MAX_CSV_ROWS} equipment rows at a time.`,
    );
  records.forEach((values, index) => {
    if (values.length !== headers.length)
      errors.push(
        `Row ${index + 2} has ${values.length} values but ${headers.length} columns.`,
      );
  });
  return { headers, rows: records, errors };
}
