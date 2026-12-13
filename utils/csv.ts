import fs from 'fs';
import path from 'path';

const OUTPUT_DIR = path.resolve(__dirname, '..', 'output');

// Today's date as YYYY-MM-DD in the local time zone, e.g. 2026-10-02
export function todayDate(): string {
    return new Date().toLocaleDateString('en-CA');
}

// A value with a comma, a quote or a line break must be wrapped in quotes, and a quote inside doubled
function csvValue(value: string): string {
    return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(headers: string[], rows: string[][]): string {
    return [headers, ...rows].map(row => row.map(csvValue).join(',')).join('\n') + '\n';
}

// Saves the Self Statement as output/self_statement_<date>.csv and returns the file path
export function saveSelfStatementCsv(headers: string[], rows: string[][]): string {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    const file = path.join(OUTPUT_DIR, `self_statement_${todayDate()}.csv`);
    fs.writeFileSync(file, toCsv(headers, rows), 'utf8');
    return file;
}
