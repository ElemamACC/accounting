import type { LocalizedText } from './types.js';

export type ArchiveFolderId =
  | '00_Master_Index'
  | '01_Companies/Customers'
  | '01_Companies/Suppliers'
  | '01_Companies/Treasury'
  | '01_Companies/Banks'
  | '01_Companies/Reports'
  | '02_Personal_Files';

export interface ArchiveFolderDef {
  id: ArchiveFolderId;
  label: LocalizedText;
  description: LocalizedText;
}

export interface ArchiveExercise {
  id: string;
  prompt: LocalizedText;
  date: string;
  sectionCode: string;
  partyCode: string;
  docNumber: string;
  expectedFolder: ArchiveFolderId;
  expectedFileName: string;
  hint: LocalizedText;
}

export interface ArchiveExerciseResult {
  score: number;
  passed: boolean;
  fileNameCorrect: boolean;
  folderCorrect: boolean;
  errors: ('INVALID_FORMAT' | 'WRONG_DATE' | 'WRONG_SECTION' | 'WRONG_PARTY' | 'WRONG_NUMBER' | 'WRONG_FOLDER')[];
}

export interface MasterIndexEntry {
  refCode: string;
  date: string;
  section: LocalizedText;
  party: LocalizedText;
  folder: ArchiveFolderId;
  fileName: string;
  amountLyd: string;
}

export const ARCHIVE_FOLDERS: ArchiveFolderDef[] = [
  {
    id: '00_Master_Index',
    label: { ar: '00_Master_Index (الفهرس المركزي)', en: '00_Master_Index (Central Index)' },
    description: {
      ar: 'يحتوي على ملف الفهرس الرئيسي الشامل لجميع المعاملات والمستندات المؤرشفة.',
      en: 'Holds the master index workbook linking all archived transactions and documents.'
    }
  },
  {
    id: '01_Companies/Customers',
    label: { ar: '01_Companies / عملاء (Customers)', en: '01_Companies / Customers' },
    description: {
      ar: 'فواتير المبيعات الصادرة، عقود العملاء، وإشعارات المبيعات.',
      en: 'Issued sales invoices, customer contracts, and sales credit notes.'
    }
  },
  {
    id: '01_Companies/Suppliers',
    label: { ar: '01_Companies / موردون (Suppliers)', en: '01_Companies / Suppliers' },
    description: {
      ar: 'فواتير المشتريات الواردة، عروض أسعار الموردين، وأذون الاستلام.',
      en: 'Incoming purchase invoices, supplier quotes, and goods received notes.'
    }
  },
  {
    id: '01_Companies/Treasury',
    label: { ar: '01_Companies / خزينة (Treasury)', en: '01_Companies / Treasury' },
    description: {
      ar: 'إيصالات القبض والصرف النقدي، وسندات العهدة اليومية.',
      en: 'Cash receipt and payment vouchers, and daily petty cash slips.'
    }
  },
  {
    id: '01_Companies/Banks',
    label: { ar: '01_Companies / بنوك (Banks)', en: '01_Companies / Banks' },
    description: {
      ar: 'كشوف الحسابات المصرفية، إشعارات التحويل، ومذكرات التسوية البنكية.',
      en: 'Bank statements, wire transfer advices, and bank reconciliation memos.'
    }
  },
  {
    id: '01_Companies/Reports',
    label: { ar: '01_Companies / تقارير (Reports)', en: '01_Companies / Reports' },
    description: {
      ar: 'موازين المراجعة الشهرية، القوائم المالية، والإقرارات الضريبية.',
      en: 'Monthly trial balances, financial statements, and tax filings.'
    }
  },
  {
    id: '02_Personal_Files',
    label: { ar: '02_Personal_Files (ملفات شخصية وموظفين)', en: '02_Personal_Files (Personal & HR Files)' },
    description: {
      ar: 'عقود الموظفين، مسوغات التعيين، والوثائق الشخصية المفصولة عن حسابات الشركة.',
      en: 'Employee contracts, personal IDs, and HR records separated from company ledger docs.'
    }
  }
];

