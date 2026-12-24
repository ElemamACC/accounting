import { describe, expect, it } from 'vitest';
import {
  ARCHIVE_EXERCISES,
  ARCHIVE_FOLDERS,
  INITIAL_MASTER_INDEX,
  evaluateArchiveExercise
} from '../src/domain/archiveLab.js';
import {
  buildArchiveFoldersZip,
  buildExcelTemplate
} from '../src/domain/generators.js';

describe('Batch 3A: Accounting Archive Lab, Naming Rules, ZIP & Excel (.xlsx) Templates', () => {
  it('defines the standard 00_Master_Index, 01_Companies (5 subfolders), and 02_Personal_Files tree', () => {
    const ids = ARCHIVE_FOLDERS.map((f) => f.id);
    expect(ids).toContain('00_Master_Index');
    expect(ids).toContain('01_Companies/Customers');
    expect(ids).toContain('01_Companies/Suppliers');
    expect(ids).toContain('01_Companies/Treasury');
    expect(ids).toContain('01_Companies/Banks');
    expect(ids).toContain('01_Companies/Reports');
    expect(ids).toContain('02_Personal_Files');
    expect(INITIAL_MASTER_INDEX.length).toBeGreaterThanOrEqual(5);
  });

  it('grades standard YYYY-MM-DD_Section_Party_Number.pdf file naming and folder placement accurately', () => {
    const ex1 = ARCHIVE_EXERCISES[0]!;

    const perfect = evaluateArchiveExercise(
      ex1,
      '2026-02-12_Sales_AlWaha_INV105.pdf',
      '01_Companies/Customers'
    );
    expect(perfect.passed).toBe(true);
    expect(perfect.score).toBe(100);
    expect(perfect.errors).toHaveLength(0);

    const wrongFolder = evaluateArchiveExercise(
      ex1,
      '2026-02-12_Sales_AlWaha_INV105.pdf',
      '01_Companies/Suppliers'
    );
    expect(wrongFolder.passed).toBe(false);
    expect(wrongFolder.errors).toContain('WRONG_FOLDER');

    const badFormat = evaluateArchiveExercise(
      ex1,
      'invoice_105.pdf',
      '01_Companies/Customers'
    );
    expect(badFormat.passed).toBe(false);
    expect(badFormat.errors).toContain('INVALID_FORMAT');
  });

  it('generates a valid PK ZIP archive containing the complete folder structure', () => {
    const zipBytes = buildArchiveFoldersZip();
    expect(zipBytes[0]).toBe(0x50); // 'P'
    expect(zipBytes[1]).toBe(0x4b); // 'K'
    const textContent = new TextDecoder('latin1').decode(zipBytes);
    expect(textContent).toContain('00_Master_Index/README.txt');
    expect(textContent).toContain('01_Companies/Customers/.keep');
    expect(textContent).toContain('01_Companies/Suppliers/.keep');
    expect(textContent).toContain('01_Companies/Treasury/.keep');
    expect(textContent).toContain('01_Companies/Banks/.keep');
    expect(textContent).toContain('01_Companies/Reports/.keep');
    expect(textContent).toContain('02_Personal_Files/.keep');
  });

  it('generates valid OpenXML (.xlsx) templates with active Excel formulas', () => {
    const masterTpl = buildExcelTemplate('master_index');
    expect(masterTpl.fileName.endsWith('.xlsx')).toBe(true);
    expect(masterTpl.bytes[0]).toBe(0x50);
    expect(masterTpl.bytes[1]).toBe(0x4b);
    const masterText = new TextDecoder('latin1').decode(masterTpl.bytes);
    expect(masterText).toContain('xl/worksheets/sheet1.xml');
    expect(masterText).toContain('COUNTA(A2:A3)');
    expect(masterText).toContain('SUM(G2:G3)');

    const journalTpl = buildExcelTemplate('journal');
    const journalText = new TextDecoder('latin1').decode(journalTpl.bytes);
    expect(journalText).toContain('SUM(E2:E3)');
    expect(journalText).toContain('IF(E4=F4');

    const tbTpl = buildExcelTemplate('trial_balance');
    const tbText = new TextDecoder('latin1').decode(tbTpl.bytes);
    expect(tbText).toContain('SUM(C2:C3)');
  });
});
