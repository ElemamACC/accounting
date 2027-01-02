import { safeHtml } from '../safeHtml.js';
import { createSquircleIcon, UI_ICONS } from '../components/iconBadges.js';
import '../print.css';
import { parseAccountingCaseLibrary, parseFieldCaseLibrary } from '../../domain/caseLibrary.js';
import { ERP_CLOSE_STEPS, scoreErpCloseDecision } from '../../domain/erpSim.js';
import {
  emptyStreakProgress,
  parseStreakProgress,
  recordStreakActivity,
  type StreakProgress
} from '../../domain/streak.js';
import type { Lang } from '../../domain/types.js';

type PracticeTab = 'cases' | 'field' | 'close' | 'interview' | 'plans';
const STREAK_KEY = 'elemamacc-practice-streak-v1';
const TAB_FILES: Partial<Record<PracticeTab, string>> = {
  cases: './library/drills.json',
  field: './library/field-cases.json',
  interview: './library/interview.json',
  plans: './library/study-plans.json'
};

function readStreak(): StreakProgress {
  const raw = localStorage.getItem(STREAK_KEY);
  return raw ? parseStreakProgress(JSON.parse(raw) as unknown) : emptyStreakProgress();
}

export function renderPracticeView(lang: Lang, onBack: () => void): HTMLElement {
  const ar = lang === 'ar';
  const container = document.createElement('main');
  container.className = 'container';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'btn';
  back.style.minHeight = '44px';
  back.textContent = ar ? 'العودة' : 'Back';
  back.onclick = onBack;
  const heading = document.createElement('h2');
  heading.textContent = ar ? 'التدريب العملي والمحاكاة' : 'Practice and workplace simulations';
  const streakCard = document.createElement('section');
  streakCard.className = 'card';
  const streakStatus = document.createElement('p');
  streakStatus.setAttribute('aria-live', 'polite');
  function displayStreak(): void {
    try {
      const progress = readStreak();
      streakStatus.textContent = ar
        ? `السلسلة اليومية: ${progress.currentDays} يوم — الأطول: ${progress.longestDays}`
        : `Daily streak: ${progress.currentDays} days — longest: ${progress.longestDays}`;
    } catch (error) {
      streakStatus.textContent =
        error instanceof Error ? error.message : 'Unable to read local practice streak.';
    }
  }
  displayStreak();
  streakCard.appendChild(streakStatus);

  const tabs: { id: PracticeTab; ar: string; en: string }[] = [
    { id: 'cases', ar: 'بنك الحالات', en: 'Case bank' },
    { id: 'field', ar: 'مآزق الميدان', en: 'Field cases' },
    { id: 'close', ar: 'محاكاة الإقفال', en: 'Close simulation' },
    { id: 'interview', ar: 'تحدي المقابلة', en: 'Interview challenge' },
    { id: 'plans', ar: 'خطط الدراسة', en: 'Study plans' }
  ];
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', ar ? 'وحدات التدريب' : 'Practice modules');
  nav.style.display = 'flex';
  nav.style.flexWrap = 'wrap';
  nav.style.gap = '0.5rem';
  const host = document.createElement('section');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  let activeTimer: ReturnType<typeof setInterval> | null = null;
  back.onclick = () => {
    if (activeTimer) clearInterval(activeTimer);
    onBack();
  };

  function markPracticeComplete(): void {
    try {
      const next = recordStreakActivity(readStreak(), new Date().toISOString().slice(0, 10));
      localStorage.setItem(STREAK_KEY, JSON.stringify(next));
      displayStreak();
    } catch (error) {
      status.textContent =
        error instanceof Error ? error.message : 'Unable to save practice streak locally.';
    }
  }

  function renderCases(raw: unknown): void {
    const data = parseAccountingCaseLibrary(raw);
    const disclaimer = document.createElement('p');
    disclaimer.textContent =
      ar
        ? 'حالات التدريب لا تؤثر في نتائج الاختبارات أو الجاهزية. افتح الحالة وحاول الحل قبل كشف المثال.'
        : 'Practice cases do not affect exam scores or readiness. Open a case and try before revealing the example.';
    host.appendChild(disclaimer);
    const counts = new Map<string, number>();
    for (const item of data.cases) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    const summary = document.createElement('p');
    summary.textContent = `${data.cases.length} ${ar ? 'حالة' : 'cases'} — ${Array.from(counts, ([category, count]) => `${category}: ${count}`).join(' • ')}`;
    host.appendChild(summary);
    for (const practiceCase of data.cases) {
      const details = document.createElement('details');
      const title = document.createElement('summary');
      title.textContent = practiceCase.title[lang];
      const scenario = document.createElement('p');
      scenario.textContent = practiceCase.scenario[lang];
      const concept = document.createElement('p');
      concept.textContent = `${ar ? 'الفكرة' : 'Concept'}: ${practiceCase.concept[lang]}`;
      const reveal = document.createElement('details');
      const revealTitle = document.createElement('summary');
      revealTitle.textContent = ar ? 'كشف فكرة الحل والقيد' : 'Reveal solution idea and entry';
      const solution = document.createElement('p');
      solution.textContent = practiceCase.solution[lang];
      const lines = document.createElement('ul');
      for (const line of practiceCase.journal) {
        const row = document.createElement('li');
        row.textContent = `${line.side === 'debit' ? (ar ? 'مدين' : 'Debit') : (ar ? 'دائن' : 'Credit')} ${line.account}: ${(line.amount / 1000).toFixed(3)} LYD`;
        lines.appendChild(row);
      }
      const done = document.createElement('button');
      done.type = 'button';
      done.className = 'btn';
      done.style.minHeight = '44px';
      done.textContent = ar ? 'أكملت مراجعة الحالة' : 'Mark case reviewed';
      done.onclick = markPracticeComplete;
      reveal.append(revealTitle, solution, lines, done);
      details.append(title, scenario, concept, reveal);
      host.appendChild(details);
    }
  }

  function renderFieldCases(raw: unknown): void {
    const data = parseFieldCaseLibrary(raw);
    for (const fieldCase of data.cases) {
      const details = document.createElement('details');
      const title = document.createElement('summary');
      title.textContent = fieldCase.title[lang];
      const situation = document.createElement('p');
      situation.textContent = fieldCase.situation[lang];
      const actions = document.createElement('ol');
      for (const action of fieldCase.actions) {
        const item = document.createElement('li');
        item.textContent = action[lang];
        actions.appendChild(item);
      }
      const lines = document.createElement('p');
      lines.textContent = fieldCase.journal
        .map((line) => `${line.side === 'debit' ? (ar ? 'مدين' : 'Dr') : (ar ? 'دائن' : 'Cr')} ${line.account}: ${(line.amount / 1000).toFixed(3)} LYD`)
        .join(' | ');
      const done = document.createElement('button');
      done.type = 'button';
      done.className = 'btn';
      done.style.minHeight = '44px';
      done.textContent = ar ? 'أكملت الحالة' : 'Complete this case';
      done.onclick = markPracticeComplete;
      details.append(title, situation, actions, lines, done);
      host.appendChild(details);
    }
  }

  function renderCloseSimulation(): void {
    let index = 0;
    let score = 0;
    function renderStep(): void {
      host.replaceChildren();
      if (index >= ERP_CLOSE_STEPS.length) {
        const result = document.createElement('p');
        result.textContent = `${ar ? 'النتيجة' : 'Score'}: ${score}/${ERP_CLOSE_STEPS.length}. ${ar ? 'هذا تدريب منفرد لا يدخل في الجاهزية.' : 'Standalone practice does not affect readiness.'}`;
        host.appendChild(result);
        markPracticeComplete();
        return;
      }
      const step = ERP_CLOSE_STEPS[index]!;
      const title = document.createElement('h3');
      title.textContent = `${index + 1}/${ERP_CLOSE_STEPS.length}: ${step.title[lang]}`;
      const prompt = document.createElement('p');
      prompt.textContent = step.prompt[lang];
      const feedback = document.createElement('p');
      feedback.setAttribute('aria-live', 'polite');
      host.append(title, prompt);
      for (const option of step.options) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn';
        button.style.display = 'block';
        button.style.minHeight = '44px';
        button.style.marginBlock = '0.5rem';
        button.textContent = option.label[lang];
        button.onclick = () => {
          const result = scoreErpCloseDecision(step, option.id, lang);
          if (result.correct) score += 1;
          feedback.textContent = result.feedback;
          for (const choice of Array.from(host.querySelectorAll('button'))) choice.disabled = true;
          const next = document.createElement('button');
          next.type = 'button';
          next.className = 'btn btn-primary';
          next.style.minHeight = '44px';
          next.textContent = ar ? 'التالي' : 'Next';
          next.onclick = () => {
            index += 1;
            renderStep();
          };
          host.append(feedback, next);
        };
        host.appendChild(button);
      }
    }
    renderStep();
  }

  async function renderInterview(raw: unknown): Promise<void> {
    if (typeof raw !== 'object' || raw === null || !('questions' in raw) || !Array.isArray(raw.questions)) {
      throw new Error('Interview question bank has an invalid schema.');
    }
    const questions = raw.questions as { id: string; role: string; question: { ar: string; en: string } }[];
    const roleFilter = document.createElement('select');
    roleFilter.setAttribute('aria-label', ar ? 'المسمى الوظيفي' : 'Job role');
    const roles = [...new Set(questions.map((item) => item.role))];
    for (const role of roles) {
      const option = document.createElement('option');
      option.value = role;
      option.textContent = role;
      roleFilter.appendChild(option);
    }
    const questionText = document.createElement('p');
    const answer = document.createElement('textarea');
    answer.setAttribute('aria-label', ar ? 'إجابتك' : 'Your answer');
    answer.style.width = '100%';
    answer.style.minHeight = '100px';
    const timer = document.createElement('p');
    timer.setAttribute('aria-live', 'polite');
    let remaining = 60;
    function selectQuestion(): void {
      const pool = questions.filter((item) => item.role === roleFilter.value);
      const selected = pool[Math.floor(Math.random() * pool.length)];
      if (!selected) throw new Error(`No interview questions for role ${roleFilter.value}.`);
      questionText.textContent = selected.question[lang];
      answer.value = '';
      remaining = 60;
      timer.textContent = ar ? 'الوقت: 60 ثانية' : 'Time: 60 seconds';
    }
    const start = document.createElement('button');
    start.type = 'button';
    start.className = 'btn btn-primary';
    start.style.minHeight = '44px';
    start.textContent = ar ? 'ابدأ تحدي 60 ثانية' : 'Start 60-second challenge';
    start.onclick = () => {
      if (activeTimer) clearInterval(activeTimer);
      selectQuestion();
      start.disabled = true;
      activeTimer = setInterval(() => {
        if (!container.isConnected) {if(activeTimer!==null)clearInterval(activeTimer);activeTimer=null;return;}
        remaining -= 1;
        timer.textContent = ar ? `الوقت: ${remaining} ثانية` : `Time: ${remaining} seconds`;
        if (remaining <= 0) {
          if (activeTimer) clearInterval(activeTimer);
          activeTimer = null;
          start.disabled = false;
          timer.textContent = ar ? 'انتهى الوقت. راجع إجابتك.' : 'Time is up. Review your answer.';
          markPracticeComplete();
        }
      }, 1000);
    };
    roleFilter.onchange = () => {
      if (activeTimer) clearInterval(activeTimer);
      activeTimer = null;
      start.disabled = false;
      selectQuestion();
    };
    selectQuestion();
    host.append(roleFilter, questionText, answer, start, timer);
  }

  function renderStudyPlans(raw: unknown): void {
    if (typeof raw !== 'object' || raw === null || !('plans' in raw) || !Array.isArray(raw.plans)) {
      throw new Error('Study-plan library has an invalid schema.');
    }
    for (const plan of raw.plans as { days: number; title: { ar: string; en: string }; weeks: { week: number; focus: { ar: string; en: string }; practice: { ar: string; en: string } }[] }[]) {
      const details = document.createElement('details');
      const title = document.createElement('summary');
      title.textContent = plan.title[lang];
      const list = document.createElement('ol');
      for (const week of plan.weeks) {
        const item = document.createElement('li');
        item.textContent = `${ar ? 'الأسبوع' : 'Week'} ${week.week}: ${week.focus[lang]} ${week.practice[lang]}`;
        list.appendChild(item);
      }
      details.append(title, list);
      host.appendChild(details);
    }
  }

  async function loadTab(tab: PracticeTab): Promise<void> {
    if (activeTimer) clearInterval(activeTimer);
    activeTimer = null;
    host.replaceChildren();
    status.textContent = '';
    for (const button of Array.from(nav.querySelectorAll('button'))) {
      button.classList.toggle('btn-primary', button.dataset.practiceTab === tab);
    }
    try {
      if (tab === 'close') {
        renderCloseSimulation();
        return;
      }
      const path = TAB_FILES[tab];
      if (!path) throw new Error(`No content file is configured for ${tab}.`);
      const response = await fetch(path);
      if (!response.ok) throw new Error(`Failed to load ${path} (HTTP ${response.status}).`);
      const data: unknown = await response.json();
      if (tab === 'cases') renderCases(data);
      else if (tab === 'field') renderFieldCases(data);
      else if (tab === 'interview') await renderInterview(data);
      else renderStudyPlans(data);
    } catch (error) {
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = error instanceof Error ? error.message : 'Practice content failed to load.';
      host.appendChild(message);
    }
  }

  for (const tab of tabs) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.style.minHeight = '44px';
    button.dataset.practiceTab = tab.id;
    button.classList.add("icon-pill-btn");button.append(createSquircleIcon(tab.id==="cases"?UI_ICONS.folder:tab.id==="field"?UI_ICONS.shield:tab.id==="close"?UI_ICONS.check:tab.id==="interview"?UI_ICONS.clock:UI_ICONS.summaries,tab.id==="cases"?"teal":tab.id==="field"?"amber":tab.id==="close"?"emerald":tab.id==="interview"?"rose":"indigo",24),document.createTextNode(tab[lang]));
    button.onclick = () => void loadTab(tab.id);
    nav.appendChild(button);
  }
  const howToPrac = document.createElement('div'); howToPrac.className = 'feedback-box'; howToPrac.innerHTML = safeHtml(ar ? '<strong>🧭 كيف تبدأ في التدريب والمحاكاة:</strong> ① ابدأ بـ (بنك الحالات) أو (مآزق الميدان) • ② جرّب (محاكاة الإقفال) لاتخاذ قرارات إقفال نهاية العام • ③ اختبر سرعتك في (تحدي المقابلة 60 ثانية).' : '<strong>🧭 How to Start:</strong> ① Start with Case Bank or Field Cases • ② Try Close Simulation • ③ Test yourself in the 60-sec Interview Challenge.'); container.append(back, heading, howToPrac, streakCard, nav, status, host);
  void loadTab('cases');
  return container;
}
