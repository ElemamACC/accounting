// Zero-dependency binary builders for valid ZIP archives and real OpenXML (.xlsx) workbooks with live Excel formulas

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipEntryInput {
  path: string;
  content: Uint8Array | string;
}

export function buildZipArchive(entries: ZipEntryInput[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path.replace(/^\/+/, ''));
    const dataBytes =
      typeof entry.content === 'string' ? encoder.encode(entry.content) : entry.content;
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // Store (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x21, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x21, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const p of localParts) {
    out.set(p, cursor);
    cursor += p.length;
  }
  for (const p of centralParts) {
    out.set(p, cursor);
    cursor += p.length;
  }
  out.set(eocd, cursor);
  return out;
}

export function buildArchiveFoldersZip(): Uint8Array {
  const readmeText =
    'ElemamACC Standard Accounting Folder Structure\r\n' +
    'Naming Rule: YYYY-MM-DD_Section_Party_Number.pdf\r\n';
  return buildZipArchive([
    { path: '00_Master_Index/README.txt', content: readmeText },
    { path: '01_Companies/Customers/.keep', content: 'Customers folder' },
    { path: '01_Companies/Suppliers/.keep', content: 'Suppliers folder' },
    { path: '01_Companies/Treasury/.keep', content: 'Treasury folder' },
    { path: '01_Companies/Banks/.keep', content: 'Banks folder' },
    { path: '01_Companies/Reports/.keep', content: 'Reports folder' },
    { path: '02_Personal_Files/.keep', content: 'Personal & HR files folder' }
  ]);
}