export const ARCHIVE_EXERCISES: ArchiveExercise[] = [
  {
    id: 'arc-01',
    prompt: {
      ar: 'فاتورة مبيعات صادرة للعميل (AlWaha) بتاريخ 2026-02-12، قسم المبيعات (Sales)، رقم الفاتورة (INV105). اكتب اسم الملف الصحيح واختر مجلده.',
      en: 'Sales invoice issued to customer (AlWaha) dated 2026-02-12, section (Sales), number (INV105). Enter the exact filename and select its folder.'
    },
    date: '2026-02-12',
    sectionCode: 'Sales',
    partyCode: 'AlWaha',
    docNumber: 'INV105',
    expectedFolder: '01_Companies/Customers',
    expectedFileName: '2026-02-12_Sales_AlWaha_INV105.pdf',
    hint: {
      ar: 'الصيغة القياسية: YYYY-MM-DD_القسم_الطرف_الرقم.pdf وتُحفظ فواتير العملاء في مجلد Customers.',
      en: 'Standard format: YYYY-MM-DD_Section_Party_Number.pdf; customer invoices go into Customers.'
    }
  },
  {
    id: 'arc-02',
    prompt: {
      ar: 'فاتورة مشتريات واردة من المورد (AlOfoq) بتاريخ 2026-02-03، قسم المشتريات (Purchases)، رقم الفاتورة (PUR501).',
      en: 'Purchase invoice received from supplier (AlOfoq) dated 2026-02-03, section (Purchases), number (PUR501).'
    },
    date: '2026-02-03',
    sectionCode: 'Purchases',
    partyCode: 'AlOfoq',
    docNumber: 'PUR501',
    expectedFolder: '01_Companies/Suppliers',
    expectedFileName: '2026-02-03_Purchases_AlOfoq_PUR501.pdf',
    hint: {
      ar: 'فواتير الموردين تُسمى بالقسم Purchases وتُحفظ داخل 01_Companies/Suppliers.',
      en: 'Supplier invoices use section Purchases and belong in 01_Companies/Suppliers.'
    }
  },
  {
    id: 'arc-03',
    prompt: {
      ar: 'كشف حساب مصرفي ومذكرة تسوية من مصرف (Jumhouria) بتاريخ 2026-02-28، قسم البنوك (Banks)، رقم الكشف (STMT02).',
      en: 'Bank statement and reconciliation from (Jumhouria) dated 2026-02-28, section (Banks), statement number (STMT02).'
    },
    date: '2026-02-28',
    sectionCode: 'Banks',
    partyCode: 'Jumhouria',
    docNumber: 'STMT02',
    expectedFolder: '01_Companies/Banks',
    expectedFileName: '2026-02-28_Banks_Jumhouria_STMT02.pdf',
    hint: {
      ar: 'كشوفات المصارف وإشعارات التحويل تُحفظ في مجلد 01_Companies/Banks.',
      en: 'Bank statements and transfer advices belong in 01_Companies/Banks.'
    }
  },
  {
    id: 'arc-04',
    prompt: {
      ar: 'عقد عمل وبطاقة هوية للموظف (Tariq) بتاريخ 2026-01-15، قسم الموارد البشرية (HR)، رقم الملف (EMP09).',
      en: 'Employment contract and ID for employee (Tariq) dated 2026-01-15, section (HR), file number (EMP09).'
    },
    date: '2026-01-15',
    sectionCode: 'HR',
    partyCode: 'Tariq',
    docNumber: 'EMP09',
    expectedFolder: '02_Personal_Files',
    expectedFileName: '2026-01-15_HR_Tariq_EMP09.pdf',
    hint: {
      ar: 'المستندات الشخصية وملفات الموظفين تُفصل في 02_Personal_Files.',
      en: 'Personal and employee records are separated into 02_Personal_Files.'
    }
  }
];

