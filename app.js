'use strict';
/* AI Production Lead Console — standalone free web version.
   Live mode: Supabase RPCs (see supabase/schema.sql). Demo mode: localStorage. */
const CFG = window.APP_CONFIG || {};
const LIVE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
const $ = (s, r=document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
const TOOLS = ['Kling','Seedance','Higgsfield','Runway','Veo'];
const STAGES = ['assigned','generating','lead_review','revisions','sent_dubai','approved'];
const STAGE_LABEL = {assigned:'Assigned',generating:'Generating',lead_review:'Lead Review',revisions:'Revisions',sent_dubai:'Sent to Dubai',approved:'Approved'};

const I18N = {
  ar:{dashboard:'لوحة اليوم',board:'اللوحة',review:'المراجعة',script:'السكريبت',bible:'الاستمرارية',credits:'الكريديت',meetings:'الاجتماعات',prompts:'البرومبتات',reports:'التقارير',requests:'الطلبات',employees:'الموظفون',tasks:'المهام',logout:'خروج',login:'دخول',setup:'إنشاء حساب الليد',name:'الاسم كما سجّله الليد',code:'الكود',live:'متصل — مزامنة بين الأجهزة',demo:'وضع تجربة محلي',totalShots:'إجمالي الشوتات',waiting:'بانتظار مراجعتي',withDubai:'مع دبي',approved:'معتمدة',priorities:'أولويات اليوم',deadlines:'أقرب المواعيد',workload:'حمل الفريق',creditsRing:'استهلاك الكريديت',gateLoginHint:'الدخول بالاسم والكود اللذين أصدرهما الليد. لا يوجد تسجيل ذاتي.',gateSetupHint:'أول تشغيل ينشئ حساب الليد فقط. بعدها الليد ينشئ حسابات الموظفين من الداخل.',demoSeed:'بيانات تجريبية سريعة',configHint:'تأكد من تشغيل supabase/schema.sql ومن قيم config.js.',localNotice:'وضع التجربة المحلي: البيانات على هذا الجهاز فقط. للمزامنة بين جهازين املأ config.js بقيم Supabase حسب README.',noPriorities:'لا أولويات عاجلة الآن.',withinBudget:'ضمن الميزانية',overBudget:'تجاوز الميزانية',warning80:'80%+',noDeadlines:'لا مواعيد مضبوطة.',noTeam:'لا فريق بعد.',lateBy:'متأخر {n} يوم',today:'اليوم',inDays:'بعد {n} يوم',reviewPrefix:'مراجعة',revisionsPrefix:'تعديلات',latePrefix:'متأخر',creditsPrefix:'كريديت',cityClocks:'ساعات المدن',overlapTitle:'مكتشف التداخل (بتوقيت القاهرة)',overlapHint:'أخضر: الكل داخل 09:00–18:00 · أصفر: داخل 07:00–21:00 · باهت: تجنّب',meetingsTitle:'الاجتماعات',noMeetings:'لا اجتماعات.',newMeeting:'اجتماع جديد',title:'العنوان',notes:'ملاحظات',add:'إضافة',followTask:'مهمة متابعة',captionText:'كابشن (النص)',captionTranslation:'الترجمة',addCaption:'إضافة كابشن',deleteMeeting:'حذف الاجتماع',savedCaptionsNote:'سجل LiveKit أعلاه مباشر داخل الجلسة؛ الكابشنز اليدوية هنا تبقى محفوظة مع الاجتماع عند الحاجة.',lkTitle:'غرفة LiveKit — فيديو وترجمة صوتية لايف',lkIntro:'اجتماع فيديو عبر LiveKit مع ترجمة صوتية فورية بين لغات متعددة. يسمع التطبيق كلامك، يترجمه، يرسله عبر LiveKit Data Channel، وينطقه عند المستمع إذا كان النطق مفعّلًا. جودة الترجمة تعتمد على وضوح الصوت والخدمة.',lkSetup:'إعداد LiveKit غير مكتمل: املأ LIVEKIT_URL وLIVEKIT_TOKEN_ENDPOINT في config.js، أو ضع LIVEKIT_TEST_TOKEN قصير العمر للاختبار. سر LiveKit لا يوضع في الواجهة أبدًا.',lkSdkMissing:'مكتبة LiveKit لم تُحمّل. تحقق من الاتصال أو حدّث الصفحة.',lkRoom:'اسم/كود الغرفة',lkParticipant:'اسم المشارك',lkConnection:'حالة الاتصال',lkConnect:'اتصال',lkDisconnect:'قطع الاتصال',lkMicOn:'تشغيل الميكروفون',lkMicOff:'كتم الميكروفون',lkCamOn:'تشغيل الكاميرا',lkCamOff:'إيقاف الكاميرا',lkScreenStart:'مشاركة الشاشة',lkScreenStop:'إيقاف المشاركة',lkConnected:'متصل بـ LiveKit',lkDisconnected:'غير متصل',lkConnecting:'جارٍ الاتصال بـ LiveKit…',lkSource:'لغة المصدر',lkTarget:'لغة الهدف',lkListenStart:'بدء الاستماع',lkListenStop:'إيقاف الاستماع',lkSpeakAuto:'النطق التلقائي عند الاستقبال',lkVoice:'صوت النطق',lkDefaultVoice:'الصوت الافتراضي',lkNoVoice:'لا يوجد صوت مناسب للغة الهدف على هذا الجهاز؛ قد يستخدم المتصفح صوتًا افتراضيًا أو لا ينطق بدقة.',lkInterim:'النص الجاري سماعه',lkManual:'تجربة يدوية / إرسال نص للغرفة',lkManualPlaceholder:'اكتب عبارة بلغة المصدر',lkTranslateSend:'ترجم وأرسل',lkClearLog:'مسح السجل',lkLog:'سجل المحادثة',lkNoEntries:'لا مقاطع بعد. اتصل بالغرفة وابدأ الاستماع أو جرّب الإدخال اليدوي.',lkLocalOnly:'ترجمة محلية فقط — اتصل بـ LiveKit لإرسالها لبقية المشاركين.',lkSent:'أُرسلت الترجمة عبر LiveKit.',lkListening:'جارٍ الاستماع… تحدث الآن.',lkStopped:'توقف الاستماع.',lkSpeechUnsupported:'التعرف على الصوت غير مدعوم هنا. استخدم Chrome أو Edge على HTTPS، أو اكتب النص يدويًا.',lkMicDenied:'الميكروفون غير مسموح. فعّل إذن الميكروفون للمتصفح ثم حاول مرة أخرى.',lkSpeechError:'خطأ في التعرف على الصوت',lkTranslateFail:'تعذرت ترجمة هذا المقطع. تحقق من الاتصال أو جرّب عبارة أوضح.',lkVideo:'فيديو الاجتماع',lkNoParticipants:'لا مشاركين بعد. اتصل بالغرفة لبدء الفيديو.',lkYou:'أنت',lkTokenFail:'تعذر الحصول على توكن LiveKit',lkConnectFail:'تعذر الاتصال بـ LiveKit',lkDataFail:'تعذر إرسال الترجمة عبر LiveKit'},
  en:{dashboard:'Dashboard',board:'Board',review:'Review',script:'Script',bible:'Bible',credits:'Credits',meetings:'Meetings',prompts:'Prompts',reports:'Reports',requests:'Requests',employees:'Employees',tasks:'Tasks',logout:'Logout',login:'Login',setup:'Create Lead account',name:'Name as registered by the Lead',code:'Code',live:'Live — multi-device sync',demo:'Local demo mode',totalShots:'Total shots',waiting:'Waiting for my review',withDubai:'With Dubai',approved:'Approved',priorities:"Today's priorities",deadlines:'Next deadlines',workload:'Team workload',creditsRing:'Credit usage',gateLoginHint:'Sign in with the name and code issued by the Lead. There is no self-registration.',gateSetupHint:'The first run creates the Lead account only. The Lead then creates employee accounts from inside.',demoSeed:'Quick demo data',configHint:'Check that supabase/schema.sql ran and config.js values are correct.',localNotice:'Local demo mode: data stays on this device only. Fill config.js with Supabase values for multi-device sync.',noPriorities:'No urgent priorities now.',withinBudget:'Within budget',overBudget:'Over budget',warning80:'80%+',noDeadlines:'No deadlines set.',noTeam:'No team yet.',lateBy:'{n} days late',today:'Today',inDays:'In {n} days',reviewPrefix:'Review',revisionsPrefix:'Revisions',latePrefix:'Late',creditsPrefix:'Credits',cityClocks:'City clocks',overlapTitle:'Overlap finder (Cairo time)',overlapHint:'Green: everyone within 09:00–18:00 · Yellow: within 07:00–21:00 · Faded: avoid',meetingsTitle:'Meetings',noMeetings:'No meetings.',newMeeting:'New meeting',title:'Title',notes:'Notes',add:'Add',followTask:'Follow-up task',captionText:'Caption (text)',captionTranslation:'Translation',addCaption:'Add caption',deleteMeeting:'Delete meeting',savedCaptionsNote:'The LiveKit log above is live in-session; manual captions here stay saved with the meeting when needed.',lkTitle:'LiveKit room — video and live voice translation',lkIntro:'LiveKit video meeting with instant voice translation across multiple languages. The app hears your speech, translates it, sends it over the LiveKit Data Channel, and speaks it for listeners when speech is enabled. Translation quality depends on audio clarity and the service.',lkSetup:'LiveKit setup is incomplete: fill LIVEKIT_URL and LIVEKIT_TOKEN_ENDPOINT in config.js, or set a short-lived LIVEKIT_TEST_TOKEN for testing. Never put the LiveKit secret in the frontend.',lkSdkMissing:'The LiveKit SDK did not load. Check the connection or refresh the page.',lkRoom:'Room name/code',lkParticipant:'Participant name',lkConnection:'Connection status',lkConnect:'Connect',lkDisconnect:'Disconnect',lkMicOn:'Unmute microphone',lkMicOff:'Mute microphone',lkCamOn:'Turn camera on',lkCamOff:'Turn camera off',lkScreenStart:'Share screen',lkScreenStop:'Stop sharing',lkConnected:'Connected to LiveKit',lkDisconnected:'Disconnected',lkConnecting:'Connecting to LiveKit…',lkSource:'Source language',lkTarget:'Target language',lkListenStart:'Start listening',lkListenStop:'Stop listening',lkSpeakAuto:'Speak translations automatically',lkVoice:'Speech voice',lkDefaultVoice:'Default voice',lkNoVoice:'No suitable voice for the target language on this device; the browser may use a default voice or speak inaccurately.',lkInterim:'Live heard text',lkManual:'Manual test / send text to room',lkManualPlaceholder:'Type a phrase in the source language',lkTranslateSend:'Translate and send',lkClearLog:'Clear log',lkLog:'Conversation log',lkNoEntries:'No segments yet. Connect to the room and start listening, or try manual input.',lkLocalOnly:'Local translation only — connect to LiveKit to send it to other participants.',lkSent:'Translation sent over LiveKit.',lkListening:'Listening… speak now.',lkStopped:'Listening stopped.',lkSpeechUnsupported:'Speech recognition is not supported here. Use Chrome or Edge over HTTPS, or type manually.',lkMicDenied:'Microphone permission denied. Enable microphone access for the browser and try again.',lkSpeechError:'Speech recognition error',lkTranslateFail:'Could not translate this segment. Check the connection or try a clearer phrase.',lkVideo:'Meeting video',lkNoParticipants:'No participants yet. Connect to the room to start video.',lkYou:'You',lkTokenFail:'Could not get a LiveKit token',lkConnectFail:'Could not connect to LiveKit',lkDataFail:'Could not send translation over LiveKit'}
};

Object.assign(I18N.ar, {
  save:'حفظ', delete:'حذف', copy:'نسخ', cancel:'إلغاء', all:'الكل', myShots:'شوتاتي', empty:'فارغ', noDue:'بدون موعد', creditsLabel:'كريديت', latestUpload:'آخر رفع', fileWord:'ملف', creditsNotesDrive:'كريديت / ملاحظات / رابط Drive', creditsUsed:'الكريديت المستهلك', uploadedFileName:'اسم الملف المرفوع على Drive', driveLink:'رابط Drive', recordLink:'تسجيل الرابط', driveStandaloneNote:'النسخة المستقلة تسجل روابط Drive فقط؛ الرفع نفسه يتم من Drive مباشرة.', approveFinal:'اعتماد نهائي', requestChanges:'طلب تعديلات', newShot:'شوت جديد', description:'الوصف', episode:'الحلقة', type:'النوع', tool:'الأداة', assignee:'المسند إليه', dueDate:'الموعد', addShot:'إضافة شوت', reviewQueue:'قائمة المراجعة', previousRevisions:'تعديلات سابقة', reviewComment:'تعليق مراجعة', comment:'تعليق', approveSendDubai:'اعتماد وإرسال لدبي', gateLocked:'زر الاعتماد مقفول حتى تكتمل فحوص الاستمرارية الثلاثة.', reviewLeadOnly:'المراجعة والاعتماد لليد.', noReviewShots:'لا شوتات بانتظار المراجعة.', withDubaiTitle:'مع دبي', nothingSent:'لا شيء مرسل حاليًا.', episodeProgress:'تقدم الحلقات', noEpisodesYet:'لا حلقات بعد.', scriptBreakdown:'تفكيك سكريبت', scriptLabel:'السكريبت (سطر لكل شوت — INT./EXT. للمكان، NAME: للحوار، close للقطة قريبة)', breakDown:'تفكيك', preview:'معاينة', addToBoard:'إضافة للوحة', noTasks:'لا مهام.', newTask:'مهمة جديدة', bibleTitle:'Continuity Bible', category:'الفئة', descriptionLabel:'الوصف', promptsTitle:'مكتبة البرومبتات', noPrompts:'لا برومبتات.', promptLabel:'البرومبت', shotType:'نوع الشوت', requestsTitle:'طلبات جانبية (تصميم / عروض)', noRequests:'لا طلبات.', reopen:'إعادة فتح', done:'تم', newRequest:'طلب جديد', kind:'النوع', creditsPerEpisode:'الكريديت لكل حلقة', noEpisodes:'لا حلقات.', perTool:'لكل أداة', noConsumption:'لا استهلاك.', perEmployee:'لكل موظف (من كريديت الشوتات)', episodesBudgetsDrive:'الحلقات والميزانيات ومجلد Drive', budget:'الميزانية', due:'موعد', notSet:'غير مضبوط', driveFolder:'مجلد Drive (رابط/معرف)', driveFolderShort:'مجلد Drive', newEpisode:'حلقة جديدة', codeLabel:'الكود', addEpisode:'إضافة حلقة', dailyLog:'سجل الاستهلاك اليومي', noLogs:'لا سجلات.', date:'التاريخ', note:'ملاحظة', record:'تسجيل', dailyUpdate:'تحديث يومي', weeklyStatus:'حالة أسبوعية', copied:'تم النسخ', copyManual:'انسخ يدويًا من النص', openRevisions:'تعديلات مفتوحة', creditsAt:'كريديت {code} عند {pct}%', noneWord:'لا شيء', leadOnly:'لليد فقط.', employeesPermissions:'الموظفون والصلاحيات', employeesHint:'أنت وحدك تنشئ الحسابات بالاسم والوظيفة والكود. الموظف يدخل باسمه كما سجلته + كوده فقط. الإيقاف أو تغيير الكود يقتل الجلسات القديمة فورًا.', active:'نشط', suspended:'موقوف', suspend:'إيقاف', activate:'تفعيل', newCode:'كود جديد', setCode:'تعيين كود', ownLeadAccount:'حسابك (الليد) — لا يمكن إيقافه.', newEmployee:'موظف جديد', jobTitle:'الوظيفة', role:'الدور', createAccount:'إنشاء حساب', character:'الشخصية', location:'المكان', style:'الأسلوب', stageAssigned:'مسند', stageGenerating:'قيد التوليد', stageLeadReview:'مراجعة الليد', stageRevisions:'تعديلات', stageSentDubai:'أُرسل لدبي', stageApproved:'معتمد', statusOpen:'مفتوح', statusDoing:'قيد التنفيذ', statusDone:'تم', roleLead:'ليد', roleEmployee:'موظف', roleCreative:'مدير إبداعي'
});
Object.assign(I18N.en, {
  save:'Save', delete:'Delete', copy:'Copy', cancel:'Cancel', all:'All', myShots:'My shots', empty:'Empty', noDue:'No due date', creditsLabel:'Credits', latestUpload:'Latest upload', fileWord:'file', creditsNotesDrive:'Credits / notes / Drive link', creditsUsed:'Credits used', uploadedFileName:'Uploaded Drive file name', driveLink:'Drive link', recordLink:'Record link', driveStandaloneNote:'The standalone version records Drive links only; upload the file in Drive itself.', approveFinal:'Final approval', requestChanges:'Request changes', newShot:'New shot', description:'Description', episode:'Episode', type:'Type', tool:'Tool', assignee:'Assignee', dueDate:'Due date', addShot:'Add shot', reviewQueue:'Review queue', previousRevisions:'Previous revisions', reviewComment:'Review comment', comment:'Comment', approveSendDubai:'Approve and send to Dubai', gateLocked:'Approval is locked until all three continuity checks are complete.', reviewLeadOnly:'Review and approval are Lead-only.', noReviewShots:'No shots waiting for review.', withDubaiTitle:'With Dubai', nothingSent:'Nothing sent yet.', episodeProgress:'Episode progress', noEpisodesYet:'No episodes yet.', scriptBreakdown:'Script breakdown', scriptLabel:'Script (one shot per line — INT./EXT. for location, NAME: for dialogue, close for close-up)', breakDown:'Break down', preview:'Preview', addToBoard:'Add to board', noTasks:'No tasks.', newTask:'New task', bibleTitle:'Continuity Bible', category:'Category', descriptionLabel:'Description', promptsTitle:'Prompt library', noPrompts:'No prompts.', promptLabel:'Prompt', shotType:'Shot type', requestsTitle:'Side requests (design / decks)', noRequests:'No requests.', reopen:'Reopen', done:'Done', newRequest:'New request', kind:'Kind', creditsPerEpisode:'Credits per episode', noEpisodes:'No episodes.', perTool:'Per tool', noConsumption:'No consumption.', perEmployee:'Per employee (from shot credits)', episodesBudgetsDrive:'Episodes, budgets and Drive folder', budget:'Budget', due:'Due', notSet:'Not set', driveFolder:'Drive folder (link/ID)', driveFolderShort:'Drive folder', newEpisode:'New episode', codeLabel:'Code', addEpisode:'Add episode', dailyLog:'Daily consumption log', noLogs:'No logs.', date:'Date', note:'Note', record:'Record', dailyUpdate:'Daily update', weeklyStatus:'Weekly status', copied:'Copied', copyManual:'Copy manually from the text', openRevisions:'Open revisions', creditsAt:'Credits {code} at {pct}%', noneWord:'none', leadOnly:'Lead only.', employeesPermissions:'Employees and permissions', employeesHint:'Only you create accounts with a name, job and code. Employees sign in with the exact registered name and their code. Suspension or a code change kills old sessions immediately.', active:'Active', suspended:'Suspended', suspend:'Suspend', activate:'Activate', newCode:'New code', setCode:'Set code', ownLeadAccount:'Your Lead account — it cannot be suspended.', newEmployee:'New employee', jobTitle:'Job title', role:'Role', createAccount:'Create account', character:'Character', location:'Location', style:'Style', stageAssigned:'Assigned', stageGenerating:'Generating', stageLeadReview:'Lead Review', stageRevisions:'Revisions', stageSentDubai:'Sent to Dubai', stageApproved:'Approved', statusOpen:'Open', statusDoing:'Doing', statusDone:'Done', roleLead:'Lead', roleEmployee:'Employee', roleCreative:'Head of Creative'
});
function stageLabel(st){ return t({assigned:'stageAssigned',generating:'stageGenerating',lead_review:'stageLeadReview',revisions:'stageRevisions',sent_dubai:'stageSentDubai',approved:'stageApproved'}[st] || st); }
function statusLabel(st){ return t({open:'statusOpen',doing:'statusDoing',done:'statusDone'}[st] || st); }
function roleLabel(r){ return t({lead:'roleLead',employee:'roleEmployee',creative:'roleCreative'}[r] || r); }
let lang = localStorage.getItem('aplc_lang') || 'ar';
let theme = localStorage.getItem('aplc_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const t = k => (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;
function applyChrome(){ document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.documentElement.dataset.theme = theme; }
applyChrome();

/* ---------------- Supabase RPC transport ---------------- */
async function rpc(fn, args){
  const res = await fetch(CFG.supabaseUrl.replace(/\/$/,'') + '/rest/v1/rpc/' + fn, {
    method:'POST',
    headers:{'apikey':CFG.supabaseAnonKey,'Authorization':'Bearer ' + CFG.supabaseAnonKey,'Content-Type':'application/json'},
    body: JSON.stringify(args || {})
  });
  const text = await res.text();
  let data = null; try{ data = text ? JSON.parse(text) : null; }catch(e){}
  if(!res.ok){ throw new Error((data && (data.message || data.hint)) || ('HTTP ' + res.status)); }
  return data;
}
const LiveStore = {
  hasLead: () => rpc('rpc_has_lead', {}),
  setupLead: (name, code) => rpc('rpc_setup_lead', {p_name:name, p_code:code}),
  login: (name, code) => rpc('rpc_login', {p_name:name, p_code:code}),
  logout: token => rpc('rpc_logout', {p_token:token}).catch(()=>{}),
  getAll: token => rpc('rpc_get_all', {p_token:token}),
  mutate: (token, action, payload) => rpc('rpc_mutate', {p_token:token, p_action:action, p_payload:payload || {}})
};

/* ---------------- Demo store (localStorage, same rules) ---------------- */
const DEMO_KEY = 'aplc_demo_v1';
function demoState(){
  try{ const s = JSON.parse(localStorage.getItem(DEMO_KEY)); if(s) return s; }catch(e){}
  const s = {profiles:[],episodes:[],shots:[],tasks:[],credit_logs:[],continuity_items:[],prompts:[],meetings:[],meeting_actions:[],meeting_captions:[],side_requests:[],shot_uploads:[],review_comments:[],sessions:{}};
  localStorage.setItem(DEMO_KEY, JSON.stringify(s)); return s;
}
function demoSave(s){ localStorage.setItem(DEMO_KEY, JSON.stringify(s)); }
function demoActor(s, token){
  const pid = s.sessions[token]; const p = s.profiles.find(x => x.id === pid && x.active);
  if(!p) throw new Error('invalid_session'); return p;
}
function demoSeed(){
  const s = demoState();
  const lead = {id:uid(),name:'Remon Hany',code:'demo1234',role:'lead',job_title:'AI Production Team Lead',active:true};
  const spec = {id:uid(),name:'Maria Santos',code:'maria1234',role:'employee',job_title:'AI Video Specialist',active:true};
  const artist = {id:uid(),name:'Ken Reyes',code:'ken1234',role:'employee',job_title:'AI Video Artist',active:true};
  const hoc = {id:uid(),name:'Head of Creative',code:'hoc1234',role:'creative',job_title:'Head of Creative',active:true};
  s.profiles = [lead, spec, artist, hoc];
  const e1 = {id:uid(),code:'E1',title:'Episode 1 — Launch',drive_folder:'',credit_budget:1000,deadline:new Date(Date.now()+3*864e5).toISOString().slice(0,10)};
  const e2 = {id:uid(),code:'E2',title:'Episode 2 — Product',drive_folder:'',credit_budget:800,deadline:new Date(Date.now()+6*864e5).toISOString().slice(0,10)};
  s.episodes = [e1, e2];
  const mk = (ep,desc,type,tool,asg,stage,cr)=>({id:uid(),episode_id:ep,description:desc,shot_type:type,tool,assignee_id:asg,stage,credits_used:cr,due_date:e1.deadline,revision_count:0,continuity_character:false,continuity_location:false,continuity_style:false,lead_approved:stage==='sent_dubai'||stage==='approved',notes:''});
  s.shots = [
    mk(e1.id,'Opening wide of the city skyline at dawn','Wide','Kling',spec.id,'generating',40),
    mk(e1.id,'Close-up: hero reacts to the product reveal','Close-up','Seedance',spec.id,'lead_review',55),
    mk(e1.id,'Dialogue scene at the cafe table','Dialogue','Higgsfield',artist.id,'assigned',0),
    mk(e1.id,'Product hero shot with light sweep','Product','Runway',artist.id,'sent_dubai',70),
    mk(e2.id,'Aerial establishing shot of the coast','Wide','Veo',spec.id,'approved',60),
    mk(e2.id,'Close-up hands using the app','Close-up','Kling',artist.id,'revisions',35)
  ];
  s.shots[5].revision_count = 1;
  s.continuity_items = [
    {id:uid(),category:'Characters',title:'Hero — Layla',body:'Dark hair, teal jacket, consistent face reference in every close-up.'},
    {id:uid(),category:'Locations',title:'Cafe interior',body:'Warm wood, window light from the left, same table layout.'},
    {id:uid(),category:'Style guide',title:'Grade',body:'Teal and orange, soft 35mm grain, vertical 9:16 safe margins.'}
  ];
  s.prompts = [
    {id:uid(),title:'Cinematic close-up',shot_type:'Close-up',body:'Photorealistic close-up, anamorphic, teal and orange grade, 35mm grain, shallow depth of field.'},
    {id:uid(),title:'Product hero',shot_type:'Product',body:'Studio product hero shot, slow light sweep, clean reflections, premium commercial look.'}
  ];
  s.credit_logs = [{id:uid(),log_date:new Date().toISOString().slice(0,10),episode_id:e1.id,tool:'Kling',credits:120,note:'Morning batch'}];
  s.side_requests = [{id:uid(),title:'Launch deck visuals',kind:'Deck',status:'open'}];
  s.meetings = [{id:uid(),title:'Daily production sync',starts_at:'',notes:'Review blockers and credits.'}];
  demoSave(s); return s;
}
const DemoStore = {
  async hasLead(){ return demoState().profiles.some(p => p.role === 'lead'); },
  async setupLead(name, code){
    const s = demoState();
    if(s.profiles.some(p => p.role === 'lead')) throw new Error('setup_done');
    if(!name.trim() || !code) throw new Error('missing_fields');
    const p = {id:uid(),name:name.trim(),code,role:'lead',job_title:'AI Production Team Lead',active:true};
    s.profiles.push(p); const token = uid(); s.sessions[token] = p.id; demoSave(s);
    return {token, profile:{id:p.id,name:p.name,role:p.role,job_title:p.job_title}};
  },
  async login(name, code){
    const s = demoState();
    const p = s.profiles.find(x => x.name.toLowerCase() === name.trim().toLowerCase());
    if(!p) throw new Error('unknown_name');
    if(!p.active) throw new Error('suspended');
    if(p.code !== code) throw new Error('wrong_code');
    const token = uid(); s.sessions[token] = p.id; demoSave(s);
    return {token, profile:{id:p.id,name:p.name,role:p.role,job_title:p.job_title}};
  },
  async logout(token){ const s = demoState(); delete s.sessions[token]; demoSave(s); },
  async getAll(token){
    const s = demoState(); const actor = demoActor(s, token); const emp = actor.role === 'employee';
    const ownShots = s.shots.filter(x => x.assignee_id === actor.id).map(x => x.id);
    return {
      profile:{id:actor.id,name:actor.name,role:actor.role,job_title:actor.job_title},
      profiles:s.profiles.map(p => ({id:p.id,name:p.name,role:p.role,job_title:p.job_title,active:p.active})),
      episodes:s.episodes,
      shots: emp ? s.shots.filter(x => x.assignee_id === actor.id) : s.shots,
      tasks: emp ? s.tasks.filter(x => x.assignee_id === actor.id) : s.tasks,
      credit_logs: emp ? [] : s.credit_logs,
      continuity_items:s.continuity_items, prompts:s.prompts, meetings:s.meetings,
      meeting_actions:s.meeting_actions, meeting_captions:s.meeting_captions, side_requests:s.side_requests,
      shot_uploads: emp ? s.shot_uploads.filter(u => ownShots.includes(u.shot_id)) : s.shot_uploads,
      review_comments: emp ? s.review_comments.filter(c => ownShots.includes(c.shot_id)) : s.review_comments
    };
  },
  async mutate(token, action, p){
    const s = demoState(); const actor = demoActor(s, token); p = p || {};
    const leadOnly = () => { if(actor.role !== 'lead') throw new Error('lead_only'); };
    const findShot = id => { const sh = s.shots.find(x => x.id === id); if(!sh) throw new Error('not_found'); return sh; };
    switch(action){
      case 'create_employee': leadOnly();
        if(s.profiles.some(x => x.name.toLowerCase() === String(p.name||'').trim().toLowerCase())) throw new Error('duplicate_name');
        s.profiles.push({id:uid(),name:String(p.name).trim(),code:p.code,role:p.role||'employee',job_title:p.job_title||'',active:true}); break;
      case 'update_employee': leadOnly(); { const e = s.profiles.find(x => x.id === p.id); if(!e) throw new Error('not_found');
        if(e.id === actor.id && p.active === false) throw new Error('self_lockout');
        if(p.active !== undefined) e.active = p.active; if(p.job_title !== undefined) e.job_title = p.job_title;
        if(p.role) e.role = p.role; if(p.code) e.code = p.code;
        if(p.code || p.active === false){ Object.keys(s.sessions).forEach(k => { if(s.sessions[k] === e.id) delete s.sessions[k]; }); } } break;
      case 'delete_employee': leadOnly(); if(p.id === actor.id) throw new Error('self_lockout');
        s.profiles = s.profiles.filter(x => x.id !== p.id); break;
      case 'save_episode': leadOnly();
        if(!p.id){ s.episodes.push({id:uid(),code:p.code||'',title:p.title||'',drive_folder:p.drive_folder||'',credit_budget:+p.credit_budget||0,deadline:p.deadline||null}); }
        else { const e = s.episodes.find(x => x.id === p.id); Object.assign(e,{code:p.code??e.code,title:p.title??e.title,drive_folder:p.drive_folder??e.drive_folder,credit_budget:p.credit_budget!==undefined?+p.credit_budget:e.credit_budget,deadline:p.deadline||null}); } break;
      case 'delete_episode': leadOnly(); s.episodes = s.episodes.filter(x => x.id !== p.id); s.shots = s.shots.filter(x => x.episode_id !== p.id); break;
      case 'save_shot':
        if(!p.id){ leadOnly(); s.shots.push({id:uid(),episode_id:p.episode_id||null,description:p.description||'',shot_type:p.shot_type||'Wide',tool:p.tool||'Kling',assignee_id:p.assignee_id||null,stage:'assigned',credits_used:0,due_date:p.due_date||null,revision_count:0,continuity_character:false,continuity_location:false,continuity_style:false,lead_approved:false,notes:p.notes||''}); }
        else { const sh = findShot(p.id);
          if(actor.role === 'employee'){ if(sh.assignee_id !== actor.id) throw new Error('not_your_shot');
            if(p.credits_used !== undefined) sh.credits_used = +p.credits_used||0; if(p.notes !== undefined) sh.notes = p.notes; }
          else { leadOnly(); Object.assign(sh,{description:p.description??sh.description,shot_type:p.shot_type??sh.shot_type,tool:p.tool??sh.tool,assignee_id:p.assignee_id||null,credits_used:p.credits_used!==undefined?+p.credits_used||0:sh.credits_used,due_date:p.due_date||null,notes:p.notes??sh.notes}); } } break;
      case 'move_shot': { const sh = findShot(p.id); if(sh.stage === 'lead_review') throw new Error('review_only');
        if(actor.role === 'employee'){ if(sh.assignee_id !== actor.id) throw new Error('not_your_shot');
          const ok = (sh.stage==='assigned'&&p.stage==='generating')||(sh.stage==='generating'&&p.stage==='lead_review')||(sh.stage==='revisions'&&p.stage==='generating');
          if(!ok) throw new Error('bad_move'); }
        else { leadOnly(); if(!['assigned','generating','lead_review','revisions'].includes(p.stage)) throw new Error('bad_move'); }
        sh.stage = p.stage; } break;
      case 'delete_shot': leadOnly(); s.shots = s.shots.filter(x => x.id !== p.id); break;
      case 'set_continuity': leadOnly(); { const sh = findShot(p.id);
        if(p.character !== undefined) sh.continuity_character = !!p.character;
        if(p.location !== undefined) sh.continuity_location = !!p.location;
        if(p.style !== undefined) sh.continuity_style = !!p.style; } break;
      case 'approve_send': leadOnly(); { const sh = findShot(p.id);
        if(sh.stage !== 'lead_review') throw new Error('not_in_review');
        if(!(sh.continuity_character && sh.continuity_location && sh.continuity_style)) throw new Error('continuity_incomplete');
        sh.lead_approved = true; sh.stage = 'sent_dubai'; } break;
      case 'request_changes': { const sh = findShot(p.id);
        const ok = (actor.role==='lead'&&sh.stage==='lead_review')||(actor.role==='creative'&&sh.stage==='sent_dubai');
        if(!ok) throw new Error('bad_move');
        sh.stage='revisions'; sh.revision_count++; sh.lead_approved=false; sh.continuity_character=sh.continuity_location=sh.continuity_style=false; } break;
      case 'approve_final': if(actor.role !== 'creative') throw new Error('creative_only'); { const sh = findShot(p.id);
        if(sh.stage !== 'sent_dubai') throw new Error('not_sent'); sh.stage = 'approved'; } break;
      case 'add_comment': { const sh = findShot(p.shot_id);
        if(actor.role === 'employee' && sh.assignee_id !== actor.id) throw new Error('not_your_shot');
        s.review_comments.push({id:uid(),shot_id:sh.id,author_id:actor.id,text:p.text||''}); } break;
      case 'record_upload': { const sh = findShot(p.shot_id);
        if(actor.role === 'employee' && sh.assignee_id !== actor.id) throw new Error('not_your_shot');
        if(!String(p.drive_link||'').trim()) throw new Error('missing_link');
        const v = s.shot_uploads.filter(u => u.shot_id === sh.id).length + 1;
        s.shot_uploads.push({id:uid(),shot_id:sh.id,file_name:p.file_name||'',drive_link:String(p.drive_link).trim(),uploader_id:actor.id,version:v}); } break;
      case 'save_task':
        if(!p.id){ leadOnly(); s.tasks.push({id:uid(),title:p.title||'',assignee_id:p.assignee_id||null,shot_id:p.shot_id||null,status:'open',due_date:p.due_date||null}); }
        else { const tk = s.tasks.find(x => x.id === p.id); if(!tk) throw new Error('not_found');
          if(actor.role === 'employee'){ if(tk.assignee_id !== actor.id) throw new Error('not_your_task'); if(p.status) tk.status = p.status; }
          else { leadOnly(); Object.assign(tk,{title:p.title??tk.title,assignee_id:p.assignee_id||null,status:p.status||tk.status,due_date:p.due_date||null}); } } break;
      case 'delete_task': leadOnly(); s.tasks = s.tasks.filter(x => x.id !== p.id); break;
      case 'save_credit_log': leadOnly(); s.credit_logs.push({id:uid(),log_date:p.log_date||new Date().toISOString().slice(0,10),episode_id:p.episode_id||null,tool:p.tool||'',credits:+p.credits||0,note:p.note||''}); break;
      case 'delete_credit_log': leadOnly(); s.credit_logs = s.credit_logs.filter(x => x.id !== p.id); break;
      case 'save_continuity': leadOnly();
        if(!p.id) s.continuity_items.push({id:uid(),category:p.category||'Characters',title:p.title||'',body:p.body||''});
        else Object.assign(s.continuity_items.find(x => x.id === p.id), {category:p.category,title:p.title,body:p.body}); break;
      case 'delete_continuity': leadOnly(); s.continuity_items = s.continuity_items.filter(x => x.id !== p.id); break;
      case 'save_prompt': leadOnly();
        if(!p.id) s.prompts.push({id:uid(),title:p.title||'',shot_type:p.shot_type||'',body:p.body||''});
        else Object.assign(s.prompts.find(x => x.id === p.id), {title:p.title,shot_type:p.shot_type,body:p.body}); break;
      case 'delete_prompt': leadOnly(); s.prompts = s.prompts.filter(x => x.id !== p.id); break;
      case 'save_meeting': leadOnly();
        if(!p.id) s.meetings.push({id:uid(),title:p.title||'',starts_at:p.starts_at||'',notes:p.notes||''});
        else Object.assign(s.meetings.find(x => x.id === p.id), {title:p.title,starts_at:p.starts_at||'',notes:p.notes}); break;
      case 'delete_meeting': leadOnly(); s.meetings = s.meetings.filter(x => x.id !== p.id); break;
      case 'save_meeting_action': if(actor.role === 'employee') throw new Error('lead_only');
        if(!p.id) s.meeting_actions.push({id:uid(),meeting_id:p.meeting_id||null,text:p.text||'',done:!!p.done});
        else { const a = s.meeting_actions.find(x => x.id === p.id); if(p.text !== undefined) a.text = p.text; if(p.done !== undefined) a.done = !!p.done; } break;
      case 'delete_meeting_action': leadOnly(); s.meeting_actions = s.meeting_actions.filter(x => x.id !== p.id); break;
      case 'add_caption': s.meeting_captions.push({id:uid(),meeting_id:p.meeting_id||null,speaker:actor.name,text:p.text||'',translated:p.translated||''}); break;
      case 'save_request':
        if(!p.id){ if(actor.role === 'employee') throw new Error('lead_only'); s.side_requests.push({id:uid(),title:p.title||'',kind:p.kind||'Design',status:'open'}); }
        else { const r = s.side_requests.find(x => x.id === p.id); if(p.status) r.status = p.status; if(p.title) r.title = p.title; if(p.kind) r.kind = p.kind; } break;
      case 'delete_request': leadOnly(); s.side_requests = s.side_requests.filter(x => x.id !== p.id); break;
      default: throw new Error('unknown_action');
    }
    demoSave(s); return {ok:true};
  }
};
const Store = LIVE ? LiveStore : DemoStore;

/* ---------------- App state & shell ---------------- */
let token = localStorage.getItem('aplc_token') || '';
let D = null; let tab = 'dashboard'; let boardFilter = 'all'; let clockTimer = null;
const me = () => D && D.profile;
const isLead = () => me() && me().role === 'lead';
const isCreative = () => me() && me().role === 'creative';
const profileName = id => { const p = (D.profiles||[]).find(x => x.id === id); return p ? p.name : '—'; };
const episodeCode = id => { const e = (D.episodes||[]).find(x => x.id === id); return e ? (e.code || e.title) : '—'; };
function errMsg(e){
  const m = String(e && e.message || e);
  const maps = {
    ar:{wrong_code:'الكود غير صحيح',unknown_name:'الاسم غير مسجل',suspended:'الحساب موقوف',invalid_session:'انتهت الجلسة، سجّل الدخول من جديد',lead_only:'هذا الإجراء لليد فقط',creative_only:'هذا الإجراء للمدير الإبداعي فقط',not_your_shot:'هذا الشوت ليس مسندًا إليك',not_your_task:'هذه المهمة ليست لك',continuity_incomplete:'أكمل فحوص الاستمرارية الثلاثة أولًا',review_only:'شوتات المراجعة تتحرك من تبويب المراجعة فقط',bad_move:'حركة غير مسموحة',duplicate_name:'الاسم مسجل من قبل',missing_link:'ضع رابط Drive أولًا',self_lockout:'لا يمكنك إيقاف حسابك',setup_done:'حساب الليد موجود بالفعل',missing_fields:'أكمل الاسم والكود',not_in_review:'الشوت ليس في المراجعة',not_sent:'الشوت لم يُرسل لدبي بعد',not_found:'غير موجود'},
    en:{wrong_code:'Wrong code',unknown_name:'Name is not registered',suspended:'Account is suspended',invalid_session:'Session ended. Sign in again.',lead_only:'This action is Lead-only',creative_only:'This action is for the Head of Creative only',not_your_shot:'This shot is not assigned to you',not_your_task:'This task is not yours',continuity_incomplete:'Complete the three continuity checks first',review_only:'Review shots move from the Review tab only',bad_move:'Move not allowed',duplicate_name:'Name is already registered',missing_link:'Add a Drive link first',self_lockout:'You cannot suspend your own account',setup_done:'Lead account already exists',missing_fields:'Complete the name and code',not_in_review:'Shot is not in review',not_sent:'Shot has not been sent to Dubai yet',not_found:'Not found'}
  };
  return (maps[lang] && maps[lang][m]) || maps.en[m] || m;
}
function showError(e){ const el = $('#err'); if(el){ el.textContent = errMsg(e); el.style.display = 'block'; } else alert(errMsg(e)); }
async function refresh(){ D = await Store.getAll(token); render(); }
async function act(action, payload){ try{ await Store.mutate(token, action, payload); await refresh(); }catch(e){ showError(e); } }
function setLang(l){ lang = l; localStorage.setItem('aplc_lang', l); applyChrome(); if(D) render(); else boot(); }
function setTheme(th){ theme = th; localStorage.setItem('aplc_theme', th); applyChrome(); if(D) render(); else boot(); }
function setTab(tb){ tab = tb; render(); }
async function doLogout(){ try{ await lkDisconnect(false); }catch(e){} try{ await Store.logout(token); }catch(e){} token = ''; D = null; localStorage.removeItem('aplc_token'); boot(); }
async function doLogin(){
  try{ const r = await Store.login($('#g-name').value, $('#g-code').value); token = r.token; localStorage.setItem('aplc_token', token); await refresh(); }
  catch(e){ showError(e); }
}
async function doSetup(){
  try{ const r = await Store.setupLead($('#g-name').value, $('#g-code').value); token = r.token; localStorage.setItem('aplc_token', token); await refresh(); }
  catch(e){ showError(e); }
}
async function doDemoSeed(){
  try{ demoSeed(); const r = await Store.login('Remon Hany', 'demo1234'); token = r.token; localStorage.setItem('aplc_token', token); await refresh(); }
  catch(e){ showError(e); }
}
async function boot(){
  clearInterval(clockTimer);
  let has = false;
  try{ has = await Store.hasLead(); }catch(e){ $('#app').innerHTML = '<div class="gate"><div class="card"><img class="gate-logo" src="logo.png?v=20261129-logo-i18n" alt="SkyBlue logo"><div class="error">' + esc(errMsg(e)) + '</div><p class="small">' + t('configHint') + '</p></div></div>'; return; }
  if(token){ try{ await refresh(); return; }catch(e){ token = ''; localStorage.removeItem('aplc_token'); } }
  $('#app').innerHTML = `
  <div class="topbar"><div class="brand"><img class="brand-logo" src="logo.png?v=20261129-logo-i18n" alt="SkyBlue logo"><div><h1>AI Production Lead Console</h1><div class="sub">SkyBlue Media · Creative</div></div></div>
    <div class="top-actions"><span class="mode-chip">${LIVE ? t('live') : t('demo')}</span>
    <button class="icon-btn" onclick="setTheme(theme==='dark'?'light':'dark')" aria-label="theme">◐</button>
    <button class="icon-btn" onclick="setLang(lang==='ar'?'en':'ar')">${lang==='ar'?'EN':'ع'}</button></div></div>
  <div class="gate"><div class="card">
    <img class="gate-logo" src="logo.png?v=20261129-logo-i18n" alt="SkyBlue logo">
    <h2 style="margin-top:0">${has ? t('login') : t('setup')}</h2>
    <div id="err" class="error" style="display:none"></div>
    <label>${t('name')}</label><input id="g-name" autocomplete="username">
    <label>${t('code')}</label><input id="g-code" type="password" autocomplete="current-password">
    <div class="row" style="margin-top:14px">
      <button class="btn" onclick="${has ? 'doLogin()' : 'doSetup()'}">${has ? t('login') : t('setup')}</button>
      ${!LIVE && !has ? `<button class="btn ghost" onclick="doDemoSeed()">${t('demoSeed')}</button>` : ''}
    </div>
    <p class="small">${has ? t('gateLoginHint') : t('gateSetupHint')}</p>
    ${!LIVE ? '<div class="notice">' + t('localNotice') + '</div>' : ''}
  </div><div class="footer">Different Businesses. One Vision.</div></div>`;
}
function navItems(){
  const items = [['dashboard',t('dashboard')],['board',t('board')],['review',t('review')],['script',t('script')],['tasks',t('tasks')],['bible',t('bible')],['credits',t('credits')],['meetings',t('meetings')],['prompts',t('prompts')],['reports',t('reports')],['requests',t('requests')]];
  if(isLead()) items.push(['employees',t('employees')]);
  return items;
}
function render(){
  if(!D) return;
  clearInterval(clockTimer);
  const views = {dashboard:vDashboard,board:vBoard,review:vReview,script:vScript,tasks:vTasks,bible:vBible,credits:vCredits,meetings:vMeetings,prompts:vPrompts,reports:vReports,requests:vRequests,employees:vEmployees};
  $('#app').innerHTML = `
  <div class="topbar"><div class="brand"><img class="brand-logo" src="logo.png?v=20261129-logo-i18n" alt="SkyBlue logo"><div><h1>AI Production Lead Console</h1><div class="sub">SkyBlue Media · Creative — ${esc(me().name)} (${esc(me().job_title || me().role)})</div></div></div>
    <div class="top-actions"><span class="mode-chip">${LIVE ? t('live') : t('demo')}</span>
    <button class="icon-btn" onclick="setTheme(theme==='dark'?'light':'dark')" aria-label="theme">◐</button>
    <button class="icon-btn" onclick="setLang(lang==='ar'?'en':'ar')">${lang==='ar'?'EN':'ع'}</button>
    <button class="icon-btn" onclick="doLogout()">${t('logout')}</button></div></div>
  <div class="layout">
    <nav class="nav">${navItems().map(([k,l]) => `<button class="${tab===k?'active':''}" onclick="setTab('${k}')">${l}</button>`).join('')}</nav>
    <main class="main"><div id="err" class="error" style="display:none"></div>${(views[tab] || vDashboard)()}
    <div class="footer">Different Businesses. One Vision.</div></main>
  </div>`;
  startClocks();
  if(tab === 'meetings') lkAfterRender();
}
function startClocks(){
  const tick = () => document.querySelectorAll('[data-clock]').forEach(el => {
    el.textContent = new Intl.DateTimeFormat('en-GB',{timeZone:el.dataset.clock,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date());
  });
  tick(); clockTimer = setInterval(tick, 1000);
}
function daysLeft(d){ if(!d) return ''; const n = Math.ceil((new Date(d) - new Date(new Date().toDateString())) / 864e5); return n < 0 ? t('lateBy').replace('{n}', -n) : n === 0 ? t('today') : t('inDays').replace('{n}', n); }
function vDashboard(){
  const shots = D.shots || [];
  const waiting = shots.filter(s => s.stage === 'lead_review').length;
  const dubai = shots.filter(s => s.stage === 'sent_dubai').length;
  const approved = shots.filter(s => s.stage === 'approved').length;
  const {perEp} = creditTotals();
  const totalBudget = (D.episodes||[]).reduce((a,e) => a + (+e.credit_budget||0), 0);
  const totalUsed = Object.values(perEp).reduce((a,b) => a + b, 0);
  const pct = totalBudget ? Math.min(100, Math.round(totalUsed / totalBudget * 100)) : 0;
  const ringColor = pct >= 100 ? 'var(--red)' : pct >= 80 ? 'var(--amber)' : 'var(--sky)';
  const priorities = [];
  shots.filter(s => s.stage === 'lead_review').forEach(s => priorities.push(`${t('reviewPrefix')}: ${s.description} (${episodeCode(s.episode_id)})`));
  shots.filter(s => s.stage === 'revisions').forEach(s => priorities.push(`${t('revisionsPrefix')}: ${s.description}`));
  shots.filter(s => s.due_date && new Date(s.due_date) < new Date(new Date().toDateString())).forEach(s => priorities.push(`${t('latePrefix')}: ${s.description}`));
  (D.episodes||[]).forEach(e => { const u = perEp[e.id]||0; if(e.credit_budget && u / e.credit_budget >= .8) priorities.push(`${t('creditsPrefix')} ${e.code}: ${Math.round(u/e.credit_budget*100)}%`); });
  const deadlines = [...(D.episodes||[])].filter(e => e.deadline).sort((a,b) => a.deadline < b.deadline ? -1 : 1).slice(0,5);
  const workload = (D.profiles||[]).filter(p => p.role !== 'creative').map(p => ({p, n: shots.filter(s => s.assignee_id === p.id && s.stage !== 'approved').length}));
  const maxW = Math.max(1, ...workload.map(w => w.n));
  return `
  <div class="card map-card"><div class="map">
    <svg viewBox="0 0 100 30" preserveAspectRatio="none"><path class="route" d="M12 10 Q 30 2 48 9 T 88 14" fill="none" stroke="#7cc4f7" stroke-width=".6" stroke-dasharray="2 2"><animate attributeName="stroke-dashoffset" from="40" to="0" dur="6s" repeatCount="indefinite"/></path></svg>
    <div class="city" style="left:12%;top:34%"><div class="dot"></div></div>
    <div class="city" style="left:48%;top:30%"><div class="dot"></div></div>
    <div class="city" style="left:88%;top:48%"><div class="dot"></div></div>
  </div>
  <div class="clocks">
    <div><div class="c">Cairo</div><div class="t" data-clock="Africa/Cairo">--:--:--</div></div>
    <div><div class="c">Manila</div><div class="t" data-clock="Asia/Manila">--:--:--</div></div>
    <div><div class="c">Dubai</div><div class="t" data-clock="Asia/Dubai">--:--:--</div></div>
  </div></div>
  <div class="grid">
    <div class="card stat"><div class="num">${shots.length}</div><div class="lbl">${t('totalShots')}</div></div>
    <div class="card stat"><div class="num" style="color:var(--amber)">${waiting}</div><div class="lbl">${t('waiting')}</div></div>
    <div class="card stat"><div class="num">${dubai}</div><div class="lbl">${t('withDubai')}</div></div>
    <div class="card stat"><div class="num" style="color:var(--green)">${approved}</div><div class="lbl">${t('approved')}</div></div>
  </div>
  <div class="grid">
    <div class="card"><h3>${t('priorities')}</h3>${priorities.length ? priorities.slice(0,8).map(p => `<div>• ${esc(p)}</div>`).join('') : '<div class="small">' + t('noPriorities') + '</div>'}</div>
    <div class="card"><h3>${t('creditsRing')}</h3><div class="ringwrap"><div class="ring" style="background:conic-gradient(${ringColor} ${pct*3.6}deg, var(--border) 0)"><span>${pct}%</span></div><div>${totalUsed} / ${totalBudget || '—'}<div class="small">${pct>=100?'<span class="chip over">' + t('overBudget') + '</span>':pct>=80?'<span class="chip warn">' + t('warning80') + '</span>':'<span class="chip ok">' + t('withinBudget') + '</span>'}</div></div></div></div>
    <div class="card"><h3>${t('deadlines')}</h3>${deadlines.length ? deadlines.map(e => `<div class="row" style="justify-content:space-between"><span>${esc(e.code)} — ${esc(e.title)}</span><span class="chip">${esc(e.deadline)} · ${daysLeft(e.deadline)}</span></div>`).join('') : '<div class="small">' + t('noDeadlines') + '</div>'}</div>
    <div class="card"><h3>${t('workload')}</h3>${workload.map(w => `<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>${esc(w.p.name)}</span><span class="small">${w.n}</span></div><div class="bar"><i style="width:${Math.round(w.n/maxW*100)}%"></i></div></div>`).join('') || '<div class="small">' + t('noTeam') + '</div>'}</div>
  </div>`;
}
function shotCard(s, inReview){
  const uploads = (D.shot_uploads||[]).filter(u => u.shot_id === s.id);
  const idx = STAGES.indexOf(s.stage);
  const canMove = s.stage !== 'lead_review' && s.stage !== 'approved' && s.stage !== 'sent_dubai';
  return `<div class="shot">
    <div class="row"><span class="chip">${esc(episodeCode(s.episode_id))}</span><span class="chip">${esc(s.shot_type)}</span><span class="chip">${esc(s.tool)}</span>${s.revision_count?`<span class="chip warn">Rev ${s.revision_count}</span>`:''}</div>
    <div class="desc">${esc(s.description)}</div>
    <div class="small">${esc(profileName(s.assignee_id))} · ${s.due_date ? esc(s.due_date) + ' · ' + daysLeft(s.due_date) : t('noDue')} · ${t('creditsLabel')}: ${s.credits_used||0}</div>
    ${uploads.length ? `<div class="small">${t('latestUpload')}: <a href="${esc(uploads[uploads.length-1].drive_link)}" target="_blank" rel="noopener">v${uploads[uploads.length-1].version} — ${esc(uploads[uploads.length-1].file_name||t('fileWord'))}</a></div>` : ''}
    ${!inReview && canMove ? `<div class="row" style="margin-top:8px">
      ${idx > 0 ? `<button class="btn ghost" onclick="act('move_shot',{id:'${s.id}',stage:'${STAGES[idx-1]}'})">◀</button>` : ''}
      ${idx < STAGES.length-1 ? `<button class="btn ghost" onclick="act('move_shot',{id:'${s.id}',stage:'${STAGES[idx+1]}'})">▶</button>` : ''}
    </div>` : ''}
    ${s.stage === 'sent_dubai' && isCreative() ? `<div class="row" style="margin-top:8px"><button class="btn" onclick="act('approve_final',{id:'${s.id}'})">${t('approveFinal')}</button><button class="btn ghost" onclick="act('request_changes',{id:'${s.id}'})">${t('requestChanges')}</button></div>` : ''}
    <details style="margin-top:8px"><summary class="small">${t('creditsNotesDrive')}</summary>
      <label>${t('creditsUsed')}</label><input id="cr-${s.id}" type="number" value="${s.credits_used||0}">
      <label>${t('notes')}</label><input id="nt-${s.id}" value="${esc(s.notes||'')}">
      <div class="row" style="margin-top:8px"><button class="btn ghost" onclick="saveShotWorking('${s.id}')">${t('save')}</button></div>
      <label>${t('uploadedFileName')}</label><input id="uf-${s.id}" placeholder="shot_v1.mp4">
      <label>${t('driveLink')}</label><input id="ul-${s.id}" placeholder="https://drive.google.com/...">
      <div class="row" style="margin-top:8px"><button class="btn ghost" onclick="recordUpload('${s.id}')">${t('recordLink')}</button></div>
      <div class="small">${t('driveStandaloneNote')}</div>
    </details>
  </div>`;
}

function saveEpisode(id){
  const e = (D.episodes||[]).find(x => x.id === id); if(!e) return;
  const b = $('#ep-b-' + id), d = $('#ep-d-' + id), dl = $('#ep-dl-' + id);
  act('save_episode', {id, code:e.code, title:e.title, credit_budget:b ? b.value : e.credit_budget, drive_folder:d ? d.value : e.drive_folder, deadline:dl ? dl.value : e.deadline});
}
function copyPrompt(id){
  const p = (D.prompts||[]).find(x => x.id === id);
  if(p) copyText(p.body || '');
}
function saveShotWorking(id){ const c = $('#cr-'+id), n = $('#nt-'+id); if(!c || !n) return; act('save_shot', {id, credits_used: c.value, notes: n.value}); }
function recordUpload(id){ const f = $('#uf-'+id), l = $('#ul-'+id); if(!f || !l) return; act('record_upload', {shot_id:id, file_name: f.value, drive_link: l.value}); }
function vBoard(){
  const eps = D.episodes || [];
  let shots = D.shots || [];
  if(boardFilter === 'mine') shots = shots.filter(s => s.assignee_id === me().id);
  else if(boardFilter !== 'all') shots = shots.filter(s => s.episode_id === boardFilter);
  return `
  <div class="card"><div class="row">
    <button class="btn ${boardFilter==='all'?'':'ghost'}" onclick="boardFilter='all';render()">${t('all')}</button>
    <button class="btn ${boardFilter==='mine'?'':'ghost'}" onclick="boardFilter='mine';render()">${t('myShots')}</button>
    ${eps.map(e => `<button class="btn ${boardFilter===e.id?'':'ghost'}" onclick="boardFilter='${e.id}';render()">${esc(e.code)}</button>`).join('')}
  </div>
  ${isLead() ? `<h3>${t('newShot')}</h3><div class="form-grid">
    <div><label>${t('description')}</label><input id="ns-desc"></div>
    <div><label>${t('episode')}</label><select id="ns-ep">${eps.map(e => `<option value="${e.id}">${esc(e.code)} — ${esc(e.title)}</option>`).join('')}</select></div>
    <div><label>${t('type')}</label><select id="ns-type"><option>Wide</option><option>Close-up</option><option>Dialogue</option><option>Product</option></select></div>
    <div><label>${t('tool')}</label><select id="ns-tool">${TOOLS.map(x => `<option>${statusLabel(x)}</option>`).join('')}</select></div>
    <div><label>${t('assignee')}</label><select id="ns-asg"><option value="">—</option>${(D.profiles||[]).filter(p=>p.active).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
    <div><label>${t('dueDate')}</label><input id="ns-due" type="date"></div>
  </div><div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_shot',{description:$('#ns-desc').value,episode_id:$('#ns-ep').value,shot_type:$('#ns-type').value,tool:$('#ns-tool').value,assignee_id:$('#ns-asg').value,due_date:$('#ns-due').value})">${t('addShot')}</button></div>` : ''}
  </div>
  <div class="board">${STAGES.map(st => `<div class="col"><h3>${stageLabel(st)} (${shots.filter(s=>s.stage===st).length})</h3>${shots.filter(s=>s.stage===st).map(s=>shotCard(s,false)).join('') || '<div class="small">' + t('empty') + '</div>'}</div>`).join('')}</div>`;
}
function vReview(){
  const queue = (D.shots||[]).filter(s => s.stage === 'lead_review');
  const sent = (D.shots||[]).filter(s => s.stage === 'sent_dubai');
  const comments = id => (D.review_comments||[]).filter(c => c.shot_id === id).map(c => `<div class="small">💬 ${esc(profileName(c.author_id))}: ${esc(c.text)}</div>`).join('');
  const epProgress = (D.episodes||[]).map(e => { const all = (D.shots||[]).filter(s=>s.episode_id===e.id); const done = all.filter(s=>s.stage==='approved').length; const pct = all.length?Math.round(done/all.length*100):0;
    return `<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>${esc(e.code)} — ${esc(e.title)}</span><span class="small">${done}/${all.length}</span></div><div class="bar"><i style="width:${pct}%"></i></div></div>`; }).join('');
  return `
  <div class="card"><h3>${t('reviewQueue')} (${queue.length})</h3>
  ${queue.length ? queue.map(s => { const gate = s.continuity_character && s.continuity_location && s.continuity_style; return `
    <div class="shot"><div class="row"><span class="chip">${esc(episodeCode(s.episode_id))}</span><span class="chip">${esc(s.shot_type)}</span><span class="chip">${esc(s.tool)}</span></div>
    <div class="desc">${esc(s.description)}</div><div class="small">${esc(profileName(s.assignee_id))} · ${t('previousRevisions')}: ${s.revision_count||0}</div>
    ${comments(s.id)}
    ${isLead() ? `<div class="checks">
      <label><input type="checkbox" ${s.continuity_character?'checked':''} onchange="act('set_continuity',{id:'${s.id}',character:this.checked})"> ${t('character')}</label>
      <label><input type="checkbox" ${s.continuity_location?'checked':''} onchange="act('set_continuity',{id:'${s.id}',location:this.checked})"> ${t('location')}</label>
      <label><input type="checkbox" ${s.continuity_style?'checked':''} onchange="act('set_continuity',{id:'${s.id}',style:this.checked})"> ${t('style')}</label>
    </div>
    <div class="row"><input id="cm-${s.id}" placeholder="${t('reviewComment')}" style="flex:1"><button class="btn ghost" onclick="act('add_comment',{shot_id:'${s.id}',text:$('#cm-${s.id}').value})">${t('comment')}</button></div>
    <div class="row" style="margin-top:8px"><button class="btn" ${gate?'':'disabled'} onclick="act('approve_send',{id:'${s.id}'})">${t('approveSendDubai')}</button>
    <button class="btn ghost" onclick="act('request_changes',{id:'${s.id}'})">${t('requestChanges')}</button></div>
    ${gate?'':'<div class=\"small\">' + t('gateLocked') + '</div>'}` : '<div class=\"small\">' + t('reviewLeadOnly') + '</div>'}
    </div>`; }).join('') : '<div class=\"small\">' + t('noReviewShots') + '</div>'}
  </div>
  <div class="card"><h3>${t('withDubaiTitle')} (${sent.length})</h3>${sent.length ? sent.map(s => shotCard(s,true)).join('') : '<div class=\"small\">' + t('nothingSent') + '</div>'}</div>
  <div class="card"><h3>${t('episodeProgress')}</h3>${epProgress || '<div class=\"small\">' + t('noEpisodesYet') + '</div>'}</div>`;
}

/* ---------------- Script breakdown ---------------- */
let scriptPreview = [];
function breakdown(){
  const scEl = $('#sc-text'); const text = scEl ? scEl.value : '';
  const lines = text.split('\n').map(x => x.trim()).filter(Boolean);
  let location = '';
  scriptPreview = lines.map((line, i) => {
    const upper = line.toUpperCase();
    if(upper.startsWith('INT.') || upper.startsWith('EXT.')){ location = line; return {description: line + ' — establishing', shot_type:'Wide', tool: TOOLS[i % TOOLS.length]}; }
    if(/^[A-Z][A-Z ]{1,20}:/.test(line)) return {description: line, shot_type:'Dialogue', tool: TOOLS[i % TOOLS.length]};
    if(/close/i.test(line)) return {description: line, shot_type:'Close-up', tool: TOOLS[i % TOOLS.length]};
    return {description: line, shot_type:'Wide', tool: TOOLS[i % TOOLS.length]};
  });
  render();
}
async function addPreview(){
  const epEl = $('#sc-ep'); const ep = epEl ? epEl.value : '';
  if(!ep){ showError(new Error('not_found')); return; }
  try{
    for(const s of scriptPreview){ await Store.mutate(token, 'save_shot', {episode_id: ep, description: s.description, shot_type: s.shot_type, tool: s.tool}); }
    scriptPreview = []; tab = 'board'; await refresh();
  }catch(e){ showError(e); }
}
function vScript(){
  return `<div class="card"><h3>${t('scriptBreakdown')}</h3>
  <label>${t('episode')}</label><select id="sc-ep">${(D.episodes||[]).map(e => `<option value="${e.id}">${esc(e.code)} — ${esc(e.title)}</option>`).join('')}</select>
  <label>${t('scriptLabel')}</label>
  <textarea id="sc-text" rows="8" placeholder="INT. CAFE - DAY&#10;LAYLA: We launch tomorrow.&#10;Close on the phone screen"></textarea>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="breakdown()">${t('breakDown')}</button></div>
  ${scriptPreview.length ? `<h3>${t('preview')} (${scriptPreview.length})</h3>${scriptPreview.map((s,i) => `<div class="shot"><span class="chip">${i+1}</span> <span class="chip">${esc(s.shot_type)}</span> <span class="chip">${esc(s.tool)}</span><div class="desc">${esc(s.description)}</div></div>`).join('')}
  <div class="row"><button class="btn" onclick="addPreview()">${t('addToBoard')}</button><button class="btn ghost" onclick="scriptPreview=[];render()">${t('cancel')}</button></div>` : ''}
  </div>`;
}
/* ---------------- Tasks / Bible / Prompts / Requests ---------------- */
function vTasks(){
  return `<div class="card"><h3>${t('tasks')}</h3>
  ${(D.tasks||[]).map(tk => `<div class="shot"><div class="desc">${esc(tk.title)}</div><div class="small">${esc(profileName(tk.assignee_id))} · ${esc(statusLabel(tk.status))} ${tk.due_date?'· '+esc(tk.due_date)+' · '+daysLeft(tk.due_date):''}</div>
  <div class="row" style="margin-top:6px"><select onchange="act('save_task',{id:'${tk.id}',status:this.value})">${['open','doing','done'].map(x=>`<option ${tk.status===x?'selected':''}>${statusLabel(x)}</option>`).join('')}</select>
  ${isLead()?`<button class="btn ghost" onclick="act('delete_task',{id:'${tk.id}'})">${t('delete')}</button>`:''}</div></div>`).join('') || '<div class=\"small\">' + t('noTasks') + '</div>'}
  ${isLead() ? `<h3>${t('newTask')}</h3><div class="form-grid"><div><label>${t('title')}</label><input id="tk-title"></div>
  <div><label>${t('assignee')}</label><select id="tk-asg"><option value="">—</option>${(D.profiles||[]).filter(p=>p.active).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
  <div><label>${t('dueDate')}</label><input id="tk-due" type="date"></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_task',{title:$('#tk-title').value,assignee_id:$('#tk-asg').value,due_date:$('#tk-due').value})">${t('add')}</button></div>` : ''}
  </div>`;
}
function vBible(){
  const cats = ['Characters','Locations','Style guide'];
  return `<div class="card"><h3>${t('bibleTitle')}</h3>
  ${cats.map(c => `<h4>${c}</h4>${(D.continuity_items||[]).filter(i=>i.category===c).map(i=>`<div class="shot"><div class="desc">${esc(i.title)}</div><div>${esc(i.body)}</div>${isLead()?`<button class="btn ghost" onclick="act('delete_continuity',{id:'${i.id}'})">${t('delete')}</button>`:''}</div>`).join('') || '<div class="small">' + t('empty') + '</div>'}`).join('')}
  ${isLead() ? `<h3>${t('add')}</h3><div class="form-grid"><div><label>${t('category')}</label><select id="cb-cat">${cats.map(c=>`<option>${c}</option>`).join('')}</select></div>
  <div><label>${t('title')}</label><input id="cb-title"></div></div><label>${t('description')}</label><textarea id="cb-body" rows="3"></textarea>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_continuity',{category:$('#cb-cat').value,title:$('#cb-title').value,body:$('#cb-body').value})">${t('add')}</button></div>` : ''}
  </div>`;
}
function vPrompts(){
  return `<div class="card"><h3>${t('promptsTitle')}</h3>
  ${(D.prompts||[]).map(p => `<div class="shot"><div class="row"><span class="chip">${esc(p.shot_type)}</span><b>${esc(p.title)}</b></div><div>${esc(p.body)}</div>
  <div class="row" style="margin-top:6px"><button class="btn ghost" onclick="copyPrompt('${p.id}')">${t('copy')}</button>${isLead()?`<button class="btn ghost" onclick="act('delete_prompt',{id:'${p.id}'})">${t('delete')}</button>`:''}</div></div>`).join('') || '<div class=\"small\">' + t('noPrompts') + '</div>'}
  ${isLead() ? `<h3>${t('add')}</h3><div class="form-grid"><div><label>${t('title')}</label><input id="pr-title"></div><div><label>${t('shotType')}</label><input id="pr-type"></div></div>
  <label>${t('promptLabel')}</label><textarea id="pr-body" rows="3"></textarea>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_prompt',{title:$('#pr-title').value,shot_type:$('#pr-type').value,body:$('#pr-body').value})">${t('add')}</button></div>` : ''}
  </div>`;
}
function vRequests(){
  return `<div class="card"><h3>${t('requestsTitle')}</h3>
  ${(D.side_requests||[]).map(r => `<div class="shot"><div class="desc">${esc(r.title)}</div><div class="small">${esc(r.kind)} · ${esc(r.status)}</div>
  <div class="row" style="margin-top:6px"><button class="btn ghost" onclick="act('save_request',{id:'${r.id}',status:'${r.status==='done'?'open':'done'}'})">${r.status==='done'?t('reopen'):t('done')}</button>${isLead()?`<button class="btn ghost" onclick="act('delete_request',{id:'${r.id}'})">${t('delete')}</button>`:''}</div></div>`).join('') || '<div class=\"small\">' + t('noRequests') + '</div>'}
  ${!me() || me().role !== 'employee' ? `<h3>${t('newRequest')}</h3><div class="form-grid"><div><label>${t('title')}</label><input id="rq-title"></div><div><label>${t('type')}</label><select id="rq-kind"><option>Design</option><option>Deck</option></select></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_request',{title:$('#rq-title').value,kind:$('#rq-kind').value})">${t('add')}</button></div>` : ''}
  </div>`;
}
/* ---------------- Credits ---------------- */
function vCredits(){
  const {perEp, perTool, perEmp} = creditTotals();
  return `<div class="card"><h3>${t('creditsPerEpisode')}</h3>
  ${(D.episodes||[]).map(e => { const u = perEp[e.id]||0; const pct = e.credit_budget?Math.round(u/e.credit_budget*100):0; const cls = pct>=100?'over':pct>=80?'warn':'';
    return `<div style="margin:10px 0"><div class="row" style="justify-content:space-between"><span>${esc(e.code)} — ${esc(e.title)}</span><span>${u} / ${e.credit_budget||0} ${pct>=100?'<span class="chip over">' + t('overBudget') + '</span>':pct>=80?'<span class="chip warn">' + t('warning80') + '</span>':''}</span></div><div class="bar"><i class="${cls}" style="width:${Math.min(100,pct)}%"></i></div></div>`; }).join('') || '<div class=\"small\">' + t('noEpisodes') + '</div>'}
  </div>
  <div class="grid"><div class="card"><h3>${t('perTool')}</h3>${Object.entries(perTool).map(([k,v])=>`<div class="row" style="justify-content:space-between"><span>${esc(k)}</span><b>${v}</b></div>`).join('') || '<div class=\"small\">' + t('noConsumption') + '</div>'}</div>
  <div class="card"><h3>${t('perEmployee')}</h3>${Object.entries(perEmp).map(([k,v])=>`<div class="row" style="justify-content:space-between"><span>${esc(profileName(k))}</span><b>${v}</b></div>`).join('') || '<div class=\"small\">' + t('noConsumption') + '</div>'}</div></div>
  <div class="card"><h3>${t('episodesBudgetsDrive')}</h3>
  ${(D.episodes||[]).map(e => `<div class="shot"><div class="desc">${esc(e.code)} — ${esc(e.title)}</div><div class="small">${t('budget')}: ${e.credit_budget||0} · ${t('due')}: ${esc(e.deadline||'—')} · Drive: ${e.drive_folder?esc(e.drive_folder):t('notSet')}}</div>
  ${isLead() ? `<div class="form-grid"><div><label>${t('budget')}</label><input id="ep-b-${e.id}" type="number" value="${e.credit_budget||0}"></div><div><label>${t('driveFolder')}</label><input id="ep-d-${e.id}" value="${esc(e.drive_folder||'')}"></div><div><label>${t('dueDate')}</label><input id="ep-dl-${e.id}" type="date" value="${esc(e.deadline||'')}"></div></div>
  <div class="row" style="margin-top:8px"><button class="btn ghost" onclick="saveEpisode('${e.id}')">${t('save')}</button><button class="btn ghost" onclick="act('delete_episode',{id:'${e.id}'})">${t('delete')}</button></div>` : ''}</div>`).join('')}
  ${isLead() ? `<h3>${t('newEpisode')}</h3><div class="form-grid"><div><label>${t('codeLabel')}</label><input id="ep-code" placeholder="E3"></div><div><label>${t('title')}</label><input id="ep-title"></div><div><label>${t('budget')}</label><input id="ep-budget" type="number" value="1000"></div><div><label>${t('dueDate')}</label><input id="ep-deadline" type="date"></div><div><label>${t('driveFolderShort')}</label><input id="ep-drive"></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_episode',{code:$('#ep-code').value,title:$('#ep-title').value,credit_budget:$('#ep-budget').value,deadline:$('#ep-deadline').value,drive_folder:$('#ep-drive').value})">${t('addEpisode')}</button></div>` : ''}
  </div>
  <div class="card"><h3>${t('dailyLog')}</h3>
  ${(D.credit_logs||[]).map(c => `<div class="row" style="justify-content:space-between"><span>${esc(c.log_date)} · ${esc(c.tool)} · ${esc(episodeCode(c.episode_id))} · ${esc(c.note||'')}</span><span><b>${c.credits}</b> ${isLead()?`<button class="btn ghost" onclick="act('delete_credit_log',{id:'${c.id}'})">${t('delete')}</button>`:''}</span></div>`).join('') || '<div class=\"small\">' + t('noLogs') + '</div>'}
  ${isLead() ? `<div class="form-grid"><div><label>${t('date')}</label><input id="cl-date" type="date"></div><div><label>${t('episode')}</label><select id="cl-ep">${(D.episodes||[]).map(e=>`<option value="${e.id}">${esc(e.code)}</option>`).join('')}</select></div><div><label>${t('tool')}</label><select id="cl-tool">${TOOLS.map(x=>`<option>${statusLabel(x)}</option>`).join('')}</select></div><div><label>${t('creditsLabel')}</label><input id="cl-cr" type="number"></div><div><label>${t('note')}</label><input id="cl-note"></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_credit_log',{log_date:$('#cl-date').value,episode_id:$('#cl-ep').value,tool:$('#cl-tool').value,credits:$('#cl-cr').value,note:$('#cl-note').value})">${t('record')}</button></div>` : ''}
  </div>`;
}
/* ---------------- Meetings ---------------- */
function hourIn(tz, date){ return +new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',hour12:false}).format(date); }
function overlapCells(){
  const cells = [];
  const base = new Date(); base.setMinutes(0,0,0);
  for(let i = 0; i < 24; i++){
    const d = new Date(base.getTime() + i * 3600e3);
    const c = hourIn('Africa/Cairo', d), m = hourIn('Asia/Manila', d), db = hourIn('Asia/Dubai', d);
    const inWork = h => h >= 9 && h < 18, inOk = h => h >= 7 && h < 21;
    const cls = (inWork(c)&&inWork(m)&&inWork(db)) ? 'good' : (inOk(c)&&inOk(m)&&inOk(db)) ? 'mid' : 'bad';
    cells.push({c, m, db, cls});
  }
  return cells.sort((a,b) => a.c - b.c);
}
/* ---------------- LiveKit meeting room + multilingual voice translation ---------------- */
const LiveKitClient = window.LivekitClient || window.LiveKitClient || window.livekitClient || null;
const LK_LANGS = [
  {code:'ar', api:'ar', rec:'ar-EG', tts:'ar-EG', ar:'العربية', en:'Arabic'},
  {code:'tl', api:'tl', rec:'fil-PH', fallbackRec:'tl-PH', tts:'fil-PH', ar:'الفلبينية', en:'Filipino'},
  {code:'en', api:'en', rec:'en-US', tts:'en-US', ar:'الإنجليزية', en:'English'},
  {code:'es', api:'es', rec:'es-ES', tts:'es-ES', ar:'الإسبانية', en:'Spanish'},
  {code:'fr', api:'fr', rec:'fr-FR', tts:'fr-FR', ar:'الفرنسية', en:'French'},
  {code:'de', api:'de', rec:'de-DE', tts:'de-DE', ar:'الألمانية', en:'German'}
];
const LK = {
  roomName: localStorage.getItem('aplc_livekit_room') || 'skyblue-ai-production',
  room:null, connected:false, connecting:false, mic:true, cam:true, screen:false, participantsDirty:true,
  source: localStorage.getItem('aplc_lk_source') || 'ar',
  target: localStorage.getItem('aplc_lk_target') || 'tl',
  speak:true, listening:false, wantListening:false, rec:null, recLang:'', interim:'', status:'', voiceName:'', log:[]
};
const LK_GLOSSARY = {
  'ar|tl':{'مرحبا':'Kumusta','شكرا':'Salamat','من فضلك كرر':'Pakiulit, please','لنبدأ الاجتماع':'Simulan na natin ang meeting','الشوت جاهز':'Handa na ang shot','نحتاج تعديلات':'Kailangan ng revisions','أرسل إلى دبي':'Ipadala sa Dubai','الموعد النهائي اليوم':'Ngayon ang deadline','هل تسمعني':'Naririnig mo ba ako?','عمل جيد':'Magandang trabaho'},
  'tl|ar':{'kumusta':'مرحبا','salamat':'شكرا','pakiulit':'من فضلك كرر','simulan na natin ang meeting':'لنبدأ الاجتماع','handa na ang shot':'الشوت جاهز','kailangan ng revisions':'نحتاج تعديلات','ipadala sa dubai':'أرسل إلى دبي','ngayon ang deadline':'الموعد النهائي اليوم','naririnig mo ba ako':'هل تسمعني؟','magandang trabaho':'عمل جيد'},
  'ar|en':{'مرحبا':'Hello','شكرا':'Thank you','من فضلك كرر':'Please repeat','لنبدأ الاجتماع':'Let us start the meeting','الشوت جاهز':'The shot is ready','نحتاج تعديلات':'We need revisions','أرسل إلى دبي':'Send it to Dubai','الموعد النهائي اليوم':'The deadline is today','هل تسمعني':'Can you hear me?','عمل جيد':'Good work'},
  'en|ar':{'hello':'مرحبا','thank you':'شكرا','please repeat':'من فضلك كرر','let us start the meeting':'لنبدأ الاجتماع','the shot is ready':'الشوت جاهز','we need revisions':'نحتاج تعديلات','send it to dubai':'أرسل إلى دبي','the deadline is today':'الموعد النهائي اليوم','can you hear me':'هل تسمعني؟','good work':'عمل جيد'},
  'en|tl':{'hello':'Kumusta','thank you':'Salamat','please repeat':'Pakiulit, please','let us start the meeting':'Simulan na natin ang meeting','the shot is ready':'Handa na ang shot','we need revisions':'Kailangan ng revisions','send it to dubai':'Ipadala sa Dubai','the deadline is today':'Ngayon ang deadline','can you hear me':'Naririnig mo ba ako?','good work':'Magandang trabaho'},
  'tl|en':{'kumusta':'Hello','salamat':'Thank you','pakiulit':'Please repeat','simulan na natin ang meeting':'Let us start the meeting','handa na ang shot':'The shot is ready','kailangan ng revisions':'We need revisions','ipadala sa dubai':'Send it to Dubai','ngayon ang deadline':'The deadline is today','naririnig mo ba ako':'Can you hear me?','magandang trabaho':'Good work'}
};
function lkLang(code){ return LK_LANGS.find(x => x.code === code) || LK_LANGS[0]; }
function lkApiCode(code){ return lkLang(code).api; }
function lkLabel(code){ const l = lkLang(code); return lang === 'ar' ? l.ar : l.en; }
function lkRoomName(v){ return String(v || '').trim().toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-_]/g,'').slice(0,64) || 'skyblue-ai-production'; }
function lkIdentity(){
  let dev = localStorage.getItem('aplc_livekit_device');
  if(!dev){ dev = uid().slice(0,8); localStorage.setItem('aplc_livekit_device', dev); }
  const base = (me() && (me().id || me().name)) || 'guest';
  return String(base).toLowerCase().replace(/[^a-z0-9_-]+/g,'-').slice(0,48) + '-' + dev;
}
function lkConfigured(){
  if(!LiveKitClient) return {ready:false, reason:t('lkSdkMissing')};
  const hasEndpoint = !!String(CFG.LIVEKIT_TOKEN_ENDPOINT || '').trim();
  const hasTest = !!String(CFG.LIVEKIT_TEST_TOKEN || '').trim();
  const hasUrl = !!String(CFG.LIVEKIT_URL || '').trim();
  if(hasEndpoint) return {ready:true};
  if(hasTest && hasUrl) return {ready:true};
  return {ready:false, reason:t('lkSetup')};
}
async function lkFetchToken(){
  const room = LK.roomName, identity = lkIdentity(), name = (me() && me().name) || 'AI Production';
  if(CFG.LIVEKIT_TEST_TOKEN) return {token:CFG.LIVEKIT_TEST_TOKEN, url:CFG.LIVEKIT_URL};
  const headers = {'Content-Type':'application/json'};
  if(CFG.supabaseAnonKey){ headers['apikey'] = CFG.supabaseAnonKey; headers['Authorization'] = 'Bearer ' + CFG.supabaseAnonKey; }
  const r = await fetch(CFG.LIVEKIT_TOKEN_ENDPOINT, {method:'POST', headers, body:JSON.stringify({room, identity, name})});
  if(!r.ok) throw new Error(t('lkTokenFail') + ' HTTP ' + r.status);
  const d = await r.json();
  if(!d.token) throw new Error(t('lkTokenFail'));
  return {token:d.token, url:d.url || CFG.LIVEKIT_URL};
}
function lkEvent(name){
  const E = LiveKitClient && LiveKitClient.RoomEvent;
  if(E && E[name]) return E[name];
  return name.charAt(0).toLowerCase() + name.slice(1);
}
function lkAttachEvents(room){
  room.on(lkEvent('TrackSubscribed'), () => { LK.participantsDirty = true; lkRenderParticipants(); });
  room.on(lkEvent('TrackUnsubscribed'), track => { try{ track.detach().forEach(el => el.remove()); }catch(e){} LK.participantsDirty = true; lkRenderParticipants(); });
  room.on(lkEvent('ParticipantConnected'), () => { LK.participantsDirty = true; lkRenderParticipants(); });
  room.on(lkEvent('ParticipantDisconnected'), () => { LK.participantsDirty = true; lkRenderParticipants(); });
  room.on(lkEvent('DataReceived'), (payload, participant) => lkReceiveData(payload, participant));
  room.on(lkEvent('Disconnected'), () => { LK.connected = false; LK.connecting = false; LK.screen = false; LK.participantsDirty = true; lkStopListening(); LK.status = t('lkDisconnected'); lkRender(); });
  room.on(lkEvent('ConnectionStateChanged'), state => { if(state) LK.status = String(state); lkRender(); });
}
async function lkConnect(){
  if(LK.connected || LK.connecting) return;
  const cfg = lkConfigured();
  if(!cfg.ready){ LK.status = cfg.reason; lkRender(); return; }
  const input = $('#lk-room');
  LK.roomName = lkRoomName(input ? input.value : LK.roomName);
  localStorage.setItem('aplc_livekit_room', LK.roomName);
  LK.connecting = true; LK.status = t('lkConnecting'); lkRender();
  try{
    const got = await lkFetchToken();
    if(!got.url) throw new Error(t('lkSetup'));
    const room = new LiveKitClient.Room({adaptiveStream:true, dynacast:true});
    LK.room = room;
    lkAttachEvents(room);
    await room.connect(got.url, got.token);
    LK.connected = true; LK.connecting = false;
    await room.localParticipant.setCameraEnabled(true);
    await room.localParticipant.setMicrophoneEnabled(true);
    LK.cam = true; LK.mic = true; LK.screen = false; LK.participantsDirty = true; LK.status = t('lkConnected');
  }catch(e){
    if(LK.room){ try{ await LK.room.disconnect(); }catch(e2){} }
    LK.connected = false; LK.connecting = false; LK.room = null; LK.participantsDirty = true;
    LK.status = t('lkConnectFail') + ': ' + (e.message || e);
  }
  lkRender();
}
async function lkDisconnect(update){
  lkStopListening();
  if(LK.room){ try{ await LK.room.disconnect(); }catch(e){} }
  LK.room = null; LK.connected = false; LK.connecting = false; LK.screen = false; LK.participantsDirty = true;
  if(update !== false){ LK.status = t('lkDisconnected'); lkRender(); }
}
async function lkToggleMic(){
  if(!LK.room) return;
  LK.mic = !LK.mic;
  try{ await LK.room.localParticipant.setMicrophoneEnabled(LK.mic); }catch(e){ LK.mic = !LK.mic; LK.status = e.message || String(e); }
  lkRender();
}
async function lkToggleCam(){
  if(!LK.room) return;
  LK.cam = !LK.cam;
  try{ await LK.room.localParticipant.setCameraEnabled(LK.cam); }catch(e){ LK.cam = !LK.cam; LK.status = e.message || String(e); }
  lkRender();
}
async function lkToggleScreen(){
  if(!LK.room) return;
  LK.screen = !LK.screen;
  try{ await LK.room.localParticipant.setScreenShareEnabled(LK.screen); }catch(e){ LK.screen = !LK.screen; LK.status = e.message || String(e); }
  lkRender();
}
function lkParticipantList(){
  if(!LK.room) return [];
  const arr = [{p:LK.room.localParticipant, local:true}];
  LK.room.remoteParticipants.forEach(p => arr.push({p, local:false}));
  return arr;
}
function lkTracksOfKind(participant, kind){
  const out = [];
  if(!participant || !participant.trackPublications) return out;
  participant.trackPublications.forEach(pub => {
    const tr = pub.track;
    if(tr && (pub.kind === kind || tr.kind === kind)) out.push(tr);
  });
  return out;
}
function lkRenderParticipants(){
  const grid = $('#lk-grid'); if(!grid) return;
  if(!LK.participantsDirty && grid.children.length) return;
  LK.participantsDirty = false;
  const list = lkParticipantList();
  if(!list.length){ grid.innerHTML = '<div class="lk-empty">' + esc(t('lkNoParticipants')) + '</div>'; return; }
  grid.innerHTML = list.map((x,i) => `<div class="lk-tile"><video id="lk-video-${i}" autoplay playsinline ${x.local ? 'muted' : ''}></video><div class="lk-name">${esc(x.p.name || x.p.identity || '')}${x.local ? ' (' + esc(t('lkYou')) + ')' : ''}</div><div class="lk-audio" id="lk-audio-${i}"></div></div>`).join('');
  list.forEach((x,i) => {
    const v = $('#lk-video-' + i);
    const vt = lkTracksOfKind(x.p, 'video')[0];
    if(v && vt){ try{ vt.attach(v); }catch(e){} }
    if(!x.local){
      const holder = $('#lk-audio-' + i);
      lkTracksOfKind(x.p, 'audio').forEach(tr => { try{ const el = tr.attach(); el.autoplay = true; holder.appendChild(el); }catch(e){} });
    }
  });
}
function lkNorm(s){ return String(s || '').trim().toLowerCase().replace(/[\u064B-\u065F\u0640]/g,'').replace(/[.!?؟،,;:]+$/,'').replace(/\s+/g,' '); }
function lkGlossary(text, source, target){
  const map = LK_GLOSSARY[source + '|' + target] || {};
  const n = lkNorm(text);
  if(map[n]) return map[n];
  let out = ' ' + n + ' '; let changed = false;
  Object.keys(map).sort((a,b)=>b.length-a.length).forEach(k => {
    const needle = ' ' + lkNorm(k) + ' ';
    if(out.includes(needle)){ out = out.split(needle).join(' ' + map[k] + ' '); changed = true; }
  });
  out = out.trim().replace(/\s+/g,' ');
  return changed && lkNorm(out) !== n ? out : '';
}
async function lkTranslate(text, source, target){
  const clean = String(text || '').trim(); if(!clean) return {text:'', provider:''};
  if(source === target) return {text:clean, provider:'Same language'};
  try{
    const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(clean) + '&langpair=' + encodeURIComponent(lkApiCode(source) + '|' + lkApiCode(target));
    const r = await fetch(url);
    if(r.ok){
      const d = await r.json();
      const out = String((d.responseData && d.responseData.translatedText) || '').trim();
      const bad = /MYMEMORY WARNING|INVALID|QUERY LENGTH LIMIT|NO QUERY SPECIFIED/i.test(out);
      if(out && !bad && lkNorm(out) !== lkNorm(clean)) return {text:out, provider:'MyMemory'};
    }
  }catch(e){}
  if(CFG.TRANSLATE_ENDPOINT){
    try{
      const headers = {'Content-Type':'application/json'};
      if(CFG.TRANSLATE_API_KEY) headers['Authorization'] = 'Bearer ' + CFG.TRANSLATE_API_KEY;
      const r = await fetch(CFG.TRANSLATE_ENDPOINT, {method:'POST', headers, body:JSON.stringify({text:clean, source, target})});
      if(r.ok){
        const d = await r.json();
        const out = String(d.translatedText || d.translation || d.text || '').trim();
        if(out) return {text:out, provider:'TRANSLATE_ENDPOINT'};
      }
    }catch(e){}
  }
  const g = lkGlossary(clean, source, target);
  return g ? {text:g, provider:'Local glossary'} : {text:'', provider:''};
}
function lkAllVoices(){ return ('speechSynthesis' in window) ? speechSynthesis.getVoices() : []; }
function lkVoicesFor(target){
  const prefixes = target === 'tl' ? ['fil','tl'] : [target];
  return lkAllVoices().filter(v => prefixes.some(p => (v.lang || '').toLowerCase().startsWith(p)));
}
function lkVoiceOptions(){
  const vs = lkVoicesFor(LK.target);
  return vs.length ? vs.map(v => `<option value="${esc(v.name)}" ${v.name === LK.voiceName ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('') : '<option value="">' + esc(t('lkDefaultVoice')) + '</option>';
}
function lkSpeak(text, target){
  if(!LK.speak || !text) return;
  if(!('speechSynthesis' in window)){ LK.status = t('lkSpeechUnsupported'); lkRender(); return; }
  const u = new SpeechSynthesisUtterance(text);
  const voices = lkVoicesFor(target);
  const v = voices.find(x => x.name === LK.voiceName) || voices[0];
  u.lang = lkLang(target).tts;
  if(v){ u.voice = v; u.lang = v.lang; }
  else LK.status = t('lkNoVoice');
  speechSynthesis.speak(u);
  lkRender();
}
function lkTime(iso){ try{ return new Date(iso).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'}); }catch(e){ return ''; } }
function lkLogHtml(){
  return LK.log.slice(-80).map(e => `<div class="lk-entry"><div class="lk-meta"><b>${esc(e.from)}</b><span>${esc(lkTime(e.ts))}</span><span>${esc(lkLabel(e.source))} → ${esc(lkLabel(e.target))}</span>${e.provider ? `<span>${esc(e.provider)}</span>` : ''}</div><div class="lk-original">${esc(e.original)}</div><div class="lk-translated">${esc(e.translated)}</div></div>`).join('') || '<div class="small">' + esc(t('lkNoEntries')) + '</div>';
}
function lkAddEntry(entry){ LK.log.push(entry); if(LK.log.length > 120) LK.log = LK.log.slice(-120); lkRender(); }
async function lkPublish(entry){
  if(!LK.room || !LK.connected) return false;
  const payload = {type:'speech', from:entry.from, source:entry.source, target:entry.target, original:entry.original, translated:entry.translated, ts:entry.ts};
  const data = new TextEncoder().encode(JSON.stringify(payload));
  try{ await LK.room.localParticipant.publishData(data, {reliable:true}); return true; }
  catch(e){
    try{
      const kind = LiveKitClient.DataPacket_Kind && LiveKitClient.DataPacket_Kind.RELIABLE;
      await LK.room.localParticipant.publishData(data, kind);
      return true;
    }catch(e2){ LK.status = t('lkDataFail') + ': ' + (e2.message || e2); return false; }
  }
}
function lkReceiveData(payload, participant){
  try{
    const msg = JSON.parse(new TextDecoder().decode(payload));
    if(!msg || msg.type !== 'speech') return;
    const entry = {from:msg.from || (participant && (participant.name || participant.identity)) || 'Participant', source:msg.source || '', target:msg.target || '', original:msg.original || '', translated:msg.translated || '', ts:msg.ts || new Date().toISOString(), provider:'LiveKit'};
    if(!entry.original && !entry.translated) return;
    lkAddEntry(entry);
    lkSpeak(entry.translated, entry.target);
  }catch(e){}
}
async function lkHandleFinal(text){
  const clean = String(text || '').trim(); if(!clean) return;
  LK.interim = '';
  const tr = await lkTranslate(clean, LK.source, LK.target);
  if(!tr.text){ LK.status = t('lkTranslateFail'); lkRender(); return; }
  const entry = {from:(me() && me().name) || 'Me', source:LK.source, target:LK.target, original:clean, translated:tr.text, ts:new Date().toISOString(), provider:tr.provider};
  lkAddEntry(entry);
  const sent = await lkPublish(entry);
  if(sent) LK.status = t('lkSent');
  else { LK.status = t('lkLocalOnly'); lkSpeak(entry.translated, entry.target); }
  lkRender();
}
function lkStartListening(langOverride){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR){ LK.status = t('lkSpeechUnsupported'); lkRender(); return; }
  if(LK.listening) return;
  const meta = lkLang(LK.source);
  const recLang = langOverride || meta.rec;
  const rec = new SR();
  rec.lang = recLang; rec.continuous = true; rec.interimResults = true;
  rec.onresult = e => {
    let interim = '';
    for(let i = e.resultIndex; i < e.results.length; i++){
      const tx = e.results[i][0].transcript;
      if(e.results[i].isFinal) lkHandleFinal(tx); else interim += tx;
    }
    LK.interim = interim; lkRender();
  };
  rec.onerror = e => {
    if(LK.source === 'tl' && recLang === 'fil-PH' && meta.fallbackRec && (e.error === 'language-not-supported' || e.error === 'service-not-allowed')){
      LK.listening = false; lkRender();
      setTimeout(() => { if(LK.wantListening) lkStartListening(meta.fallbackRec); }, 180);
      return;
    }
    if(e.error === 'not-allowed' || e.error === 'service-not-allowed'){ LK.wantListening = false; LK.status = t('lkMicDenied'); }
    else if(e.error !== 'no-speech' && e.error !== 'aborted'){ LK.status = t('lkSpeechError') + ': ' + e.error; }
    LK.listening = false; lkRender();
  };
  rec.onend = () => {
    LK.listening = false; lkRender();
    if(LK.wantListening) setTimeout(() => { if(LK.wantListening && !LK.listening) lkStartListening(recLang); }, 250);
  };
  LK.rec = rec; LK.recLang = recLang; LK.wantListening = true; LK.listening = true; LK.status = t('lkListening');
  try{ rec.start(); }catch(e){ LK.listening = false; LK.wantListening = false; LK.status = t('lkSpeechError') + ': ' + e.message; }
  lkRender();
}
function lkStopListening(){
  LK.wantListening = false;
  if(LK.rec){ try{ LK.rec.stop(); }catch(e){} }
  LK.listening = false;
  if(LK.status === t('lkListening')) LK.status = t('lkStopped');
}
function lkSetSource(v){ if(LK.listening) lkStopListening(); LK.source = v; localStorage.setItem('aplc_lk_source', v); LK.interim = ''; lkRender(); }
function lkSetTarget(v){ LK.target = v; localStorage.setItem('aplc_lk_target', v); lkRender(); }
function lkManual(){ const v = $('#lk-manual'); if(v && v.value.trim()){ const tx = v.value; v.value = ''; lkHandleFinal(tx); } }
function lkRender(){
  const st = $('#lk-status'), conn = $('#lk-conn'), interim = $('#lk-interim'), log = $('#lk-log'), room = $('#lk-room');
  const connectBtn = $('#lk-connect-btn'), disconnectBtn = $('#lk-disconnect-btn'), listenBtn = $('#lk-listen-btn');
  const micBtn = $('#lk-mic-btn'), camBtn = $('#lk-cam-btn'), screenBtn = $('#lk-screen-btn'), voice = $('#lk-voice');
  if(st) st.textContent = LK.status || '';
  if(conn) conn.textContent = LK.connected ? t('lkConnected') : (LK.connecting ? t('lkConnecting') : t('lkDisconnected'));
  if(interim) interim.textContent = LK.interim || '—';
  if(log) log.innerHTML = lkLogHtml();
  if(room && document.activeElement !== room) room.value = LK.roomName;
  if(connectBtn){ connectBtn.disabled = !lkConfigured().ready || LK.connected || LK.connecting; connectBtn.textContent = LK.connecting ? t('lkConnecting') : t('lkConnect'); }
  if(disconnectBtn) disconnectBtn.disabled = !LK.connected && !LK.connecting;
  if(listenBtn) listenBtn.textContent = LK.listening ? t('lkListenStop') : t('lkListenStart');
  if(micBtn){ micBtn.disabled = !LK.connected; micBtn.textContent = LK.mic ? t('lkMicOff') : t('lkMicOn'); }
  if(camBtn){ camBtn.disabled = !LK.connected; camBtn.textContent = LK.cam ? t('lkCamOff') : t('lkCamOn'); }
  if(screenBtn){ screenBtn.disabled = !LK.connected; screenBtn.textContent = LK.screen ? t('lkScreenStop') : t('lkScreenStart'); }
  if(voice) voice.innerHTML = lkVoiceOptions();
  lkRenderParticipants();
}
function lkAfterRender(){ LK.participantsDirty = true; lkRender(); }
function lkLangOptions(selected){
  return LK_LANGS.map(l => `<option value="${l.code}" ${selected === l.code ? 'selected' : ''}>${esc(lkLabel(l.code))}</option>`).join('');
}
function lkCard(){
  const cfg = lkConfigured();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const hasTts = 'speechSynthesis' in window;
  const hasVoice = lkVoicesFor(LK.target).length > 0;
  return `<div class="card lk-card"><h3>${t('lkTitle')}</h3>
  <p class="small">${t('lkIntro')}</p>
  ${!cfg.ready ? `<div class="notice">${esc(cfg.reason)}</div>` : ''}
  ${!SR ? `<div class="notice">${t('lkSpeechUnsupported')}</div>` : ''}
  ${!hasTts ? `<div class="notice">${t('lkNoVoice')}</div>` : ''}
  ${hasTts && !hasVoice ? `<div class="notice">${t('lkNoVoice')}</div>` : ''}
  <div class="form-grid">
    <div><label>${t('lkRoom')}</label><input id="lk-room" value="${esc(LK.roomName)}" onchange="LK.roomName=lkRoomName(this.value);localStorage.setItem('aplc_livekit_room',LK.roomName);lkRender()"></div>
    <div><label>${t('lkParticipant')}</label><div class="vt-box">${esc((me() && me().name) || '—')}</div></div>
    <div><label>${t('lkConnection')}</label><div class="vt-box" id="lk-conn">${LK.connected ? t('lkConnected') : (LK.connecting ? t('lkConnecting') : t('lkDisconnected'))}</div></div>
    <div><label>${t('lkSource')}</label><select id="lk-source" onchange="lkSetSource(this.value)">${lkLangOptions(LK.source)}</select></div>
    <div><label>${t('lkTarget')}</label><select id="lk-target" onchange="lkSetTarget(this.value)">${lkLangOptions(LK.target)}</select></div>
  </div>
  <div class="row" style="margin-top:10px">
    <button class="btn" id="lk-connect-btn" onclick="lkConnect()" ${!cfg.ready || LK.connected || LK.connecting ? 'disabled' : ''}>${LK.connecting ? t('lkConnecting') : t('lkConnect')}</button>
    <button class="btn ghost" id="lk-disconnect-btn" onclick="lkDisconnect()" ${!LK.connected && !LK.connecting ? 'disabled' : ''}>${t('lkDisconnect')}</button>
    <button class="btn ghost" id="lk-mic-btn" onclick="lkToggleMic()" ${!LK.connected ? 'disabled' : ''}>${LK.mic ? t('lkMicOff') : t('lkMicOn')}</button>
    <button class="btn ghost" id="lk-cam-btn" onclick="lkToggleCam()" ${!LK.connected ? 'disabled' : ''}>${LK.cam ? t('lkCamOff') : t('lkCamOn')}</button>
    <button class="btn ghost" id="lk-screen-btn" onclick="lkToggleScreen()" ${!LK.connected ? 'disabled' : ''}>${LK.screen ? t('lkScreenStop') : t('lkScreenStart')}</button>
    <button class="btn" id="lk-listen-btn" onclick="LK.listening?lkStopListening():lkStartListening()">${LK.listening ? t('lkListenStop') : t('lkListenStart')}</button>
    <label style="display:flex;gap:6px;align-items:center;color:var(--text)"><input type="checkbox" style="width:auto" ${LK.speak ? 'checked' : ''} onchange="LK.speak=this.checked"> ${t('lkSpeakAuto')}</label>
  </div>
  <label>${t('lkVoice')}</label><select id="lk-voice" onchange="LK.voiceName=this.value">${lkVoiceOptions()}</select>
  <h3>${t('lkVideo')}</h3>
  <div class="lk-grid" id="lk-grid"><div class="lk-empty">${t('lkNoParticipants')}</div></div>
  <label>${t('lkInterim')}</label><div class="vt-box" id="lk-interim">${esc(LK.interim || '—')}</div>
  <div class="small" id="lk-status">${esc(LK.status || '')}</div>
  <label>${t('lkManual')}</label>
  <div class="row"><input id="lk-manual" placeholder="${t('lkManualPlaceholder')}" style="flex:1"><button class="btn ghost" onclick="lkManual()">${t('lkTranslateSend')}</button><button class="btn ghost" onclick="LK.log=[];lkRender()">${t('lkClearLog')}</button></div>
  <h3>${t('lkLog')}</h3><div class="lk-log" id="lk-log">${lkLogHtml()}</div>
  </div>`;
}
if('speechSynthesis' in window){ speechSynthesis.onvoiceschanged = () => { const sel = $('#lk-voice'); if(sel) sel.innerHTML = lkVoiceOptions(); }; }
function vMeetings(){
  return lkCard() + `<div class="card"><h3>${t('cityClocks')}</h3><div class="clocks" style="color:var(--text)">
    <div><div class="c">Cairo</div><div class="t" data-clock="Africa/Cairo">--:--:--</div></div>
    <div><div class="c">Manila</div><div class="t" data-clock="Asia/Manila">--:--:--</div></div>
    <div><div class="c">Dubai</div><div class="t" data-clock="Asia/Dubai">--:--:--</div></div></div>
  <h3>${t('overlapTitle')}</h3><div class="small">${t('overlapHint')}</div>
  <div class="overlap">${overlapCells().map(x => `<div class="cell ${x.cls}"><b>${String(x.c).padStart(2,'0')}:00</b><br>Manila ${String(x.m).padStart(2,'0')}:00<br>Dubai ${String(x.db).padStart(2,'0')}:00</div>`).join('')}</div></div>
  <div class="card"><h3>${t('meetingsTitle')}</h3>
  ${(D.meetings||[]).map(m => `<div class="shot"><div class="desc">${esc(m.title)}</div><div class="small">${esc(m.notes||'')}</div>
    ${(D.meeting_actions||[]).filter(a=>a.meeting_id===m.id).map(a=>`<div class="row"><label style="display:flex;gap:6px;align-items:center;color:var(--text)"><input type="checkbox" ${a.done?'checked':''} onchange="act('save_meeting_action',{id:'${a.id}',done:this.checked})"> ${esc(a.text)}</label></div>`).join('')}
    ${(D.meeting_captions||[]).filter(c=>c.meeting_id===m.id).map(c=>`<div class="small">🎙 ${esc(c.speaker)}: ${esc(c.text)}${c.translated?' → '+esc(c.translated):''}</div>`).join('')}
    <div class="row" style="margin-top:8px"><input id="ma-${m.id}" placeholder="${t('followTask')}" style="flex:1"><button class="btn ghost" onclick="act('save_meeting_action',{meeting_id:'${m.id}',text:$('#ma-${m.id}').value})">${t('add')}</button></div>
    <label>${t('captionText')}</label><input id="cap-${m.id}">
    <label>${t('captionTranslation')}</label><input id="capt-${m.id}">
    <div class="row" style="margin-top:8px"><button class="btn ghost" onclick="act('add_caption',{meeting_id:'${m.id}',text:$('#cap-${m.id}').value,translated:$('#capt-${m.id}').value})">${t('addCaption')}</button>
    ${isLead()?`<button class="btn ghost" onclick="act('delete_meeting',{id:'${m.id}'})">${t('deleteMeeting')}</button>`:''}</div>
    <div class="small">${t('savedCaptionsNote')}</div>
  </div>`).join('') || '<div class="small">' + t('noMeetings') + '</div>'}
  ${isLead() ? `<h3>${t('newMeeting')}</h3><div class="form-grid"><div><label>${t('title')}</label><input id="mt-title"></div><div><label>${t('notes')}</label><input id="mt-notes"></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_meeting',{title:$('#mt-title').value,notes:$('#mt-notes').value})">${t('add')}</button></div>` : ''}
  </div>`;
}
/* ---------------- Reports ---------------- */
function reportText(kind){
  const shots = D.shots || []; const {perEp} = creditTotals();
  const count = st => shots.filter(s => s.stage === st).length;
  const soon = (D.episodes||[]).filter(e => e.deadline && Math.ceil((new Date(e.deadline)-new Date())/864e5) <= 3 && Math.ceil((new Date(e.deadline)-new Date())/864e5) >= 0);
  const risks = [];
  shots.filter(s => s.stage === 'revisions').forEach(s => risks.push(t('openRevisions') + ': ' + s.description));
  (D.episodes||[]).forEach(e => { const u = perEp[e.id]||0; if(e.credit_budget && u/e.credit_budget >= .8) risks.push(t('creditsAt').replace('{code}', e.code).replace('{pct}', Math.round(u/e.credit_budget*100))); });
  const lines = [
    kind === 'daily' ? 'Daily update — AI Production' : 'Weekly status — AI Production',
    `Shots: ${shots.length} total · ${count('approved')} approved · ${count('sent_dubai')} with Dubai · ${count('lead_review')} in lead review · ${count('revisions')} in revisions`,
    'Credits: ' + (D.episodes||[]).map(e => `${e.code} ${perEp[e.id]||0}/${e.credit_budget||0}`).join(' · '),
    'Deadlines (3 days): ' + (soon.length ? soon.map(e => `${e.code} ${e.deadline}`).join(', ') : t('noneWord')),
    'Risks: ' + (risks.length ? risks.join(' | ') : t('noneWord'))
  ];
  return lines.join('\n');
}
function copyText(txt){
  if(navigator.clipboard) navigator.clipboard.writeText(txt).then(()=>alert(t('copied'))).catch(()=>fallbackCopy(txt));
  else fallbackCopy(txt);
}
function fallbackCopy(txt){ const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); alert(t('copied')); }catch(e){ alert(t('copyManual')); } ta.remove(); }
function vReports(){
  return `<div class="card"><h3>${t('dailyUpdate')}</h3><pre class="report">${esc(reportText('daily'))}</pre><button class="btn" onclick="copyText(reportText('daily'))">${t('copy')}</button></div>
  <div class="card"><h3>${t('weeklyStatus')}</h3><pre class="report">${esc(reportText('weekly'))}</pre><button class="btn" onclick="copyText(reportText('weekly'))">${t('copy')}</button></div>`;
}
/* ---------------- Employees (Lead only) ---------------- */
function vEmployees(){
  if(!isLead()) return '<div class=\"card\">' + t('leadOnly') + '</div>';
  return `<div class="card"><h3>${t('employeesPermissions')}</h3>
  <p class="small">${t('employeesHint')}</p>
  ${(D.profiles||[]).map(p => `<div class="shot"><div class="desc">${esc(p.name)} <span class="chip">${esc(roleLabel(p.role))}</span> ${p.active?'<span class="chip ok">' + t('active') + '</span>':'<span class="chip over">' + t('suspended') + '</span>'}</div>
  <div class="small">${esc(p.job_title||'')}</div>
  ${p.id !== me().id ? `<div class="row" style="margin-top:8px"><button class="btn ghost" onclick="act('update_employee',{id:'${p.id}',active:${p.active?'false':'true'}})">${p.active?t('suspend'):t('activate')}</button>
  <input id="nc-${p.id}" placeholder="${t('newCode')}" style="max-width:160px"><button class="btn ghost" onclick="act('update_employee',{id:'${p.id}',code:$('#nc-${p.id}').value})">${t('setCode')}</button>
  <button class="btn ghost" onclick="act('delete_employee',{id:'${p.id}'})">${t('delete')}</button></div>` : '<div class=\"small\">' + t('ownLeadAccount') + '</div>'}
  </div>`).join('')}
  <h3>${t('newEmployee')}</h3><div class="form-grid">
  <div><label>${t('name')}</label><input id="em-name"></div>
  <div><label>${t('jobTitle')}</label><input id="em-job" placeholder="AI Video Specialist"></div>
  <div><label>${t('role')}</label><select id="em-role"><option value="employee">Employee</option><option value="creative">Head of Creative</option></select></div>
  <div><label>${t('codeLabel')}</label><input id="em-code"></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('create_employee',{name:$('#em-name').value,job_title:$('#em-job').value,role:$('#em-role').value,code:$('#em-code').value})">${t('createAccount')}</button></div>
  </div>`;
}
boot();
