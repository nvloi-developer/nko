import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { PassThrough, Readable } from 'node:stream';
import { SpreadsheetColumn, SpreadsheetExporter } from '../../application/ports/spreadsheet-exporter.port';

/** Streaming xlsx writer shared by Lead and Student exports (Open/Closed: only columns differ). */
@Injectable()
export class ExcelJsSpreadsheetExporter implements SpreadsheetExporter {
  export<T>(sheetName: string, columns: readonly SpreadsheetColumn<T>[], rows: AsyncIterable<T> | Iterable<T>): Readable {
    const stream = new PassThrough();
    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream, useStyles: true });
    const sheet = workbook.addWorksheet(sheetName, { views: [{ state: 'frozen', ySplit: 1 }] });
    sheet.columns = columns.map((c, i) => ({ header: c.header, key: String(i), width: c.width ?? 20 }));
    sheet.getRow(1).font = { bold: true };

    void (async () => {
      try {
        for await (const row of rows as AsyncIterable<T>) {
          sheet.addRow(columns.map((c) => c.value(row) ?? '')).commit();
        }
        sheet.commit();
        await workbook.commit();
      } catch (error) {
        stream.destroy(error as Error);
      }
    })();
    return stream;
  }
}
