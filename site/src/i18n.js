import { inlineCode } from "./dom.js";

const LANG_KEY = "k8sc-lang";
const LANGS = ["en", "ar"];

const ltr = (text) => `\u2066${text}\u2069`;

const arCount = (n, [one, two, plural, accusative, genitive]) => {
  if (n === 1) return one;
  if (n === 2) return two;
  const tail = n % 100;
  if (n === 0 || (tail >= 3 && tail <= 10)) return `${n} ${plural}`;
  if (tail >= 11) return `${n} ${accusative}`;
  return `${n} ${genitive}`;
};

const AR_LESSONS = ["درس واحد", "درسان", "دروس", "درساً", "درس"];
const AR_STEPS = ["خطوة واحدة", "خطوتان", "خطوات", "خطوةً", "خطوة"];
const enPlural = (n, word) => `${n} ${n === 1 ? word : `${word}s`}`;

const EN_UNITS = { flags: "flags", steps: "steps", checklist: "items" };
const AR_UNITS = { flags: "الأعلام", steps: "الخطوات", checklist: "البنود" };
const AR_TONES = { request: "طلب", response: "استجابة", failure: "عطل", warning: "تحذير" };

export const STRINGS = {
  en: {
    brand: "Kubernetes from zero",
    langSwitch: "Switch to Arabic",
    langSwitchMark: "ع",
    langSwitchMarkLang: "ar",
    themeSwitch: (other) => `Switch to ${other} theme`,
    courseMenu: "Course menu",
    courseNav: "Course",
    resizeSidebar: "Resize the course menu",
    resizeSidebarHint: "Drag to resize, double-click to reset",
    closeMenu: "Close menu",
    stepPanel: "Step",
    unitTitle: (unit) => ({ flags: "Flags captured", steps: "Steps seen", checklist: "Checklist items done" })[unit],
    completeSuffix: " (complete)",
    sidebarTitle: "Course",
    lessonCount: (n) => enPlural(n, "lesson"),
    noLessonsYet: "No lessons yet.",
    progress: "Progress",
    progressCount: (done, n) => `${done} / ${n} lessons`,

    homeTitle: "Kubernetes from zero",
    homeLede:
      "Each lesson shows one idea on a small animated map, one step at a time, and explains every word on the way. Then you try it yourself on a practice cluster that runs on your own machine. No experience needed.",
    emptyTitle: "No lessons yet",
    emptyBody: (file) => ["Lessons appear here once they are added to ", file, "."],
    homeProgress: (done, n) => `${done} of ${n} lessons complete`,
    courseProgress: "Course progress",
    stateComplete: "Complete",
    stateStarted: "Started",
    stateNotStarted: "Not started",
    statePartial: (done, total, unit) => `${done} of ${total} ${EN_UNITS[unit]}`,
    githubProfile: "hbasheer on GitHub",
    homeStart: "Start",
    homeContinue: "Continue",
    trackProgress: (done, n) => `${done} / ${n}`,
    lessonKind: (kind) => ({ lab: "Lab", exercise: "Exercise", walkthrough: "Walkthrough" })[kind],
    lessonPrefix: (n) => `Lesson ${n}: `,
    notFoundTitle: "Not found",
    notFoundHeading: "Nothing at this address",
    notFoundBody: "The link points at a page or lesson that does not exist.",
    backToLessons: "Back to all lessons",

    tone: (tone) => ({ request: "Request", response: "Response", failure: "Failure", warning: "Warning" })[tone],
    toneTag: (tone) => (tone ? tone.toUpperCase() : "CONTEXT"),
    exchangePart: (part) => ({ request: "Request", server: "Server", response: "Response" })[part],
    callout: (kind) => ({ tip: "Tip", warn: "Careful", try: "Try it" })[kind],
    stepFallback: (n) => `Step ${n}`,
    whereHost: "Run on: your machine",
    whereToolbox: "Run in: toolbox",
    whereContainer: (name) => `Run in: ${name} container`,
    toolboxHint: "docker compose --profile toolbox run --rm toolbox (from the repo root)",
    resultTerminal: "Result: terminal output",
    resultBrowser: "Result: what the browser shows",
    terminal: "Terminal",
    exchangeAndResult: "Exchange and result",
    exchange: "Exchange",
    result: "Result",
    show: "Show",
    hide: "Hide",
    exchangeRegion: "What actually happens",
    waitingResponse: "waiting for the response",
    waitingScreen: "waiting for the screen",
    lessonNumber: (n) => `Lesson ${n}`,
    stepsChip: (n) => enPlural(n, "step"),
    labChip: (ns) => `lab in ${ns}`,
    tabWalkthrough: "Walkthrough",
    tabHandsOn: "Hands-on",
    tabLab: "Lab",
    tabCode: "Code",
    lessonSections: "Lesson sections",
    pause: "Pause",
    play: "Play",
    replay: "Replay",
    flowColours: "Flow colours",
    inThisLesson: "In this lesson",
    stepOf: (i, n) => `Step ${i} of ${n}`,
    back: "Back",
    start: "Start",
    nextStep: (title) => `Next: ${title}`,
    goToLab: "Go to the lab",
    goToExercise: "Go to the exercise",
    showCode: "Show the code",
    youWillLearn: "You'll learn",
    currentStep: "Current step",
    introCounter: (n) => `INTRO / ${n} STEPS AHEAD`,
    beforeYouStart: "Before you start",
    stepCounter: (i, n) => `STEP ${i} / ${n}`,
    noCode: "This lesson has no code to compare.",
    codeLocked: "The code is locked",
    codeLockedBody: "It unlocks when you capture a flag, because it shows the answer. You can still read it now.",
    showAnyway: "Show anyway",
    vulnerable: "Before",
    fixed: "After",
    copy: "Copy",
    copied: "Copied",
    copyByHand: "Select and copy by hand",
    hint: (n) => `Hint ${n}`,
    showHint: "Show hint",
    showNextHint: "Show next hint",
    captured: "Captured",
    flagFor: (objective) => `Flag for: ${objective}`,
    checkFlag: "Check flag",
    flagNumber: (n) => `Flag ${n}`,
    flagEmpty: "Paste the flag you captured, in the form FLAG{...}.",
    flagWrong: "Not a flag for this lesson. Check for missing characters, flags are case-sensitive.",
    flagAlready: "You already captured that flag.",
    flagAccepted: "Flag accepted.",
    flagElsewhere: (n) => `That flag is for flag ${n}, so it was captured there.`,
    runLab: "Run the lab",
    labSetUp: "In the toolbox, with the cluster running, set the lab up:",
    labCheck: (ns) => ["Work in the namespace ", ns, ". When you think it is right, run the checker. It prints a flag for each part that is right, and a hint for each part that is not:"],
    labResetStop: (reset, stop) => ["To start again from scratch, run ", reset, ". When you are done, ", stop, " deletes the lab's namespace and everything in it."],
    checklist: "Checklist",
    diagramShows: (names) => `Diagram showing ${names}.`,
    diagramEmpty: "nothing yet",
    diagramFlow: (tone, from, to, label) => `${tone} from ${from} to ${to}: ${label}`,
    track: (name) => name,
  },
  ar: {
    brand: "كوبرنيتس من الصفر",
    langSwitch: "التبديل إلى الإنجليزية",
    langSwitchMark: "EN",
    langSwitchMarkLang: "en",
    themeSwitch: (other) => (other === "light" ? "التبديل إلى السمة الفاتحة" : "التبديل إلى السمة الداكنة"),
    courseMenu: "قائمة الدورة",
    courseNav: "الدورة",
    resizeSidebar: "تغيير عرض قائمة الدورة",
    resizeSidebarHint: "اسحب لتغيير العرض، وانقر مرتين للعودة إلى العرض الافتراضي",
    closeMenu: "إغلاق القائمة",
    stepPanel: "الخطوة",
    unitTitle: (unit) => ({ flags: "الأعلام الملتقطة", steps: "الخطوات المعروضة", checklist: "البنود المنجزة" })[unit],
    completeSuffix: " (مكتمل)",
    sidebarTitle: "الدورة",
    lessonCount: (n) => arCount(n, AR_LESSONS),
    noLessonsYet: "لا توجد دروس بعد.",
    progress: "التقدّم",
    progressCount: (done, n) => `${done} / ${arCount(n, AR_LESSONS)}`,

    homeTitle: "كوبرنيتس من الصفر",
    homeLede:
      "يعرض كل درس فكرة واحدة على خريطة متحركة صغيرة، خطوة بعد خطوة، ويشرح كل كلمة في الطريق. ثم تجرّبها بنفسك على عنقود (cluster) تدريبي يعمل على جهازك. لا تحتاج إلى أي خبرة سابقة.",
    emptyTitle: "لا توجد دروس بعد",
    emptyBody: (file) => ["تظهر الدروس هنا بعد إضافتها إلى ", file, "."],
    homeProgress: (done, n) => `اكتمل ${done} من ${arCount(n, AR_LESSONS)}`,
    courseProgress: "التقدّم في الدورة",
    stateComplete: "مكتمل",
    stateStarted: "بدأته",
    stateNotStarted: "لم تبدأ بعد",
    statePartial: (done, total, unit) => `${AR_UNITS[unit]}: ${done} من ${total}`,
    githubProfile: `${ltr("hbasheer")} على GitHub`,
    homeStart: "ابدأ",
    homeContinue: "تابع",
    trackProgress: (done, n) => ltr(`${done} / ${n}`),
    lessonKind: (kind) => ({ lab: "مختبر", exercise: "تمرين", walkthrough: "جولة إرشادية" })[kind],
    lessonPrefix: (n) => `الدرس ${n}: `,
    notFoundTitle: "غير موجود",
    notFoundHeading: "لا شيء في هذا العنوان",
    notFoundBody: "يشير الرابط إلى صفحة أو درس غير موجود.",
    backToLessons: "العودة إلى كل الدروس",

    tone: (tone) => AR_TONES[tone],
    toneTag: (tone) => (tone ? AR_TONES[tone] : "سياق"),
    exchangePart: (part) => ({ request: "الطلب", server: "الخادم", response: "الاستجابة" })[part],
    callout: (kind) => ({ tip: "نصيحة", warn: "انتبه", try: "جرّب" })[kind],
    stepFallback: (n) => `الخطوة ${n}`,
    whereHost: "التشغيل على: جهازك",
    whereToolbox: "التشغيل في: toolbox",
    whereContainer: (name) => `التشغيل في: الحاوية ${ltr(name)}`,
    toolboxHint: `${ltr("docker compose --profile toolbox run --rm toolbox")} (من جذر المستودع)`,
    resultTerminal: "النتيجة: مخرجات الطرفية",
    resultBrowser: "النتيجة: ما يعرضه المتصفح",
    terminal: "الطرفية",
    exchangeAndResult: "التبادل والنتيجة",
    exchange: "التبادل",
    result: "النتيجة",
    show: "إظهار",
    hide: "إخفاء",
    exchangeRegion: "ما يحدث فعلاً",
    waitingResponse: "بانتظار الاستجابة",
    waitingScreen: "بانتظار الشاشة",
    lessonNumber: (n) => `الدرس ${n}`,
    stepsChip: (n) => arCount(n, AR_STEPS),
    labChip: (ns) => `مختبر في ${ltr(ns)}`,
    tabWalkthrough: "الشرح",
    tabHandsOn: "تطبيق عملي",
    tabLab: "المختبر",
    tabCode: "الشيفرة",
    lessonSections: "أقسام الدرس",
    pause: "إيقاف مؤقت",
    play: "تشغيل",
    replay: "إعادة",
    flowColours: "ألوان التدفق",
    inThisLesson: "في هذا الدرس",
    stepOf: (i, n) => `الخطوة ${i} من ${n}`,
    back: "السابق",
    start: "ابدأ",
    nextStep: (title) => `التالي: ${title}`,
    goToLab: "انتقل إلى المختبر",
    goToExercise: "انتقل إلى التمرين",
    showCode: "اعرض الشيفرة",
    youWillLearn: "ستتعلّم",
    currentStep: "الخطوة الحالية",
    introCounter: (n) => `مقدمة / تليها ${arCount(n, AR_STEPS)}`,
    beforeYouStart: "قبل أن تبدأ",
    stepCounter: (i, n) => `الخطوة ${i} / ${n}`,
    noCode: "لا يحتوي هذا الدرس على شيفرة للمقارنة.",
    codeLocked: "الشيفرة مقفلة",
    codeLockedBody: "تُفتح عندما تلتقط علماً، لأنها تعرض الحل. ويمكنك مع ذلك قراءتها الآن.",
    showAnyway: "اعرضها على أي حال",
    vulnerable: "قبل",
    fixed: "بعد",
    copy: "نسخ",
    copied: "تم النسخ",
    copyByHand: "حدّد النص وانسخه يدوياً",
    hint: (n) => `تلميح ${n}`,
    showHint: "اعرض تلميحاً",
    showNextHint: "اعرض التلميح التالي",
    captured: "تم الالتقاط",
    flagFor: (objective) => `العلم الخاص بـ: ${objective}`,
    checkFlag: "تحقّق من العلم",
    flagNumber: (n) => `العلم ${n}`,
    flagEmpty: `الصق العلم الذي التقطته، بالشكل ${ltr("FLAG{...}")}.`,
    flagWrong: "هذا ليس علماً لهذا الدرس. تحقّق من عدم نقص أي حرف، فالأعلام تميّز بين الأحرف الكبيرة والصغيرة.",
    flagAlready: "لقد التقطت هذا العلم من قبل.",
    flagAccepted: "تم قبول العلم.",
    flagElsewhere: (n) => `هذا العلم يخص العلم ${n}، لذلك سُجّل هناك.`,
    runLab: "شغّل المختبر",
    labSetUp: "في صندوق الأدوات، والعنقود يعمل، جهّز المختبر:",
    labCheck: (ns) => ["اعمل في النطاق ", ns, ". وعندما تظن أن كل شيء صحيح، شغّل المدقّق. يطبع علماً لكل جزء صحيح، وتلميحاً لكل جزء غير صحيح:"],
    labResetStop: (reset, stop) => ["لتبدأ من جديد من الصفر، نفّذ ", reset, ". وعندما تنتهي، يحذف ", stop, " نطاق المختبر وكل ما فيه."],
    checklist: "قائمة التحقق",
    diagramShows: (names) => `مخطط يعرض ${names}.`,
    diagramEmpty: "لا شيء بعد",
    diagramFlow: (tone, from, to, label) => `${AR_TONES[tone] ?? tone} من ${from} إلى ${to}: ${label}`,
    track: (name) =>
      ({
        "Course setup": "إعداد الدورة",
        Foundations: "الأساسيات",
        "Introduction and setting up": "مدخل وإعداد",
        "Running applications": "تشغيل التطبيقات",
        "Services and networking": "الخدمات والشبكات",
        "Configuration and packaging": "الإعدادات والتحزيم",
        "Resource management": "إدارة الموارد",
        Security: "الأمان",
        "Monitoring and logging": "المراقبة والسجلات",
        Storage: "التخزين",
        Scheduling: "الجدولة",
        Autoscaling: "التوسّع التلقائي",
        "Deployment patterns": "أنماط النشر",
        "Cluster operations": "تشغيل العنقود",
        "Extending Kubernetes": "توسيع كوبرنيتس",
        Troubleshooting: "استكشاف الأعطال",
        "The exams": "الامتحانات",
      })[name] ?? name,
  },
};

