import type { Lang, LocalizedText } from './types.js';

export interface ErpCloseOption {
  id: string;
  label: LocalizedText;
}

export interface ErpCloseStep {
  id: string;
  title: LocalizedText;
  prompt: LocalizedText;
  options: ErpCloseOption[];
  correctOptionId: string;
  explanation: LocalizedText;
}

export const ERP_CLOSE_STEPS: ErpCloseStep[] = [
  {
    id: 'cutoff',
    title: { ar: 'القطع', en: 'Cut-off' },
    prompt: {
      ar: 'قبل ترحيل الفترة، ما الإجراء الأول لضبط القطع؟',
      en: 'Before posting the period, what is the first cut-off control?'
    },
    options: [
      { id: 'last-documents', label: { ar: 'توثيق أرقام آخر المستندات وتحديد تاريخ القطع', en: 'Document last document numbers and set the cut-off date' } },
      { id: 'backdate', label: { ar: 'السماح بإدخال مستندات لاحقة دون سجل', en: 'Allow later documents without a log' } },
      { id: 'skip', label: { ar: 'تجاوز القطع لتسريع الإقفال', en: 'Skip cut-off to accelerate close' } }
    ],
    correctOptionId: 'last-documents',
    explanation: {
      ar: 'سجل أرقام القطع وتاريخها لتحديد المعاملات التابعة للفترة.',
      en: 'A dated cut-off log identifies transactions belonging to the period.'
    }
  },
  {
    id: 'count',
    title: { ar: 'الجرد', en: 'Counts' },
    prompt: {
      ar: 'كيف تتعامل مع فرق جرد مخزون غير مفسر؟',
      en: 'How should an unexplained inventory-count variance be handled?'
    },
    options: [
      { id: 'adjust-first', label: { ar: 'تسجيل الفرق فوراً دون تحقق', en: 'Post the variance immediately without investigation' } },
      { id: 'recount-investigate', label: { ar: 'إعادة العد ومراجعة الحركة والمستندات ثم اعتماد التسوية', en: 'Recount, review movements and evidence, then approve an adjustment' } },
      { id: 'delete-count', label: { ar: 'حذف نتيجة الجرد', en: 'Delete the count result' } }
    ],
    correctOptionId: 'recount-investigate',
    explanation: {
      ar: 'تحقق من السبب والأدلة واطلب اعتماداً مستقلاً قبل القيد.',
      en: 'Investigate cause and evidence and obtain independent approval before posting.'
    }
  },
  {
    id: 'reconciliations',
    title: { ar: 'المطابقات', en: 'Reconciliations' },
    prompt: {
      ar: 'ظهرت فروق بين دفتر البنك وكشفه. ما الإجراء المناسب؟',
      en: 'Differences appear between the bank ledger and statement. What is appropriate?'
    },
    options: [
      { id: 'force-match', label: { ar: 'تعديل الرصيد للوصول إلى تطابق شكلي', en: 'Change balances to force a superficial match' } },
      { id: 'identify-items', label: { ar: 'تصنيف كل فرق وإسناده لمستند وتسوية البنود الدفترية فقط', en: 'Classify each item, support it, and post only book-side items' } },
      { id: 'ignore-old', label: { ar: 'تجاهل الفروق القديمة', en: 'Ignore old differences' } }
    ],
    correctOptionId: 'identify-items',
    explanation: {
      ar: 'افصل الإيداعات بالطريق والشيكات المعلقة عن رسوم وإشعارات البنك غير المسجلة.',
      en: 'Distinguish deposits in transit and outstanding checks from unrecorded bank fees and notices.'
    }
  },
  {
    id: 'adjustments',
    title: { ar: 'التسويات', en: 'Adjustments' },
    prompt: {
      ar: 'ما المطلوب قبل اعتماد قيد استحقاق؟',
      en: 'What is needed before approving an accrual journal?'
    },
    options: [
      { id: 'evidence-estimate', label: { ar: 'دليل الخدمة والفترة وأساس تقدير قابل للمراجعة', en: 'Evidence of service and period plus a reviewable estimate basis' } },
      { id: 'round-number', label: { ar: 'رقم دائري بلا مستند', en: 'A round amount without evidence' } },
      { id: 'cash-only', label: { ar: 'انتظار الدفع مهما كانت الخدمة مستهلكة', en: 'Wait for payment even if service has been consumed' } }
    ],
    correctOptionId: 'evidence-estimate',
    explanation: {
      ar: 'يوثق الاستحقاق الخدمة المستهلكة والفترة وأساس المبلغ.',
      en: 'An accrual documents consumed service, period and amount basis.'
    }
  },
  {
    id: 'review',
    title: { ar: 'المراجعة', en: 'Review' },
    prompt: {
      ar: 'من الأنسب مراجعة ميزان أعده موظف آخر؟',
      en: 'Who is best placed to review a trial balance prepared by another employee?'
    },
    options: [
      { id: 'independent', label: { ar: 'مراجع مستقل ضمن الصلاحيات', en: 'An independent reviewer within delegated authority' } },
      { id: 'preparer', label: { ar: 'المعد نفسه دون مراجعة', en: 'The preparer alone without review' } },
      { id: 'supplier', label: { ar: 'المورد الخارجي', en: 'The external supplier' } }
    ],
    correctOptionId: 'independent',
    explanation: {
      ar: 'الفصل بين الإعداد والمراجعة يحسن الرقابة ويكشف الأخطاء.',
      en: 'Segregating preparation and review improves control and error detection.'
    }
  },
  {
    id: 'close',
    title: { ar: 'الإقفال', en: 'Close' },
    prompt: {
      ar: 'ما دليل اكتمال الإقفال السنوي؟',
      en: 'What is evidence of a completed annual close?'
    },
    options: [
      { id: 'post-close', label: { ar: 'ميزان بعد الإقفال وقوائم وإيضاحات معتمدة وسجل مهام مكتمل', en: 'Post-close trial balance, approved statements and disclosures, and completed task log' } },
      { id: 'email', label: { ar: 'رسالة بريد دون ملفات داعمة', en: 'An email without supporting files' } },
      { id: 'unposted', label: { ar: 'قائمة بقيود غير مرحلة', en: 'A list of unposted journals' } }
    ],
    correctOptionId: 'post-close',
    explanation: {
      ar: 'احتفظ بميزان ما بعد الإقفال والقوائم والإيضاحات وأدلة الاعتماد.',
      en: 'Retain the post-close trial balance, statements, disclosures and approval evidence.'
    }
  }
];

export function scoreErpCloseDecision(
  step: ErpCloseStep,
  optionId: string,
  lang: Lang
): { correct: boolean; feedback: string } {
  const knownOption = step.options.some((option) => option.id === optionId);
  if (!knownOption) throw new Error(`Unknown option for ERP close step: ${step.id}`);
  const correct = optionId === step.correctOptionId;
  return {
    correct,
    feedback: correct
      ? step.explanation[lang]
      : lang === 'ar'
        ? 'أعد النظر في الأدلة والفصل بين المهام ومتطلبات الإقفال.'
        : 'Reconsider the evidence, segregation of duties and close requirements.'
  };
}
