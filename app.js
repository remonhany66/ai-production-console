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
  ar:{dashboard:'لوحة اليوم',board:'اللوحة',review:'المراجعة',script:'السكريبت',bible:'الاستمرارية',credits:'الكريديت',meetings:'الاجتماعات',prompts:'البرومبتات',reports:'التقارير',requests:'الطلبات',employees:'الموظفون',tasks:'المهام',logout:'خروج',login:'دخول',setup:'إنشاء حساب الليد',name:'الاسم كما سجّله الليد',code:'الكود',live:'متصل — مزامنة بين الأجهزة',demo:'وضع تجربة محلي',totalShots:'إجمالي الشوتات',waiting:'بانتظار مراجعتي',withDubai:'مع دبي',approved:'معتمدة',priorities:'أولويات اليوم',deadlines:'أقرب المواعيد',workload:'حمل الفريق',creditsRing:'استهلاك الكريديت'},
  en:{dashboard:'Dashboard',board:'Board',review:'Review',script:'Script',bible:'Bible',credits:'Credits',meetings:'Meetings',prompts:'Prompts',reports:'Reports',requests:'Requests',employees:'Employees',tasks:'Tasks',logout:'Logout',login:'Login',setup:'Create Lead account',name:'Name as registered by the Lead',code:'Code',live:'Live — multi-device sync',demo:'Local demo mode',totalShots:'Total shots',waiting:'Waiting for my review',withDubai:'With Dubai',approved:'Approved',priorities:"Today's priorities",deadlines:'Next deadlines',workload:'Team workload',creditsRing:'Credit usage'}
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
function setLang(l){ lang = l; localStorage.setItem('aplc_lang', l); applyChrome(); render(); }
function setTheme(th){ theme = th; localStorage.setItem('aplc_theme', th); applyChrome(); render(); }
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
      ${!LIVE && !has ? '<button class="btn ghost" onclick="doDemoSeed()">بيانات تجريبية سريعة</button>' : ''}
    </div>
    <p class="small">${has ? 'الدخول بالاسم والكود اللذين أصدرهما الليد. لا يوجد تسجيل ذاتي.' : 'أول تشغيل ينشئ حساب الليد فقط. بعدها الليد ينشئ حسابات الموظفين من الداخل.'}</p>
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
/* ---------------- Voice translation (free-test layer) ---------------- */
const VT = {dir:'ar-en', listening:false, speak:true, rec:null, transcript:'', interim:'', translated:'', status:'', voiceName:''};
const VT_GLOSSARY = {
  'مرحبا':'Hello','صباح الخير':'Good morning','مساء الخير':'Good evening','شكرا':'Thank you','شكرا لك':'Thank you',
  'نحتاج مراجعة الشوت':'We need to review the shot','الشوت جاهز':'The shot is ready','الشوت معتمد':'The shot is approved',
  'نحتاج تعديلات':'We need revisions','أرسل إلى دبي':'Send it to Dubai','ما هو الموعد النهائي':'What is the deadline',
  'الموعد النهائي اليوم':'The deadline is today','الموعد النهائي غدا':'The deadline is tomorrow','كم استهلكنا من الكريديت':'How many credits did we use',
  'تجاوزنا الميزانية':'We are over budget','الشخصية غير متسقة':'The character is not consistent','الإضاءة مختلفة':'The lighting is different',
  'نحتاج لقطة قريبة':'We need a close-up shot','ابدأ التوليد':'Start generating','توقف':'Stop','انتظر من فضلك':'Please wait',
  'هل تسمعني':'Can you hear me','أنا أسمعك':'I can hear you','لنبدأ الاجتماع':'Let us start the meeting','انتهى الاجتماع':'The meeting is over',
  'hello':'مرحبا','good morning':'صباح الخير','good evening':'مساء الخير','thank you':'شكرا',
  'we need to review the shot':'نحتاج مراجعة الشوت','the shot is ready':'الشوت جاهز','the shot is approved':'الشوت معتمد',
  'we need revisions':'نحتاج تعديلات','send it to dubai':'أرسل إلى دبي','what is the deadline':'ما هو الموعد النهائي',
  'the deadline is today':'الموعد النهائي اليوم','the deadline is tomorrow':'الموعد النهائي غدا','how many credits did we use':'كم استهلكنا من الكريديت',
  'we are over budget':'تجاوزنا الميزانية','the character is not consistent':'الشخصية غير متسقة','the lighting is different':'الإضاءة مختلفة',
  'we need a close-up shot':'نحتاج لقطة قريبة','start generating':'ابدأ التوليد','stop':'توقف','please wait':'انتظر من فضلك',
  'can you hear me':'هل تسمعني','i can hear you':'أنا أسمعك','let us start the meeting':'لنبدأ الاجتماع','the meeting is over':'انتهى الاجتماع'
};
function vtNorm(s){ return String(s||'').trim().toLowerCase().replace(/[.!?؟،,;:]+$/,'').replace(/\s+/g,' '); }
function vtGlossary(text){
  const n = vtNorm(text);
  if(VT_GLOSSARY[n]) return VT_GLOSSARY[n];
  const words = n.split(' ');
  const out = words.map(w => VT_GLOSSARY[w] || w);
  return out.join(' ') === n ? '' : out.join(' ');
}
async function vtTranslate(text){
  const source = VT.dir === 'ar-en' ? 'ar' : 'en';
  const target = VT.dir === 'ar-en' ? 'en' : 'ar';
  const cfg = window.APP_CONFIG || {};
  if(cfg.TRANSLATE_ENDPOINT){
    try{
      const headers = {'Content-Type':'application/json'};
      if(cfg.TRANSLATE_API_KEY) headers['Authorization'] = 'Bearer ' + cfg.TRANSLATE_API_KEY;
      const r = await fetch(cfg.TRANSLATE_ENDPOINT, {method:'POST', headers, body: JSON.stringify({text, source, target})});
      if(!r.ok) throw new Error('translate_http_' + r.status);
      const d = await r.json();
      const out = d.translatedText || d.translation || d.text || '';
      if(out) return out;
    }catch(e){ VT.status = 'فشلت نقطة الترجمة، استُخدم القاموس المحلي.'; }
  }
  const g = vtGlossary(text);
  if(g) return g;
  VT.status = 'العبارة غير موجودة في القاموس المحلي. الترجمة الكاملة تحتاج ضبط TRANSLATE_ENDPOINT في config.js.';
  return '';
}
function vtVoices(){
  if(!('speechSynthesis' in window)) return [];
  const prefix = VT.dir === 'ar-en' ? 'en' : 'ar';
  return speechSynthesis.getVoices().filter(v => (v.lang||'').toLowerCase().startsWith(prefix));
}
function vtSpeak(text){
  if(!VT.speak || !text) return;
  if(!('speechSynthesis' in window)){ VT.status = 'النطق غير مدعوم في هذا المتصفح.'; vtRender(); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = VT.dir === 'ar-en' ? 'en-US' : 'ar-EG';
  const v = vtVoices().find(x => x.name === VT.voiceName) || vtVoices()[0];
  if(v) u.voice = v;
  speechSynthesis.speak(u);
}
async function vtHandleFinal(text){
  const clean = String(text||'').trim(); if(!clean) return;
  VT.transcript = (VT.transcript ? VT.transcript + ' ' : '') + clean;
  VT.interim = '';
  const out = await vtTranslate(clean);
  if(out){ VT.translated = (VT.translated ? VT.translated + ' ' : '') + out; vtSpeak(out); }
  vtRender();
}
function vtStart(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR){ VT.status = 'التعرف على الصوت غير مدعوم هنا. استخدم Chrome أو Edge على HTTPS، أو اكتب النص يدويًا.'; vtRender(); return; }
  if(VT.listening) return;
  const rec = new SR();
  rec.lang = VT.dir === 'ar-en' ? 'ar-EG' : 'en-US';
  rec.continuous = true; rec.interimResults = true;
  rec.onresult = e => {
    let interim = '';
    for(let i = e.resultIndex; i < e.results.length; i++){
      const t = e.results[i][0].transcript;
      if(e.results[i].isFinal) vtHandleFinal(t); else interim += t;
    }
    VT.interim = interim; vtRender();
  };
  rec.onerror = e => { VT.status = 'خطأ في التعرف على الصوت: ' + e.error; VT.listening = false; vtRender(); };
  rec.onend = () => { VT.listening = false; vtRender(); };
  VT.rec = rec; VT.listening = true; VT.status = 'جارٍ الاستماع… تحدث الآن.';
  try{ rec.start(); }catch(e){ VT.listening = false; VT.status = 'تعذر بدء الاستماع: ' + e.message; }
  vtRender();
}
function vtStop(){ if(VT.rec){ try{ VT.rec.stop(); }catch(e){} } VT.listening = false; VT.status = 'توقف الاستماع.'; vtRender(); }
function vtSetDir(d){ VT.dir = d; VT.voiceName = ''; if(VT.listening) vtStop(); vtRender(); const sel = $('#vt-voice'); if(sel) sel.innerHTML = vtVoiceOptions(); }
function vtVoiceOptions(){
  const vs = vtVoices();
  return vs.length ? vs.map(v => `<option value="${esc(v.name)}" ${v.name===VT.voiceName?'selected':''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('') : '<option value="">الصوت الافتراضي</option>';
}
function vtRender(){
  const tr = $('#vt-transcript'), tl = $('#vt-translated'), st = $('#vt-status'), btn = $('#vt-btn');
  if(tr) tr.textContent = (VT.transcript + (VT.interim ? ' ' + VT.interim : '')) || '—';
  if(tl) tl.textContent = VT.translated || '—';
  if(st) st.textContent = VT.status || '';
  if(btn) btn.textContent = VT.listening ? 'إيقاف الاستماع' : 'بدء الاستماع';
}
function vtManual(){ const v = $('#vt-manual'); if(v && v.value.trim()) vtHandleFinal(v.value); }
function vtCard(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const hasTts = 'speechSynthesis' in window;
  const cfg = window.APP_CONFIG || {};
  return `<div class="card"><h3>الترجمة الصوتية</h3>
  <p class="small">تحدث بالعربية أو الإنجليزية، وسيترجم التطبيق كلامك وينطقه باللغة الأخرى. ${cfg.TRANSLATE_ENDPOINT ? 'نقطة ترجمة مضبوطة.' : 'بدون نقطة ترجمة مضبوطة يعمل قاموس عبارات اجتماعات محلي؛ الترجمة الكاملة تحتاج TRANSLATE_ENDPOINT في config.js.'}</p>
  ${!SR ? '<div class="notice">التعرف على الصوت غير مدعوم في هذا المتصفح. جرّب Chrome أو Edge، أو استخدم الإدخال اليدوي أدناه.</div>' : ''}
  ${!hasTts ? '<div class="notice">نطق الترجمة غير مدعوم في هذا المتصفح؛ ستظهر الترجمة نصًا فقط.</div>' : ''}
  <div class="row">
    <button class="btn ${VT.dir==='ar-en'?'':'ghost'}" onclick="vtSetDir('ar-en')">عربي ← إنجليزي</button>
    <button class="btn ${VT.dir==='en-ar'?'':'ghost'}" onclick="vtSetDir('en-ar')">English ← عربي</button>
    <button class="btn" id="vt-btn" onclick="VT.listening?vtStop():vtStart()">${VT.listening?'إيقاف الاستماع':'بدء الاستماع'}</button>
    <label style="display:flex;gap:6px;align-items:center;color:var(--text)"><input type="checkbox" style="width:auto" ${VT.speak?'checked':''} onchange="VT.speak=this.checked"> نطق الترجمة</label>
  </div>
  <label>صوت النطق</label><select id="vt-voice" onchange="VT.voiceName=this.value">${vtVoiceOptions()}</select>
  <label>النص المسموع</label><div class="vt-box" id="vt-transcript">${esc((VT.transcript + (VT.interim?' '+VT.interim:'')) || '—')}</div>
  <label>الترجمة</label><div class="vt-box" id="vt-translated">${esc(VT.translated || '—')}</div>
  <div class="small" id="vt-status">${esc(VT.status||'')}</div>
  <label>تجربة يدوية بدون ميكروفون</label>
  <div class="row"><input id="vt-manual" placeholder="اكتب عبارة للترجمة والنطق" style="flex:1"><button class="btn ghost" onclick="vtManual()">ترجم وانطق</button></div>
  </div>`;
}
if('speechSynthesis' in window){ speechSynthesis.onvoiceschanged = () => { const sel = $('#vt-voice'); if(sel) sel.innerHTML = vtVoiceOptions(); }; }
function vMeetings(){
  return vtCard() + `<div class="card"><h3>ساعات المدن</h3><div class="clocks" style="color:var(--text)">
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
    <div class="small">يمكن أيضًا حفظ نتائج الترجمة الصوتية أعلاه ككابشن يدويًا عند الحاجة.</div>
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
