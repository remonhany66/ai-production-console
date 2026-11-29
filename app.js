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
  ar:{dashboard:'لوحة اليوم',board:'اللوحة',review:'المراجعة',script:'السكريبت',bible:'الاستمرارية',credits:'الكريديت',meetings:'الاجتماعات',prompts:'البرومبتات',reports:'التقارير',requests:'الطلبات',employees:'الموظفون',tasks:'المهام',logout:'خروج',login:'دخول',setup:'إنشاء حساب الليد',name:'الاسم كما سجّله الليد',code:'الكود',live:'متصل — مزامنة بين الأجهزة',demo:'وضع تجربة محلي',totalShots:'إجمالي الشوتات',waiting:'بانتظار مراجعتي',withDubai:'مع دبي',approved:'معتمدة',priorities:'أولويات اليوم',deadlines:'أقرب المواعيد',workload:'حمل الفريق',creditsRing:'استهلاك الكريديت',gateLoginHint:'الدخول بالاسم والكود اللذين أصدرهما الليد. لا يوجد تسجيل ذاتي.',gateSetupHint:'أول تشغيل ينشئ حساب الليد فقط. بعدها الليد ينشئ حسابات الموظفين من الداخل.',demoSeed:'بيانات تجريبية سريعة'},
  en:{dashboard:'Dashboard',board:'Board',review:'Review',script:'Script',bible:'Bible',credits:'Credits',meetings:'Meetings',prompts:'Prompts',reports:'Reports',requests:'Requests',employees:'Employees',tasks:'Tasks',logout:'Logout',login:'Login',setup:'Create Lead account',name:'Name as registered by the Lead',code:'Code',live:'Live — multi-device sync',demo:'Local demo mode',totalShots:'Total shots',waiting:'Waiting for my review',withDubai:'With Dubai',approved:'Approved',priorities:"Today's priorities",deadlines:'Next deadlines',workload:'Team workload',creditsRing:'Credit usage',gateLoginHint:'Sign in with the name and code issued by the Lead. There is no self-registration.',gateSetupHint:'The first run creates the Lead account only. The Lead then creates employee accounts from inside.',demoSeed:'Quick demo data'}
};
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
  const map = {wrong_code:'الكود غير صحيح',unknown_name:'الاسم غير مسجل',suspended:'الحساب موقوف',invalid_session:'انتهت الجلسة، سجّل الدخول من جديد',lead_only:'هذا الإجراء لليد فقط',creative_only:'هذا الإجراء للمدير الإبداعي فقط',not_your_shot:'هذا الشوت ليس مسندًا إليك',not_your_task:'هذه المهمة ليست لك',continuity_incomplete:'أكمل فحوص الاستمرارية الثلاثة أولًا',review_only:'شوتات المراجعة تتحرك من تبويب المراجعة فقط',bad_move:'حركة غير مسموحة',duplicate_name:'الاسم مسجل من قبل',missing_link:'ضع رابط Drive أولًا',self_lockout:'لا يمكنك إيقاف حسابك',setup_done:'حساب الليد موجود بالفعل',missing_fields:'أكمل الاسم والكود',not_in_review:'الشوت ليس في المراجعة',not_sent:'الشوت لم يُرسل لدبي بعد',not_found:'غير موجود'};
  return map[m] || m;
}
function showError(e){ const el = $('#err'); if(el){ el.textContent = errMsg(e); el.style.display = 'block'; } else alert(errMsg(e)); }
async function refresh(){ D = await Store.getAll(token); render(); }
async function act(action, payload){ try{ await Store.mutate(token, action, payload); await refresh(); }catch(e){ showError(e); } }
function setLang(l){ lang = l; localStorage.setItem('aplc_lang', l); applyChrome(); if(D) render(); else boot(); }
function setTheme(th){ theme = th; localStorage.setItem('aplc_theme', th); applyChrome(); if(D) render(); else boot(); }
function setTab(tb){ tab = tb; render(); }
async function doLogout(){ try{ await Store.logout(token); }catch(e){} token = ''; D = null; localStorage.removeItem('aplc_token'); boot(); }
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
  try{ has = await Store.hasLead(); }catch(e){ $('#app').innerHTML = '<div class="gate"><div class="card"><div class="error">' + esc(errMsg(e)) + '</div><p class="small">تأكد من تشغيل supabase/schema.sql ومن قيم config.js.</p></div></div>'; return; }
  if(token){ try{ await refresh(); return; }catch(e){ token = ''; localStorage.removeItem('aplc_token'); } }
  $('#app').innerHTML = `
  <div class="topbar"><div><h1>AI Production Lead Console</h1><div class="sub">SkyBlue Media · Creative</div></div>
    <div class="top-actions"><span class="mode-chip">${LIVE ? t('live') : t('demo')}</span>
    <button class="icon-btn" onclick="setTheme(theme==='dark'?'light':'dark')" aria-label="theme">◐</button>
    <button class="icon-btn" onclick="setLang(lang==='ar'?'en':'ar')">${lang==='ar'?'EN':'ع'}</button></div></div>
  <div class="gate"><div class="card">
    <h2 style="margin-top:0">${has ? t('login') : t('setup')}</h2>
    <div id="err" class="error" style="display:none"></div>
    <label>${t('name')}</label><input id="g-name" autocomplete="username">
    <label>${t('code')}</label><input id="g-code" type="password" autocomplete="current-password">
    <div class="row" style="margin-top:14px">
      <button class="btn" onclick="${has ? 'doLogin()' : 'doSetup()'}">${has ? t('login') : t('setup')}</button>
      ${!LIVE && !has ? `<button class="btn ghost" onclick="doDemoSeed()">${t('demoSeed')}</button>` : ''}
    </div>
    <p class="small">${has ? t('gateLoginHint') : t('gateSetupHint')}</p>
    ${!LIVE ? '<div class="notice">وضع التجربة المحلي: البيانات على هذا الجهاز فقط. للمزامنة بين جهازين املأ config.js بقيم Supabase حسب README.</div>' : ''}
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
  <div class="topbar"><div><h1>AI Production Lead Console</h1><div class="sub">SkyBlue Media · Creative — ${esc(me().name)} (${esc(me().job_title || me().role)})</div></div>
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
}
function startClocks(){
  const tick = () => document.querySelectorAll('[data-clock]').forEach(el => {
    el.textContent = new Intl.DateTimeFormat('en-GB',{timeZone:el.dataset.clock,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date());
  });
  tick(); clockTimer = setInterval(tick, 1000);
}
function daysLeft(d){ if(!d) return ''; const n = Math.ceil((new Date(d) - new Date(new Date().toDateString())) / 864e5); return n < 0 ? `متأخر ${-n} يوم` : n === 0 ? 'اليوم' : `بعد ${n} يوم`; }
function creditTotals(){
  const perEp = {}, perTool = {}, perEmp = {};
  (D.shots||[]).forEach(s => { perEp[s.episode_id] = (perEp[s.episode_id]||0) + (+s.credits_used||0);
    perTool[s.tool] = (perTool[s.tool]||0) + (+s.credits_used||0);
    if(s.assignee_id) perEmp[s.assignee_id] = (perEmp[s.assignee_id]||0) + (+s.credits_used||0); });
  (D.credit_logs||[]).forEach(c => { perEp[c.episode_id] = (perEp[c.episode_id]||0) + (+c.credits||0); perTool[c.tool] = (perTool[c.tool]||0) + (+c.credits||0); });
  return {perEp, perTool, perEmp};
}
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
  shots.filter(s => s.stage === 'lead_review').forEach(s => priorities.push(`مراجعة: ${s.description} (${episodeCode(s.episode_id)})`));
  shots.filter(s => s.stage === 'revisions').forEach(s => priorities.push(`تعديلات: ${s.description}`));
  shots.filter(s => s.due_date && daysLeft(s.due_date).startsWith('متأخر')).forEach(s => priorities.push(`متأخر: ${s.description}`));
  (D.episodes||[]).forEach(e => { const u = perEp[e.id]||0; if(e.credit_budget && u / e.credit_budget >= .8) priorities.push(`كريديت ${e.code}: ${Math.round(u/e.credit_budget*100)}%`); });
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
    <div class="card"><h3>${t('priorities')}</h3>${priorities.length ? priorities.slice(0,8).map(p => `<div>• ${esc(p)}</div>`).join('') : '<div class="small">لا أولويات عاجلة الآن.</div>'}</div>
    <div class="card"><h3>${t('creditsRing')}</h3><div class="ringwrap"><div class="ring" style="background:conic-gradient(${ringColor} ${pct*3.6}deg, var(--border) 0)"><span>${pct}%</span></div><div>${totalUsed} / ${totalBudget || '—'}<div class="small">${pct>=100?'<span class="chip over">Over budget</span>':pct>=80?'<span class="chip warn">80%+</span>':'<span class="chip ok">ضمن الميزانية</span>'}</div></div></div></div>
    <div class="card"><h3>${t('deadlines')}</h3>${deadlines.length ? deadlines.map(e => `<div class="row" style="justify-content:space-between"><span>${esc(e.code)} — ${esc(e.title)}</span><span class="chip">${esc(e.deadline)} · ${daysLeft(e.deadline)}</span></div>`).join('') : '<div class="small">لا مواعيد مضبوطة.</div>'}</div>
    <div class="card"><h3>${t('workload')}</h3>${workload.map(w => `<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>${esc(w.p.name)}</span><span class="small">${w.n}</span></div><div class="bar"><i style="width:${Math.round(w.n/maxW*100)}%"></i></div></div>`).join('') || '<div class="small">لا فريق بعد.</div>'}</div>
  </div>`;
}
function shotCard(s, inReview){
  const uploads = (D.shot_uploads||[]).filter(u => u.shot_id === s.id);
  const idx = STAGES.indexOf(s.stage);
  const canMove = s.stage !== 'lead_review' && s.stage !== 'approved' && s.stage !== 'sent_dubai';
  return `<div class="shot">
    <div class="row"><span class="chip">${esc(episodeCode(s.episode_id))}</span><span class="chip">${esc(s.shot_type)}</span><span class="chip">${esc(s.tool)}</span>${s.revision_count?`<span class="chip warn">Rev ${s.revision_count}</span>`:''}</div>
    <div class="desc">${esc(s.description)}</div>
    <div class="small">${esc(profileName(s.assignee_id))} · ${s.due_date ? esc(s.due_date) + ' · ' + daysLeft(s.due_date) : 'بدون موعد'} · كريديت: ${s.credits_used||0}</div>
    ${uploads.length ? `<div class="small">آخر رفع: <a href="${esc(uploads[uploads.length-1].drive_link)}" target="_blank" rel="noopener">v${uploads[uploads.length-1].version} — ${esc(uploads[uploads.length-1].file_name||'ملف')}</a></div>` : ''}
    ${!inReview && canMove ? `<div class="row" style="margin-top:8px">
      ${idx > 0 ? `<button class="btn ghost" onclick="act('move_shot',{id:'${s.id}',stage:'${STAGES[idx-1]}'})">◀</button>` : ''}
      ${idx < STAGES.length-1 ? `<button class="btn ghost" onclick="act('move_shot',{id:'${s.id}',stage:'${STAGES[idx+1]}'})">▶</button>` : ''}
    </div>` : ''}
    ${s.stage === 'sent_dubai' && isCreative() ? `<div class="row" style="margin-top:8px"><button class="btn" onclick="act('approve_final',{id:'${s.id}'})">اعتماد نهائي</button><button class="btn ghost" onclick="act('request_changes',{id:'${s.id}'})">طلب تعديلات</button></div>` : ''}
    <details style="margin-top:8px"><summary class="small">كريديت / ملاحظات / رابط Drive</summary>
      <label>الكريديت المستهلك</label><input id="cr-${s.id}" type="number" value="${s.credits_used||0}">
      <label>ملاحظات</label><input id="nt-${s.id}" value="${esc(s.notes||'')}">
      <div class="row" style="margin-top:8px"><button class="btn ghost" onclick="saveShotWorking('${s.id}')">حفظ</button></div>
      <label>اسم الملف المرفوع على Drive</label><input id="uf-${s.id}" placeholder="shot_v1.mp4">
      <label>رابط Drive</label><input id="ul-${s.id}" placeholder="https://drive.google.com/...">
      <div class="row" style="margin-top:8px"><button class="btn ghost" onclick="recordUpload('${s.id}')">تسجيل الرابط</button></div>
      <div class="small">النسخة المستقلة تسجل روابط Drive فقط؛ الرفع نفسه يتم من Drive مباشرة.</div>
    </details>
  </div>`;
}
function saveShotWorking(id){ act('save_shot', {id, credits_used: $('#cr-'+id).value, notes: $('#nt-'+id).value}); }
function recordUpload(id){ act('record_upload', {shot_id:id, file_name: $('#uf-'+id).value, drive_link: $('#ul-'+id).value}); }
function vBoard(){
  const eps = D.episodes || [];
  let shots = D.shots || [];
  if(boardFilter === 'mine') shots = shots.filter(s => s.assignee_id === me().id);
  else if(boardFilter !== 'all') shots = shots.filter(s => s.episode_id === boardFilter);
  return `
  <div class="card"><div class="row">
    <button class="btn ${boardFilter==='all'?'':'ghost'}" onclick="boardFilter='all';render()">الكل</button>
    <button class="btn ${boardFilter==='mine'?'':'ghost'}" onclick="boardFilter='mine';render()">شوتاتي</button>
    ${eps.map(e => `<button class="btn ${boardFilter===e.id?'':'ghost'}" onclick="boardFilter='${e.id}';render()">${esc(e.code)}</button>`).join('')}
  </div>
  ${isLead() ? `<h3>شوت جديد</h3><div class="form-grid">
    <div><label>الوصف</label><input id="ns-desc"></div>
    <div><label>الحلقة</label><select id="ns-ep">${eps.map(e => `<option value="${e.id}">${esc(e.code)} — ${esc(e.title)}</option>`).join('')}</select></div>
    <div><label>النوع</label><select id="ns-type"><option>Wide</option><option>Close-up</option><option>Dialogue</option><option>Product</option></select></div>
    <div><label>الأداة</label><select id="ns-tool">${TOOLS.map(x => `<option>${x}</option>`).join('')}</select></div>
    <div><label>المسند إليه</label><select id="ns-asg"><option value="">—</option>${(D.profiles||[]).filter(p=>p.active).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
    <div><label>الموعد</label><input id="ns-due" type="date"></div>
  </div><div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_shot',{description:$('#ns-desc').value,episode_id:$('#ns-ep').value,shot_type:$('#ns-type').value,tool:$('#ns-tool').value,assignee_id:$('#ns-asg').value,due_date:$('#ns-due').value})">إضافة شوت</button></div>` : ''}
  </div>
  <div class="board">${STAGES.map(st => `<div class="col"><h3>${STAGE_LABEL[st]} (${shots.filter(s=>s.stage===st).length})</h3>${shots.filter(s=>s.stage===st).map(s=>shotCard(s,false)).join('') || '<div class="small">فارغ</div>'}</div>`).join('')}</div>`;
}
function vReview(){
  const queue = (D.shots||[]).filter(s => s.stage === 'lead_review');
  const sent = (D.shots||[]).filter(s => s.stage === 'sent_dubai');
  const comments = id => (D.review_comments||[]).filter(c => c.shot_id === id).map(c => `<div class="small">💬 ${esc(profileName(c.author_id))}: ${esc(c.text)}</div>`).join('');
  const epProgress = (D.episodes||[]).map(e => { const all = (D.shots||[]).filter(s=>s.episode_id===e.id); const done = all.filter(s=>s.stage==='approved').length; const pct = all.length?Math.round(done/all.length*100):0;
    return `<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>${esc(e.code)} — ${esc(e.title)}</span><span class="small">${done}/${all.length}</span></div><div class="bar"><i style="width:${pct}%"></i></div></div>`; }).join('');
  return `
  <div class="card"><h3>قائمة المراجعة (${queue.length})</h3>
  ${queue.length ? queue.map(s => { const gate = s.continuity_character && s.continuity_location && s.continuity_style; return `
    <div class="shot"><div class="row"><span class="chip">${esc(episodeCode(s.episode_id))}</span><span class="chip">${esc(s.shot_type)}</span><span class="chip">${esc(s.tool)}</span></div>
    <div class="desc">${esc(s.description)}</div><div class="small">${esc(profileName(s.assignee_id))} · تعديلات سابقة: ${s.revision_count||0}</div>
    ${comments(s.id)}
    ${isLead() ? `<div class="checks">
      <label><input type="checkbox" ${s.continuity_character?'checked':''} onchange="act('set_continuity',{id:'${s.id}',character:this.checked})"> Character</label>
      <label><input type="checkbox" ${s.continuity_location?'checked':''} onchange="act('set_continuity',{id:'${s.id}',location:this.checked})"> Location</label>
      <label><input type="checkbox" ${s.continuity_style?'checked':''} onchange="act('set_continuity',{id:'${s.id}',style:this.checked})"> Style</label>
    </div>
    <div class="row"><input id="cm-${s.id}" placeholder="تعليق مراجعة" style="flex:1"><button class="btn ghost" onclick="act('add_comment',{shot_id:'${s.id}',text:$('#cm-${s.id}').value})">تعليق</button></div>
    <div class="row" style="margin-top:8px"><button class="btn" ${gate?'':'disabled'} onclick="act('approve_send',{id:'${s.id}'})">اعتماد وإرسال لدبي</button>
    <button class="btn ghost" onclick="act('request_changes',{id:'${s.id}'})">طلب تعديلات</button></div>
    ${gate?'':'<div class="small">زر الاعتماد مقفول حتى تكتمل فحوص الاستمرارية الثلاثة.</div>'}` : '<div class="small">المراجعة والاعتماد لليد.</div>'}
    </div>`; }).join('') : '<div class="small">لا شوتات بانتظار المراجعة.</div>'}
  </div>
  <div class="card"><h3>مع دبي (${sent.length})</h3>${sent.length ? sent.map(s => shotCard(s,true)).join('') : '<div class="small">لا شيء مرسل حاليًا.</div>'}</div>
  <div class="card"><h3>تقدم الحلقات</h3>${epProgress || '<div class="small">لا حلقات بعد.</div>'}</div>`;
}

/* ---------------- Script breakdown ---------------- */
let scriptPreview = [];
function breakdown(){
  const text = $('#sc-text').value || '';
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
  const ep = $('#sc-ep').value;
  for(const s of scriptPreview){ await Store.mutate(token, 'save_shot', {episode_id: ep, description: s.description, shot_type: s.shot_type, tool: s.tool}); }
  scriptPreview = []; tab = 'board'; await refresh();
}
function vScript(){
  return `<div class="card"><h3>تفكيك سكريبت</h3>
  <label>الحلقة</label><select id="sc-ep">${(D.episodes||[]).map(e => `<option value="${e.id}">${esc(e.code)} — ${esc(e.title)}</option>`).join('')}</select>
  <label>السكريبت (سطر لكل شوت — INT./EXT. للمكان، NAME: للحوار، close للقطة قريبة)</label>
  <textarea id="sc-text" rows="8" placeholder="INT. CAFE - DAY&#10;LAYLA: We launch tomorrow.&#10;Close on the phone screen"></textarea>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="breakdown()">Break down</button></div>
  ${scriptPreview.length ? `<h3>معاينة (${scriptPreview.length})</h3>${scriptPreview.map((s,i) => `<div class="shot"><span class="chip">${i+1}</span> <span class="chip">${esc(s.shot_type)}</span> <span class="chip">${esc(s.tool)}</span><div class="desc">${esc(s.description)}</div></div>`).join('')}
  <div class="row"><button class="btn" onclick="addPreview()">Add to board</button><button class="btn ghost" onclick="scriptPreview=[];render()">إلغاء</button></div>` : ''}
  </div>`;
}
/* ---------------- Tasks / Bible / Prompts / Requests ---------------- */
function vTasks(){
  return `<div class="card"><h3>المهام</h3>
  ${(D.tasks||[]).map(tk => `<div class="shot"><div class="desc">${esc(tk.title)}</div><div class="small">${esc(profileName(tk.assignee_id))} · ${esc(tk.status)} ${tk.due_date?'· '+esc(tk.due_date)+' · '+daysLeft(tk.due_date):''}</div>
  <div class="row" style="margin-top:6px"><select onchange="act('save_task',{id:'${tk.id}',status:this.value})">${['open','doing','done'].map(x=>`<option ${tk.status===x?'selected':''}>${x}</option>`).join('')}</select>
  ${isLead()?`<button class="btn ghost" onclick="act('delete_task',{id:'${tk.id}'})">حذف</button>`:''}</div></div>`).join('') || '<div class="small">لا مهام.</div>'}
  ${isLead() ? `<h3>مهمة جديدة</h3><div class="form-grid"><div><label>العنوان</label><input id="tk-title"></div>
  <div><label>المسند إليه</label><select id="tk-asg"><option value="">—</option>${(D.profiles||[]).filter(p=>p.active).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
  <div><label>الموعد</label><input id="tk-due" type="date"></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_task',{title:$('#tk-title').value,assignee_id:$('#tk-asg').value,due_date:$('#tk-due').value})">إضافة</button></div>` : ''}
  </div>`;
}
function vBible(){
  const cats = ['Characters','Locations','Style guide'];
  return `<div class="card"><h3>Continuity Bible</h3>
  ${cats.map(c => `<h4>${c}</h4>${(D.continuity_items||[]).filter(i=>i.category===c).map(i=>`<div class="shot"><div class="desc">${esc(i.title)}</div><div>${esc(i.body)}</div>${isLead()?`<button class="btn ghost" onclick="act('delete_continuity',{id:'${i.id}'})">حذف</button>`:''}</div>`).join('') || '<div class="small">فارغ</div>'}`).join('')}
  ${isLead() ? `<h3>إضافة</h3><div class="form-grid"><div><label>الفئة</label><select id="cb-cat">${cats.map(c=>`<option>${c}</option>`).join('')}</select></div>
  <div><label>العنوان</label><input id="cb-title"></div></div><label>الوصف</label><textarea id="cb-body" rows="3"></textarea>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_continuity',{category:$('#cb-cat').value,title:$('#cb-title').value,body:$('#cb-body').value})">إضافة</button></div>` : ''}
  </div>`;
}
function vPrompts(){
  return `<div class="card"><h3>مكتبة البرومبتات</h3>
  ${(D.prompts||[]).map(p => `<div class="shot"><div class="row"><span class="chip">${esc(p.shot_type)}</span><b>${esc(p.title)}</b></div><div>${esc(p.body)}</div>
  <div class="row" style="margin-top:6px"><button class="btn ghost" onclick="copyText(${JSON.stringify(p.body)})">نسخ</button>${isLead()?`<button class="btn ghost" onclick="act('delete_prompt',{id:'${p.id}'})">حذف</button>`:''}</div></div>`).join('') || '<div class="small">لا برومبتات.</div>'}
  ${isLead() ? `<h3>إضافة</h3><div class="form-grid"><div><label>العنوان</label><input id="pr-title"></div><div><label>نوع الشوت</label><input id="pr-type"></div></div>
  <label>البرومبت</label><textarea id="pr-body" rows="3"></textarea>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_prompt',{title:$('#pr-title').value,shot_type:$('#pr-type').value,body:$('#pr-body').value})">إضافة</button></div>` : ''}
  </div>`;
}
function vRequests(){
  return `<div class="card"><h3>طلبات جانبية (تصميم / عروض)</h3>
  ${(D.side_requests||[]).map(r => `<div class="shot"><div class="desc">${esc(r.title)}</div><div class="small">${esc(r.kind)} · ${esc(r.status)}</div>
  <div class="row" style="margin-top:6px"><button class="btn ghost" onclick="act('save_request',{id:'${r.id}',status:'${r.status==='done'?'open':'done'}'})">${r.status==='done'?'إعادة فتح':'تم'}</button>${isLead()?`<button class="btn ghost" onclick="act('delete_request',{id:'${r.id}'})">حذف</button>`:''}</div></div>`).join('') || '<div class="small">لا طلبات.</div>'}
  ${!me() || me().role !== 'employee' ? `<h3>طلب جديد</h3><div class="form-grid"><div><label>العنوان</label><input id="rq-title"></div><div><label>النوع</label><select id="rq-kind"><option>Design</option><option>Deck</option></select></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_request',{title:$('#rq-title').value,kind:$('#rq-kind').value})">إضافة</button></div>` : ''}
  </div>`;
}
/* ---------------- Credits ---------------- */
function vCredits(){
  const {perEp, perTool, perEmp} = creditTotals();
  return `<div class="card"><h3>الكريديت لكل حلقة</h3>
  ${(D.episodes||[]).map(e => { const u = perEp[e.id]||0; const pct = e.credit_budget?Math.round(u/e.credit_budget*100):0; const cls = pct>=100?'over':pct>=80?'warn':'';
    return `<div style="margin:10px 0"><div class="row" style="justify-content:space-between"><span>${esc(e.code)} — ${esc(e.title)}</span><span>${u} / ${e.credit_budget||0} ${pct>=100?'<span class="chip over">Over budget</span>':pct>=80?'<span class="chip warn">80%+</span>':''}</span></div><div class="bar"><i class="${cls}" style="width:${Math.min(100,pct)}%"></i></div></div>`; }).join('') || '<div class="small">لا حلقات.</div>'}
  </div>
  <div class="grid"><div class="card"><h3>لكل أداة</h3>${Object.entries(perTool).map(([k,v])=>`<div class="row" style="justify-content:space-between"><span>${esc(k)}</span><b>${v}</b></div>`).join('') || '<div class="small">لا استهلاك.</div>'}</div>
  <div class="card"><h3>لكل موظف (من كريديت الشوتات)</h3>${Object.entries(perEmp).map(([k,v])=>`<div class="row" style="justify-content:space-between"><span>${esc(profileName(k))}</span><b>${v}</b></div>`).join('') || '<div class="small">لا استهلاك.</div>'}</div></div>
  <div class="card"><h3>الحلقات والميزانيات ومجلد Drive</h3>
  ${(D.episodes||[]).map(e => `<div class="shot"><div class="desc">${esc(e.code)} — ${esc(e.title)}</div><div class="small">ميزانية: ${e.credit_budget||0} · موعد: ${esc(e.deadline||'—')} · Drive: ${e.drive_folder?esc(e.drive_folder):'غير مضبوط'}</div>
  ${isLead() ? `<div class="form-grid"><div><label>الميزانية</label><input id="ep-b-${e.id}" type="number" value="${e.credit_budget||0}"></div><div><label>مجلد Drive (رابط/معرف)</label><input id="ep-d-${e.id}" value="${esc(e.drive_folder||'')}"></div><div><label>الموعد</label><input id="ep-dl-${e.id}" type="date" value="${esc(e.deadline||'')}"></div></div>
  <div class="row" style="margin-top:8px"><button class="btn ghost" onclick="act('save_episode',{id:'${e.id}',code:${JSON.stringify(e.code)},title:${JSON.stringify(e.title)},credit_budget:$('#ep-b-${e.id}').value,drive_folder:$('#ep-d-${e.id}').value,deadline:$('#ep-dl-${e.id}').value})">حفظ</button><button class="btn ghost" onclick="act('delete_episode',{id:'${e.id}'})">حذف</button></div>` : ''}</div>`).join('')}
  ${isLead() ? `<h3>حلقة جديدة</h3><div class="form-grid"><div><label>الكود</label><input id="ep-code" placeholder="E3"></div><div><label>العنوان</label><input id="ep-title"></div><div><label>الميزانية</label><input id="ep-budget" type="number" value="1000"></div><div><label>الموعد</label><input id="ep-deadline" type="date"></div><div><label>مجلد Drive</label><input id="ep-drive"></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_episode',{code:$('#ep-code').value,title:$('#ep-title').value,credit_budget:$('#ep-budget').value,deadline:$('#ep-deadline').value,drive_folder:$('#ep-drive').value})">إضافة حلقة</button></div>` : ''}
  </div>
  <div class="card"><h3>سجل الاستهلاك اليومي</h3>
  ${(D.credit_logs||[]).map(c => `<div class="row" style="justify-content:space-between"><span>${esc(c.log_date)} · ${esc(c.tool)} · ${esc(episodeCode(c.episode_id))} · ${esc(c.note||'')}</span><span><b>${c.credits}</b> ${isLead()?`<button class="btn ghost" onclick="act('delete_credit_log',{id:'${c.id}'})">حذف</button>`:''}</span></div>`).join('') || '<div class="small">لا سجلات.</div>'}
  ${isLead() ? `<div class="form-grid"><div><label>التاريخ</label><input id="cl-date" type="date"></div><div><label>الحلقة</label><select id="cl-ep">${(D.episodes||[]).map(e=>`<option value="${e.id}">${esc(e.code)}</option>`).join('')}</select></div><div><label>الأداة</label><select id="cl-tool">${TOOLS.map(x=>`<option>${x}</option>`).join('')}</select></div><div><label>الكريديت</label><input id="cl-cr" type="number"></div><div><label>ملاحظة</label><input id="cl-note"></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_credit_log',{log_date:$('#cl-date').value,episode_id:$('#cl-ep').value,tool:$('#cl-tool').value,credits:$('#cl-cr').value,note:$('#cl-note').value})">تسجيل</button></div>` : ''}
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
/* ---------------- Live meeting room: Jitsi video + Arabic/Filipino voice translation ---------------- */
const MR = {
  room: localStorage.getItem('aplc_room') || 'skyblue-ai-production',
  dir: 'ar-tl', joined:false, broadcastReady:false, listening:false, wantListening:false,
  speak:true, rec:null, recLang:'', interim:'', status:'', voiceName:'', videoOpen:true,
  client:null, channel:null, log:[]
};
const MR_GLOSSARY_AR_TL = {
  'مرحبا':'Kumusta','صباح الخير':'Magandang umaga','مساء الخير':'Magandang gabi','شكرا':'Salamat','شكرا لك':'Salamat sa iyo','شكرا جزيلا':'Maraming salamat',
  'هل تسمعني':'Naririnig mo ba ako?','أنا أسمعك':'Naririnig kita','لنبدأ الاجتماع':'Simulan na natin ang meeting','انتهى الاجتماع':'Tapos na ang meeting',
  'من فضلك كرر':'Pakiulit, please','تحدث ببطء من فضلك':'Magsalita nang dahan-dahan, please','أنا أفهم':'Naiintindihan ko','لا أفهم':'Hindi ko naiintindihan',
  'نحتاج مراجعة الشوت':'Kailangan nating i-review ang shot','الشوت جاهز':'Handa na ang shot','الشوت معتمد':'Approved na ang shot',
  'نحتاج تعديلات':'Kailangan ng revisions','أرسل إلى دبي':'Ipadala sa Dubai','ما هو الموعد النهائي':'Ano ang deadline?','الموعد النهائي اليوم':'Ngayon ang deadline','الموعد النهائي غدا':'Bukas ang deadline',
  'كم استهلكنا من الكريديت':'Ilang credits ang nagamit natin?','تجاوزنا الميزانية':'Lumampas tayo sa budget','الشخصية غير متسقة':'Hindi consistent ang character',
  'الإضاءة مختلفة':'Iba ang lighting','نحتاج لقطة قريبة':'Kailangan natin ng close-up shot','ابدأ التوليد':'Simulan ang generation','توقف':'Huminto','انتظر من فضلك':'Maghintay, please',
  'تحقق من الاستمرارية':'I-check ang continuity','ارفع الملف':'I-upload ang file','أرسل الرابط':'Ipadala ang link','هذا عاجل':'Urgent ito','أحتاج مساعدة':'Kailangan ko ng tulong',
  'زاوية الكاميرا':'Camera angle','مشهد الحوار':'Dialogue scene','الخلفية':'Background','الألوان':'Mga kulay','الصوت':'Audio','الترجمة النصية':'Subtitles','عمل جيد':'Magandang trabaho',
  'اليوم':'ngayon','غدا':'bukas','جاهز':'handa','معتمد':'approved','تعديلات':'revisions','مراجعة':'review','شوت':'shot','لقطة':'shot','كريديت':'credits','ميزانية':'budget'
};
const MR_GLOSSARY_TL_AR = {
  'kumusta':'مرحبا','magandang umaga':'صباح الخير','magandang gabi':'مساء الخير','salamat':'شكرا','salamat sa iyo':'شكرا لك','maraming salamat':'شكرا جزيلا',
  'naririnig mo ba ako':'هل تسمعني؟','naririnig kita':'أنا أسمعك','simulan na natin ang meeting':'لنبدأ الاجتماع','tapos na ang meeting':'انتهى الاجتماع',
  'pakiulit':'من فضلك كرر','magsalita nang dahan-dahan':'تحدث ببطء من فضلك','naiintindihan ko':'أنا أفهم','hindi ko naiintindihan':'لا أفهم',
  'kailangan nating i-review ang shot':'نحتاج مراجعة الشوت','handa na ang shot':'الشوت جاهز','approved na ang shot':'الشوت معتمد',
  'kailangan ng revisions':'نحتاج تعديلات','ipadala sa dubai':'أرسل إلى دبي','ano ang deadline':'ما هو الموعد النهائي؟','ngayon ang deadline':'الموعد النهائي اليوم','bukas ang deadline':'الموعد النهائي غدا',
  'ilang credits ang nagamit natin':'كم استهلكنا من الكريديت؟','lumampas tayo sa budget':'تجاوزنا الميزانية','hindi consistent ang character':'الشخصية غير متسقة',
  'iba ang lighting':'الإضاءة مختلفة','kailangan natin ng close-up shot':'نحتاج لقطة قريبة','simulan ang generation':'ابدأ التوليد','huminto':'توقف','maghintay':'انتظر من فضلك',
  'i-check ang continuity':'تحقق من الاستمرارية','i-upload ang file':'ارفع الملف','ipadala ang link':'أرسل الرابط','urgent ito':'هذا عاجل','kailangan ko ng tulong':'أحتاج مساعدة',
  'camera angle':'زاوية الكاميرا','dialogue scene':'مشهد الحوار','background':'الخلفية','mga kulay':'الألوان','audio':'الصوت','subtitles':'الترجمة النصية','magandang trabaho':'عمل جيد',
  'ngayon':'اليوم','bukas':'غدا','handa':'جاهز','approved':'معتمد','revisions':'تعديلات','review':'مراجعة','shot':'شوت','credits':'كريديت','budget':'ميزانية'
};
function mrRoomName(v){ return String(v || '').trim().toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-_]/g,'').slice(0,64) || 'skyblue-ai-production'; }
function mrSource(){ return MR.dir === 'ar-tl' ? 'ar' : 'tl'; }
function mrTarget(){ return MR.dir === 'ar-tl' ? 'tl' : 'ar'; }
function mrNorm(s){ return String(s || '').trim().toLowerCase().replace(/[\u064B-\u065F\u0640]/g,'').replace(/[.!?؟،,;:]+$/,'').replace(/\s+/g,' '); }
function mrGlossary(text, source){
  const map = source === 'ar' ? MR_GLOSSARY_AR_TL : MR_GLOSSARY_TL_AR;
  const n = mrNorm(text);
  if(map[n]) return map[n];
  let out = ' ' + n + ' '; let changed = false;
  Object.keys(map).sort((a,b)=>b.length-a.length).forEach(k => {
    const needle = ' ' + mrNorm(k) + ' ';
    if(out.includes(needle)){ out = out.split(needle).join(' ' + map[k] + ' '); changed = true; }
  });
  out = out.trim().replace(/\s+/g,' ');
  return changed && mrNorm(out) !== n ? out : '';
}
async function mrTranslate(text, source, target){
  const clean = String(text || '').trim(); if(!clean) return {text:'', provider:''};
  try{
    const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(clean) + '&langpair=' + encodeURIComponent(source + '|' + target);
    const r = await fetch(url);
    if(r.ok){
      const d = await r.json();
      const out = String((d.responseData && d.responseData.translatedText) || '').trim();
      const bad = /MYMEMORY WARNING|INVALID|QUERY LENGTH LIMIT|NO QUERY SPECIFIED/i.test(out);
      if(out && !bad && mrNorm(out) !== mrNorm(clean)) return {text:out, provider:'MyMemory'};
    }
  }catch(e){}
  const cfg = window.APP_CONFIG || {};
  if(cfg.TRANSLATE_ENDPOINT){
    try{
      const headers = {'Content-Type':'application/json'};
      if(cfg.TRANSLATE_API_KEY) headers['Authorization'] = 'Bearer ' + cfg.TRANSLATE_API_KEY;
      const r = await fetch(cfg.TRANSLATE_ENDPOINT, {method:'POST', headers, body:JSON.stringify({text:clean, source, target})});
      if(r.ok){
        const d = await r.json();
        const out = String(d.translatedText || d.translation || d.text || '').trim();
        if(out) return {text:out, provider:'TRANSLATE_ENDPOINT'};
      }
    }catch(e){}
  }
  const g = mrGlossary(clean, source);
  return g ? {text:g, provider:'قاموس اجتماعات محلي'} : {text:'', provider:''};
}
function mrAllVoices(){ return ('speechSynthesis' in window) ? speechSynthesis.getVoices() : []; }
function mrVoicesFor(target){
  const prefixes = target === 'ar' ? ['ar'] : ['fil','tl'];
  return mrAllVoices().filter(v => prefixes.some(p => (v.lang || '').toLowerCase().startsWith(p)));
}
function mrHasFilipinoVoice(){ return mrVoicesFor('tl').length > 0; }
function mrVoiceOptions(){
  const vs = mrAllVoices().filter(v => /^(ar|fil|tl)/i.test(v.lang || ''));
  return vs.length ? vs.map(v => `<option value="${esc(v.name)}" ${v.name===MR.voiceName?'selected':''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('') : '<option value="">الصوت الافتراضي</option>';
}
function mrSpeak(text, target){
  if(!MR.speak || !text) return;
  if(!('speechSynthesis' in window)){ MR.status = 'النطق غير مدعوم في هذا المتصفح؛ الترجمة تظهر نصًا فقط.'; mrRender(); return; }
  const u = new SpeechSynthesisUtterance(text);
  const voices = mrVoicesFor(target);
  const v = voices.find(x => x.name === MR.voiceName) || voices[0];
  u.lang = target === 'ar' ? 'ar-EG' : 'fil-PH';
  if(v){ u.voice = v; u.lang = v.lang; }
  else if(target === 'tl'){ MR.status = 'لا يوجد صوت فلبيني على هذا الجهاز؛ قد يستخدم المتصفح صوتًا افتراضيًا أو لا ينطق الفلبينية بدقة.'; }
  speechSynthesis.speak(u);
  mrRender();
}
function mrTime(iso){ try{ return new Date(iso).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'}); }catch(e){ return ''; } }
function mrLangLabel(code){ return code === 'ar' ? 'العربية' : 'الفلبينية'; }
function mrLogHtml(){
  return MR.log.slice(-80).map(e => `<div class="mr-entry"><div class="mr-meta"><b>${esc(e.sender)}</b><span>${esc(mrTime(e.at))}</span><span>${esc(mrLangLabel(e.source))} → ${esc(mrLangLabel(e.target))}</span>${e.provider?`<span>${esc(e.provider)}</span>`:''}</div><div class="mr-original">${esc(e.original)}</div><div class="mr-translated">${esc(e.translated)}</div></div>`).join('') || '<div class="small">لا مقاطع بعد. ادخل الغرفة وابدأ الاستماع أو جرّب الإدخال اليدوي.</div>';
}
function mrAddEntry(entry){ MR.log.push(entry); if(MR.log.length > 120) MR.log = MR.log.slice(-120); mrRender(); }
async function mrBroadcast(entry){
  if(!MR.channel || !MR.joined) return false;
  try{
    const status = await MR.channel.send({type:'broadcast', event:'speech', payload:entry});
    if(status !== 'ok'){ MR.status = 'تعذر إرسال الترجمة لبقية الغرفة: ' + status; mrRender(); return false; }
    return true;
  }catch(e){ MR.status = 'تعذر إرسال الترجمة لبقية الغرفة: ' + e.message; mrRender(); return false; }
}
function mrReceive(payload){
  if(!payload || payload.room !== MR.room) return;
  const mine = me() && payload.senderId === me().id;
  if(mine) return;
  const entry = {id:payload.id || uid(), room:payload.room, sender:payload.sender || 'مشارك', senderId:payload.senderId || '', original:payload.original || '', translated:payload.translated || '', source:payload.source || '', target:payload.target || '', provider:payload.provider || '', at:payload.at || new Date().toISOString()};
  if(!entry.original && !entry.translated) return;
  mrAddEntry(entry);
  mrSpeak(entry.translated, entry.target);
}
function mrClient(){
  if(MR.client) return MR.client;
  if(!LIVE){ MR.status = 'وضع التجربة المحلي: الترجمة تعمل على هذا الجهاز فقط حتى تضبط Supabase في config.js.'; return null; }
  if(!(window.supabase && window.supabase.createClient)){ MR.status = 'مكتبة Supabase Realtime لم تُحمّل؛ الترجمة تعمل محليًا فقط. تحقق من الاتصال أو حدّث الصفحة.'; return null; }
  MR.client = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
  return MR.client;
}
async function mrLeave(){
  mrStop();
  MR.joined = false; MR.broadcastReady = false;
  if(MR.channel && MR.client){ try{ await MR.client.removeChannel(MR.channel); }catch(e){} }
  MR.channel = null;
  MR.status = 'خرجت من الغرفة.';
  mrRender();
}
async function mrJoin(){
  const input = $('#mr-room');
  MR.room = mrRoomName(input ? input.value : MR.room);
  localStorage.setItem('aplc_room', MR.room);
  if(MR.joined && MR.channel){ MR.status = 'أنت داخل الغرفة بالفعل.'; mrRender(); return; }
  const client = mrClient();
  if(!client){ MR.joined = true; MR.broadcastReady = false; mrRender(); return; }
  MR.channel = client.channel('meeting-room:' + MR.room, {config:{broadcast:{self:false}}});
  MR.channel.on('broadcast', {event:'speech'}, msg => mrReceive(msg.payload));
  MR.status = 'جارٍ الاتصال بالغرفة…'; mrRender();
  MR.channel.subscribe(status => {
    if(status === 'SUBSCRIBED'){ MR.joined = true; MR.broadcastReady = true; MR.status = 'متصل بالغرفة — الترجمة تصل لبقية المشاركين.'; }
    else if(status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED'){ MR.broadcastReady = false; MR.status = 'تعذر اتصال Realtime بالغرفة؛ الترجمة المحلية ما زالت متاحة.'; }
    mrRender();
  });
}
async function mrHandleFinal(text){
  const clean = String(text || '').trim(); if(!clean) return;
  MR.interim = '';
  const source = mrSource(), target = mrTarget();
  const tr = await mrTranslate(clean, source, target);
  if(!tr.text){ MR.status = 'تعذرت ترجمة هذا المقطع. تحقق من الاتصال أو جرّب عبارة أوضح.'; mrRender(); return; }
  const entry = {id:uid(), room:MR.room, sender:(me() && me().name) || 'أنا', senderId:(me() && me().id) || '', original:clean, translated:tr.text, source, target, provider:tr.provider, at:new Date().toISOString()};
  mrAddEntry(entry);
  const sent = await mrBroadcast(entry);
  if(!sent && !MR.joined) mrSpeak(entry.translated, entry.target);
  if(sent) MR.status = 'أُرسلت الترجمة إلى الغرفة.';
  mrRender();
}
function mrStart(langOverride){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR){ MR.status = 'التعرف على الصوت غير مدعوم هنا. استخدم Chrome أو Edge على HTTPS، أو اكتب النص يدويًا.'; mrRender(); return; }
  if(MR.listening) return;
  const source = mrSource();
  const recLang = langOverride || (source === 'ar' ? 'ar-EG' : 'fil-PH');
  const rec = new SR();
  rec.lang = recLang; rec.continuous = true; rec.interimResults = true;
  rec.onresult = e => {
    let interim = '';
    for(let i = e.resultIndex; i < e.results.length; i++){
      const tx = e.results[i][0].transcript;
      if(e.results[i].isFinal) mrHandleFinal(tx); else interim += tx;
    }
    MR.interim = interim; mrRender();
  };
  rec.onerror = e => {
    if(source === 'tl' && recLang === 'fil-PH' && (e.error === 'language-not-supported' || e.error === 'service-not-allowed')){
      MR.status = 'fil-PH غير متاحة هنا؛ أجرّب tl-PH…'; MR.listening = false; mrRender();
      setTimeout(() => { if(MR.wantListening) mrStart('tl-PH'); }, 180); return;
    }
    if(e.error === 'not-allowed' || e.error === 'service-not-allowed'){ MR.wantListening = false; MR.status = 'الميكروفون غير مسموح. فعّل إذن الميكروفون للمتصفح ثم حاول مرة أخرى.'; }
    else if(e.error !== 'no-speech' && e.error !== 'aborted'){ MR.status = 'خطأ في التعرف على الصوت: ' + e.error; }
    MR.listening = false; mrRender();
  };
  rec.onend = () => {
    MR.listening = false; mrRender();
    if(MR.wantListening) setTimeout(() => { if(MR.wantListening && !MR.listening) mrStart(recLang); }, 250);
  };
  MR.rec = rec; MR.recLang = recLang; MR.wantListening = true; MR.listening = true;
  MR.status = source === 'ar' ? 'جارٍ الاستماع بالعربية… تحدث الآن.' : 'جارٍ الاستماع بالفلبينية… تحدث الآن.';
  try{ rec.start(); }catch(e){ MR.listening = false; MR.wantListening = false; MR.status = 'تعذر بدء الاستماع: ' + e.message; }
  mrRender();
}
function mrStop(){ MR.wantListening = false; if(MR.rec){ try{ MR.rec.stop(); }catch(e){} } MR.listening = false; if(MR.status.startsWith('جارٍ الاستماع')) MR.status = 'توقف الاستماع.'; mrRender(); }
function mrSetDir(d){ if(MR.listening) mrStop(); MR.dir = d; MR.interim = ''; mrRender(); }
function mrManual(){ const v = $('#mr-manual'); if(v && v.value.trim()){ const tx = v.value; v.value = ''; mrHandleFinal(tx); } }
function mrSetRoomFromInput(){ const input = $('#mr-room'); MR.room = mrRoomName(input ? input.value : MR.room); localStorage.setItem('aplc_room', MR.room); if(MR.videoOpen) mrToggleVideo(true); mrRender(); }
function mrJitsiUrl(){ return 'https://meet.jit.si/' + encodeURIComponent(MR.room); }
function mrVideoHtml(){
  const name = encodeURIComponent((me() && me().name) || 'AI Production');
  const src = mrJitsiUrl() + '#config.prejoinPageEnabled=false&userInfo.displayName="' + name + '"';
  return `<iframe class="mr-frame" src="${src}" title="Jitsi video meeting" allow="camera; microphone; fullscreen; display-capture; autoplay" allowfullscreen></iframe>`;
}
function mrToggleVideo(open){
  MR.videoOpen = !!open;
  const wrap = $('#mr-video-wrap'); if(wrap) wrap.innerHTML = MR.videoOpen ? mrVideoHtml() : '<div class="mr-video-placeholder">الفيديو مغلق داخل التطبيق. افتحه هنا أو في تبويب جديد.</div>';
  const openBtn = $('#mr-video-open'), closeBtn = $('#mr-video-close');
  if(openBtn) openBtn.style.display = MR.videoOpen ? 'none' : '';
  if(closeBtn) closeBtn.style.display = MR.videoOpen ? '' : 'none';
}
function mrRender(){
  const st = $('#mr-status'), listen = $('#mr-listen-btn'), join = $('#mr-join-btn'), interim = $('#mr-interim'), log = $('#mr-log'), conn = $('#mr-conn'), room = $('#mr-room');
  if(st) st.textContent = MR.status || '';
  if(listen) listen.textContent = MR.listening ? 'إيقاف الاستماع' : 'بدء الاستماع';
  if(join) join.textContent = MR.joined ? 'خروج من الغرفة' : 'دخول الغرفة';
  if(interim) interim.textContent = MR.interim || '—';
  if(log) log.innerHTML = mrLogHtml();
  if(conn) conn.textContent = MR.broadcastReady ? 'Realtime متصل' : (MR.joined ? 'محلي فقط' : 'غير متصل');
  if(room && document.activeElement !== room) room.value = MR.room;
  const a = $('#mr-dir-ar'), b = $('#mr-dir-tl');
  if(a) a.className = 'btn ' + (MR.dir === 'ar-tl' ? '' : 'ghost');
  if(b) b.className = 'btn ' + (MR.dir === 'tl-ar' ? '' : 'ghost');
}
function mrCard(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const hasTts = 'speechSynthesis' in window;
  const realtimeMissing = LIVE && !(window.supabase && window.supabase.createClient);
  return `<div class="card mr-card"><h3>غرفة اجتماعات لايف — فيديو وترجمة صوتية عربي ⇄ فلبيني</h3>
  <p class="small">الفيديو أساسي داخل الغرفة عبر Jitsi بنفس كود الغرفة، وتتحكم في الكاميرا والميكروفون ومشاركة الشاشة من داخل Jitsi. الترجمة الصوتية تتم داخل التطبيق: يسمع كلامك، يترجمه، يرسله لبقية المشاركين عبر Supabase Realtime، وينطقه عندهم بلغة المستمع إذا كان النطق مفعّلًا. جودة الترجمة تعتمد على وضوح الصوت والخدمة، وليست مثالية دائمًا.</p>
  ${!SR ? '<div class="notice">التعرف على الصوت غير مدعوم في هذا المتصفح. استخدم Chrome أو Edge على HTTPS، أو استخدم الإدخال اليدوي أدناه.</div>' : ''}
  ${!hasTts ? '<div class="notice">نطق الترجمة غير مدعوم في هذا المتصفح؛ ستظهر الترجمة نصًا فقط.</div>' : ''}
  ${hasTts && !mrHasFilipinoVoice() ? '<div class="notice">لا يوجد صوت فلبيني واضح على هذا الجهاز؛ قد لا تُنطق الفلبينية بدقة هنا. جرّب جهازًا/متصفحًا فيه صوت fil-PH أو tl-PH.</div>' : ''}
  ${realtimeMissing ? '<div class="notice">مكتبة Supabase Realtime لم تُحمّل؛ الفيديو والترجمة المحلية يعملان، لكن إرسال الترجمة بين الأجهزة يحتاج تحميل المكتبة.</div>' : ''}
  <div class="form-grid"><div><label>اسم/كود الغرفة</label><input id="mr-room" value="${esc(MR.room)}" onchange="mrSetRoomFromInput()"></div>
  <div><label>اتصال الترجمة</label><div class="vt-box" id="mr-conn">${MR.broadcastReady?'Realtime متصل':(MR.joined?'محلي فقط':'غير متصل')}</div></div></div>
  <div class="row" style="margin-top:10px">
    <button class="btn" id="mr-join-btn" onclick="MR.joined?mrLeave():mrJoin()">${MR.joined?'خروج من الغرفة':'دخول الغرفة'}</button>
    <button class="btn ${MR.dir==='ar-tl'?'':'ghost'}" id="mr-dir-ar" onclick="mrSetDir('ar-tl')">العربية → الفلبينية</button>
    <button class="btn ${MR.dir==='tl-ar'?'':'ghost'}" id="mr-dir-tl" onclick="mrSetDir('tl-ar')">الفلبينية → العربية</button>
    <button class="btn" id="mr-listen-btn" onclick="MR.listening?mrStop():mrStart()">${MR.listening?'إيقاف الاستماع':'بدء الاستماع'}</button>
    <label style="display:flex;gap:6px;align-items:center;color:var(--text)"><input type="checkbox" style="width:auto" ${MR.speak?'checked':''} onchange="MR.speak=this.checked"> النطق التلقائي عند الاستقبال</label>
  </div>
  <label>صوت النطق</label><select id="mr-voice" onchange="MR.voiceName=this.value">${mrVoiceOptions()}</select>
  <div class="mr-video-head"><h3>فيديو الاجتماع</h3><div class="row">
    <button class="btn" id="mr-video-open" onclick="mrToggleVideo(true)" style="display:${MR.videoOpen?'none':''}">فتح الفيديو داخل التطبيق</button>
    <button class="btn ghost" id="mr-video-close" onclick="mrToggleVideo(false)" style="display:${MR.videoOpen?'':'none'}">إغلاق الفيديو</button>
    <a class="btn ghost" href="${mrJitsiUrl()}" target="_blank" rel="noopener">فتح الفيديو في تبويب جديد</a>
  </div></div>
  <div id="mr-video-wrap">${MR.videoOpen ? mrVideoHtml() : '<div class="mr-video-placeholder">الفيديو مغلق داخل التطبيق. افتحه هنا أو في تبويب جديد.</div>'}</div>
  <div class="small">إذا منع المتصفح التضمين أو لم تظهر الكاميرا داخل الإطار، استخدم «فتح الفيديو في تبويب جديد» بنفس كود الغرفة، واترك صفحة التطبيق مفتوحة للترجمة.</div>
  <label>النص الجاري سماعه</label><div class="vt-box" id="mr-interim">${esc(MR.interim || '—')}</div>
  <div class="small" id="mr-status">${esc(MR.status || '')}</div>
  <label>تجربة يدوية / إرسال نص للغرفة</label>
  <div class="row"><input id="mr-manual" placeholder="اكتب عبارة عربية أو فلبينية حسب الاتجاه" style="flex:1"><button class="btn ghost" onclick="mrManual()">ترجم وأرسل</button><button class="btn ghost" onclick="MR.log=[];mrRender()">مسح السجل</button></div>
  <h3>سجل المحادثة</h3><div class="mr-log" id="mr-log">${mrLogHtml()}</div>
  </div>`;
}
if('speechSynthesis' in window){ speechSynthesis.onvoiceschanged = () => { const sel = $('#mr-voice'); if(sel) sel.innerHTML = mrVoiceOptions(); }; }
function vMeetings(){
  return mrCard() + `<div class="card"><h3>ساعات المدن</h3><div class="clocks" style="color:var(--text)">
    <div><div class="c">Cairo</div><div class="t" data-clock="Africa/Cairo">--:--:--</div></div>
    <div><div class="c">Manila</div><div class="t" data-clock="Asia/Manila">--:--:--</div></div>
    <div><div class="c">Dubai</div><div class="t" data-clock="Asia/Dubai">--:--:--</div></div></div>
  <h3>مكتشف التداخل (بتوقيت القاهرة)</h3><div class="small">أخضر: الكل داخل 09:00–18:00 · أصفر: داخل 07:00–21:00 · باهت: تجنّب</div>
  <div class="overlap">${overlapCells().map(x => `<div class="cell ${x.cls}"><b>${String(x.c).padStart(2,'0')}:00</b><br>Manila ${String(x.m).padStart(2,'0')}:00<br>Dubai ${String(x.db).padStart(2,'0')}:00</div>`).join('')}</div></div>
  <div class="card"><h3>الاجتماعات</h3>
  ${(D.meetings||[]).map(m => `<div class="shot"><div class="desc">${esc(m.title)}</div><div class="small">${esc(m.notes||'')}</div>
    ${(D.meeting_actions||[]).filter(a=>a.meeting_id===m.id).map(a=>`<div class="row"><label style="display:flex;gap:6px;align-items:center;color:var(--text)"><input type="checkbox" ${a.done?'checked':''} onchange="act('save_meeting_action',{id:'${a.id}',done:this.checked})"> ${esc(a.text)}</label></div>`).join('')}
    ${(D.meeting_captions||[]).filter(c=>c.meeting_id===m.id).map(c=>`<div class="small">🎙 ${esc(c.speaker)}: ${esc(c.text)}${c.translated?' → '+esc(c.translated):''}</div>`).join('')}
    <div class="row" style="margin-top:8px"><input id="ma-${m.id}" placeholder="مهمة متابعة" style="flex:1"><button class="btn ghost" onclick="act('save_meeting_action',{meeting_id:'${m.id}',text:$('#ma-${m.id}').value})">إضافة</button></div>
    <label>كابشن (النص)</label><input id="cap-${m.id}">
    <label>الترجمة</label><input id="capt-${m.id}">
    <div class="row" style="margin-top:8px"><button class="btn ghost" onclick="act('add_caption',{meeting_id:'${m.id}',text:$('#cap-${m.id}').value,translated:$('#capt-${m.id}').value})">إضافة كابشن</button>
    ${isLead()?`<button class="btn ghost" onclick="act('delete_meeting',{id:'${m.id}'})">حذف الاجتماع</button>`:''}</div>
    <div class="small">سجل غرفة الاجتماعات أعلاه مباشر داخل الجلسة؛ الكابشنز اليدوية هنا تبقى محفوظة مع الاجتماع عند الحاجة.</div>
  </div>`).join('') || '<div class="small">لا اجتماعات.</div>'}
  ${isLead() ? `<h3>اجتماع جديد</h3><div class="form-grid"><div><label>العنوان</label><input id="mt-title"></div><div><label>ملاحظات</label><input id="mt-notes"></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('save_meeting',{title:$('#mt-title').value,notes:$('#mt-notes').value})">إضافة</button></div>` : ''}
  </div>`;
}
/* ---------------- Reports ---------------- */
function reportText(kind){
  const shots = D.shots || []; const {perEp} = creditTotals();
  const count = st => shots.filter(s => s.stage === st).length;
  const soon = (D.episodes||[]).filter(e => e.deadline && Math.ceil((new Date(e.deadline)-new Date())/864e5) <= 3 && Math.ceil((new Date(e.deadline)-new Date())/864e5) >= 0);
  const risks = [];
  shots.filter(s => s.stage === 'revisions').forEach(s => risks.push('تعديلات مفتوحة: ' + s.description));
  (D.episodes||[]).forEach(e => { const u = perEp[e.id]||0; if(e.credit_budget && u/e.credit_budget >= .8) risks.push(`كريديت ${e.code} عند ${Math.round(u/e.credit_budget*100)}%`); });
  const lines = [
    kind === 'daily' ? 'Daily update — AI Production' : 'Weekly status — AI Production',
    `Shots: ${shots.length} total · ${count('approved')} approved · ${count('sent_dubai')} with Dubai · ${count('lead_review')} in lead review · ${count('revisions')} in revisions`,
    'Credits: ' + (D.episodes||[]).map(e => `${e.code} ${perEp[e.id]||0}/${e.credit_budget||0}`).join(' · '),
    'Deadlines (3 days): ' + (soon.length ? soon.map(e => `${e.code} ${e.deadline}`).join(', ') : 'none'),
    'Risks: ' + (risks.length ? risks.join(' | ') : 'none')
  ];
  return lines.join('\n');
}
function copyText(txt){
  if(navigator.clipboard) navigator.clipboard.writeText(txt).then(()=>alert('تم النسخ')).catch(()=>fallbackCopy(txt));
  else fallbackCopy(txt);
}
function fallbackCopy(txt){ const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); alert('تم النسخ'); }catch(e){ alert('انسخ يدويًا من النص'); } ta.remove(); }
function vReports(){
  return `<div class="card"><h3>تحديث يومي</h3><pre class="report">${esc(reportText('daily'))}</pre><button class="btn" onclick="copyText(reportText('daily'))">نسخ</button></div>
  <div class="card"><h3>حالة أسبوعية</h3><pre class="report">${esc(reportText('weekly'))}</pre><button class="btn" onclick="copyText(reportText('weekly'))">نسخ</button></div>`;
}
/* ---------------- Employees (Lead only) ---------------- */
function vEmployees(){
  if(!isLead()) return '<div class="card">لليد فقط.</div>';
  return `<div class="card"><h3>الموظفون والصلاحيات</h3>
  <p class="small">أنت وحدك تنشئ الحسابات بالاسم والوظيفة والكود. الموظف يدخل باسمه كما سجلته + كوده فقط. الإيقاف أو تغيير الكود يقتل الجلسات القديمة فورًا.</p>
  ${(D.profiles||[]).map(p => `<div class="shot"><div class="desc">${esc(p.name)} <span class="chip">${esc(p.role)}</span> ${p.active?'<span class="chip ok">نشط</span>':'<span class="chip over">موقوف</span>'}</div>
  <div class="small">${esc(p.job_title||'')}</div>
  ${p.id !== me().id ? `<div class="row" style="margin-top:8px"><button class="btn ghost" onclick="act('update_employee',{id:'${p.id}',active:${p.active?'false':'true'}})">${p.active?'إيقاف':'تفعيل'}</button>
  <input id="nc-${p.id}" placeholder="كود جديد" style="max-width:160px"><button class="btn ghost" onclick="act('update_employee',{id:'${p.id}',code:$('#nc-${p.id}').value})">تعيين كود</button>
  <button class="btn ghost" onclick="act('delete_employee',{id:'${p.id}'})">حذف</button></div>` : '<div class="small">حسابك (الليد) — لا يمكن إيقافه.</div>'}
  </div>`).join('')}
  <h3>موظف جديد</h3><div class="form-grid">
  <div><label>الاسم</label><input id="em-name"></div>
  <div><label>الوظيفة</label><input id="em-job" placeholder="AI Video Specialist"></div>
  <div><label>الدور</label><select id="em-role"><option value="employee">Employee</option><option value="creative">Head of Creative</option></select></div>
  <div><label>الكود</label><input id="em-code"></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="act('create_employee',{name:$('#em-name').value,job_title:$('#em-job').value,role:$('#em-role').value,code:$('#em-code').value})">إنشاء حساب</button></div>
  </div>`;
}
boot();
