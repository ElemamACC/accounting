import type {Lang,StepDef} from './types.js';
const explanations:Record<string,[string,string]>={
 WRONG_ACCOUNT:['حدد طبيعة العملية والعنصر المحاسبي.','Identify the accounting element and transaction substance.'],
 WRONG_SIDE:['راجع الطبيعة المحاسبية واتجاه زيادة أو نقصان الرصيد.','Check the normal balance and direction of change.'],
 WRONG_AMOUNT:['راجع وحدة العملة والجزء المستحق والتسوية.','Check currency units, earned amount, and adjustments.'],
 DOC_WRONG_DECISION:['افحص التاريخ والجهة والاعتماد قبل الاعتراف.','Check date, recipient, and approval before recognition.'],
 DOC_WRONG_REASONS:['حدد أسباب عدم الصلاحية الفعلية.','Code the actual document defects.'],
 SETUP_WRONG_GROUP:['استخدم تعريف العنصر المحاسبي.','Apply the accounting element definitions.'],
 SETUP_WRONG_SIDE:['الحسابات المقابلة تخالف الطبيعة العادية.','Contra accounts reverse the normal balance.'],
 STMT_WRONG_BUCKET:['فرّق بين المركز المالي وفئات IFRS 18.','Distinguish balance-sheet and IFRS 18 categories.'],
 CLOSING_INCOMPLETE:['أقفل المؤقتات في الملخص ثم الأرباح المبقاة.','Close temporary accounts into income summary and retained earnings.'],
 UNBALANCED_ENTRY:['يجب أن تتساوى الوحدات الصغرى.','Both sides must equal in integer minor units.']
};
export function diagnosticFeedback(step:StepDef,codes:readonly string[],lang:Lang):string {
 return Array.from(new Set(codes)).map(c=>explanations[c]?.[lang==='ar'?0:1]).filter(Boolean).concat([step.rule[lang],step.why[lang]]).join(' • ');
}
