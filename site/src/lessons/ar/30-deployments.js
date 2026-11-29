export default {
  title: "الـ Deployments",
  summary: "أنشئ Deployment وتابع السلسلة التي يبنيها: Deployment، ثم ReplicaSet، ثم pods. وسّعه، وانظر لماذا لا يجب أن توسّع الـ ReplicaSet الخاص به مباشرة أبداً، وغيّر قالب الـ pod بالأمر kubectl edit، وشاهد ReplicaSet ثانياً يتولى الأمر.",
  learn: [
    "لماذا تستخدم الـ Deployments بدلاً من ReplicaSets مجرّدة",
    "سلسلة الملكية: Deployment، ثم ReplicaSet، ثم pods",
    "من أين يأتي الـ pod-template-hash في اسم كل pod",
    "توسيع الـ Deployment، ولماذا يتبع الـ ReplicaSet الخاص به الـ Deployment",
    "تغيير القالب بالأمر kubectl edit، وقراءة describe",
  ],
  intro: [
    { p: "يُبقي الـ ReplicaSet الـ pods تعمل، لكنه لا يستطيع تغييرها: عدّل قالبه فتبقى الـ pods الموجودة كما كانت. ويضيف **الـ Deployment** تلك القطعة الناقصة. يدير الـ ReplicaSets لك، وعندما تغيّر قالب الـ pod ينشئ ReplicaSet جديداً يشغّل pods جديدة بينما يزيل الـ ReplicaSet القديم pods القديمة. وهذا هو الكائن الذي ستستخدمه لكل تطبيق تقريباً." },
    { p: "شغّل صندوق الأدوات والعنقود يعمل، واعمل في `/work/k8s`. ستختلف أسماء الـ pods والرموز عندك عن المعروضة: حيثما احتوى أمر على اسم pod أو ReplicaSet، استخدم الاسم من مخرجاتك أنت." },
  ],
  factLabels: {
    Replicas: "النسخ",
    Template: "القالب",
  },
  factValues: {
    deleted: "محذوف",
  },
  steps: [
    {
      title: "الملف",
      caption: "يبدو ملف الـ Deployment مثل ملف الـ ReplicaSet من الدرس 29 تقريباً: replicas وselector وtemplate. لا يتغيّر إلا النوع. ويضبط هذا القالب أيضاً متغيّر بيئة، COLOR، تطبعه كل صفحة.",
      detail: [
        null,
        { p: "تملأ الصدفة داخل الحاوية `$COLOR` و`$HOSTNAME`: `COLOR` من `env` (الدرس 27)، و`HOSTNAME` تحصل عليه كل حاوية، وقيمته اسم الـ pod. وتغيير `blue` لاحقاً يقوم مقام إصدار نسخة جديدة من تطبيق." },
      ],
    },
    {
      title: "السلسلة",
      caption: "طبّقه. ينشئ الـ Deployment ReplicaSet، وينشئ الـ ReplicaSet ثلاثة pods. ويحمل كلاهما لافتة pod-template-hash، وهي أيضاً الجزء الأوسط من اسم كل pod.",
      detail: [
        null,
        { p: "ينتظر `rollout status` حتى تجهز كل الـ pods (الدرس 25). ثم يسرد أمر `get` واحد ثلاثة أنواع دفعة واحدة. و**pod-template-hash** رمز قصير يُحسب من قالب الـ pod. والقالب نفسه يعطي دائماً الرمز نفسه، فسيعود `6658c4b86` إذا رجعت إلى blue." },
        { p: "هذا يجيب عن سؤال الدرس 25 عن أسماء الـ pods: `web-6658c4b86-7ncpt` هو اسم الـ Deployment، ثم رمز القالب (الـ ReplicaSet)، ثم خمسة أحرف عشوائية (الـ pod). وفي أعمدة الـ Deployment، يعدّ **UP-TO-DATE** الـ pods التي تشغّل القالب الحالي أصلاً." },
      ],
    },
    {
      title: "المالكون",
      caption: "تتبّع مراجع المالك صعوداً: الـ pod يملكه الـ ReplicaSet، والـ ReplicaSet يملكه الـ Deployment. احذف الـ Deployment فيذهب كل ما تحته.",
      detail: [
        null,
        { p: "تُظهر الصفحة القالب وهو يعمل: `blue` من متغيّر البيئة، واسم الـ pod نفسه. ولكل طبقة عمل واحد. الـ pods تشغّل التطبيق، والـ ReplicaSet يُبقي عددها صحيحاً، والـ Deployment يقرّر أي ReplicaSet يجب أن يوجد وكم حجم كل منها." },
      ],
    },
    {
      title: "وسّع",
      caption: "وسّع الـ Deployment إلى خمسة. يغيّر replicas في الـ ReplicaSet الخاص به إلى خمسة، فينشئ الـ ReplicaSet اثنين إضافيين من الـ pods. يُظهر READY القيمة 3/5 لحظة، ثم 5/5.",
      detail: [
        null,
        { p: "التوسيع لا يغيّر القالب، فلا يظهر ReplicaSet جديد: الموجود يكبر فقط. ويعدّ **AVAILABLE** الـ pods الجاهزة (يضيف الدرس 32 فحوصاً تقرّر متى يُعدّ الـ pod جاهزاً)." },
      ],
    },
    {
      title: "لا تلمس RS",
      caption: "قلّص الـ ReplicaSet نفسه إلى واحد. خلال ثوانٍ يعود إلى خمسة: رأى الـ Deployment أن الـ ReplicaSet الخاص به يخالف ما يريده فأعاده. وفي هذا التشغيل قُتلت أربعة pods واستُبدلت بلا فائدة، وقد ترى أقل.",
      detail: [
        null,
        { p: "حلقتا تحكم، إحداهما فوق الأخرى. أطاعك الـ ReplicaSet وحذف أربعة pods، ثم لاحظت حلقة الـ Deployment وطلبت خمسة من جديد. وهنا عمر أربعة pods ثلاث ثوانٍ فقط. والقاعدة: غيّر الكائن الذي في أعلى السلسلة، ولا تغيّر أبداً ما يديره." },
      ],
    },
    {
      title: "عدّله",
      caption: "يفتح kubectl edit الـ Deployment الحي في محرّرك. غيّر COLOR من blue إلى green واحفظ. تغيّر القالب، فينشئ الـ Deployment ReplicaSet جديداً، وتحلّ pods تشغّل القالب الجديد محلّ القديمة.",
      detail: [
        null,
        { p: "يفتح `kubectl edit` ملف YAML الخاص بالكائن في vim (الدرس 4). اعثر على `value: blue` وغيّرها إلى `green`، ثم احفظ واخرج بالأمر `:wq`. اخرج دون حفظ (`:q!`) فلا يتغيّر شيء. والـ YAML المكسور أو القيمة المستحيلة يجعلان kubectl يعيد فتح الملف والخطأ في أعلاه، أما الخطأ الذي يبدو صالحاً، مثل `gren`، فيُقبل دون اعتراض، فتحقّق من الإملاء. ثم نفّذ `kubectl rollout status deployment/web --timeout=60s` وانتظر حتى ينتهي قبل `get rs`. واستخدم اسم pod جديداً من `get pods` عندك." },
        { p: "صار هناك ReplicaSet اثنان. الجديد، برمز `9cb9db7fc`، لديه الـ pods الخمسة كلها، والقديم يُحفظ عند 0 كي تستطيع الرجوع إليه (الدرس 31). استُبدلت الـ pods القديمة قليلاً قليلاً، لا كلها دفعة واحدة. وهذا هو **التحديث المتدرّج (rolling update)**." },
      ],
    },
    {
      title: "صِفه",
      caption: "يلخّص kubectl describe deployment كل شيء: الاستراتيجية، والقالب، والشروط، والـ ReplicaSets القديم والجديد، وكل خطوة توسيع قام بها الـ Deployment.",
      detail: [
        null,
        { p: "**StrategyType RollingUpdate** هي الطريقة الافتراضية لتبديل الـ pods، والبديل، **Recreate**، يحذف كل الـ pods القديمة أولاً. ويحدّد `25% max unavailable, 25% max surge` سرعة التبديل، ويشرحه الدرس 31. والتعليق التوضيحي **revision** يعدّ تغييرات القالب: هذه المراجعة 2." },
        { p: "تُقرأ الأحداث كسجلّ للتحديث: ReplicaSet يكبر بواحد أو اثنين، والآخر يصغر، بالتناوب. ويُظهر الحدث الثالث إلغاء أثر خطئك في الخطوة السابقة: كبر الـ ReplicaSet القديم من 1 عائداً إلى 5." },
      ],
    },
    {
      title: "نظّف",
      caption: "احذف الـ Deployment. تُحذف معه الـ ReplicaSets الخاصة به والـ pods التي تملكها، عبر مراجع المالك.",
      detail: [
        null,
        { p: "إذا ظل `get` يُظهر pods بالحالة `Terminating`، فانتظر ثوانٍ ونفّذه من جديد. لا يزال `deploy.yaml` يقول `blue`، بينما كان العنقود يقول `green` قبل أن تحذفه. هذه الفجوة هي خطر `kubectl edit` و`kubectl scale`: لم يعد الملف هو الحقيقة. وفي العمل الحقيقي، غيّر الملف وطبّقه بالأمر `apply`، واترك `edit` للإصلاحات السريعة وللامتحان." },
        { try: "طبّق `deploy.yaml` من جديد، ثم غيّر `blue` إلى `green` في الملف بـ vim وطبّقه. ثم أعده إلى `blue` وطبّقه مرة أخرى. نفّذ `kubectl rollout status deployment/web` ثم `kubectl get rs` بعد كل خطوة: الرجوع إلى blue يعيد استخدام الـ ReplicaSet الأول، بالرمز نفسه، بدلاً من إنشاء ثالث. واحذف الـ Deployment في النهاية." },
      ],
    },
  ],
  checklist: [
    { text: "اكتب `deploy.yaml` وقل ما الذي يختلف عن `rs.yaml` في الدرس 29." },
    { text: "طبّقه واسرد الـ Deployment والـ ReplicaSet الخاص به والـ pods الخاصة به بأمر واحد." },
    { text: "اشرح الأجزاء الثلاثة لاسم pod مثل `web-6658c4b86-7ncpt`." },
    { text: "تتبّع مراجع المالك من pod صعوداً إلى الـ Deployment." },
    { text: "وسّع الـ Deployment إلى خمسة، ثم حاول توسيع الـ ReplicaSet الخاص به واشرح ما يحدث." },
    { text: "غيّر COLOR إلى green بالأمر `kubectl edit` واعثر على الـ ReplicaSet الجديد." },
    { text: "اقرأ الاستراتيجية والمراجعة والأحداث في `kubectl describe deployment`." },
    { text: "احذف الـ Deployment واشرح لماذا اختلف الملف عن العنقود." },
  ],
};