type CellSpec =
  | { type: 'str'; value: string }
  | { type: 'num'; value: number }
  | { type: 'formula'; formula: string; cachedValue?: number };

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function colLetter(indexZeroBased: number): string {
  let n = indexZeroBased + 1;
  let s = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function buildWorksheetXml(rows: CellSpec[][]): string {
  const rowXmls: string[] = [];
  rows.forEach((row, rIdx) => {
    const rowNum = rIdx + 1;
    const cellsXml: string[] = [];
    row.forEach((cell, cIdx) => {
      const ref = `${colLetter(cIdx)}${rowNum}`;
      if (cell.type === 'str') {
        cellsXml.push(
          `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(cell.value)}</t></is></c>`
        );
      } else if (cell.type === 'num') {
        cellsXml.push(`<c r="${ref}"><v>${cell.value}</v></c>`);
      } else {
        const cached =
          cell.cachedValue !== undefined ? `<v>${cell.cachedValue}</v>` : '';
        cellsXml.push(
          `<c r="${ref}"><f>${escapeXml(cell.formula)}</f>${cached}</c>`
        );
      }
    });
    rowXmls.push(`<row r="${rowNum}">${cellsXml.join('')}</row>`);
  });

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<sheetData>${rowXmls.join('')}</sheetData>` +
    '</worksheet>'
  );
}

function buildSingleSheetXlsx(sheetName: string, rows: CellSpec[][]): Uint8Array {
  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '</Types>';

  const rootRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const workbook =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets><sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets>` +
    '</workbook>';

  const workbookRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '</Relationships>';

  const sheetXml = buildWorksheetXml(rows);

  return buildZipArchive([
    { path: '[Content_Types].xml', content: contentTypes },
    { path: '_rels/.rels', content: rootRels },
    { path: 'xl/workbook.xml', content: workbook },
    { path: 'xl/_rels/workbook.xml.rels', content: workbookRels },
    { path: 'xl/worksheets/sheet1.xml', content: sheetXml }
  ]);
}

export type ExcelTemplateId = 'master_index' | 'journal' | 'trial_balance';

export function buildExcelTemplate(templateId: ExcelTemplateId): {
  fileName: string;
  bytes: Uint8Array;
} {
  if (templateId === 'master_index') {
    const rows: CellSpec[][] = [
      [
        { type: 'str', value: 'Ref_Code' },
        { type: 'str', value: 'Date' },
        { type: 'str', value: 'Section' },
        { type: 'str', value: 'Party' },
        { type: 'str', value: 'Folder' },
        { type: 'str', value: 'File_Name' },
        { type: 'str', value: 'Amount_LYD' }
      ],
      [
        { type: 'str', value: 'ARC-2026-001' },
        { type: 'str', value: '2026-02-01' },
        { type: 'str', value: 'Banks' },
        { type: 'str', value: 'Jumhouria' },
        { type: 'str', value: '01_Companies/Banks' },
        { type: 'str', value: '2026-02-01_Banks_Jumhouria_DEP001.pdf' },
        { type: 'num', value: 60000 }
      ],
      [
        { type: 'str', value: 'ARC-2026-002' },
        { type: 'str', value: '2026-02-03' },
        { type: 'str', value: 'Purchases' },
        { type: 'str', value: 'AlOfoq' },
        { type: 'str', value: '01_Companies/Suppliers' },
        { type: 'str', value: '2026-02-03_Purchases_AlOfoq_PUR501.pdf' },
        { type: 'num', value: 20000 }
      ],
      [
        { type: 'str', value: 'TOTAL' },
        { type: 'str', value: '' },
        { type: 'str', value: '' },
        { type: 'str', value: '' },
        { type: 'str', value: 'Documents Count:' },
        { type: 'formula', formula: 'COUNTA(A2:A3)', cachedValue: 2 },
        { type: 'formula', formula: 'SUM(G2:G3)', cachedValue: 80000 }
      ]
    ];
    return {
      fileName: '00_Master_Index_Template.xlsx',
      bytes: buildSingleSheetXlsx('Master_Index', rows)
    };
  }

  if (templateId === 'journal') {
    const rows: CellSpec[][] = [
      [
        { type: 'str', value: 'Entry_No' },
        { type: 'str', value: 'Date' },
        { type: 'str', value: 'Account_Code' },
        { type: 'str', value: 'Account_Name' },
        { type: 'str', value: 'Debit_LYD' },
        { type: 'str', value: 'Credit_LYD' }
      ],
      [
        { type: 'str', value: 'JE-01' },
        { type: 'str', value: '2026-02-01' },
        { type: 'str', value: '1010' },
        { type: 'str', value: 'Cash at Bank' },
        { type: 'num', value: 60000 },
        { type: 'num', value: 0 }
      ],
      [
        { type: 'str', value: 'JE-01' },
        { type: 'str', value: '2026-02-01' },
        { type: 'str', value: '3010' },
        { type: 'str', value: 'Share Capital' },
        { type: 'num', value: 0 },
        { type: 'num', value: 60000 }
      ],
      [
        { type: 'str', value: 'TOTAL' },
        { type: 'str', value: '' },
        { type: 'str', value: '' },
        { type: 'formula', formula: 'IF(E4=F4,"BALANCED","UNBALANCED")', cachedValue: 0 },
        { type: 'formula', formula: 'SUM(E2:E3)', cachedValue: 60000 },
        { type: 'formula', formula: 'SUM(F2:F3)', cachedValue: 60000 }
      ]
    ];
    return {
      fileName: 'Journal_Entries_Template.xlsx',
      bytes: buildSingleSheetXlsx('Journal_Entries', rows)
    };
  }

  const rows: CellSpec[][] = [
    [
      { type: 'str', value: 'Account_Code' },
      { type: 'str', value: 'Account_Name' },
      { type: 'str', value: 'Debit_Balance' },
      { type: 'str', value: 'Credit_Balance' }
    ],
    [
      { type: 'str', value: '1010' },
      { type: 'str', value: 'Cash at Bank' },
      { type: 'num', value: 60000 },
      { type: 'num', value: 0 }
    ],
    [
      { type: 'str', value: '3010' },
      { type: 'str', value: 'Share Capital' },
      { type: 'num', value: 0 },
      { type: 'num', value: 60000 }
    ],
    [
      { type: 'str', value: 'TOTAL' },
      { type: 'formula', formula: 'IF(C4=D4,"BALANCED","UNBALANCED")', cachedValue: 0 },
      { type: 'formula', formula: 'SUM(C2:C3)', cachedValue: 60000 },
      { type: 'formula', formula: 'SUM(D2:D3)', cachedValue: 60000 }
    ]
  ];
  return {
    fileName: 'Trial_Balance_Template.xlsx',
    bytes: buildSingleSheetXlsx('Trial_Balance', rows)
  };
}