export const INITIAL_MASTER_INDEX: MasterIndexEntry[] = [
  {
    refCode: 'ARC-2026-001',
    date: '2026-02-01',
    section: { ar: 'بنوك', en: 'Banks' },
    party: { ar: 'مصرف الجمهورية', en: 'Jumhouria Bank' },
    folder: '01_Companies/Banks',
    fileName: '2026-02-01_Banks_Jumhouria_DEP001.pdf',
    amountLyd: '60,000.000'
  },
  {
    refCode: 'ARC-2026-002',
    date: '2026-02-03',
    section: { ar: 'مشتريات', en: 'Purchases' },
    party: { ar: 'شركة الأفق للجملة', en: 'Al-Ofoq Wholesale' },
    folder: '01_Companies/Suppliers',
    fileName: '2026-02-03_Purchases_AlOfoq_PUR501.pdf',
    amountLyd: '20,000.000'
  },
  {
    refCode: 'ARC-2026-003',
    date: '2026-02-12',
    section: { ar: 'مبيعات', en: 'Sales' },
    party: { ar: 'شركة الواحة التجارية', en: 'Al-Waha Trading' },
    folder: '01_Companies/Customers',
    fileName: '2026-02-12_Sales_AlWaha_INV105.pdf',
    amountLyd: '28,000.000'
  },
  {
    refCode: 'ARC-2026-004',
    date: '2026-02-15',
    section: { ar: 'خزينة', en: 'Treasury' },
    party: { ar: 'مقبوضات نقدية', en: 'Cash Receipts' },
    folder: '01_Companies/Treasury',
    fileName: '2026-02-15_Treasury_CashSales_VCH014.pdf',
    amountLyd: '7,000.000'
  },
  {
    refCode: 'ARC-2026-005',
    date: '2026-02-28',
    section: { ar: 'تقارير', en: 'Reports' },
    party: { ar: 'القوائم المالية IFRS 18', en: 'IFRS 18 Statements' },
    folder: '01_Companies/Reports',
    fileName: '2026-02-28_Reports_IFRS18_FS02.pdf',
    amountLyd: '74,480.000'
  },
  {
    refCode: 'ARC-2026-006',
    date: '2026-01-15',
    section: { ar: 'ملفات شخصية', en: 'HR' },
    party: { ar: 'طارق المنصوري', en: 'Tariq Al-Mansouri' },
    folder: '02_Personal_Files',
    fileName: '2026-01-15_HR_Tariq_EMP09.pdf',
    amountLyd: '—'
  }
];

export function evaluateArchiveExercise(
  exercise: ArchiveExercise,
  submittedFileName: string,
  submittedFolder: ArchiveFolderId
): ArchiveExerciseResult {
  const trimmed = submittedFileName.trim();
  const errors: ArchiveExerciseResult['errors'] = [];

  const pattern = /^(\d{4}-\d{2}-\d{2})_([^_]+)_([^_]+)_([^_]+)\.pdf$/;
  const match = pattern.exec(trimmed);

  if (!match) {
    errors.push('INVALID_FORMAT');
  } else {
    const [, datePart, sectionPart, partyPart, numPart] = match;
    if (datePart !== exercise.date) errors.push('WRONG_DATE');
    if (sectionPart!.toLowerCase() !== exercise.sectionCode.toLowerCase()) {
      errors.push('WRONG_SECTION');
    }
    if (partyPart!.toLowerCase() !== exercise.partyCode.toLowerCase()) {
      errors.push('WRONG_PARTY');
    }
    if (numPart!.toLowerCase() !== exercise.docNumber.toLowerCase()) {
      errors.push('WRONG_NUMBER');
    }
  }

  const fileNameCorrect =
    trimmed.toLowerCase() === exercise.expectedFileName.toLowerCase() &&
    trimmed.endsWith('.pdf');
  const folderCorrect = submittedFolder === exercise.expectedFolder;

  if (!folderCorrect) {
    errors.push('WRONG_FOLDER');
  }

  let score = 0;
  if (fileNameCorrect) score += 60;
  else if (match) {
    const partMatches =
      4 -
      errors.filter((e) =>
        ['WRONG_DATE', 'WRONG_SECTION', 'WRONG_PARTY', 'WRONG_NUMBER'].includes(e)
      ).length;
    score += Math.max(0, Math.round((partMatches / 4) * 50));
  }

  if (folderCorrect) score += 40;

  return {
    score,
    passed: fileNameCorrect && folderCorrect,
    fileNameCorrect,
    folderCorrect,
    errors
  };
}
