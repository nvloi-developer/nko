import { Readable } from 'node:stream';

export const SPREADSHEET_EXPORTER = Symbol('SPREADSHEET_EXPORTER');

export interface SpreadsheetColumn<T> {
  header: string;
  width?: number;
  value: (row: T) => string | number | Date | null | undefined;
}

export interface SpreadsheetExporter {
  /** Streams an .xlsx workbook with a single sheet. */
  export<T>(sheetName: string, columns: readonly SpreadsheetColumn<T>[], rows: AsyncIterable<T> | Iterable<T>): Readable;
}