let current = "en";

const applyDocumentLang = () => {
  document.documentElement.lang = current;
  document.documentElement.dir = isRtl() ? "rtl" : "ltr";
};

export function initLang(storage) {
  const forced = new URLSearchParams(window.location.search).get("lang");
  const saved = storage.getItem(LANG_KEY);
  current = LANGS.includes(forced) ? forced : LANGS.includes(saved) ? saved : "en";
  applyDocumentLang();
  return current;
}

export function setLang(storage, lang) {
  if (!LANGS.includes(lang)) throw new Error(`Unknown language '${lang}', expected one of ${LANGS.join(", ")}`);
  current = lang;
  storage.setItem(LANG_KEY, lang);
  applyDocumentLang();
}

export const currentLang = () => current;

export const isRtl = () => current === "ar";

const ARABIC_LETTER = /[\u0600-\u06FF]/;

export const proseAttrs = (text) => (isRtl() && !ARABIC_LETTER.test(text) ? { dir: "ltr", lang: "en" } : { dir: null, lang: null });

export const prose = (text) => inlineCode(text, isRtl() && ARABIC_LETTER.test(text));

export function setProseAttrs(el, text) {
  for (const [name, value] of Object.entries(proseAttrs(text))) {
    if (value === null) el.removeAttribute(name);
    else el.setAttribute(name, value);
  }
}

export function t(key, ...args) {
  const entry = STRINGS[current][key] ?? STRINGS.en[key];
  if (entry === undefined) throw new Error(`Missing UI string '${key}'`);
  return typeof entry === "function" ? entry(...args) : entry;
}
