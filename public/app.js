const APP_VERSION = '2.7.3';
import { releaseHistory } from './changelog.js?v=2.6.2-b17d83728acbc4d2';
import { AccountClient } from './accounts.js?v=2.6.2-b17d83728acbc4d2';
import { RankingClient, rankingMetrics } from './rankings.js?v=2.6.2-b17d83728acbc4d2';
import { FlashcardBookmarks, PersonalWords, wordIdentity, catalogWord, findCatalogWord, sourceQuestions, collectionQuestions, canMultipleChoice, quizFromPool, collectionCards } from './personal.js?v=2.6.2-b17d83728acbc4d2';
import { LearningTracker, localDay, studyCalendar, recentStudyDays } from './stats.js?v=2.6.2-b17d83728acbc4d2';
import { icon } from './icons.js?v=2.6.2-b17d83728acbc4d2';
import { normalizeIpa, normalizeIpaData, ipaRuns, ipaRawRuns, limitIpaText, remapIpaItalic, normalize, studyKey, studyStatus, validateSet, questionPool, uniqueMeanings, createQuiz, createFlashcards, shuffle, balanceAnswerPositions, isCorrect, portable, parseImport } from './core.js?v=2.6.2-b17d83728acbc4d2';
import { messages, translator } from './i18n.js?v=2.6.2-b17d83728acbc4d2';
import { zipSync, unzipSync, strToU8, strFromU8 } from './vendor/fflate.js?v=2.6.2-b17d83728acbc4d2';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let learningStorage,rawStudyStorage;try{rawStudyStorage=localStorage;}catch{}
const storage = { get(key, fallback) { try { return (key==='wordnest-progress'?learningStorage:rawStudyStorage)?.getItem(key) ?? fallback; } catch { return fallback; } }, set(key, value) { try { (key==='wordnest-progress'?learningStorage:rawStudyStorage)?.setItem(key, value); } catch {} } };
const account=new AccountClient({storage:rawStudyStorage,fetch:(...args)=>fetch(...args),beforeSwitch:()=>learning.setActive(false),onSwitch:switchStudyAccount,onSync:accountSynced});
learningStorage=account.storage;
let personal=new PersonalWords(learningStorage);
let bookmarks=new FlashcardBookmarks(learningStorage);
let learning=new LearningTracker({storage:learningStorage,now:()=>Date.now()});
let languageChoice = storage.get('wordnest-language','auto');
if (!['auto','en','ja'].includes(languageChoice)) languageChoice = 'auto';
let lang, t;
function setLanguage() { lang = languageChoice === 'auto' ? (navigator.language.toLowerCase().startsWith('ja') ? 'ja' : 'en') : languageChoice; t = translator(lang); document.documentElement.lang = lang; }
setLanguage();
let themeChoice = storage.get('wordnest-theme', 'auto');
if (!['auto', 'light', 'dark'].includes(themeChoice)) themeChoice = 'auto';
const paletteChoices={light:['default','ocean','lavender','apricot','sage'],dark:['default','midnight','graphite','ember','plum']};
let lightPalette=storage.get('wordnest-light-palette','default'),darkPalette=storage.get('wordnest-dark-palette','default');
if(!paletteChoices.light.includes(lightPalette))lightPalette='default';
if(!paletteChoices.dark.includes(darkPalette))darkPalette='default';
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const theme = themeChoice === 'auto' ? (systemTheme.matches ? 'dark' : 'light') : themeChoice;
  const palette=theme==='dark'?darkPalette:lightPalette;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.palette=palette;
  const backgrounds={light:{default:'#f6f5f0',ocean:'#eef5fa',lavender:'#f5f2fa',apricot:'#fff4e8',sage:'#f0f5ec'},dark:{default:'#171d1a',midnight:'#111a27',graphite:'#1b1b1e',ember:'#211913',plum:'#211927'}};
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', backgrounds[theme][palette]);
}
applyTheme();
systemTheme.addEventListener?.('change', () => { if (themeChoice === 'auto') applyTheme(); });
const state = { sets: [], orderRevision:0, loaded:false, loadError:'', authenticated:false, adminRole:null, administratorId:null, adminAccessList:null, learnerSuspension:null, sessionKnown:false, adminBusy:false, adminError:'', configured:true, rankingMetric:'totalMs', rankingData:null, rankingBusy:false, rankingError:'', adminData:null, adminStats:null, adminStatsId:null, adminStatsBusy:false, adminStatsError:'', adminSearch:'', adminStatus:'all', adminKind:'all', adminBusyList:false, adminListError:'', route:routeFromHash(), screen:'home', calendars:{self:{month:null,date:null},admin:{month:null,date:null}}, libraryTab:'sets', collection:null, weakScope:'single', weakMode:'en-ja', weakSetId:null, weakIds:null, weakPickerOpen:false, favoriteSet:'all', wordSearch:'', listLimit:100, selected:new Set(), search:'', setId:null, activity:'quiz', mode:null, order:'original', cards:null, count:5, countChoice:5, custom:false, customValue:'5', quiz:null, draft:null, dirty:false, error:'', saving:false };
const ranking=new RankingClient({account,storage:learningStorage,fetch:(...args)=>fetch(...args),snapshot:()=>{
  const snapshot=learning.snapshot();return {epoch:learning.epoch,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',days:snapshot.days};
},onChange:()=>{refreshRankingSettings();queueRankingNotice();if(state.route==='rankings')render();}});
let soundEnabled = storage.get('wordnest-sound','on') === 'on';
const sounds=Object.fromEntries(['correct','incorrect','confetti'].map(name=>{
  const audio=new Audio(`/assets/audio/${name}.mp3`);audio.preload='none';
  return [name,{audio,buffer:null,offset:0,loading:null}];
}));
let effectContext=null,effectContextAttempted=false;
const effectStartDelay=0.15;
const effectSources=new Set();
function stopEffects(){
  for(const source of effectSources){try{source.stop();source.disconnect();}catch{}}
  effectSources.clear();
  for(const {audio} of Object.values(sounds)){try{audio.pause?.();audio.currentTime=0;}catch{}}
}
function leadingEffectOffset(buffer){
  const channels=Array.from({length:buffer.numberOfChannels},(_,index)=>buffer.getChannelData(index));
  for(let frame=0;frame<buffer.length;frame++)if(channels.some(channel=>Math.abs(channel[frame])>0.001))return Math.max(0,frame/buffer.sampleRate-0.005);
  return 0;
}
function preloadEffect(name){
  const effect=sounds[name];if(effect.loading)return effect.loading;
  // Keep the media path ready even when decoding succeeds: Web Audio can still
  // be suspended, interrupted, or unavailable when an answer is revealed.
  effect.audio.preload='auto';try{effect.audio.load?.();}catch{}
  if(!effectContext){effect.loading=Promise.resolve();return effect.loading;}
  const context=effectContext;
  effect.loading=(async()=>{
    try{
      const response=await fetch(`/assets/audio/${name}.mp3`,{cache:'default'});
      if(!response.ok)throw new Error('Audio unavailable');
      const data=await response.arrayBuffer(),buffer=await context.decodeAudioData(data);
      effect.buffer=buffer;effect.offset=leadingEffectOffset(buffer);
    }catch{}
  })();
  return effect.loading;
}
function prepareEffects(){
  if(!soundEnabled)return;
  if(!effectContextAttempted){
    effectContextAttempted=true;
    const Context=window.AudioContext || window.webkitAudioContext;
    if(Context){try{effectContext=new Context({latencyHint:'interactive'});}catch{try{effectContext=new Context();}catch{}}}
  }
  for(const name of Object.keys(sounds))preloadEffect(name);
}
function unlockEffects(){
  prepareEffects();
  if(!soundEnabled || !effectContext || effectContext.state==='running' || effectContext.state==='closed')return;
  // Retry on later gestures even if an earlier resume is still pending.
  try{return Promise.resolve(effectContext.resume()).catch(()=>{});}catch{}
}
function play(name){
  if(!soundEnabled || !sounds[name] || document.visibilityState==='hidden')return;
  stopEffects();const effect=sounds[name];
  if(effect.buffer && effectContext?.state==='running'){
    let source;
    try{
      source=effectContext.createBufferSource();source.buffer=effect.buffer;source.connect(effectContext.destination);effectSources.add(source);
      source.onended=()=>{effectSources.delete(source);try{source.disconnect();}catch{}};
      // Schedule on the audio clock so playback stays authorized by this gesture.
      source.start(effectContext.currentTime+effectStartDelay,effect.offset);return;
    }catch{effectSources.delete(source);try{source?.disconnect();}catch{}}
  }
  // Do not await resume or schedule this sound for later. Start the preloaded
  // media element in the current gesture, with no duplicate or stale replay.
  unlockEffects();
  try{effect.audio.currentTime=0;effect.audio.play()?.catch(()=>{});}catch{}
}
function toggleSound(){
  soundEnabled=!soundEnabled;storage.set('wordnest-sound',soundEnabled?'on':'off');
  if(soundEnabled)unlockEffects();else stopEffects();
}
prepareEffects();
for(const type of ['pointerdown','touchend','click','keydown'])document.addEventListener(type,unlockEffects,{capture:true,passive:true});

const btn = (key, action, type='ghost', extra='') => `<button class="btn ${type}" data-action="${action}" ${extra}>${t(key)}</button>`;
let toastTimer;
function toast(message) { $('#toast').textContent=message; $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),4000); }
function message(error) { return t(messages.en[error.message] ? error.message : 'networkError'); }
function restrictSetsToPublic(){
  const hadPrivate=state.sets.some(set=>set.published===false);
  state.sets=state.sets.filter(set=>set.published!==false);
  const ids=new Set(state.sets.map(set=>set.id));state.selected=new Set([...state.selected].filter(id=>ids.has(id)));
  if(hadPrivate){state.screen='home';state.quiz=null;state.cards=null;state.collection=null;state.setId=null;}
}
async function api(path, options={}) {
  let response;
  try { response=await fetch(path,{cache:'no-store',credentials:'same-origin',...options,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}}); } catch { throw new Error('networkError'); }
  let data; try { data=await response.json(); } catch { throw new Error('serverError'); }
  if (!response.ok) { if (response.status===401 && path!=='/api/login') { state.authenticated=false;state.adminRole=null;state.administratorId=null;state.adminAccessList=null;state.adminData=null;state.adminStats=null;state.adminStatsId=null;state.sessionKnown=true;restrictSetsToPublic();dismissDialog?.(false);render(); } throw new Error(data.error || 'serverError'); }
  return data;
}
async function load() {
  state.loadError=''; render();
  try { await account.initialize();const [data, session]=await Promise.all([api('/api/sets'),api('/api/session')]); state.sets=data.sets; state.orderRevision=data.orderRevision; state.authenticated=session.authenticated;state.adminRole=session.authenticated?(session.role || 'admin'):null;state.administratorId=session.administratorId || null; state.sessionKnown=true; state.configured=session.configured; if(!state.authenticated)restrictSetsToPublic();state.loaded=true; }
  catch(error) { state.sessionKnown=true;state.loadError=message(error); }
  render();
  if(state.route==='rankings')refreshRankings().finally(checkLearnerManagement);else ranking.sync(true).then(checkLearnerManagement).catch(checkLearnerManagement);
  if(state.route==='admin' && state.authenticated)refreshAdministration();
  queueRankingNotice();setTimeout(maybeRankingOnboarding,0);
}
function routeFromHash() { return location.hash==='#/stats'?'stats':location.hash==='#/rankings'?'rankings':location.hash==='#/admin'?'admin':location.hash==='#/guide'?'guide':location.hash==='#/history'?'history':location.hash.startsWith('#/edit')?'edit':'home'; }
const routeHref=route=>route==='home'?'#/':`#/${route}`;
const NAV_KEY='wordnest-nav-collapsed';
// Wide screens collapse the sidebar to an icon rail. Narrower screens open it as an overlay or a dropdown.
const wideNav=()=>typeof matchMedia==='function' && matchMedia('(min-width:1151px)').matches;
function navCollapsed(){if(state.navCollapsed===undefined)state.navCollapsed=storage.get(NAV_KEY,'0')==='1';return state.navCollapsed;}
const navIsOpen=()=>!!state.navOpen && !learningScreen();
const navToggleExpanded=()=>wideNav()?!navCollapsed():navIsOpen();
const navToggleLabel=()=>t(wideNav()?(navCollapsed()?'navExpand':'navCollapse'):(navIsOpen()?'navClose':'navOpen'));
function syncNav(){
  const root=$('.app-shell');if(!root)return;
  const wasOpen=root.classList.contains('nav-open'),open=navIsOpen();
  root.classList.toggle('nav-collapsed',navCollapsed());root.classList.toggle('nav-open',open);
  if(open)root.classList.remove('nav-closing');
  else if(wasOpen && !wideNav()){root.classList.add('nav-closing');setTimeout(()=>root.classList.remove('nav-closing'),240);}
  const toggle=$('.nav-toggle',root);
  if(toggle){const label=navToggleLabel();toggle.setAttribute('aria-expanded',String(navToggleExpanded()));toggle.setAttribute('aria-label',label);toggle.title=label;}
}
function closeNav(){if(!state.navOpen)return;state.navOpen=false;syncNav();}
function shell(content) {
  const items=[['home','book'],['stats','stats'],['rankings','trophy'],['guide','guide'],['history','history'],...(state.authenticated?[['edit','edit'],['admin','settings']]:[])];
  const link=([route,iconName])=>`<a href="${routeHref(route)}" data-nav="${route}" class="${state.route===route?'active':''}" title="${e(t(route))}" aria-label="${e(t(route))}">${icon(iconName)}<span class="nav-label">${t(route)}</span></a>`;
  const toggleLabel=e(navToggleLabel());
  return `<div class="app-shell ${learningScreen()?'is-practicing':''} ${navCollapsed()?'nav-collapsed':''} ${navIsOpen()?'nav-open':''}"><aside class="sidebar"><div class="sidebar-head"><a href="#/" data-nav="home" class="brand"><span class="brand-mark">${icon('book')}</span>wordnest<span style="color:var(--accent)">.</span></a><button type="button" class="nav-toggle" data-action="nav-toggle" aria-controls="site-nav" aria-expanded="${navToggleExpanded()}" aria-label="${toggleLabel}" title="${toggleLabel}"><span class="i-collapse">${icon('chevronsLeft')}</span><span class="i-menu">${icon('menu')}</span></button></div><nav id="site-nav" class="nav ${state.authenticated?'nav-admin':''}" style="--nav-count:${state.authenticated?7:5}" aria-label="${t('home')}">${items.map(link).join('')}</nav><div class="sidebar-bottom"><button class="settings-trigger account-trigger" data-action="account" aria-label="${t('account')}" title="${t('account')}">${icon('user')}<span class="nav-label">${t('account')}</span></button><button class="settings-trigger" data-action="settings" aria-label="${t('settings')}" title="${t('settings')}">${icon('settings')}<span class="nav-label">${t('settings')}</span></button></div></aside><div class="nav-backdrop" data-action="nav-close"></div><main class="main">${content}</main></div>`;
}
function isTextEntry(element) {
  return element?.matches('[contenteditable="true"]') || element?.tagName==='TEXTAREA' || (element?.tagName==='INPUT' && ['text','search','email','password','tel','url','number'].includes(element.type));
}
function loadingView(key){return `<div class="loading" role="status"><span class="spinner" aria-hidden="true"></span>${t(key)}</div>`;}
function render() {
  stopSpeech();stopEffects();hideIpaPalette();
  learning.tick();
  if(state.sessionKnown && ['edit','admin'].includes(state.route) && !state.authenticated){state.route='home';state.screen='home';state.quiz=null;state.cards=null;state.collection=null;history.replaceState(null,'',routeHref('home'));}
  if($('#weak-picker'))state.weakPickerOpen=$('#weak-picker').open;
  document.title=`Wordnest — ${t(state.route==='home'?'home':state.route)}`;
  const active = document.activeElement;
  const focusId = isTextEntry(active) ? active.id : null;
  const selection = active?.matches('[data-field="ipa"]')?ipaSelection(active):active && typeof active.selectionStart==='number' ? [active.selectionStart,active.selectionEnd] : null;
  let content;
  if(state.learnerSuspension && !['guide','history'].includes(state.route))content=suspensionView();
  else if (state.route==='stats') content=statsView();
  else if (state.route==='rankings') content=rankingsView();
  else if (state.route==='admin') content=state.sessionKnown?administrationView():loadingView('loadingAdmin');
  else if (state.route==='guide') content=guideView();
  else if (state.route==='history') content=historyView();
  else if (state.loadError) content=`<div class="empty"><h2>${e(state.loadError)}</h2>${btn('retry','reload','primary')}</div>`;
  else if (!state.loaded) content=loadingView(state.route==='edit'?'loadingEditor':'loading');
  else if (state.route==='edit') content=editor();
  else if (state.screen==='activity') content=activities();
  else if (state.screen==='order') content=orders();
  else if (state.screen==='cards') content=cardsView();
  else if (state.screen==='mode') content=modes();
  else if (state.screen==='count') content=counts();
  else if (state.screen==='quiz') content=quizView();
  else if (state.screen==='result') content=resultView();
  else content=home();
  $('#app').innerHTML=shell(content);
  syncLearning();
  refreshAdminSettings();
  refreshRankingSettings();
  if(state.screen!=='quiz' || state.route!=='home')stopQuizClock();
  if (focusId) { const el=document.getElementById(focusId); if(el && document.activeElement!==el){el.focus({preventScroll:true});if(selection){if(el.matches('[data-field="ipa"]'))selectIpa(el,...selection);else el.setSelectionRange?.(...selection);}} }
}
function historyView() {
  return `<section class="history-view"><div class="history-heading"><h1>${t('history')}</h1><span class="history-version" dir="ltr">wordnest v${e(APP_VERSION)}</span></div><p class="history-note">${t('historyIntro')}</p><p class="history-note history-reconstruction-note">${t('historyReconstructionNote')}</p><div class="history-list">${releaseHistory.map(release=>{
    const note=release[lang] || release.en,current=release.version===APP_VERSION;
    return `<details class="history-entry" ${current?'open':''}><summary><span class="history-entry-version" dir="ltr">v${e(release.version)}</span><span class="history-entry-title">${e(note.title)}</span>${current?`<span class="history-current">${t('historyCurrent')}</span>`:''}<span class="history-chevron">${icon('down')}</span></summary>${release.reconstructed?`<p class="history-entry-reconstructed">${t('historyReconstructed')}</p>`:''}<ul>${note.changes.map(change=>`<li>${e(change)}</li>`).join('')}</ul></details>`;
  }).join('')}</div></section>`;
}
function learningScreen() { return !state.learnerSuspension && state.route==='home' && ['quiz','cards'].includes(state.screen); }
function syncLearning() { learning.setActive(learningScreen() && document.visibilityState==='visible' && document.hasFocus() && !$('#modal')?.open); }
function formatDuration(milliseconds) {
  const seconds=Math.floor(milliseconds/1000),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60),rest=seconds%60;
  return hours?t('durationHours',{h:hours,m:minutes,s:rest}):minutes?t('durationMinutes',{m:minutes,s:rest}):t('durationSeconds',{s:rest});
}
function formatStudyMetric(metric,value) {
  if(value===null || value===undefined)return '—';
  const number=value=>new Intl.NumberFormat(lang==='ja'?'ja-JP':'en-US').format(value);
  if(['totalMs','averageMs'].includes(metric))return formatDuration(value);
  if(metric==='accuracy')return new Intl.NumberFormat(lang==='ja'?'ja-JP':'en-US',{style:'percent',maximumFractionDigits:1}).format(value);
  if(['streak','longest'].includes(metric))return t(value===1?'oneDay':'dayCount',{n:number(value)});
  return number(value);
}
const studyMetricIcons={totalMs:'timer',averageMs:'calendar',answered:'quiz',correct:'check',accuracy:'target',flips:'flip',streak:'flame',longest:'trophy'};
function rankingsView() {
  const prefs=ranking.preferences(),joined=prefs?.choice==='joined',data=state.rankingData,metric=state.rankingMetric;
  const rowMarkup=(row,mine=false)=>`<tr class="${mine?'ranking-self':''}" ${mine?'aria-label="'+e(t('rankingYou'))+'"':''}><td>${row.rank}</td><td><span class="ranking-name">${e(row.name)}</span>${mine?`<span class="ranking-you">${t('rankingYou')}</span>`:''}</td><td>${e(formatStudyMetric(metric,row.value))}</td></tr>`;
  const selfId=prefs?.id,rows=data?.metric===metric?data.rows:[],mine=joined && data?.metric===metric?data.mine:null;
  return `<section class="rankings-view"><h1>${t('rankings')}</h1><div class="ranking-profile"><div><p>${joined?e(t('rankingAs',{name:prefs.name})):t(prefs?.notice?'rankingRemovedTitle':'rankingNotParticipating')}</p><small>${t(prefs?.pending?'rankingPending':prefs?.notice?'rankingRejoinHelp':'rankingBrowser')}</small></div><button class="btn ghost small" data-action="ranking-name">${icon('edit')}${t(joined?'rankingChangeName':'rankingJoin')}</button></div><div class="ranking-controls"><button type="button" class="ranking-category-trigger" id="ranking-metric" data-action="ranking-category" aria-haspopup="dialog" aria-controls="modal" aria-expanded="${Boolean($('#modal')?.open && $('#ranking-category-options'))}"><span class="ranking-category-label">${t('rankingMetric')}</span><span class="ranking-category-value">${icon(studyMetricIcons[metric])}<strong>${t(rankingMetrics[metric])}</strong>${icon('down')}</span></button><button class="btn ghost small" data-action="ranking-refresh" ${state.rankingBusy?'disabled':''}>${icon('refresh')}${t('refreshRankings')}</button></div><p class="ranking-note">${t(metric==='accuracy'?'rankingAccuracyRule':metric==='averageMs'?'rankingAverageRule':'rankingUpdateRule')}</p>${state.rankingError?`<p class="error" role="alert">${e(t(state.rankingError))}</p>`:''}${state.rankingBusy?`<p class="ranking-loading" role="status">${t('rankingLoading')}</p>`:''}${rows.length?`<div class="ranking-table-wrap"><table class="ranking-table"><caption class="visually-hidden">${t(rankingMetrics[metric])}</caption><thead><tr><th scope="col">${t('rankingPosition')}</th><th scope="col">${t('rankingDisplayName')}</th><th scope="col">${t('rankingRecord')}</th></tr></thead><tbody>${rows.filter(row=>joined || row.id!==selfId).map(row=>rowMarkup(row,joined && row.id===selfId)).join('')}</tbody></table></div>`:!state.rankingBusy?`<div class="empty"><p>${t('rankingEmpty')}</p></div>`:''}${mine && !rows.some(row=>row.id===mine.id)?`<div class="ranking-own"><h2>${t('rankingYourPosition')}</h2><table class="ranking-table"><tbody>${rowMarkup(mine,true)}</tbody></table></div>`:''}${joined && !mine && data?.metric===metric && !state.rankingBusy?`<p class="ranking-note">${t(metric==='accuracy'?'rankingAccuracyPending':'rankingNoRecord')}</p>`:''}<p class="ranking-note">${t('rankingTop100',{n:data?.total || 0})}</p></section>`;
}
async function rankingCategoryDialog() {
  if(modal.open || state.route!=='rankings')return;
  $('#ranking-metric')?.setAttribute('aria-expanded','true');
  const selected=await dialog(`<button type="button" class="icon-btn modal-close" data-dialog="cancel" aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1" autofocus>${t('rankingMetric')}</h2><div class="ranking-category-options" id="ranking-category-options" role="group" aria-labelledby="modal-title">${Object.entries(rankingMetrics).map(([value,key])=>`<button type="button" class="ranking-category-option" data-ranking-category="${value}" aria-pressed="${state.rankingMetric===value}"><span class="ranking-category-icon">${icon(studyMetricIcons[value])}</span><span>${t(key)}</span><span class="ranking-category-check">${icon('check')}</span></button>`).join('')}</div>`,finish=>{
    modal.onclick=event=>{
      if(event.target.closest('[data-dialog]')){finish(false);return;}
      const button=event.target.closest('[data-ranking-category]');
      if(button && Object.hasOwn(rankingMetrics,button.dataset.rankingCategory))finish(button.dataset.rankingCategory);
    };
  });
  $('#ranking-metric')?.setAttribute('aria-expanded','false');
  if(state.route!=='rankings' || !Object.hasOwn(rankingMetrics,selected) || selected===state.rankingMetric)return;
  state.rankingMetric=selected;
  await refreshRankings(false);
}
let rankingRequest=0;
async function refreshRankings(synchronize=true) {
  const request=++rankingRequest,metric=state.rankingMetric;state.rankingBusy=true;state.rankingError='';if(state.route==='rankings')render();
  let syncError='';
  try{
    if(synchronize)try{await ranking.sync(true);}catch(error){syncError=messages.en[error.message]?error.message:'networkError';}
    const data=await ranking.list(metric);if(request!==rankingRequest)return;
    state.rankingData=data;state.rankingError=syncError;
  }catch(error){if(request===rankingRequest)state.rankingError=messages.en[error.message]?error.message:'networkError';}
  finally{if(request===rankingRequest){state.rankingBusy=false;if(state.route==='rankings')render();}}
}
let rankingNoticeTimer,showingRankingNotice=false;
const deferredRankingNotices=new Set();
function queueRankingNotice(){
  const notice=ranking.preferences()?.notice;
  if(!notice || notice.acknowledged || deferredRankingNotices.has(notice.id) || showingRankingNotice)return;
  clearTimeout(rankingNoticeTimer);rankingNoticeTimer=setTimeout(showRankingNotice,0);
}
async function showRankingNotice(){
  const notice=ranking.preferences()?.notice;
  if(!notice || notice.acknowledged || deferredRankingNotices.has(notice.id) || showingRankingNotice)return;
  if(modal.open){rankingNoticeTimer=setTimeout(showRankingNotice,500);return;}
  showingRankingNotice=true;
  try{
    await dialog(`<h2 id="modal-title" tabindex="-1">${t('rankingRemovedTitle')}</h2><p>${t('rankingRemovedIntro')}</p><div class="moderation-notice" lang="${notice[lang]?lang:notice.ja?'ja':'en'}">${e(notice[lang] || notice.ja || notice.en)}</div><p>${t('rankingRejoinHelp')}</p><p class="error" id="ranking-notice-error" role="alert" hidden></p><div class="modal-actions"><button class="btn ghost" data-notice-later>${t('noticeLater')}</button><button class="btn primary" data-notice-confirm>${t('noticeConfirm')}</button></div>`,finish=>{
      let busy=false;
      modal.oncancel=event=>{event.preventDefault();if(!busy){deferredRankingNotices.add(notice.id);finish(false);}};
      modal.onclick=async event=>{
        if(busy)return;
        if(event.target.closest('[data-notice-later]')){deferredRankingNotices.add(notice.id);finish(false);return;}
        if(!event.target.closest('[data-notice-confirm]'))return;
        busy=true;$$('button',modal).forEach(button=>button.disabled=true);
        try{await ranking.acknowledgeNotice(notice.id);finish(true);}
        catch(error){if(error.message==='rankingConflict')await ranking.sync(true).catch(()=>{});const current=ranking.preferences()?.notice;if(!current || current.id!==notice.id || current.acknowledged){finish(false);return;}const alert=$('#ranking-notice-error',modal);alert.textContent=message(error);alert.hidden=false;}
        finally{busy=false;$$('button',modal).forEach(button=>button.disabled=false);}
      };
    });
  }finally{showingRankingNotice=false;queueRankingNotice();}
}
function administratorBadge(person){return person.administratorRole?`<span class="account-type administrator-badge">${t(person.administratorRole==='super'?'adminRoleSuper':'adminRoleAdmin')}</span>`:'';}
function administratorAccessView(){
  if(state.adminRole!=='super')return '';
  return `<section class="administrator-access"><div class="actions"><button class="btn ghost small" data-action="admin-audit">${t('auditTitle')}</button><button class="btn ghost small" data-action="admin-deletions">${t('pendingDeletions')}</button></div><h2>${t('adminAccessHeading')}</h2>${(state.adminAccessList || []).map(person=>`<div class="administrator-access-row"><div><strong>${e(person.name || t('adminAnonymous'))}</strong><small>${e(person.id.slice(0,12))} · ${t(person.role==='super'?'adminRoleSuper':person.revoked?'adminRoleRevoked':person.approved===0?'adminApprovalPending':'adminRoleAdmin')}</small></div>${person.role==='admin' && person.approved===0 && !person.revoked?`<button class="btn primary small" data-action="admin-approve" data-id="${e(person.id)}">${t('adminApprove')}</button>`:''}${person.role==='admin'?`<button class="btn ${person.revoked?'ghost':'danger'} small" data-action="admin-permission" data-id="${e(person.id)}">${t(person.revoked?'adminRestore':'adminRevoke')}</button>`:''}</div>`).join('')}</section>`;
}
async function changeAdministratorPermission(button){
  if(state.adminRole!=='super')return;
  const person=state.adminAccessList?.find(row=>row.id===button.dataset.id);if(!person || person.role!=='admin')return;
  const revoke=!person.revoked,name=person.name || person.id.slice(0,12);
  if(!await confirmDialog(revoke?'adminRevoke':'adminRestore',t(revoke?'adminRevokeHelp':'adminRestoreHelp',{name}),revoke?'adminRevoke':'adminRestore',revoke))return;
  await api('/api/admin/administrators/'+person.id,{method:'POST',body:JSON.stringify({revoked:revoke,revision:person.revision})});
  await refreshAdministration();
}
async function elevateAdministrator(){
  await dialog(`<button class="icon-btn modal-close" data-dialog="cancel" aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1">${t('adminElevate')}</h2><form id="elevate-admin-form"><label>${t('adminSuperPassword')}<input name="password" type="password" autocomplete="current-password" minlength="12" maxlength="512" required></label><p class="error" id="elevate-error" hidden></p><button class="btn primary" type="submit">${t('adminUnlock')}</button></form>`,finish=>{
    modal.onsubmit=async event=>{event.preventDefault();event.stopPropagation();if(state.adminBusy)return;await submitAdmin(event.target);if(state.adminRole==='super'){finish(true);if(state.route==='admin')refreshAdministration();}else{const error=$('#elevate-error');if(!error)return;error.hidden=false;error.textContent=t(state.adminError || 'wrongPassword');}};
  });
}
let checkingAdministrator=false;
async function checkAdministratorAccess(){
  if(!state.authenticated || checkingAdministrator)return;checkingAdministrator=true;const identity=state.administratorId;
  try{
    const session=await api('/api/session');
    if(!state.authenticated || state.administratorId!==identity)return;
    if(!session.authenticated){state.authenticated=false;state.adminRole=null;state.administratorId=null;state.adminAccessList=null;state.adminData=null;state.adminStats=null;state.adminStatsId=null;restrictSetsToPublic();dismissDialog?.(false);render();toast(t('adminAccessEnded'));}
    else if(session.role && session.role!==state.adminRole){state.adminRole=session.role;state.adminAccessList=null;render();}
  }catch{}finally{checkingAdministrator=false;}
}
function managementDate(value){return new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));}
const managementClose=()=>`<header class="settings-modal-header"><h2 id="modal-title" tabindex="-1">${t('sessionsTitle')}</h2><button class="icon-btn modal-close" data-dialog="cancel" aria-label="${t('close')}">${icon('close')}</button></header>`;
async function learnerManagementRequest(path,options={}){
  const token=!account.user?ranking.preferences()?.token:null;
  const response=await fetch(path,{credentials:'same-origin',cache:'no-store',...options,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(account.user?{'X-Wordnest-Account':account.user.id}:{}),...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});
  const data=await response.json();if(!response.ok)throw Object.assign(new Error(data.error || 'serverError'),{deleteAfter:data.deleteAfter,status:response.status});return data;
}
function suspensionView(){return `<section class="suspension-view"><h1>${t('suspensionTitle')}</h1><p>${e(t('suspensionHelp',{date:managementDate(state.learnerSuspension.deleteAfter)}))}</p><p class="muted">${t('suspensionLocal')}</p><button class="btn ghost" data-action="check-management">${icon('refresh')}${t('refresh')}</button></section>`;}
let checkingLearner=false,showingLearnerMessage=false,learnerMessageTimer;
const deferredLearnerMessages=new Set();
async function checkLearnerManagement(){
  if(checkingLearner)return;
  if(!account.user && (!ranking.preferences()?.token || ranking.preferences()?.erased)){if(state.learnerSuspension){state.learnerSuspension=null;render();}return;}
  checkingLearner=true;const owner=account.user?.id || ranking.preferences()?.token;
  try{
    const status=await learnerManagementRequest('/api/learner/status');if(owner!==(account.user?.id || ranking.preferences()?.token))return;const changed=JSON.stringify(state.learnerSuspension)!==JSON.stringify(status.suspension || null);
    state.learnerSuspension=status.suspension || null;
    if(changed){if(state.learnerSuspension){stopQuizClock();state.quiz=null;state.cards=null;state.screen='home';dismissDialog?.(false);}render();}
    if(!showingLearnerMessage){const result=await learnerManagementRequest('/api/learner/notifications');const next=result.notifications?.find(note=>!deferredLearnerMessages.has(note.id));if(next && owner===(account.user?.id || ranking.preferences()?.token))queueLearnerMessage({...next,owner});}
  }catch(error){
    if(error.message==='learnerErased'){state.learnerSuspension=null;if(!account.user)account.eraseGuestProfile(ranking.preferences()?.token);else await account.initialize();render();}
    else if(error.status===401 && account.user)await account.initialize();
  }finally{checkingLearner=false;}
}
function queueLearnerMessage(note){
  if(note.owner!==(account.user?.id || ranking.preferences()?.token) || (!account.user && ranking.preferences()?.erased))return;
  if(showingLearnerMessage)return;
  if(modal.open){clearTimeout(learnerMessageTimer);learnerMessageTimer=setTimeout(()=>queueLearnerMessage(note),500);return;}
  showingLearnerMessage=true;
  dialog(`<button class="icon-btn modal-close" data-learner-note-later aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1">${t(note.kind==='admin-revoked'?'adminRevokedTitle':'notificationTitle')}</h2><p class="management-message" lang="${note[lang==='ja'?'messageJa':'messageEn']?lang:note.messageJa?'ja':'en'}">${e((lang==='ja'?note.messageJa:note.messageEn) || note.messageJa || note.messageEn)}</p><p class="error" id="learner-note-error" hidden></p><div class="modal-actions"><button class="btn ghost" data-learner-note-later>${t('noticeLater')}</button><button class="btn primary" data-learner-note-ack>${t('noticeConfirm')}</button></div>`,finish=>{
    let busy=false;
    const later=()=>{deferredLearnerMessages.add(note.id);finish(false);};
    modal.oncancel=event=>{event.preventDefault();if(!busy)later();};
    modal.onclick=async event=>{
      if(busy)return;if(event.target.closest('[data-learner-note-later]')){later();return;}
      if(!event.target.closest('[data-learner-note-ack]'))return;busy=true;
      try{await learnerManagementRequest('/api/learner/notifications/'+note.id+'/ack',{method:'POST',body:'{}'});deferredLearnerMessages.add(note.id);finish(true);}
      catch(error){const alert=$('#learner-note-error');alert.hidden=false;alert.textContent=message(error);}
      finally{busy=false;}
    };
  }).finally(()=>{showingLearnerMessage=false;checkLearnerManagement();});
}
async function approveAdministrator(button){
  const person=state.adminAccessList?.find(row=>row.id===button.dataset.id);if(state.adminRole!=='super' || !person)return;
  if(!await confirmDialog('adminApprove',t('adminApproveHelp',{name:person.name || person.id.slice(0,12)}),'adminApprove'))return;
  await api('/api/admin/administrators/'+person.id,{method:'POST',body:JSON.stringify({approved:true,revision:person.revision})});await refreshAdministration();
}
async function auditDialog(){
  if(state.adminRole!=='super')return;
  let data=await api('/api/admin/audit');if(modal.open)return;let entries=data.entries,next=data.nextBefore,busy=false;
  const rows=()=>entries.map(row=>`<li><small>${e(managementDate(row.createdAt))}</small><strong>${e(t('audit_'+row.action.replaceAll('.','_')))}</strong><span>${e(row.actorName || row.actorId?.slice(0,12) || t('auditSystem'))}${row.targetId?' → '+e(row.targetName || row.targetId.slice(0,12)):''}</span></li>`).join('');
  await dialog(`${managementClose().replace(t('sessionsTitle'),t('auditTitle'))}<ol class="management-list" id="audit-list">${rows() || `<li>${t('managementEmpty')}</li>`}</ol><p class="error" id="audit-error" hidden></p><button class="btn ghost" data-audit-more ${next?'':'hidden'}>${t('adminMore')}</button>`,finish=>{
    modal.onclick=async event=>{
      if(event.target.closest('[data-dialog]')){finish(false);return;}if(!event.target.closest('[data-audit-more]') || busy)return;busy=true;const more=$('[data-audit-more]');more.disabled=true;
      try{const list=$('#audit-list');data=await api('/api/admin/audit?before='+next);if(!modal.open || !list?.isConnected)return;entries.push(...data.entries);next=data.nextBefore;$('#audit-list').innerHTML=rows();more.hidden=!next;}
      catch(error){const alert=$('#audit-error');if(alert){alert.hidden=false;alert.textContent=message(error);}}
      finally{busy=false;if(more.isConnected)more.disabled=false;}
    };
  });
}
async function pendingDeletionsDialog(){
  if(state.adminRole!=='super')return;
  for(;;){
    const data=await api('/api/admin/deletions');if(modal.open)return;
    const selected=await dialog(`${managementClose().replace(t('sessionsTitle'),t('pendingDeletions'))}<p>${t('deletionQueueHelp')}</p><div class="management-list">${data.deletions.map(person=>`<article><strong>${e(person.name)}</strong><small>${e(managementDate(person.deleteAfter))}</small><button class="btn ghost small" data-cancel-deletion="${e(person.id)}">${t('cancelDeletion')}</button></article>`).join('') || `<p>${t('managementEmpty')}</p>`}</div>`,finish=>{modal.onclick=event=>{if(event.target.closest('[data-dialog]'))finish(false);const button=event.target.closest('[data-cancel-deletion]');if(button)finish(data.deletions.find(person=>person.id===button.dataset.cancelDeletion));};});
    if(!selected)return;
    if(await confirmDialog('cancelDeletion',t('cancelDeletionHelp',{name:selected.name}),'cancelDeletion')){await api('/api/admin/deletions/'+selected.id+'/cancel',{method:'POST',body:JSON.stringify({nonce:selected.nonce})});toast(t('deletionCancelled'));await refreshAdministration();}
  }
}
async function sessionsDialog(owner){
  const admin=!!owner,path=admin?'/api/admin/rankings/'+owner+'/sessions':'/api/account/sessions',request=admin?api:learnerManagementRequest;
  for(;;){
    const data=await request(path);if(modal.open)return;
    const action=await dialog(`${managementClose()}<p>${t(admin?'adminSessionsHelp':'ownSessionsHelp')}</p><div class="management-list">${data.sessions.map(session=>`<article><strong>${e(session.label || t('sessionUnknown'))}${session.current?' · '+t('sessionCurrent'):''}</strong><small>${e(t('sessionLastSeen',{date:managementDate(session.lastSeen)}))}</small><small>${t(session.kind==='administrator'?'adminRoleAdmin':'account')}</small>${!admin && !session.current?`<button class="btn ghost small" data-revoke-session="${e(session.id)}">${t('sessionLogout')}</button>`:''}</article>`).join('') || `<p>${t('managementEmpty')}</p>`}</div><button class="btn danger" data-revoke-sessions ${data.sessions.some(session=>admin || !session.current)?'':'disabled'}>${t(admin?'sessionLogoutAll':'sessionLogoutOthers')}</button>`,finish=>{
      modal.onclick=event=>{if(event.target.closest('[data-dialog]'))finish(false);if(event.target.closest('[data-revoke-sessions]'))finish({all:true});const single=event.target.closest('[data-revoke-session]');if(single)finish({id:single.dataset.revokeSession});};
    });
    if(!action)return;
    if(!await confirmDialog('sessionLogout',t('sessionLogoutHelp'),'sessionLogout',true))continue;
    if(admin)await request(path,{method:'DELETE'});
    else await request(action.id?path+'/'+action.id:path+'/others',{method:action.id?'DELETE':'POST',body:action.id?undefined:'{}'});
    toast(t('sessionsEnded'));
  }
}
async function notifyLearnerDialog(button){
  const path='/api/admin/rankings/'+button.dataset.id+'/notifications';let receipts=await api(path);if(modal.open)return;
  const receiptRows=()=>receipts.notifications.map(note=>`<li><small>${e(managementDate(note.createdAt))} · ${t(note.acknowledgedAt?'notificationRead':'notificationUnread')}</small><p>${e(note.messageJa || note.messageEn)}</p></li>`).join('');
  await dialog(`${managementClose().replace(t('sessionsTitle'),t('sendNotification'))}<form id="notification-form" class="management-form"><label>${t('moderationMessageJa')}<textarea name="messageJa" maxlength="1000" lang="ja"></textarea></label><label>${t('moderationMessageEn')}<textarea name="messageEn" maxlength="1000" lang="en"></textarea></label><p>${t('notificationHelp')}</p><p id="notification-result" role="status"></p><button class="btn primary" type="submit">${t('sendNotification')}</button></form><h3 class="management-subheading">${t('notificationHistory')}</h3><ol class="management-list" id="notification-receipts">${receiptRows()}</ol>`,finish=>{
    let busy=false;modal.onclick=event=>{if(event.target.closest('[data-dialog]'))finish(false);};
    modal.onsubmit=async event=>{
      if(event.target.id!=='notification-form')return;event.preventDefault();if(busy)return;busy=true;const form=event.target,submit=$('[type="submit"]',form);submit.disabled=true;
      try{const data=new FormData(form);await api(path,{method:'POST',body:JSON.stringify({messageJa:data.get('messageJa'),messageEn:data.get('messageEn')})});receipts=await api(path);if(form.isConnected){$('#notification-result').textContent=t('notificationSent');$('#notification-receipts').innerHTML=receiptRows();}}
      catch(error){if(form.isConnected)$('#notification-result').textContent=message(error);}
      finally{busy=false;if(submit.isConnected)submit.disabled=false;}
    };
  });
}

function administrationView(){
  if(!state.authenticated)return '';
  if(state.adminStatsId)return administratorStatsView();
  const data=state.adminData,participants=state.adminData?.participants || [],busy=state.adminBusyList || (!state.adminData && !state.adminListError);
  const date=value=>value?new Intl.DateTimeFormat(lang==='ja'?'ja-JP':'en-US',{dateStyle:'short',timeStyle:'short'}).format(new Date(value)):'—';
  return `<section class="administration-view"><h1>${t('admin')}</h1><p class="ranking-note">${t('adminHelp')}</p>${administratorAccessView()}<div class="admin-controls"><label for="admin-search">${t('adminSearch')}<input id="admin-search" type="search" maxlength="100" value="${e(state.adminSearch)}"></label><label for="admin-status">${t('adminStatus')}<select id="admin-status">${['all','listed','private','removed'].map(status=>`<option value="${status}" ${state.adminStatus===status?'selected':''}>${t({all:'adminAll',listed:'adminListed',private:'adminPrivate',removed:'adminRemoved'}[status])}</option>`).join('')}</select></label><label for="admin-kind">${t('adminAccountType')}<select id="admin-kind">${['all','accounts','guests'].map(kind=>`<option value="${kind}" ${state.adminKind===kind?'selected':''}>${t({all:'adminAll',accounts:'adminRegistered',guests:'adminGuest'}[kind])}</option>`).join('')}</select></label><button class="btn ghost small" data-action="admin-refresh" ${busy?'disabled':''}>${icon('refresh')}${t('refreshRankings')}</button></div>${state.adminListError?`<p class="error" role="alert">${e(t(state.adminListError))}</p>`:''}${busy?`<p class="ranking-note" role="status">${t('loadingLearners')}</p>`:''}<div class="admin-participants">${participants.map(person=>`<article class="admin-participant"><div class="admin-person-head"><div><h2>${e(person.name)}</h2><p class="admin-account-meta">${administratorBadge(person)}${person.deleteAfter?`<span class="account-type">${t('deletionPending')}</span>`:''}<span class="account-type">${t(person.loginId?'adminRegistered':'adminGuest')}</span>${person.loginId?`<span>${t('accountLoginId')}: <strong>${e(person.loginId)}</strong></span>`:''}</p><small>${e(t('adminUpdated',{date:date(person.updatedAt)}))}</small><small class="admin-person-id">${e(person.id.slice(0,12))}</small></div><div class="admin-person-actions"><button class="btn ghost small" data-action="admin-stats" data-id="${e(person.id)}">${icon('stats')}${t('adminViewStats')}</button>${person.removed?`<span class="pill">${t(person.acknowledged?'noticeRead':'noticeUnread')}</span>`:person.enabled?`<button class="btn danger small" data-action="admin-remove" data-id="${e(person.id)}">${icon('trash')}${t('adminRemove')}</button>`: `<span class="pill">${t('adminPrivate')}</span>`}${person.loginId?`<button class="btn ghost small admin-account-button" data-action="admin-account" data-id="${e(person.id)}">${icon('user')}${t('adminAccountManage')}</button>`:''}<button class="btn ghost small" data-action="admin-notify" data-id="${e(person.id)}">${t('sendNotification')}</button><button class="btn ghost small" data-action="admin-sessions" data-id="${e(person.id)}">${t('sessionsTitle')}</button><button class="btn danger small admin-erase-button" data-action="admin-erase" data-id="${e(person.id)}">${icon('trash')}${t('adminEraseLearner')}</button></div></div>${person.removed?`<dl class="admin-messages">${person.messageJa?`<dt>${t('moderationMessageJa')}</dt><dd lang="ja">${e(person.messageJa)}</dd>`:''}${person.messageEn?`<dt>${t('moderationMessageEn')}</dt><dd lang="en">${e(person.messageEn)}</dd>`:''}</dl>`:''}</article>`).join('') || (!busy?`<div class="empty"><p>${t('adminEmpty')}</p></div>`:'')}</div>${data && participants.length<data.total?`<button class="btn ghost" data-action="admin-more" ${busy?'disabled':''}>${t('adminMore')}</button>`:''}</section>`;
}
function studyMetricCards(data){
  return `<div class="stats-grid">${Object.entries(rankingMetrics).map(([metric,key])=>`<article class="stat-card"><h2>${icon(studyMetricIcons[metric])}${t(key)}</h2><p data-stat="${key}">${e(formatStudyMetric(metric,data[metric]))}</p>${key==='averageTime'?`<small>${t(data.activeDays===1?'averageOneDay':'averageDays',{n:new Intl.NumberFormat(lang).format(data.activeDays)})}</small>`:''}</article>`).join('')}</div>`;
}
function administratorStatsView(){
  const data=state.adminStats,person=data?.participant;
  const date=person?new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short',timeZone:person.timezone}).format(new Date(person.updatedAt)):'';
  return `<section class="administration-view admin-stats-view stats-view"><div class="actions"><button class="btn ghost small" data-action="admin-stats-back">${icon('back')}${t('adminBack')}</button><button class="btn ghost small" data-action="admin-stats-refresh" ${state.adminStatsBusy?'disabled':''}>${icon('refresh')}${t('refreshRankings')}</button></div><h1>${t('stats')}</h1>${person?`<h2 class="admin-stats-name">${e(person.name)}</h2><p class="admin-account-meta">${administratorBadge(person)}${person.deleteAfter?`<span class="account-type">${t('deletionPending')}</span>`:''}<span class="account-type">${t(person.loginId?'adminRegistered':'adminGuest')}</span>${person.loginId?`<span>${t('accountLoginId')}: <strong>${e(person.loginId)}</strong></span><button class="btn ghost small" data-action="admin-account" data-id="${e(person.id)}">${t('adminAccountManage')}</button>`:''}<button class="btn danger small" data-action="admin-erase" data-id="${e(person.id)}">${t('adminEraseLearner')}</button></p><p class="ranking-note">${e(t('adminUpdated',{date}))}<br>${e(t('adminStatsTimezone',{timezone:person.timezone}))}</p>`:''}<p class="ranking-note">${t('adminStatsScope')}</p>${state.adminStatsBusy?`<p role="status">${t('loadingStats')}</p>`:''}${state.adminStatsError?`<p class="error" role="alert">${e(t(state.adminStatsError))}</p>`:''}${data?studyMetricCards(data.summary)+studyCharts(data.days,data.today,'admin'):''}</section>`;
}
let administratorStatsRequest=0;
async function refreshAdministratorStats(){
  if(!state.authenticated || !state.adminStatsId)return;
  const id=state.adminStatsId,request=++administratorStatsRequest;
  state.adminStats=null;state.adminStatsBusy=true;state.adminStatsError='';render();
  try{
    const data=await api('/api/admin/rankings/'+id+'/stats');
    if(state.authenticated && state.adminStatsId===id && request===administratorStatsRequest)state.adminStats=data;
  }catch(error){if(request===administratorStatsRequest)state.adminStatsError=messages.en[error.message]?error.message:'networkError';}
  finally{if(request===administratorStatsRequest){state.adminStatsBusy=false;if(state.route==='admin')render();}}
}
let administrationRequest=0;
async function refreshAdministration(append=false){
  if(!state.authenticated)return;
  const request=++administrationRequest,previous=append?state.adminData?.participants || []:[];
  state.adminBusyList=true;state.adminListError='';if(!append)state.adminData=null;if(state.route==='admin')render();
  try{
    const query=new URLSearchParams({status:state.adminStatus,kind:state.adminKind,q:state.adminSearch,offset:String(previous.length)});const [data,access]=await Promise.all([api('/api/admin/rankings?'+query),state.adminRole==='super'?api('/api/admin/administrators'):null]);if(request===administrationRequest && state.authenticated)state.adminAccessList=access?.administrators || null;
    if(request===administrationRequest && state.authenticated)state.adminData={...data,participants:[...previous,...data.participants]};
  }catch(error){if(request===administrationRequest)state.adminListError=messages.en[error.message]?error.message:'networkError';}
  finally{if(request===administrationRequest){state.adminBusyList=false;if(state.route==='admin')render();}}
}
async function eraseLearner(button){
  if(!state.authenticated || state.route!=='admin')return;
  const person=state.adminData?.participants.find(person=>person.id===button.dataset.id) || (state.adminStats?.participant.id===button.dataset.id?state.adminStats.participant:null);if(!person)return;
  const confirmation=person.loginId || person.id.slice(0,12);
  const erased=await dialog(`<button type="button" class="icon-btn modal-close" data-learner-close aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1">${t('adminEraseLearner')}</h2><p class="admin-account-name">${e(person.name)}</p><p>${t('adminEraseLearnerHelp')}</p><p>${e(t('learnerConfirmHint',{value:confirmation}))}</p><form id="erase-learner-form" class="account-form"><label for="erase-learner-confirm">${t(person.loginId?'adminConfirmLoginId':'learnerConfirmationCode')}<input id="erase-learner-confirm" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="32" required></label><p class="error" id="erase-learner-error" role="alert" hidden></p><div class="modal-actions"><button type="button" class="btn ghost" data-learner-close>${t('cancel')}</button><button type="submit" class="btn danger">${t('adminEraseLearner')}</button></div></form>`,finish=>{
    let busy=false;
    modal.oncancel=event=>{event.preventDefault();if(!busy)finish(false);};
    modal.onclick=event=>{if(!busy && event.target.closest('[data-learner-close]'))finish(false);};
    modal.onsubmit=async event=>{
      if(event.target.id!=='erase-learner-form')return;event.preventDefault();if(busy)return;
      const input=$('#erase-learner-confirm',modal),error=$('#erase-learner-error',modal);error.hidden=true;
      if(input.value!==confirmation){error.textContent=t('learnerConfirmIdentity');error.hidden=false;return;}
      busy=true;const controls=$$('button,input',modal);controls.forEach(control=>control.disabled=true);
      try{const result=await api('/api/admin/rankings/'+person.id,{method:'DELETE',body:JSON.stringify({name:person.name,loginId:person.loginId || null,confirmation:input.value})});finish(result);}
      catch(err){error.textContent=message(err);error.hidden=false;}
      finally{busy=false;controls.filter(control=>control.isConnected).forEach(control=>control.disabled=false);}
    };
  });
  if(!erased)return;
  toast(t('deletionScheduled'));await refreshAdministration();checkLearnerManagement();
}
async function manageAdministratorAccount(button){
  if(!state.authenticated || state.route!=='admin')return;
  const person=state.adminData?.participants.find(person=>person.id===button.dataset.id) || (state.adminStats?.participant.id===button.dataset.id?state.adminStats.participant:null);
  if(!person?.loginId)return;
  let mode='manage';
  for(;;){
    const removing=mode==='delete',editing=mode==='password',date=person.accountCreatedAt?new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short'}).format(new Date(person.accountCreatedAt)):'';
    const close=`<button type="button" class="icon-btn modal-close" data-admin-account-close aria-label="${t('close')}">${icon('close')}</button>`;
    const identity=`<p class="account-id"><span>${t('accountLoginId')}</span><strong>${e(person.loginId)}</strong></p><p class="admin-account-name">${t('profileName')}: ${e(person.name)}</p>`;
    const content=`${close}<h2 id="modal-title" tabindex="-1">${t(removing?'adminDeleteAccount':editing?'accountResetPassword':'adminAccountManage')}</h2>${identity}${editing?`<p>${t('adminResetPasswordHelp')}</p><form id="admin-account-form" class="account-form"><label for="admin-new-password">${t('accountNewPassword')}<input id="admin-new-password" type="password" autocomplete="new-password" minlength="15" maxlength="128" required></label><small>${t('accountPasswordRule')}</small><label for="admin-confirm-password">${t('accountConfirmPassword')}<input id="admin-confirm-password" type="password" autocomplete="new-password" minlength="15" maxlength="128" required></label>`:removing?`<p>${t('adminDeleteAccountHelp')}</p><form id="admin-account-form" class="account-form"><label for="admin-confirm-login-id">${t('adminConfirmLoginId')}<input id="admin-confirm-login-id" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="32" required></label>`:`${date?`<p class="ranking-note">${e(t('adminAccountCreated',{date}))}</p>`:''}<div class="account-actions"><button class="btn ghost" data-admin-account-mode="password">${icon('lock')}${t('accountResetPassword')}</button><button class="btn danger" data-admin-account-mode="delete">${icon('trash')}${t('adminDeleteAccount')}</button></div>`}${editing || removing?`<p class="error" id="admin-account-error" role="alert" hidden></p><div class="modal-actions"><button type="button" class="btn ghost" data-admin-account-mode="manage">${t('back')}</button><button type="submit" class="btn ${removing?'danger':'primary'}">${t(removing?'adminDeleteAccountConfirm':'accountResetPassword')}</button></div></form>`:''}`;
    const result=await dialog(content,finish=>{
      let busy=false;
      modal.oncancel=event=>{event.preventDefault();if(!busy)finish(false);};
      modal.onclick=event=>{
        if(busy)return;
        if(event.target.closest('[data-admin-account-close]')){finish(false);return;}
        const navigation=event.target.closest('[data-admin-account-mode]');if(navigation)finish({mode:navigation.dataset.adminAccountMode});
      };
      modal.onsubmit=async event=>{
        if(event.target.id!=='admin-account-form')return;event.preventDefault();if(busy)return;
        const error=$('#admin-account-error',modal),password=$('#admin-new-password',modal)?.value;
        error.hidden=true;
        if(removing && $('#admin-confirm-login-id',modal).value!==person.loginId){error.textContent=t('accountConfirmId');error.hidden=false;return;}
        if(editing && password!==$('#admin-confirm-password',modal).value){error.textContent=t('accountPasswordMismatch');error.hidden=false;return;}
        if(editing && ([...password].length<15 || [...password].length>128)){error.textContent=t('accountInvalidPassword');error.hidden=false;return;}
        busy=true;const controls=$$('button,input',modal);controls.forEach(control=>control.disabled=true);
        try{
          await api('/api/admin/accounts/'+person.id+(editing?'/password':''),{method:editing?'POST':'DELETE',body:JSON.stringify({loginId:person.loginId,...(editing?{password}:{})})});
          event.target.reset();finish({done:mode});
        }catch(err){error.textContent=message(err);error.hidden=false;}
        finally{busy=false;controls.filter(control=>control.isConnected).forEach(control=>control.disabled=false);}
      };
    });
    if(!result)return;
    if(result.done){
      if(account.user?.id===person.id){
        if(removing)account.convertDeletedAccount(person.id);
        else{account.expired=true;account.error='accountSessionExpired';accountSynced();}
      }
      toast(t(removing?'adminAccountDeleted':'adminPasswordResetDone'));
      if(removing && state.adminStatsId===person.id){administratorStatsRequest++;state.adminStatsId=null;state.adminStats=null;state.adminStatsBusy=false;}
      await refreshAdministration();if(removing)ranking.sync(true).catch(()=>{});return;
    }
    mode=result.mode;
  }
}
async function removeRankingParticipant(button){
  if(!state.authenticated || state.route!=='admin')return;
  const person=state.adminData?.participants.find(person=>person.id===button.dataset.id);if(!person)return;
  const removed=await dialog(`<button class="icon-btn modal-close" data-moderation-close aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1">${e(t('adminRemoveTitle',{name:person.name}))}</h2><p>${t('adminRemoveHelp')}</p><form id="moderation-form" class="moderation-form"><label for="moderation-ja">${t('moderationMessageJa')}<textarea id="moderation-ja" maxlength="1000" lang="ja" placeholder="${e(t('moderationExampleJa'))}"></textarea></label><label for="moderation-en">${t('moderationMessageEn')}<textarea id="moderation-en" maxlength="1000" lang="en" placeholder="${e(t('moderationExampleEn'))}"></textarea></label><small>${t('moderationMessageHelp')}</small><p class="error" id="moderation-error" role="alert" hidden></p><div class="modal-actions"><button class="btn ghost" type="button" data-moderation-close>${t('cancel')}</button><button class="btn danger" type="submit">${t('adminRemoveConfirm')}</button></div></form>`,finish=>{
    let busy=false;
    modal.oncancel=event=>{event.preventDefault();if(!busy)finish(false);};
    modal.onclick=event=>{if(event.target.closest('[data-moderation-close]') && !busy)finish(false);};
    modal.onsubmit=async event=>{
      if(event.target.id!=='moderation-form')return;event.preventDefault();if(busy)return;
      const messageJa=$('#moderation-ja').value.trim(),messageEn=$('#moderation-en').value.trim(),alert=$('#moderation-error');
      if((!messageJa && !messageEn) || [...messageJa].length>500 || [...messageEn].length>500){alert.textContent=t('invalidRankingMessage');alert.hidden=false;return;}
      busy=true;$$('button,textarea',modal).forEach(element=>element.disabled=true);alert.hidden=true;
      try{await api('/api/admin/rankings/'+person.id+'/remove',{method:'POST',body:JSON.stringify({revision:person.revision,name:person.name,messageJa,messageEn})});finish(true);}
      catch(error){alert.textContent=message(error);alert.hidden=false;}
      finally{busy=false;$$('button,textarea',modal).forEach(element=>element.disabled=false);}
    };
  });
  if(removed){toast(t('adminRemovalSaved'));await refreshAdministration();ranking.sync(true).catch(()=>{});}
}
let rankingOnboardingStarted=false;
function maybeRankingOnboarding(){
  if(rankingOnboardingStarted || account.user || ranking.preferences())return;
  if(modal.open){setTimeout(maybeRankingOnboarding,500);return;}
  rankingOnboardingStarted=true;rankingNameDialog(true);
}
async function rankingNameDialog(initial=false,privateOnly=false){
  let prefs=ranking.preferences();
  if(!privateOnly && prefs?.notice && !prefs.notice.acknowledged){deferredRankingNotices.delete(prefs.notice.id);await showRankingNotice();prefs=ranking.preferences();if(prefs?.notice && !prefs.notice.acknowledged)return;}
  await dialog(`<button class="icon-btn modal-close" data-ranking-name-close aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1">${t(privateOnly?'profileChangeName':prefs?.choice==='joined'?'rankingChangeName':'rankingJoinTitle')}</h2><p>${t(privateOnly?'privateNameHelp':'rankingNameHelp')}</p><p>${t('learningSyncHelp')}</p>${prefs?.notice && !privateOnly?`<p>${t('rankingRejoinHelp')}</p>`:''}<form id="ranking-name-form" class="ranking-name-form"><label for="ranking-name">${t('profileName')}<input id="ranking-name" name="name" value="${e(prefs?.name || '')}" autocomplete="nickname" maxlength="40" required></label><small>${t('rankingNameLimit')}</small><p class="error" id="ranking-name-error" role="alert" hidden></p><div class="modal-actions"><button class="btn ghost" type="button" data-ranking-name-close>${t(initial?'rankingDecline':'cancel')}</button><button class="btn primary" type="submit">${t(privateOnly?'save':'rankingSaveName')}</button></div></form>`,finish=>{
    let busy=false;
    const close=async()=>{
      if(busy)return;if(!initial){finish(false);return;}
      busy=true;const alert=$('#ranking-name-error');alert.hidden=true;$$('button',modal).forEach(button=>button.disabled=true);
      try{await ranking.decline($('#ranking-name').value);finish('declined');}
      catch(error){if(error.message==='invalidRankingName'){alert.textContent=message(error);alert.hidden=false;}else{finish('declined');toast(message(error));}}
      finally{busy=false;$$('button',modal).forEach(button=>button.disabled=false);}
    };
    modal.oncancel=event=>{event.preventDefault();close();};
    modal.onclick=event=>{if(event.target.closest('[data-ranking-name-close]'))close();};
    modal.onsubmit=async event=>{
      if(event.target.id!=='ranking-name-form')return;event.preventDefault();if(busy)return;
      busy=true;const input=$('#ranking-name'),error=$('#ranking-name-error'),submit=$('[type="submit"]',modal);submit.disabled=true;error.hidden=true;
      try{await (privateOnly?ranking.rename(input.value):ranking.join(input.value));finish(ranking.preferences()?.notice?'removed':'joined');}
      catch(err){error.textContent=message(err);error.hidden=false;}
      finally{busy=false;if(submit.isConnected)submit.disabled=false;}
    };
  });
  if(state.route==='rankings')await refreshRankings();
}
function rankingSettingsSignature(){const prefs=ranking.preferences();return JSON.stringify([prefs?.choice,prefs?.name,prefs?.pending,ranking.error,lang]);}
function rankingSettingsContent(){
  const prefs=ranking.preferences(),joined=prefs?.choice==='joined';
  return `<h3 id="ranking-settings-title">${t('rankingParticipation')}</h3><p>${t(prefs?.pending?'rankingPending':prefs?.notice?'rankingRejoinHelp':joined?'rankingEnabledHelp':'rankingDisabledHelp')}</p><p>${t('learningSyncHelp')}</p>${prefs?.name?`<small>${e(t('profileAs',{name:prefs.name}))}</small>`:''}<button class="btn ghost" data-ranking-private-name>${t('profileChangeName')}</button><button class="btn ghost" data-ranking-settings aria-pressed="${joined}">${t(joined?'rankingDisable':'rankingEnable')}</button>`;
}
function refreshRankingSettings(){const section=$('#ranking-settings');if(section && section.dataset.state!==rankingSettingsSignature()){section.innerHTML=rankingSettingsContent();section.dataset.state=rankingSettingsSignature();}}
let statsRenderedDay;
function statsView() {
  statsRenderedDay=localDay(Date.now());
  const data=learning.snapshot();
  return `<section class="stats-view"><h1>${t('stats')}</h1><p class="stats-note">${t(account.user?'accountStatsHelp':'statsLocal')}</p>${!learning.persistent?`<p class="error" role="status">${t('statsStorageError')}</p>`:''}${studyMetricCards(data)}${studyCharts(data.days,statsRenderedDay,'self')}<div class="stats-details"><p>${t('statsTimeRule')}</p><p>${t('statsCountRule')}</p><p>${t('statsStreakRule')}</p></div></section>`;
}
function studyCharts(days,today,scope){
  const recent=recentStudyDays(days,today),maximum=Math.max(...recent.map(day=>day.ms),1),dateFormat=new Intl.DateTimeFormat(lang==='ja'?'ja-JP':'en-US',{month:'numeric',day:'numeric',timeZone:'UTC'});
  return `<section class="stats-chart" aria-labelledby="recent-time"><h2 id="recent-time">${t('recentTime')}</h2><ol class="stats-bars">${recent.map(day=>{const label=dateFormat.format(new Date(day.date+'T12:00:00Z'));return `<li><span class="bar-value">${e(formatDuration(day.ms))}</span><span class="bar-track" aria-hidden="true"><span style="height:${day.ms?Math.max(2,day.ms/maximum*100):0}%"></span></span><time datetime="${day.date}">${e(label)}</time></li>`;}).join('')}</ol></section>${calendarView({days},scope,today)}`;
}
function calendarSource(scope){
  if(scope==='admin' && state.route==='admin' && state.authenticated && state.adminStats)return {days:state.adminStats.days,today:state.adminStats.today};
  if(scope==='self' && state.route==='stats')return {days:learning.snapshot().days,today:localDay(Date.now())};
  return null;
}
function calendarBounds(days,today){
  const current=today.slice(0,7),months=Object.keys(days).filter(date=>date<=today).map(date=>date.slice(0,7));
  return {today,current,first:months.length?months.sort()[0]:current};
}
function shiftCalendarMonth(month,offset){
  const [year,number]=month.split('-').map(Number);return localDay(new Date(year,number-1+offset,1).getTime()).slice(0,7);
}
function calendarView(data,scope,today){
  const {current,first}=calendarBounds(data.days,today),locale=lang==='ja'?'ja-JP':'en-US',view=state.calendars[scope];
  if(!view.month || view.month<first || view.month>current)view.month=current;
  const month=studyCalendar(view.month,data.days,Date.now(),today),dates=month.cells.filter(Boolean);
  if(!dates.some(day=>day.date===view.date && !day.future))view.date=view.month===current?today:dates.filter(day=>day.level>0).at(-1)?.date || dates[0].date;
  const selected=dates.find(day=>day.date===view.date),dateFrom=key=>{const [year,month,day]=key.split('-').map(Number);return new Date(Date.UTC(year,month-1,day,12));};
  const title=new Intl.DateTimeFormat(locale,{year:'numeric',month:'long',timeZone:'UTC'}).format(dateFrom(month.month+'-01')),fullDate=new Intl.DateTimeFormat(locale,{year:'numeric',month:'long',day:'numeric',weekday:'long',timeZone:'UTC'});
  const weekFormat=new Intl.DateTimeFormat(locale,{weekday:'short',timeZone:'UTC'}),weekdays=Array.from({length:7},(_,index)=>weekFormat.format(new Date(Date.UTC(2026,0,4+index,12))));
  const number=value=>new Intl.NumberFormat(locale).format(value);
  return `<section class="study-calendar" aria-labelledby="calendar-title"><div class="calendar-heading"><h2 id="calendar-title">${icon('calendar')}${t('studyCalendar')}</h2></div><p class="calendar-help">${t('calendarHelp')}</p><div class="calendar-layout"><div><div class="calendar-navigation"><button class="icon-btn" data-action="calendar-month" data-calendar-scope="${scope}" data-offset="-1" aria-label="${t('calendarPrevious')}" ${month.month<=first?'disabled':''}>${icon('back')}</button><h3 aria-live="polite">${e(title)}</h3><button class="icon-btn" data-action="calendar-month" data-calendar-scope="${scope}" data-offset="1" aria-label="${t('calendarNext')}" ${month.month>=current?'disabled':''}>${icon('arrow')}</button></div><div class="calendar-weekdays" aria-hidden="true">${weekdays.map(day=>`<span>${e(day)}</span>`).join('')}</div><div class="calendar-grid" role="group" aria-label="${e(title)}">${month.cells.map(day=>day?`<button class="calendar-day ${day.today?'is-today':''}" data-action="calendar-day" data-calendar-scope="${scope}" data-date="${day.date}" data-level="${day.level}" aria-pressed="${day.date===selected.date}" ${day.today?'aria-current="date"':''} ${day.future?'disabled':''} aria-label="${e(fullDate.format(dateFrom(day.date))+': '+t('calendarDaySummary',{time:formatDuration(day.ms),questions:number(day.answered),flips:number(day.flips)}))}"><time datetime="${day.date}">${day.number}</time>${day.level?'<span class="calendar-dot" aria-hidden="true"></span>':''}</button>`:'<span class="calendar-blank" aria-hidden="true"></span>').join('')}</div><div class="calendar-legend"><span>${t('calendarLess')}</span>${[0,1,2,3,4].map(level=>`<span class="calendar-key" data-level="${level}" aria-hidden="true"></span>`).join('')}<span>${t('calendarMore')}</span></div></div><section class="calendar-detail" aria-labelledby="calendar-selected-title" aria-live="polite"><h3 id="calendar-selected-title"><time datetime="${selected.date}">${e(fullDate.format(dateFrom(selected.date)))}</time></h3>${!selected.level?`<p class="calendar-empty">${t('calendarNoActivity')}</p>`:''}<dl>${[['totalTime',formatDuration(selected.ms)],['answeredQuestions',number(selected.answered)],['correctQuestions',number(selected.correct)],['accuracy',formatStudyMetric('accuracy',selected.accuracy)],['cardFlips',number(selected.flips)]].map(([label,value])=>`<div><dt>${t(label)}</dt><dd data-day-stat="${label}">${e(value)}</dd></div>`).join('')}</dl></section></div></section>`;
}
function guideView() {
  const section=(id,symbol,title,items)=>`<section class="guide-section" aria-labelledby="${id}"><h2 id="${id}">${icon(symbol)}${t(title)}</h2><ul>${items.map(key=>`<li>${e(t(key))}</li>`).join('')}</ul></section>`;
  return `<article class="guide-view"><h1>${t('guideTitle')}</h1>${section('guide-quiz','quiz','quiz',['guideQuizStart','guideQuizModes','guideQuizTimer','guideQuizSpeech','guideQuizResults'])}${section('guide-cards','cards','flashcards',['guideCardsStart','guideCardsControls','guideCardsSpeech','guideCardIpa','guideCardsResume'])}<section class="guide-section" aria-labelledby="guide-clears"><h2 id="guide-clears">${icon('trophy')}${t('guideClearTitle')}</h2><p>${t('guideClearRule')}</p><ul class="guide-legend">${['none','en-ja','ja-en','both'].map(status=>`<li class="study-${status}"><span class="guide-swatch">${icon('book')}</span><span>${e(t(status==='none'?'notCleared':status==='both'?'bothCleared':'directionCleared',{direction:status==='en-ja'?'EN → JP':'JP → EN'}))}</span></li>`).join('')}</ul><p>${t('guideClearStorage')}</p><p>${t('guideClearEdits')}</p></section>${section('guide-personal','star','personalTools',['guideWeak','guideChoiceOptions','guideWeakRecovery','guideFavorites','guideSearch','guidePersonalStorage'])}${section('guide-records','stats','stats',['guideStats','guideCalendar','statsTimeRule','statsCountRule','statsStreakRule'])}${section('guide-rankings','trophy','rankings',['guideRankings','rankingAccuracyRule','guideRankingPrivacy'])}${section('guide-account','user','account',['guideAccount','accountAdminRecoveryHelp'])}${section('guide-settings','settings','settings',['guideSettings','guideDeleteData','guideSounds'])}${state.authenticated?section('guide-edit','edit','edit',['guideEditAccess','guideEditManage','guideEditIpa','guideTransfers','guideEditShared'])+section('guide-admin','settings','admin',['guideAdministration']):''}</article>`;
}
function readStudyProgress() {
  try { const value=JSON.parse(storage.get('wordnest-progress','{}'));return value && typeof value==='object' && !Array.isArray(value)?value:{}; } catch { return {}; }
}
function recordQuizClear(quiz) {
  if(quiz.origin!=='set' || !quiz.allSelected || quiz.isRetry)return;
  const set=state.sets.find(set=>set.id===quiz.setId);
  if(!set || studyKey(set)!==quiz.setKey)return;
  const progress=readStudyProgress(),previous=progress[set.id];
  const previousClear=previous?.scope==='all-first-pass';
  progress[set.id]={key:quiz.setKey,scope:'all-first-pass','en-ja':previousClear && previous['en-ja']===true,'ja-en':previousClear && previous['ja-en']===true,[quiz.mode]:true};
  storage.set('wordnest-progress',JSON.stringify(progress));
}
function setCard(set,progress) {
  const status=studyStatus(set,progress),label=status==='none'?t('notCleared'):status==='both'?t('bothCleared'):t('directionCleared',{direction:status==='en-ja'?'EN → JP':'JP → EN'});
  return `<article class="set-card study-${status}" data-study-status="${status}" data-set-id="${e(set.id)}"><div class="card-head"><span class="set-symbol">${icon('book')}</span><span class="study-status">${status==='none'?'':icon(status==='both'?'trophy':'check')}${e(label)}</span></div><button class="card-open" data-action="open" data-id="${e(set.id)}"><h3>${e(set.title)}</h3>${set.published===false?`<span class="private-set-label">${t('setPrivate')}</span>`:''}<span class="visually-hidden">${t('openSet')}</span></button><div class="card-bottom"><span>${t('wordsCount',{n:set.words.length})}</span><button class="icon-btn" data-action="open" data-id="${e(set.id)}" aria-label="${t('openSet')}">${icon('arrow')}</button></div></article>`;
}
function libraryTabs() {
  return `<nav class="library-tabs" aria-label="${t('studyTools')}">${[['sets','setsTab'],['weak','weakWords'],['favorites','favorites'],['words','wordSearch']].map(([tab,label])=>`<button data-action="library-tab" data-tab="${tab}" aria-pressed="${state.libraryTab===tab}">${t(label)}</button>`).join('')}</nav>`;
}
function home() { return `${libraryTabs()}${state.libraryTab!=='sets' && !personal.persistent?`<p class="error" role="status">${t('personalStorageError')}</p>`:''}${state.libraryTab==='weak'?weakView():state.libraryTab==='favorites'?favoritesView():state.libraryTab==='words'?wordSearchView():setsView()}`; }
function globalWordBank() {return state.sets.flatMap(set=>set.words.map(word=>({...word,setId:set.id})));}
function globalMeanings() { return [...new Map(state.sets.flatMap(set=>set.words.map(word=>[normalize(word.meaning),word.meaning]))).values()]; }
function activeTitle() {return state.collection?t(state.collection.kind==='weak'?'weakWords':'favorites'):currentSet()?.title || '';}
function activePool(mode=state.mode) {return state.collection?state.collection.pools[mode] || []:sourceQuestions([currentSet()],mode);}
function activeMeanings() {return state.collection?globalMeanings():uniqueMeanings(currentSet());}
function activeCards(order='original',mode=state.mode) {
  if(state.collection)return collectionCards(state.collection.kind==='weak'?state.collection.pools[mode]:state.collection.words,mode,order);
  const set=currentSet();return createFlashcards(set,mode,order).map(card=>({...card,wordRefs:[catalogWord(set,card)]}));
}
function cardContext(){
  if(!state.collection)return JSON.stringify(['set',state.setId]);
  const ids=state.collection.kind==='weak'?[...weakSetIds()]:state.favoriteSet==='all'?['all']:[state.favoriteSet];
  return JSON.stringify([state.collection.kind,...ids.sort(),state.collection.kind==='weak'?state.collection.mode:'both']);
}
function savedCardDeck(){
  const context=cardContext(),saved=bookmarks.read(context);if(!saved || (state.collection?.kind==='weak' && saved.mode!==state.collection.mode))return null;
  return bookmarks.restore(context,activeCards('original',saved.mode));
}
function resumeCardsPanel(mode=null){
  const deck=savedCardDeck();
  if(!deck || (mode && deck.mode!==mode))return !bookmarks.persistent?`<p class="error" role="status">${t('cardsStorageError')}</p>`:'';
  return `<aside class="cards-resume"><div><h2>${t('resumeCards')}</h2><p>${t('cardOf',{n:deck.index+1,total:deck.items.length})} · ${deck.mode==='en-ja'?'EN → JP':'JP → EN'} · ${t(deck.order+'Order')}</p><small>${t('cardsResumeHint')}</small></div><button class="btn green" data-action="resume-cards">${t('resumeCards')}${icon('arrow')}</button>${!bookmarks.persistent?`<p class="error" role="status">${t('cardsStorageError')}</p>`:''}</aside>`;
}
function favoriteButton(word,showWord=false) {
  const on=personal.favorite(word.wordKey),label=t(on?'removeFavorite':'addFavorite',{word:word.english,set:word.setTitle});
  return `<button class="favorite-toggle" data-action="favorite" data-word-key="${e(word.wordKey)}" data-show-word="${showWord}" aria-pressed="${on}" aria-label="${e(label)}" title="${e(label)}">${icon('star')}${showWord?`<span>${e(word.english)}</span>`:''}</button>`;
}
function favoriteActions(words=[]) { const unique=[...new Map(words.map(word=>[word.wordKey,word])).values()];return `<div class="favorite-actions">${unique.map(word=>favoriteButton(word,unique.length>1)).join('')}</div>`; }
function sourceNames(item) {return [...new Set(item.sources?.map(source=>source.setTitle) || item.wordRefs?.map(word=>word.setTitle) || [])].join(' · ');}
function collectionButtons(kind,disabled=false,pool=[]) {
  const noChoices=kind==='weak' && state.weakMode==='en-ja' && !canMultipleChoice(pool,globalMeanings(),globalWordBank());
  return `<div class="collection-actions"><button class="btn primary" data-action="start-collection" data-kind="${kind}" data-activity="quiz" ${disabled || noChoices?'disabled':''}>${icon('quiz')}${t('quiz')}</button><button class="btn ghost" data-action="start-collection" data-kind="${kind}" data-activity="cards" ${disabled?'disabled':''}>${icon('cards')}${t('flashcards')}</button></div>${noChoices?`<p class="notice">${t('needFour')}</p>`:''}`;
}
function weakSetIds() {
  const ids=state.sets.map(set=>set.id);
  if(state.weakScope==='combined'){
    if(state.weakIds===null)state.weakIds=new Set(ids);
    return new Set([...state.weakIds].filter(id=>ids.includes(id)));
  }
  if(!ids.includes(state.weakSetId))state.weakSetId=state.sets.find(set=>sourceQuestions([set],state.weakMode).some(question=>personal.record(question.sources[0].key).weak))?.id || ids[0];
  return new Set(state.weakSetId?[state.weakSetId]:[]);
}
function weakPool() {return collectionQuestions(state.sets,state.weakMode,{kind:'weak',selectedIds:weakSetIds(),record:key=>personal.record(key)});}
function weakView() {
  const selected=weakSetIds(),pool=weakPool(),counts=new Map(state.sets.map(set=>[set.id,sourceQuestions([set],state.weakMode).filter(question=>personal.record(question.sources[0].key).weak).length]));
  return `<section class="personal-view"><h1>${t('weakWords')}</h1><p class="personal-help">${t('weakRuleShort')}</p><div class="personal-controls"><div class="segmented">${['single','combined'].map(scope=>`<button data-action="weak-scope" data-scope="${scope}" aria-pressed="${state.weakScope===scope}">${t(scope==='single'?'bySet':'combineSets')}</button>`).join('')}</div><div class="segmented">${['en-ja','ja-en'].map(mode=>`<button data-action="weak-mode" data-mode="${mode}" aria-pressed="${state.weakMode===mode}">${mode==='en-ja'?'EN → JP':'JP → EN'}</button>`).join('')}</div></div>${state.weakScope==='single'?`<label class="personal-filter">${t('wordSet')}<select id="weak-set">${state.sets.map(set=>`<option value="${e(set.id)}" ${selected.has(set.id)?'selected':''}>${e(set.title)} (${counts.get(set.id)})</option>`).join('')}</select></label>`:`<details id="weak-picker" class="collection-picker" ${state.weakPickerOpen?'open':''}><summary>${t('selectedSets',{n:selected.size})}</summary><button class="text-btn" data-action="weak-select-all">${t(selected.size===state.sets.length?'clearSelection':'selectAll')}</button><div class="collection-checks">${state.sets.map((set,index)=>`<label><input id="weak-set-${index}" type="checkbox" data-weak-set="${e(set.id)}" ${selected.has(set.id)?'checked':''}><span>${e(set.title)} <small>(${counts.get(set.id)})</small></span></label>`).join('')}</div></details>`}${collectionButtons('weak',!pool.length,pool)}<div class="personal-list-heading"><h2>${t('questionsCount',{n:pool.length})}</h2></div><div class="word-list">${pool.slice(0,state.listLimit).map(question=>{const records=question.sources.map(source=>personal.record(source.key)),mistakes=records.reduce((sum,record)=>sum+record.mistakes,0),successes=Math.min(...records.map(record=>record.successes));return `<article class="word-item"><div class="word-main"><strong>${e(state.weakMode==='ja-en'?question.accepted.join(' / '):question.english)}</strong><p>${e(question.meaning)}</p><small>${e(sourceNames(question))}</small><div class="word-progress"><span>${t('mistakeCount',{n:mistakes})}</span><span>${t('recoveryCount',{n:successes})}</span></div></div>${favoriteActions(question.wordRefs)}</article>`;}).join('')}</div>${!pool.length?`<div class="empty"><h2>${t('noWeakWords')}</h2></div>`:''}${moreWords(pool.length)}</section>`;
}
function favoriteWords() {
  if(state.favoriteSet!=='all' && !state.sets.some(set=>set.id===state.favoriteSet))state.favoriteSet='all';
  return state.sets.filter(set=>state.favoriteSet==='all' || set.id===state.favoriteSet).flatMap(set=>set.words.filter(word=>personal.favorite(wordIdentity(set.id,word))).map(word=>catalogWord(set,word)));
}
function moreWords(total) {return total>state.listLimit?`<div class="center-actions"><button class="btn ghost" data-action="more-words">${t('showMore')}</button></div>`:'';}
function wordRow(word) {
  return `<article class="word-item"><button class="word-main word-detail" data-action="word-detail" data-word-key="${e(word.wordKey)}"><strong>${e(word.english)}</strong><p>${e(word.meaning)}</p><small>${e(word.setTitle)}</small></button>${favoriteButton(word)}</article>`;
}
function favoritesView() {
  const words=favoriteWords();return `<section class="personal-view"><h1>${t('favorites')}</h1><label class="personal-filter">${t('wordSet')}<select id="favorite-set"><option value="all">${t('allSets')}</option>${state.sets.map(set=>`<option value="${e(set.id)}" ${state.favoriteSet===set.id?'selected':''}>${e(set.title)}</option>`).join('')}</select></label>${collectionButtons('favorites',!words.length)}<div class="personal-list-heading"><h2>${t('wordsCount',{n:words.length})}</h2></div><div class="word-list">${words.slice(0,state.listLimit).map(wordRow).join('')}</div>${!words.length?`<div class="empty"><h2>${t('noFavorites')}</h2><p>${t('favoritesHint')}</p></div>`:''}${moreWords(words.length)}</section>`;
}
function wordSearchView() {
  const query=normalize(state.wordSearch),matches=[];
  if(query)for(const set of state.sets)for(const word of set.words)if(normalize(word.english).includes(query) || normalize(word.meaning).includes(query))matches.push(catalogWord(set,word));
  return `<section class="personal-view"><h1>${t('wordSearch')}</h1><div class="search personal-search">${icon('search')}<input id="word-search" type="search" value="${e(state.wordSearch)}" placeholder="${t('searchWords')}" aria-label="${t('searchWords')}"></div>${query?`<div class="personal-list-heading"><h2>${t('wordsCount',{n:matches.length})}</h2></div><div class="word-list">${matches.slice(0,state.listLimit).map(wordRow).join('')}</div>${!matches.length?`<div class="empty"><h2>${t('noMatchingWords')}</h2></div>`:''}${moreWords(matches.length)}`:`<p class="notice">${t('searchWordsHint')}</p>`}</section>`;
}
function buildCollection(kind) {
  if(kind==='weak'){
    const pool=weakPool();return {kind,title:t('weakWords'),pools:{[state.weakMode]:pool},words:[],mode:state.weakMode};
  }
  const words=favoriteWords(),keys=new Set(words.map(word=>word.wordKey)),selectedIds=new Set(words.map(word=>word.setId));
  return {kind,title:t('favorites'),words,pools:Object.fromEntries(['en-ja','ja-en'].map(mode=>[mode,collectionQuestions(state.sets,mode,{kind:'favorites',selectedIds,favorite:key=>keys.has(key)})]))};
}
function prepareCount() {const max=activePool().length;state.count=Math.min(5,max);state.countChoice=max<5?'all':5;state.custom=false;state.error='';}
async function wordDetail(button) {
  const word=findCatalogWord(state.sets,button.dataset.wordKey);if(!word)return;
  await dialog(`<button class="icon-btn modal-close" data-dialog="cancel" aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1">${e(word.english)}</h2><p class="word-detail-meaning">${e(word.meaning)}</p><p class="muted">${e(word.setTitle)}</p>${word.explanation?`<div class="word-detail-explanation"><small>${t('explanation')}</small><p>${e(word.explanation)}</p></div>`:''}<div class="modal-actions">${favoriteButton(word,true)}<button class="btn primary" data-dialog="cancel">${t('close')}</button></div>`);
}

function setsView() {
  const visible=state.sets.filter(s=>normalize(s.title).includes(normalize(state.search))),progress=readStudyProgress();
  return `<section class="library-view"><div class="section-bar"><div class="section-heading"><h1>${t('library')}</h1><span class="count">${t('setsCount',{n:state.sets.length})}</span></div><button class="icon-btn" data-action="reload" aria-label="${t('refresh')}">${icon('refresh')}</button></div><div class="toolbar"><div class="search">${icon('search')}<input id="search" type="search" placeholder="${t('search')}" aria-label="${t('search')}" value="${e(state.search)}"></div></div><div class="grid">${visible.map(set=>setCard(set,progress)).join('')}</div>${!visible.length?`<div class="empty"><h2>${t(state.sets.length?'noResults':'empty')}</h2>${!state.sets.length?`<p>${t('emptyHelp')}</p>`:''}</div>`:''}</section>`;
}
const currentSet=()=>state.sets.find(s=>s.id===state.setId);
function flowTitle(title) { return `<div class="flow-title"><p class="set-context">${e(activeTitle())}</p><h1>${t(title)}</h1></div>`; }
function activities() {
  return `<section class="flow"><button class="back" data-action="back-home">${icon('back')}${t('chooseSet')}</button>${flowTitle('chooseActivity')}<div class="mode-grid"><button class="mode-card" data-action="activity" data-activity="cards"><span class="activity-icon">${icon('cards')}</span><h3>${t('flashcards')}</h3><p>${t('flashcardsHelp')}</p></button><button class="mode-card" data-action="activity" data-activity="quiz"><span class="activity-icon">${icon('quiz')}</span><h3>${t('quiz')}</h3><p>${t('quizHelp')}</p></button></div></section>`;
}
function modes() {
  const set=currentSet(); if(!set && !state.collection) {state.screen='home';return home();}
  const cards=state.activity==='cards',enough=cards || canMultipleChoice(activePool('en-ja'),activeMeanings(),state.collection?globalWordBank():[]);
  return `<section class="flow"><button class="back" data-action="back-activity">${icon('back')}${t('back')}</button>${flowTitle('chooseDirection')}${cards?resumeCardsPanel():''}<div class="mode-grid"><button class="mode-card" data-action="mode" data-mode="en-ja" ${!enough?'disabled':''}><span class="direction">EN<span class="arrow">${icon('arrow')}</span>JP</span><h3>${t(cards?'englishFront':'choice')}</h3><p>${t(cards?'englishFrontHelp':'choiceHelp')}</p></button><button class="mode-card" data-action="mode" data-mode="ja-en"><span class="direction">JP<span class="arrow">${icon('arrow')}</span>EN</span><h3>${t(cards?'japaneseFront':'typing')}</h3><p>${t(cards?'japaneseFrontHelp':'typingHelp')}</p></button></div>${!enough?`<p class="notice">${t('needFour')}</p>`:''}</section>`;
}
function orders() {
  return `<section class="flow"><button class="back" data-action="back-mode">${icon('back')}${t('back')}</button>${flowTitle('chooseOrder')}${resumeCardsPanel(state.mode)}<span class="pill">${state.mode==='en-ja'?'EN → JP':'JP → EN'}</span><div class="order-grid">${['original','reverse','random'].map(order=>`<button class="mode-card ${state.order===order?'active':''}" data-action="order" data-order="${order}" aria-pressed="${state.order===order}"><h3>${t(order+'Order')}</h3><p>${t(order+'OrderHelp')}</p></button>`).join('')}</div><div class="flow-bottom"><span class="count">${t('wordsCount',{n:activeCards().length})}</span><button class="btn primary" data-action="start-cards">${t('startCards')}${icon('arrow')}</button></div></section>`;
}
let speechUtterance=null;
function speechAvailable(){return typeof window.speechSynthesis?.speak==='function' && typeof window.SpeechSynthesisUtterance==='function';}
function stopSpeech(){
  const utterance=speechUtterance;speechUtterance=null;
  if(utterance){utterance.onstart=null;utterance.onend=null;utterance.onerror=null;try{window.speechSynthesis.cancel();}catch{}}
  $$('.card-pronounce,.quiz-pronounce').forEach(button=>{button.classList.remove('is-speaking');button.setAttribute('aria-busy','false');});
}
function ipaMarkup(word){
  return ipaRuns(word.ipa||'',word.ipaItalic).map(run=>run.italic?`<i class="ipa-italic">${e(run.text)}</i>`:e(run.text)).join('');
}
function cardIpa(card){
  const words=card.wordRefs?.length?card.wordRefs:[card],entries=new Map();
  for(const word of words){if(typeof word.ipa!=='string')continue;const data=normalizeIpaData(word.ipa,word.ipaItalic);if(data.ipa)entries.set(JSON.stringify([normalize(word.english),data.ipa,data.ipaItalic||[]]),{english:word.english,...data});}
  const multipleWords=new Set(words.map(word=>normalize(word.english))).size>1;
  return [...entries.values()].map(word=>`<span class="card-ipa" lang="en-fonipa" dir="ltr">${multipleWords?`${e(word.english)} `:''}[${ipaMarkup(word)}]</span>`).join('');
}
function cardWord(text,language,hidden,card){
  const word=`<span class="flashcard-text" lang="${language}">${e(text)}</span>`;
  if(language!=='en')return word;
  const speaker=speechAvailable()?`<button type="button" class="card-pronounce" data-action="speak-card" aria-label="${e(t('hearPronunciation',{word:text}))}" title="${e(t('hearPronunciation',{word:text}))}" aria-busy="false" ${hidden?'disabled tabindex="-1"':''}>${icon('sound')}</button>`:'';
  return `<span class="flashcard-english"><span class="flashcard-word">${word}${speaker}</span>${cardIpa(card)}</span>`;
}
function speakCard(button){
  const deck=state.cards;
  if(state.route!=='home' || state.screen!=='cards' || !deck || modal.open || !speechAvailable() || button.closest('.flashcard-face')?.getAttribute('aria-hidden')!=='false')return;
  if((deck.mode==='en-ja' && deck.flipped) || (deck.mode==='ja-en' && !deck.flipped))return;
  const card=deck.items[deck.index],text=deck.mode==='ja-en' && card.accepted?.length?card.accepted.join(', '):card.english;
  speakText(button,text);
}
function speakText(button,text){
  if(!text)return;
  stopSpeech();
  try{
    const utterance=new window.SpeechSynthesisUtterance(text),synth=window.speechSynthesis;
    let voices=[];try{voices=synth.getVoices() || [];}catch{}
    const english=voices.filter(voice=>/^en(?:[-_]|$)/i.test(voice.lang)),american=english.filter(voice=>/^en[-_]US$/i.test(voice.lang));
    const voice=american.find(voice=>voice.default) || american.find(voice=>voice.localService) || american[0] || english.find(voice=>voice.default) || english[0];
    if(voice)utterance.voice=voice;
    utterance.lang=voice?.lang || 'en-US';utterance.rate=1;utterance.pitch=1;utterance.volume=1;
    speechUtterance=utterance;button.classList.add('is-speaking');button.setAttribute('aria-busy','true');
    const finish=()=>{if(speechUtterance!==utterance)return;speechUtterance=null;button.classList.remove('is-speaking');button.setAttribute('aria-busy','false');};
    utterance.onend=finish;
    utterance.onerror=event=>{if(speechUtterance!==utterance)return;finish();if(!['canceled','interrupted'].includes(event.error))toast(t('speechError'));};
    // Keep the request inside the user gesture and retain it until speech finishes.
    synth.speak(utterance);
  }catch{stopSpeech();toast(t('speechError'));}
}
function cardsView() {
  const deck=state.cards,card=deck.items[deck.index],frontLang=deck.mode==='en-ja'?'en':'ja',backLang=deck.mode==='en-ja'?'ja':'en';
  return `<section class="flashcards-view">${!bookmarks.persistent?`<p class="error cards-storage-warning" role="status">${t('cardsStorageError')}</p>`:''}<div class="quiz-meta"><span>${e(state.collection?activeTitle():deck.title)} · ${deck.mode==='en-ja'?'EN → JP':'JP → EN'}</span><button class="text-btn" data-action="back-order">${t('changeOrder')}</button></div><div class="progress" role="progressbar" aria-label="${t('flashcards')}" aria-valuenow="${deck.index+1}" aria-valuemin="0" aria-valuemax="${deck.items.length}"><span style="width:${(deck.index+1)/deck.items.length*100}%"></span></div><div class="quiz-meta practice-counter"><span id="card-counter" aria-live="polite">${t('cardOf',{n:deck.index+1,total:deck.items.length})}</span><span>${t(deck.order+'Order')}</span></div><div class="card-tools"><small>${state.collection?e(sourceNames(card)):''}</small>${favoriteActions(card.wordRefs)}</div><div class="flashcard ${deck.flipped?'is-flipped':''}"><button type="button" class="flashcard-flip" data-action="flip-card" aria-pressed="${deck.flipped}" aria-label="${e(t('flipCardLabel',{word:deck.flipped?card.back:card.front}))}">${icon('flip')}${t(deck.flipped?'tapToFlipBack':'tapToFlip')}</button><span class="flashcard-inner"><span class="flashcard-face flashcard-front" aria-hidden="${deck.flipped}"><span class="eyebrow">${t(deck.mode==='en-ja'?'word':'meaning')}</span>${cardWord(card.front,frontLang,deck.flipped,card)}</span><span class="flashcard-face flashcard-back" aria-hidden="${!deck.flipped}"><span class="eyebrow">${t(deck.mode==='en-ja'?'meaning':'word')}</span>${cardWord(card.back,backLang,!deck.flipped,card)}</span></span></div><div class="flashcard-controls"><button class="btn ghost" data-action="previous-card" ${deck.index===0?'disabled':''}>${icon('back')}${t('previousWord')}</button><span class="count">${deck.index+1} / ${deck.items.length}</span><button class="btn green" data-action="next-card" ${deck.index===deck.items.length-1?'disabled':''}>${t('nextWord')}${icon('arrow')}</button></div><p class="swipe-hint">${t('swipeHelp')}</p>${deck.flipped && card.explanation?`<div class="card-explanation"><small>${t('explanation')}</small><p>${e(card.explanation)}</p></div>`:''}<div class="center-actions cards-exit">${btn('returnHome','back-home','ghost')}</div></section>`;
}
function moveCard(direction) {
  const deck=state.cards;if(state.screen!=='cards' || !deck)return;
  const next=deck.index+direction;if(next<0 || next>=deck.items.length)return;
  stopSpeech();deck.index=next;deck.flipped=false;bookmarks.save(deck);render();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) $('.flashcard')?.animate?.([{transform:`translateX(${direction*45}px)`,opacity:.3},{transform:'translateX(0)',opacity:1}],{duration:180,easing:'ease-out'});
}
function flipCard() {
  if(state.screen!=='cards' || !state.cards)return;
  stopSpeech();state.cards.flipped=!state.cards.flipped;bookmarks.save(state.cards);learning.flip();
  if(!bookmarks.persistent && !$('.cards-storage-warning'))$('.flashcards-view').insertAdjacentHTML('afterbegin',`<p class="error cards-storage-warning" role="status">${t('cardsStorageError')}</p>`);
  if(bookmarks.persistent)$('.cards-storage-warning')?.remove();
  const card=$('.flashcard'),item=state.cards.items[state.cards.index];
  card.classList.toggle('is-flipped',state.cards.flipped);const flip=$('[data-action="flip-card"]',card);flip.setAttribute('aria-pressed',String(state.cards.flipped));flip.setAttribute('aria-label',t('flipCardLabel',{word:state.cards.flipped?item.back:item.front}));flip.innerHTML=icon('flip')+t(state.cards.flipped?'tapToFlipBack':'tapToFlip');
  $('.flashcard-front',card).setAttribute('aria-hidden',String(state.cards.flipped));$('.flashcard-back',card).setAttribute('aria-hidden',String(!state.cards.flipped));
  $$('.card-pronounce',card).forEach(button=>{const hidden=button.closest('.flashcard-face').getAttribute('aria-hidden')==='true';button.disabled=hidden;button.tabIndex=hidden?-1:0;});
  $('.card-explanation')?.remove();
  if(state.cards.flipped && item.explanation){const block=document.createElement('div');block.className='card-explanation';block.innerHTML=`<small>${t('explanation')}</small><p>${e(item.explanation)}</p>`;$('.cards-exit').before(block);}
}

function counts() {
  const max=activePool().length;
  return `<section class="flow"><button class="back" data-action="back-mode">${icon('back')}${t('back')}</button>${flowTitle('chooseCount')}<span class="pill">${state.mode==='en-ja'?'EN → JP':'JP → EN'}</span><div class="count-grid">${[5,10,15,'all','custom'].map(n=>`<button class="count-btn ${n==='custom'?state.custom?'active':'':!state.custom && state.countChoice===n?'active':''}" data-action="count" data-count="${n}" ${typeof n==='number'&&n>max?'disabled':''}>${typeof n==='number'?n:t(n)}</button>`).join('')}</div>${state.custom?`<label class="custom-count" for="custom-count">${t('countLabel')}<input id="custom-count" type="number" inputmode="numeric" min="1" max="${max}" step="1" value="${e(state.customValue)}"></label>`:''}${state.error?`<p class="error" role="alert">${e(state.error)}</p>`:''}<p class="notice">${t(state.collection?'collectionClearExcluded':'clearAllOnly')}</p><div class="flow-bottom"><span class="count">${t('available',{n:max})} · ${t('timePerQuestion',{n:questionTimeMs(state.mode)/1000})}</span><button class="btn primary" data-action="start">${t('start')}${icon('arrow')}</button></div></section>`;
}
function questionTimeMs(mode){return mode==='ja-en'?20000:15000;}
let quizClock=null;
function stopQuizClock(){if(quizClock!==null){clearInterval(quizClock);quizClock=null;}}
function startQuestionClock(){
  stopQuizClock();const duration=questionTimeMs(state.quiz.mode);state.quiz.deadline=Date.now()+duration;state.quiz.remainingMs=duration;
  quizClock=setInterval(updateQuizClock,50);
}
function timeLeft(quiz){return Math.max(0,Math.min(questionTimeMs(quiz.mode),quiz.deadline-Date.now()));}
function timerMarkup(quiz,result){
  const remaining=result?quiz.remainingMs:timeLeft(quiz),seconds=Math.ceil(remaining/1000),ratio=remaining/questionTimeMs(quiz.mode);
  return `<div class="question-timer ${result?'is-stopped':''} ${result?.timedOut?'is-expired':''}" style="--timer-hue:${Math.round(ratio*120)}"><div class="timer-meta"><span>${icon('timer')}${t(result?.timedOut?'timedOut':'timeRemaining')}</span><span class="timer-seconds" role="timer" aria-live="off">${t('secondsShort',{n:seconds})}</span></div><div class="timer-track" role="progressbar" aria-label="${t('timeRemaining')}" aria-valuemin="0" aria-valuemax="${questionTimeMs(quiz.mode)/1000}" aria-valuenow="${seconds}" aria-valuetext="${t('secondsRemaining',{n:seconds})}"><span class="timer-fill" style="transform:scaleX(${ratio})"></span></div></div>`;
}
function updateQuizClock(){
  const quiz=state.quiz;
  if(state.route!=='home' || state.screen!=='quiz' || !quiz || quiz.answers[quiz.index]){stopQuizClock();return;}
  quiz.remainingMs=timeLeft(quiz);
  if(quiz.remainingMs<=0){submitAnswer(quiz.typed||'',false,true);return;}
  const timer=$('.question-timer');if(!timer)return;
  const ratio=quiz.remainingMs/questionTimeMs(quiz.mode),seconds=Math.ceil(quiz.remainingMs/1000);
  timer.style.setProperty('--timer-hue',String(Math.round(ratio*120)));
  $('.timer-fill',timer).style.transform=`scaleX(${ratio})`;
  $('.timer-seconds',timer).textContent=t('secondsShort',{n:seconds});
  const track=$('.timer-track',timer);track.setAttribute('aria-valuenow',String(seconds));track.setAttribute('aria-valuetext',t('secondsRemaining',{n:seconds}));
}

function quizPronunciations(question,mode){
  const names=mode==='en-ja'?[question.prompt]:question.accepted,entries=new Map();
  for(const name of names){
    const words=(question.wordRefs || []).filter(word=>normalize(word.english)===normalize(name));
    for(const word of words.length?words:[{english:name}]){
      const data=normalizeIpaData(word.ipa || '',word.ipaItalic),entry={english:name,...data};
      entries.set(JSON.stringify([normalize(name),data.ipa,data.ipaItalic || []]),entry);
    }
  }
  return [...entries.values()];
}
function quizSpeaker(index,word,option=null){
  return speechAvailable()?`<button type="button" class="card-pronounce quiz-pronounce" data-action="speak-quiz" data-quiz-word="${index}" ${option===null?'':`data-quiz-option="${option}"`} aria-label="${e(t('hearPronunciation',{word}))}" title="${e(t('hearPronunciation',{word}))}" aria-busy="false">${icon('sound')}</button>`:'';
}
function speakQuiz(button){
  const quiz=state.quiz;
  if(state.route!=='home' || state.screen!=='quiz' || !quiz || modal.open || !speechAvailable())return;
  const result=quiz.answers[quiz.index];
  if(quiz.mode==='ja-en' && !result)return;
  if(!result && timeLeft(quiz)<=0){updateQuizClock();return;}
  const question=quiz.questions[quiz.index],option=button.hasAttribute('data-quiz-option')?Number(button.dataset.quizOption):null;
  if(option!==null && (quiz.mode!=='en-ja' || !result || !Number.isInteger(option) || option<0 || option>=question.options.length || normalize(question.options[option])===normalize(question.answer)))return;
  const words=option===null?quizPronunciations(question,quiz.mode):optionPronunciations(question,option),word=words[Number(button.dataset.quizWord)];
  if(word)speakText(button,word.english);
}
function quizCorrectAnswer(question,mode){
  if(mode==='en-ja')return `<p>${t('correctAnswer')}: <strong>${e(question.answer)}</strong></p>`;
  return `<div class="quiz-correct-answer"><span>${t('correctAnswer')}:</span><div class="quiz-answer-words">${quizPronunciations(question,mode).map((word,index)=>`<span class="quiz-answer-word"><strong lang="en">${e(word.english)}</strong>${word.ipa?`<span class="card-ipa" lang="en-fonipa" dir="ltr">[${ipaMarkup(word)}]</span>`:''}${quizSpeaker(index,word.english)}</span>`).join('')}</div></div>`;
}
function optionPronunciations(question,index){
  return question.optionWordRefs?.[index] || (question.optionWords?.[index] || []).map(english=>({english}));
}
function quizOption(question,index,result){
  const option=question.options[index],correct=normalize(option)===normalize(question.answer),className=`option ${result?(correct?'correct':option===result.answer?'wrong':''):''}`;
  const review=result && !correct?optionPronunciations(question,index):[];
  const body=`<span class="letter">${'ABCD'[index]}</span><span class="option-text"><span lang="ja">${e(option)}</span>${review.length?`<span class="option-english">${review.map((word,wordIndex)=>`<span class="option-pronunciation"><span class="option-english-word" lang="en">${e(word.english)}</span>${word.ipa?`<span class="card-ipa" lang="en-fonipa" dir="ltr">[${ipaMarkup(word)}]</span>`:''}${quizSpeaker(wordIndex,word.english,index)}</span>`).join('')}</span>`:''}</span>`;
  return result?`<div class="${className}" role="group" aria-label="${e('ABCD'[index]+': '+option)}">${body}</div>`:`<button class="${className}" data-action="answer" data-option="${index}">${body}</button>`;
}
function quizView() {
  const qz=state.quiz,q=qz.questions[qz.index],result=qz.answers[qz.index];
  return `<section class="quiz"><div class="quiz-meta"><span>${e(qz.origin==='set'?qz.title:t(qz.origin==='weak'?'weakWords':'favorites'))} · ${qz.mode==='en-ja'?'EN → JP':'JP → EN'}${qz.isRetry?' · '+t('retryRound'):''}</span><button class="text-btn" data-action="quit">${t('quit')}</button></div>${timerMarkup(qz,result)}<div class="progress" role="progressbar" aria-label="${t('questions')}" aria-valuenow="${qz.index+Number(!!result)}" aria-valuemin="0" aria-valuemax="${qz.questions.length}"><span style="width:${(qz.index+Number(!!result))/qz.questions.length*100}%"></span></div><div class="quiz-meta practice-counter"><span>${t('questionOf',{n:qz.index+1,total:qz.questions.length})}</span><span>${t('correctCount',{n:qz.answers.filter(a=>a.correct).length})}</span></div><div class="question-card"><div class="eyebrow">${t(qz.mode==='en-ja'?'meaningPrompt':'englishPrompt')}</div>${qz.origin!=='set'?`<small class="question-source">${e(sourceNames(q))}</small>`:''}${qz.mode==='en-ja'?`<div class="quiz-question-english"><div class="quiz-question-word"><div class="question-word" lang="en">${e(q.prompt)}</div>${quizSpeaker(0,q.prompt)}</div>${cardIpa(q)}</div>`:`<div class="question-word" lang="ja">${e(q.prompt)}</div>`}</div>${qz.mode==='en-ja'?`<div class="options">${q.options.map((_,index)=>quizOption(q,index,result)).join('')}</div>`:`<form id="answer-form" class="typing-form"><label class="visually-hidden" for="typed-answer">${t('englishPrompt')}</label><input id="typed-answer" lang="en" name="answer" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" placeholder="${t('answerPlaceholder')}" value="${e(qz.typed||'')}" ${result?'disabled':''}><button class="btn primary" type="submit" ${result?'disabled':''}>${t('check')}</button></form>`}${result?`<div class="feedback ${result.correct?'':'wrong'}" role="status"><h3>${t(result.timedOut?'timedOut':result.correct?'correct':'incorrect')}</h3>${quizCorrectAnswer(q,qz.mode)}${!result.correct?`<p>${t('yourAnswer')}: ${e(result.answer||t('skipped'))}</p>`:''}${q.explanation?`<small>${t('explanation')}</small><p>${e(q.explanation)}</p>`:''}${favoriteActions(q.wordRefs)}</div>`:''}<div class="quiz-actions">${!result?btn('skip','skip','ghost'):btn(qz.index===qz.questions.length-1?'results':'next','next','green')}</div></section>`;
}
function resultView() {
  const qz=state.quiz,correct=qz.answers.filter(a=>a.correct).length,missed=qz.questions.length-correct,perfect=missed===0;
  return `<section class="flow"><div class="result-hero">${qz.isRetry?`<span class="pill">${t('retryRound')}</span>`:''}<div class="result-medal">${icon(perfect?'trophy':'leaf')}</div><h1>${t(perfect?'perfect':'completed')}</h1><div class="score-number">${correct}<small> / ${qz.questions.length}</small></div><span class="pill">${Math.round(correct/qz.questions.length*100)}%</span></div><div class="center-actions">${missed?`<button class="btn primary" data-action="retry-mistakes">${icon('refresh')}${t('retryMistakes',{n:missed})}</button>`:''}${btn('again','again',missed?'ghost':'primary')}${btn('returnHome','back-home')}</div><div class="review"><h2>${t('review')}</h2>${qz.questions.map((q,i)=>{const a=qz.answers[i];return `<div class="review-item"><span class="verdict ${a.correct?'':'bad'}" aria-label="${t(a.correct?'correctLabel':'incorrectLabel')}">${icon(a.correct?'check':'close')}</span><div><strong>${e(q.english)} — ${e(q.meaning)}</strong>${!a.correct?`<p>${a.timedOut?t('timedOut')+' · ':''}${t('yourAnswer')}: ${e(a.answer||t('skipped'))}</p>`:''}${qz.mode==='ja-en' && q.accepted.length>1?`<p>${t('correctAnswer')}: ${e(q.accepted.join(' / '))}</p>`:''}${q.explanation?`<p>${e(q.explanation)}</p>`:''}</div></div>`}).join('')}</div></section>`;
}
// English dictionary conventions (UK/US), plus regional and narrow transcriptions.
// Sources and the distinction between phonemes and notation are documented in README.
const IPA_VOWELS=['ə','ɚ','ɝ','ɜ','ɘ','ɐ','æ','ɛ','ʌ','ɑ','ɒ','ɔ','ɪ','ʊ','a','e','i','o','u','ɨ','ʉ','ɵ','ɞ','y','ʏ','ø','œ','ɯ','ɤ','ɶ'];
const IPA_MARK_NAMES={'\u0301':'ipaAcute','\u0300':'ipaGrave','\u0302':'ipaCircumflex','\u0304':'ipaMacron','\u0306':'ipaBreve','\u0303':'ipaNasal','\u0308':'ipaCentralized','\u0329':'ipaSyllabic','\u032f':'ipaNonSyllabic','\u0325':'ipaVoiceless','\u032c':'ipaVoiced','\u032a':'ipaDental','\u031a':'ipaUnreleased','\u031d':'ipaRaised','\u031e':'ipaLowered','\u031f':'ipaAdvanced','\u0320':'ipaRetracted','\u0339':'ipaMoreRounded','\u031c':'ipaLessRounded','\u0330':'ipaCreaky','\u0324':'ipaBreathy','\u0334':'ipaVelarized','\u0361':'ipaTieAbove','\u035c':'ipaTieBelow'};
const IPA_GROUPS={
  vowels:IPA_VOWELS,
  consonants:['p','b','t','d','k','ɡ','f','v','θ','ð','s','z','ʃ','ʒ','h','tʃ','dʒ','m','n','ŋ','l','r','ɹ','j','w'],
  combinations:['iː','ɑː','ɔː','uː','ɜː','ɝː','ɛː','eː','eɪ','aɪ','ɔɪ','əʊ','oʊ','aʊ','ɪə','eə','ɛə','ʊə','ɪr','ɛr','ʊr','ɑr','ɔr','ər'],
  details:['ɾ','ʔ','ɫ','ʍ','x','ç','ɣ','ɱ','ʋ','ɻ','ɬ','ɥ','ʧ','ʤ','t͡ʃ','d͡ʒ','n̩','l̩','m̩','ɹ̩','ʰ','ʷ','ʲ','ⁿ','ˡ','ᵊ','ᵻ','ᵿ'],
  marks:['ˈ','ˌ','ː','ˑ','.','‿','|','‖','↗','↘','(',')',' ',...Object.keys(IPA_MARK_NAMES)],
};
const IPA_QUICK=['ˈ','ˌ','ː','.'];
const IPA_SYMBOLS=[...new Set([...Object.values(IPA_GROUPS).flat(),...IPA_QUICK])];
const IPA_VARIANTS=Object.fromEntries(IPA_VOWELS.map(symbol=>[symbol,['','\u0301','\u0300','\u0302','\u0304','\u0306','\u0303','\u0308'].map(mark=>symbol+mark)]));
const IPA_ALLOWED=new Set([...IPA_SYMBOLS,...Object.values(IPA_VARIANTS).flat()]);
let activeIpaInput=null,ipaPalette=null,ipaVariants=null,ipaPress=null,ipaSuppressedClick=null,ipaGroup='vowels';
const ipaEdits=new WeakMap(),ipaHistories=new WeakMap(),ipaSelections=new WeakMap(),ipaTypingModes=new WeakMap(),ipaComposing=new WeakSet();
function ipaWord(input){return state.draft?.words[Number(input.dataset.word)];}
function ipaTypingItalic(input){return ipaTypingModes.get(ipaWord(input))||false;}
function ipaSelection(input){
  const selection=window.getSelection();
  if(selection?.rangeCount){
    const range=selection.getRangeAt(0);
    if(input.contains(range.startContainer) && input.contains(range.endContainer)){
      const prefix=range.cloneRange();prefix.selectNodeContents(input);prefix.setEnd(range.startContainer,range.startOffset);
      const start=prefix.toString().length;prefix.setEnd(range.endContainer,range.endOffset);
      const result=[start,prefix.toString().length];ipaSelections.set(input,result);return result;
    }
  }
  return ipaSelections.get(input)||[0,0];
}
function ipaPoint(input,offset){
  const walker=document.createTreeWalker(input,NodeFilter.SHOW_TEXT);let node;
  while((node=walker.nextNode())){if(offset<=node.textContent.length)return [node,offset];offset-=node.textContent.length;}
  return [input,input.childNodes.length];
}
function selectIpa(input,start,end=start){
  const length=input.textContent.length;start=Math.max(0,Math.min(length,start));end=Math.max(start,Math.min(length,end));ipaSelections.set(input,[start,end]);
  if(document.activeElement===input){const range=document.createRange();range.setStart(...ipaPoint(input,start));range.setEnd(...ipaPoint(input,end));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);}
}
function ipaRawMarkup(word){return ipaRawRuns(word.ipa||'',word.ipaItalic).map(run=>run.italic?`<i class="ipa-italic">${e(run.text)}</i>`:e(run.text)).join('');}
function paintIpaInput(input,selection=ipaSelection(input)){
  if(ipaComposing.has(input))return;
  input.innerHTML=ipaRawMarkup(ipaWord(input));input.classList.toggle('is-empty',!input.textContent);selectIpa(input,...selection);
}
function ipaSnapshot(input){const word=ipaWord(input);return {ipa:word.ipa||'',ipaItalic:structuredClone(word.ipaItalic||[]),selection:ipaSelection(input)};}
function setIpaStyle(word,ranges){if(ranges.length)word.ipaItalic=ranges;else delete word.ipaItalic;}
function rememberIpaEdit(input,before){
  const after=ipaSnapshot(input);if(before.ipa===after.ipa && JSON.stringify(before.ipaItalic)===JSON.stringify(after.ipaItalic))return;
  const history=ipaHistories.get(input)||{past:[],future:[]};history.past.push(before);if(history.past.length>100)history.past.shift();history.future=[];ipaHistories.set(input,history);
}
function undoIpaEdit(input,redo=false){
  const history=ipaHistories.get(input),from=redo?history?.future:history?.past;if(!from?.length)return false;
  const current=ipaSnapshot(input),saved=from.pop();(redo?history.past:history.future).push(current);
  const word=ipaWord(input);word.ipa=saved.ipa;setIpaStyle(word,structuredClone(saved.ipaItalic));paintIpaInput(input,saved.selection);ipaEdits.delete(input);markDirty();return true;
}
function updateIpaInput(input){
  const before=ipaSnapshot(input),word=ipaWord(input),hint=ipaEdits.get(input),selection=ipaSelection(input),value=limitIpaText(input.textContent.replace(/[\r\n\t]/g,' ')),ranges=remapIpaItalic(before.ipa,value,before.ipaItalic,hint);if(hint)before.selection=[hint.start,hint.end];ipaEdits.delete(input);
  word.ipa=value;setIpaStyle(word,ranges);paintIpaInput(input,selection);rememberIpaEdit(input,before);markDirty();
}
function replaceIpaSelection(input,text){
  const [start,end]=ipaSelection(input),value=input.textContent;
  if(value.length-(end-start)+text.length>200){toast(t('invalidIpa'));return;}
  ipaEdits.set(input,{start,end,italic:ipaTypingItalic(input)});input.textContent=value.slice(0,start)+text+value.slice(end);selectIpa(input,start+text.length);
  input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:text}));
}
function toggleIpaShift(){
  const input=activeIpaInput;if(!input || document.activeElement!==input)return;
  const enabled=!ipaTypingItalic(input);ipaTypingModes.set(ipaWord(input),enabled);closeIpaVariants();renderIpaPalette();
}
function cancelIpaPress(){
  const press=ipaPress;if(!press)return;
  ipaPress=null;clearTimeout(press.timer);
  try{if(press.button.hasPointerCapture?.(press.id))press.button.releasePointerCapture(press.id);}catch{}
}
function closeIpaVariants(){
  if(ipaPress)suppressIpaClick(ipaPress.button);
  cancelIpaPress();ipaVariants?.remove();ipaVariants=null;
  ipaPalette?.querySelector('[aria-expanded="true"]')?.setAttribute('aria-expanded','false');
}
function hideIpaPalette(){
  closeIpaVariants();
  activeIpaInput?.removeAttribute('aria-controls');activeIpaInput=null;ipaPalette?.remove();ipaPalette=null;
}
function showIpaPalette(input){
  if(state.route!=='edit' || !state.authenticated || !state.draft)return;
  hideIpaPalette();activeIpaInput=input;ipaPalette=document.createElement('div');ipaPalette.id='ipa-palette';ipaPalette.className='ipa-palette';ipaPalette.setAttribute('role','group');ipaPalette.setAttribute('aria-label',t('ipaSymbols'));
  renderIpaPalette();
  input.closest('.ipa-editor').append(ipaPalette);input.setAttribute('aria-controls',ipaPalette.id);
}
function ipaKey(symbol){
  const mark=IPA_MARK_NAMES[symbol],display=mark?'◌'+symbol:symbol===' '?'␣':symbol,label=mark?t(mark):symbol===' '?t('ipaSpace'):t(IPA_VARIANTS[symbol]?'ipaVariantKey':'insertIpaSymbol',{symbol});
  return `<button type="button" tabindex="-1" data-action="insert-ipa" data-ipa-symbol="${e(symbol)}" ${IPA_VARIANTS[symbol]?'data-ipa-variants aria-expanded="false"':''} aria-label="${e(label)}" title="${e(label)}"><span class="ipa-symbol" lang="en-fonipa">${e(display)}</span></button>`;
}
function renderIpaPalette(){
  const italic=ipaTypingItalic(activeIpaInput);ipaPalette.classList.toggle('is-italic',italic);
  ipaPalette.innerHTML=`<div class="ipa-palette-heading"><small>${t('ipaPaletteHelp')}</small><button type="button" tabindex="-1" class="ipa-shift" data-action="ipa-shift" aria-pressed="${italic}" aria-label="${t('ipaTypingItalic')}"><span class="ipa-italic-indicator" aria-hidden="true">I</span>${t('ipaTypingItalic')}</button></div><div class="ipa-groups" role="group" aria-label="${t('ipaCategories')}">${Object.keys(IPA_GROUPS).map(group=>`<button type="button" tabindex="-1" data-action="ipa-group" data-ipa-group="${group}" aria-pressed="${ipaGroup===group}">${t('ipaGroup_'+group)}</button>`).join('')}</div><div class="ipa-keys" role="group" aria-label="${t('ipaGroup_'+ipaGroup)}">${IPA_GROUPS[ipaGroup].map(ipaKey).join('')}</div>${ipaGroup!=='marks'?`<div class="ipa-quick" role="group" aria-label="${t('ipaGroup_marks')}">${IPA_QUICK.map(ipaKey).join('')}</div>`:`<small class="ipa-mark-help">${t('ipaMarksHelp')}</small>`}`;
}
function changeIpaGroup(button){
  const group=button.dataset.ipaGroup;
  if(!Object.hasOwn(IPA_GROUPS,group) || !ipaPalette || document.activeElement!==activeIpaInput)return;
  closeIpaVariants();ipaGroup=group;renderIpaPalette();
}
function insertIpa(button){
  const input=activeIpaInput;if(!input || document.activeElement!==input || !input.isConnected || !state.authenticated || state.route!=='edit')return;
  const symbol=button.dataset.ipaSymbol;if(!IPA_ALLOWED.has(symbol))return;
  closeIpaVariants();
  replaceIpaSelection(input,symbol);
}
function openIpaVariants(button){
  if(!activeIpaInput || document.activeElement!==activeIpaInput || !button.isConnected || modal.open || !state.authenticated || state.route!=='edit')return false;
  const variants=IPA_VARIANTS[button.dataset.ipaSymbol];if(!variants)return false;
  ipaVariants?.remove();ipaPalette.querySelector('[aria-expanded="true"]')?.setAttribute('aria-expanded','false');
  ipaVariants=document.createElement('div');ipaVariants.className='ipa-variants';ipaVariants.classList.toggle('is-italic',ipaTypingItalic(activeIpaInput));ipaVariants.setAttribute('role','group');ipaVariants.setAttribute('aria-label',t('ipaVariants',{symbol:button.dataset.ipaSymbol}));
  ipaVariants.innerHTML=variants.map(symbol=>`<button type="button" tabindex="-1" data-action="insert-ipa" data-ipa-variant data-ipa-symbol="${e(symbol)}" aria-label="${e(t('insertIpaSymbol',{symbol}))}">${e(symbol)}</button>`).join('');
  document.body.append(ipaVariants);button.setAttribute('aria-expanded','true');
  // Fixed positioning avoids clipping inside the editor. Account for the on-screen keyboard.
  const viewport=window.visualViewport,view={left:viewport?.offsetLeft||0,top:viewport?.offsetTop||0,width:viewport?.width||window.innerWidth,height:viewport?.height||window.innerHeight},anchor=button.getBoundingClientRect();
  const width=Math.min(360,view.width-16);ipaVariants.style.width=width+'px';
  const height=ipaVariants.getBoundingClientRect().height||62,left=Math.max(view.left+8,Math.min(anchor.left+anchor.width/2-width/2,view.left+view.width-width-8));
  const preferred=anchor.top-height-10>=view.top+8?anchor.top-height-10:anchor.bottom+10;
  ipaVariants.style.left=left+'px';ipaVariants.style.top=Math.max(view.top+8,Math.min(preferred,view.top+view.height-height-8))+'px';
  return true;
}
function ipaVariantAt(x,y){
  if(!ipaVariants)return null;
  // Pointer capture retargets events to the held key, so hit-test the real coordinates.
  const hit=document.elementFromPoint?.(x,y)?.closest('[data-ipa-variant]');
  if(hit && ipaVariants.contains(hit))return hit;
  return [...ipaVariants.querySelectorAll('button')].find(button=>{const r=button.getBoundingClientRect();return r.width>0 && x>=r.left && x<=r.right && y>=r.top && y<=r.bottom;})||null;
}
function suppressIpaClick(button){ipaSuppressedClick={button,until:Date.now()+900};}
function beginIpaPress(event){
  const button=event.target.closest('[data-ipa-symbol]');
  if(event.isPrimary===false){if(ipaPress)suppressIpaClick(ipaPress.button);closeIpaVariants();return;}
  if(event.button>0){if(event.button===2 && button?.hasAttribute('data-ipa-variants') && activeIpaInput===document.activeElement)event.preventDefault();return;}
  if(!button){if(event.target.closest('[data-ipa-group],[data-action="ipa-shift"]') && activeIpaInput===document.activeElement)event.preventDefault();if(!event.target.closest('.ipa-variants'))closeIpaVariants();return;}
  if(document.activeElement!==activeIpaInput || !activeIpaInput)return;
  event.preventDefault();
  if(button.hasAttribute('data-ipa-variant'))return;
  closeIpaVariants();ipaSuppressedClick=null;
  if(!IPA_VARIANTS[button.dataset.ipaSymbol])return;
  const press={button,id:event.pointerId,x:event.clientX,y:event.clientY,opened:false,timer:0};ipaPress=press;
  try{button.setPointerCapture?.(event.pointerId);}catch{}
  press.timer=setTimeout(()=>{if(ipaPress===press)press.opened=openIpaVariants(button);},420);
}
function moveIpaPress(event){
  const press=ipaPress;if(!press || event.pointerId!==press.id)return;
  if(!press.opened){if(Math.hypot(event.clientX-press.x,event.clientY-press.y)>12){suppressIpaClick(press.button);closeIpaVariants();}return;}
  event.preventDefault();const selected=ipaVariantAt(event.clientX,event.clientY);
  for(const button of ipaVariants?.querySelectorAll('button')||[])button.classList.toggle('is-selected',button===selected);
}
function finishIpaPress(event,cancelled=false){
  const press=ipaPress;if(!press || event.pointerId!==press.id)return;
  const opened=press.opened,selected=!cancelled && opened?ipaVariantAt(event.clientX,event.clientY):null;
  if(cancelled || opened)suppressIpaClick(press.button);
  cancelIpaPress();
  if(cancelled){closeIpaVariants();return;}
  if(!opened)return; // A short tap is handled by the ordinary click action.
  event.preventDefault();
  if(selected){insertIpa(selected);return;}
  const r=press.button.getBoundingClientRect();
  if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom)closeIpaVariants();
  // Releasing over the original key leaves the alternatives open for a separate tap.
}
function ipaEditor(word,index){
  return `<div class="wide ipa-editor"><div class="ipa-label" id="word-${index}-ipa-label">${t('ipa')} · ${t('optional')}</div><div class="ipa-input-wrap"><span aria-hidden="true">[</span><div id="word-${index}-ipa" class="ipa-input ${word.ipa?'':'is-empty'}" role="textbox" contenteditable="true" tabindex="0" aria-multiline="false" aria-labelledby="word-${index}-ipa-label" aria-describedby="word-${index}-ipa-help" data-word="${index}" data-field="ipa" data-placeholder="əˈtʃiːv" lang="en-fonipa" dir="ltr" inputmode="text" enterkeyhint="done" autocorrect="off" autocapitalize="none" spellcheck="false">${ipaRawMarkup(word)}</div><span aria-hidden="true">]</span></div><small class="ipa-input-help" id="word-${index}-ipa-help">${t('ipaFormatHelp')}</small></div>`;
}
function editor() {
  if(!state.authenticated)return '';
  const draft=state.draft;
  return `<section><div class="edit-heading"><h1>${t('editTitle')}</h1>${!draft?`<p class="stats-note editor-note">${t('editorEmpty')}</p>`:''}</div><div class="toolbar editor-toolbar"><div class="actions"><button class="btn primary small" data-action="new">${icon('plus')}${t('newSet')}</button><button class="btn ghost small" data-action="import">${icon('upload')}${t('import')}</button><button class="btn ghost small" data-action="export" ${!state.sets.length?'disabled':''}>${icon('download')}${t('export')}</button><button class="btn ghost small" data-action="manage-sets">${icon('sort')}${t('manageSets')}</button></div></div><div class="editor-layout ${!draft?'is-selecting':''}"><aside class="set-list" aria-label="${t('library')}">${state.sets.map(s=>`<button class="${draft?.id===s.id?'active':''}" data-action="edit-set" data-id="${e(s.id)}">${e(s.title)}<small>${t('wordsCount',{n:s.words.length})}${s.published===false?` · ${t('setPrivate')}`:''}</small></button>`).join('')}</aside><div class="editor-panel ${state.saving?'busy':''}">${draft?`<label for="set-title">${t('title')}<input id="set-title" maxlength="150" value="${e(draft.title)}" placeholder="${t('setTitlePlaceholder')}"></label><div class="set-publication"><div><strong id="set-published-label">${t('setPublication')}</strong><small id="set-published-help">${t(draft.published===false?'setPrivateHelp':'setPublicHelp')}</small></div><button type="button" class="publication-switch" role="switch" aria-checked="${draft.published!==false}" aria-labelledby="set-published-label" aria-describedby="set-published-help" data-action="toggle-publication" ${state.saving?'disabled':''}><span aria-hidden="true"></span></button><span class="publication-status">${t(draft.published===false?'setPrivate':'setPublic')}</span></div><div class="row"><span class="count">${t('wordsCount',{n:draft.words.length})}</span></div><div class="editor-words">${draft.words.map((w,i)=>`<article class="word-row"><div class="word-row-head"><span>${t('wordNumber',{n:i+1})}</span><button class="icon-btn" data-action="remove-word" data-index="${i}" aria-label="${t('removeWord')}">${icon('trash')}</button></div><div class="word-fields"><label for="word-${i}-english">${t('word')}<input id="word-${i}-english" data-word="${i}" data-field="english" lang="en" value="${e(w.english)}" maxlength="150" placeholder="${t('englishPlaceholder')}" autocapitalize="none" spellcheck="false"></label><label for="word-${i}-meaning">${t('meaning')}<input id="word-${i}-meaning" data-word="${i}" data-field="meaning" value="${e(w.meaning)}" maxlength="300" placeholder="${t('meaningPlaceholder')}"></label>${ipaEditor(w,i)}<label class="wide" for="word-${i}-explanation">${t('explanation')} · ${t('optional')}<textarea id="word-${i}-explanation" data-word="${i}" data-field="explanation" maxlength="2000" placeholder="${t('explanationPlaceholder')}">${e(w.explanation)}</textarea></label></div></article>`).join('')}</div><button class="btn ghost" data-action="add-word" ${draft.words.length>=1000?'disabled':''}>${icon('plus')}${t('addWord')}</button>${state.error?`<p class="error" role="alert">${e(state.error)}</p>`:''}<div class="editor-actions"><span class="muted" id="dirty-label">${state.dirty?t('unsaved'):''}</span><button class="btn ghost" data-action="export-draft">${icon('download')}${t('draftExport')}</button><button class="btn primary" data-action="save" ${state.saving?'disabled':''}>${icon('check')}${t(state.saving?'saving':'save')}</button></div>`:''}</div></div></section>`;
}
const modal=$('#modal');
let dismissDialog;
function dialog(content, setup) {
  stopSpeech();hideIpaPalette();
  return new Promise(resolve=>{
    const previous=document.activeElement,previousIpaSelection=previous?.matches('[data-field="ipa"]')?ipaSelection(previous):null,previousIpaWord=previousIpaSelection?ipaWord(previous):null;
    modal.innerHTML=content;
    modal.setAttribute('aria-labelledby','modal-title');
    let settled=false;
    const finish=value=>{
      if(settled)return;settled=true;if(dismissDialog===finish)dismissDialog=null;modal.close();syncLearning();modal.oncancel=null;modal.onclick=null;modal.onchange=null;modal.onsubmit=null;
      const replacement=previousIpaSelection?document.getElementById(previous.id):null,target=previous?.isConnected?previous:replacement && ipaWord(replacement)===previousIpaWord?replacement:null;
      if(target){if(isTextEntry(target)){target.focus({preventScroll:true});if(previousIpaSelection)selectIpa(target,...previousIpaSelection);}else if(document.activeElement===target)target.blur();}
      resolve(value);
    };
    dismissDialog=finish;
    modal.oncancel=event=>{event.preventDefault();finish(false);};
    modal.onclick=event=>{const button=event.target.closest('[data-dialog]');if(button)finish(button.dataset.dialog==='confirm');};
    learning.setActive(false);modal.showModal(); $('#modal-title',modal)?.focus({preventScroll:true});
    setup?.(finish);
  });
}
function confirmDialog(title,help,confirm='discard',danger=false) {
  return dialog(`<button class="icon-btn modal-close" data-dialog="cancel" aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1">${t(title)}</h2><p>${e(help)}</p><div class="modal-actions"><button class="btn ghost" data-dialog="cancel">${t('cancel')}</button><button class="btn ${danger?'danger':'primary'}" data-dialog="confirm">${t(confirm)}</button></div>`);
}
async function discardGuard() { return !state.dirty || await confirmDialog('unsavedTitle',t('unsavedHelp'),'discard',true); }
async function navigate(route, fromHistory=false) {
  if(state.saving)return;
  if(['edit','admin'].includes(route) && !state.authenticated){route='home';if(fromHistory)history.replaceState(null,'',routeHref(route));}
  const resumeDraft=route==='edit' && state.route!=='edit' && state.dirty && state.draft;
  if(!resumeDraft && !await discardGuard()) { if(fromHistory)history.pushState(null,'',routeHref(state.route));return; }
  if(state.screen==='quiz' && !await confirmDialog('quitTitle',t('quitHelp'),'confirmQuit')) { if(fromHistory)history.pushState(null,'',routeHref(state.route));return; }
  if(route!==state.route){administratorStatsRequest++;state.adminStatsId=null;state.adminStats=null;state.adminStatsBusy=false;state.adminStatsError='';}
  state.route=route;state.collection=null;state.screen='home';state.quiz=null;state.cards=null;if(!resumeDraft){state.dirty=false;state.draft=null;state.error='';}
  if(!fromHistory)history.pushState(null,'',routeHref(route));
  render();window.scrollTo(0,0);
  if(route==='rankings')await refreshRankings();else ranking.sync().catch(()=>{});
  if(route==='admin' && state.authenticated)await refreshAdministration();
}
function markDirty() { state.dirty=true;state.error='';const label=$('#dirty-label');if(label)label.textContent=t('unsaved'); }
function download(blob,filename) {const link=document.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function filename(title) {return title.normalize('NFKC').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'').slice(0,100)||'word-set';}
function exportSets(sets) {
  if(!sets.length)return;
  if(sets.length===1)download(new Blob([JSON.stringify(portable(sets[0]),null,2)],{type:'application/json'}),`${filename(sets[0].title)}.json`);
  else {const files={};sets.forEach((s,i)=>{files[`${String(i+1).padStart(3,'0')}-${filename(s.title)}.json`]=strToU8(JSON.stringify(portable(s),null,2));});download(new Blob([zipSync(files,{level:6})],{type:'application/zip'}),'wordnest-sets.zip');}
  toast(t('exportDone'));
}
function synchronizeSetOrder(data) {
  state.orderRevision=data.orderRevision;
  if(Array.isArray(data.orderedIds)){const positions=new Map(data.orderedIds.map((id,index)=>[id,index]));state.sets.sort((a,b)=>(positions.get(a.id)??Number.MAX_SAFE_INTEGER)-(positions.get(b.id)??Number.MAX_SAFE_INTEGER));}
}
async function deleteSavedSet(set) {
  const data=await api(`/api/sets/${set.id}?revision=${set.revision}`,{method:'DELETE'});
  state.sets=state.sets.filter(s=>s.id!==set.id);state.selected.delete(set.id);synchronizeSetOrder(data);
  if(state.draft?.id===set.id){state.draft=null;state.dirty=false;state.error='';}
}
async function manageSetsDialog() {
  if(state.route!=='edit' || !state.authenticated)return;
  let ids=state.sets.map(s=>s.id),baseline=[...ids],pendingDelete=null,confirmClose=false,error='',busy=false,revision=state.orderRevision;
  const changed=()=>ids.join(',')!==baseline.join(',');
  function content(){
    const set=state.sets.find(s=>s.id===pendingDelete);
    return `<button class="icon-btn modal-close" data-manage-close aria-label="${t('close')}" ${busy?'disabled':''}>${icon('close')}</button><h2 id="modal-title" tabindex="-1">${t('manageSets')}</h2>${confirmClose?`<div class="manage-confirm"><h3>${t('unsavedTitle')}</h3><p>${t('orderUnsavedHelp')}</p><div class="modal-actions"><button class="btn ghost" data-manage-keep>${t('keepEditing')}</button><button class="btn danger" data-manage-discard>${t('discard')}</button></div></div>`:set?`<div class="manage-confirm"><h3>${t('deleteTitle')}</h3><p>${e(t('deleteHelp',{title:set.title}))}</p>${state.draft?.id===set.id && state.dirty?`<p>${t('deleteDraftHelp')}</p>`:''}<div class="modal-actions"><button class="btn ghost" data-manage-cancel ${busy?'disabled':''}>${t('cancel')}</button><button class="btn danger" data-manage-delete-confirm ${busy?'disabled':''}>${t(busy?'deleting':'delete')}</button></div></div>`:`<p>${t('manageSetsHelp')}</p><div class="manage-set-list">${ids.map((id,index)=>{const entry=state.sets.find(s=>s.id===id);return `<div class="manage-set-row" data-manage-row="${e(id)}"><span class="manage-position">${index+1}</span><span class="manage-set-title">${e(entry.title)}<small>${t('wordsCount',{n:entry.words.length})}</small></span><div class="manage-controls"><button class="icon-btn" data-manage-up="${e(id)}" aria-label="${e(t('moveSetUp',{title:entry.title}))}" ${index===0||busy?'disabled':''}>${icon('up')}</button><button class="icon-btn" data-manage-down="${e(id)}" aria-label="${e(t('moveSetDown',{title:entry.title}))}" ${index===ids.length-1||busy?'disabled':''}>${icon('down')}</button><button class="icon-btn manage-delete" data-manage-delete="${e(id)}" aria-label="${e(t('deleteNamedSet',{title:entry.title}))}" ${busy?'disabled':''}>${icon('trash')}</button></div></div>`}).join('') || `<div class="empty"><p>${t('noSetsToManage')}</p></div>`}</div><div class="modal-actions"><button class="btn ghost" data-manage-close ${busy?'disabled':''}>${t('close')}</button><button class="btn primary" id="save-set-order" ${!changed()||busy?'disabled':''}>${t(busy?'saving':'saveOrder')}</button></div>`}${error?`<p class="error" role="alert">${e(error)}</p>`:''}`;
  }
  await dialog(content(),finish=>{
    function refresh(){const scroll=$('.manage-set-list',modal)?.scrollTop||0;modal.innerHTML=content();const list=$('.manage-set-list',modal);if(list)list.scrollTop=scroll;}
    function close(){if(busy)return;if(changed()){pendingDelete=null;confirmClose=true;refresh();}else finish(false);}
    modal.oncancel=event=>{event.preventDefault();close();};
    modal.onclick=async event=>{
      const button=event.target.closest('button');if(!button||button.disabled||busy)return;
      if(button.hasAttribute('data-manage-close')){close();return;}
      if(button.hasAttribute('data-manage-keep')){confirmClose=false;refresh();return;}
      if(button.hasAttribute('data-manage-discard')){finish(false);return;}
      if(button.hasAttribute('data-manage-cancel')){pendingDelete=null;error='';refresh();return;}
      const up=button.dataset.manageUp,down=button.dataset.manageDown;
      if(up||down){const from=ids.indexOf(up||down),to=from+(up?-1:1);if(from<0||to<0||to>=ids.length)return;[ids[from],ids[to]]=[ids[to],ids[from]];error='';refresh();return;}
      if(button.dataset.manageDelete){pendingDelete=button.dataset.manageDelete;error='';refresh();return;}
      if(button.hasAttribute('data-manage-delete-confirm')){
        busy=true;state.saving=true;error='';refresh();
        try{const set=state.sets.find(s=>s.id===pendingDelete);await deleteSavedSet(set);if(state.orderRevision===revision+1)revision=state.orderRevision;else error=t('orderConflict');ids=ids.filter(id=>id!==set.id);baseline=baseline.filter(id=>id!==set.id);pendingDelete=null;toast(t('setDeleted'));}
        catch(err){error=message(err);}
        finally{busy=false;state.saving=false;refresh();}
        return;
      }
      if(button.id==='save-set-order'){
        busy=true;state.saving=true;error='';refresh();
        try{const saved=await api('/api/sets/order',{method:'PUT',body:JSON.stringify({ids,revision})});state.orderRevision=saved.orderRevision;revision=saved.orderRevision;const entries=new Map(state.sets.map(s=>[s.id,s]));state.sets=ids.map(id=>entries.get(id));baseline=[...ids];toast(t('orderSaved'));}
        catch(err){error=message(err);}
        finally{busy=false;state.saving=false;refresh();}
      }
    };
  });
  render();
}

function adminSignature() { return JSON.stringify([state.authenticated,state.configured,state.adminBusy,state.adminError,state.adminRole,lang]); }
function adminSettingsContent() {
  const heading=`<h3 id="admin-settings-title">${t('adminAccess')}</h3>`;
  if(state.authenticated)return `${heading}<p class="admin-status" role="status">${icon('check')}${t(state.adminRole==='super'?'adminRoleSuper':'adminRoleAdmin')}</p><small>${t('sessionNote')}</small><div class="settings-buttons">${state.adminRole!=='super'?`<button class="btn ghost" data-admin-elevate>${t('adminElevate')}</button>`:''}<button class="btn ghost" data-admin-lock>${icon('lock')}${t('logout')}</button></div>`;
  if(!state.configured)return `${heading}<p>${t('adminUnavailable')}</p>`;
  return `${heading}<form id="admin-login-form"><label for="admin-password">${t('adminPassword')}<input type="password" id="admin-password" name="password" autocomplete="current-password" required minlength="12" maxlength="512" ${state.adminBusy?'disabled':''}></label>${state.adminError?`<p class="error" role="alert">${e(t(state.adminError))}</p>`:''}<button class="btn primary" type="submit" ${state.adminBusy?'disabled':''}>${icon('lock')}${t(state.adminBusy?'adminChecking':'adminUnlock')}</button></form>`;
}
function refreshAdminSettings() {
  const controls=$('#admin-controls');
  if(controls && controls.dataset.state!==adminSignature()){controls.innerHTML=adminSettingsContent();controls.dataset.state=adminSignature();}
}
async function submitAdmin(form) {
  if(state.adminBusy || state.adminRole==='super' || !state.configured)return;
  const password=new FormData(form).get('password');
  form.reset();state.adminBusy=true;state.adminError='';refreshAdminSettings();
  try { try{await ranking.sync(true);}catch{}const access=await api('/api/login',{method:'POST',body:JSON.stringify({password,...(!account.user && ranking.preferences()?.token?{guestToken:ranking.preferences().token}:{})})});if(access.pending){state.adminError='adminApprovalPending';state.authenticated=false;refreshAdminSettings();return;}state.adminRole=access.role || 'admin';state.administratorId=access.administratorId || null;const data=await api('/api/sets');state.sets=data.sets;state.orderRevision=data.orderRevision;state.authenticated=true;state.sessionKnown=true; }
  catch(error) { state.adminError=messages.en[error.message]?error.message:'networkError'; }
  finally { state.adminBusy=false;render(); }
}
const learningDataTypes={
  clears:{label:'clearData',help:'clearDataHelp'},
  weak:{label:'weakWords',help:'weakDataHelp'},
  favorites:{label:'favorites',help:'favoriteDataHelp'},
  statistics:{label:'stats',help:'statisticsDataHelp'},
  all:{label:'allLearningData',help:'allLearningDataHelp'}
};
function settingsDataContent() {
  return `<section class="settings-section settings-data" aria-labelledby="learning-data-title"><h3 id="learning-data-title">${t('deleteLearningData')}</h3><p class="settings-data-note">${t(account.user?'accountDataScope':'learningDataScope')}</p><div class="settings-data-list">${Object.entries(learningDataTypes).filter(([type])=>type!=='all').map(([type,{label}])=>`<div class="settings-data-row"><span>${t(label)}</span><button class="btn ghost small" data-delete-learning="${type}" aria-label="${e(t('deleteNamedData',{name:t(label)}))}">${t('delete')}</button></div>`).join('')}</div><button class="btn danger" data-delete-learning="all">${icon('trash')}${t('deleteAllLearningData')}</button></section>`;
}
async function deleteLearningData(type) {
  const target=learningDataTypes[type];if(!target)return;
  const confirmed=await dialog(`<button class="icon-btn modal-close" data-dialog="cancel" aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1">${e(t('deleteDataTitle',{name:t(target.label)}))}</h2><p>${t(target.help)}</p>${account.user?`<p>${t('accountDataScope')}</p>`:''}<p>${t('deleteDataWarning')}</p><div class="modal-actions"><button class="btn ghost" data-dialog="cancel">${t('cancel')}</button><button class="btn danger" data-dialog="confirm">${t('delete')}</button></div>`);
  if(!confirmed)return;
  try {
    if(type==='clears' || type==='all'){if(!learningStorage)throw new Error('Storage unavailable');learningStorage.removeItem('wordnest-progress');}
    if(type==='all')bookmarks.reset();
    if(type==='weak' || type==='all')personal.reset('question');
    if(type==='favorites' || type==='all')personal.reset('favorite');
    if(type==='statistics' || type==='all'){learning.reset();try{await ranking.sync(true);}catch{toast(t('rankingResetPending'));}}
    if(account.user)await account.sync();
    render();toast(t(ranking.error && ['statistics','all'].includes(type)?'rankingResetPending':'learningDataDeleted'));
  } catch {render();toast(t('deleteDataError'));}
}
function switchStudyAccount(){
  state.learnerSuspension=null;
  learning.setActive(false);
  personal=new PersonalWords(learningStorage);bookmarks=new FlashcardBookmarks(learningStorage);learning=new LearningTracker({storage:learningStorage,now:()=>Date.now()});
  ranking.profile=null;ranking.lastSent='';ranking.error='';state.rankingData=null;state.adminStats=null;
  if(state.route==='home'){state.screen='home';state.quiz=null;state.cards=null;state.collection=null;}
  render();
}
function accountSynced(){
  personal.memory.clear();personal.syncResets();bookmarks.pending.clear();learning.syncReset();
  if(account.notice==='accountConvertedGuest'){account.notice='';toast(t('accountConvertedGuest'));setTimeout(()=>ranking.sync(true).catch(()=>{}),0);}
  if(account.notice==='learnerErased'){account.notice='';if(!account.user)dismissDialog?.(false);toast(t('learnerErased'));}
  refreshAccountSettings();
  if(!learningScreen() && !$('#modal')?.open && (state.route==='stats' || state.route==='home' && state.screen==='home'))render();
}
function accountSettingsContent(){
  const error=account.error && messages.en[account.error]?t(account.error):account.error?t('accountSyncPending'):'';
  return `<h3>${t('account')}</h3><p>${t(account.user?'accountSignedInHelp':'accountGuestHelp')}</p>${account.user?`<p class="account-id"><span>${t('accountLoginId')}</span><strong>${e(account.user.loginId)}</strong></p><small role="status">${e(error || (account.lastSync?t('accountSynced'):t('accountSyncPending')))}</small>`:''}<button class="btn ghost" data-account-open>${t(account.user?'accountManage':'accountLogin')}</button>`;
}
function refreshAccountSettings(){const section=$('#account-settings');if(section)section.innerHTML=accountSettingsContent();}
const accountClose=()=>`<button type="button" class="icon-btn modal-close" data-account-close aria-label="${t('close')}">${icon('close')}</button>`;
async function accountDialog(initial){
  if(account.user)await account.initialize();
  let mode=initial || (account.user && !account.expired?'manage':'login');
  const showIntro=!account.user && storage.get('wordnest-account-intro-v1','')!=='seen';
  if(showIntro)storage.set('wordnest-account-intro-v1','seen');
  for(;;){
    if(mode==='manage' && !account.user)mode='login';
    const signed=!!account.user,register=mode==='register',help=mode==='help',change=mode==='password',manage=mode==='manage';
    const title=manage?'accountManage':register?'accountCreate':help?'accountForgotPassword':change?'accountChangePassword':'accountLogin';
    const input=(id,label,type='text',attributes='')=>`<label for="${id}">${t(label)}<input id="${id}" type="${type}" ${attributes} required></label>`;
    const content=help?`${accountClose()}<h2 id="modal-title" tabindex="-1">${t('accountForgotPassword')}</h2><p>${t('accountAdminRecoveryHelp')}</p><div class="modal-actions"><button class="btn ghost" data-account-mode="login">${t('back')}</button></div>`:manage?`${accountClose()}<h2 id="modal-title" tabindex="-1">${t(title)}</h2><p class="account-id"><span>${t('accountLoginId')}</span><strong>${e(account.user.loginId)}</strong></p><p>${t('accountSignedInHelp')}</p><p>${e(account.error && messages.en[account.error]?t(account.error):t('accountSynced'))}</p><p class="error" id="account-error" role="alert" hidden></p><div class="account-actions"><button class="btn ghost" data-account-command="sessions">${t('sessionsTitle')}</button><button class="btn ghost" data-account-command="sync">${t('accountSyncNow')}</button><button class="btn ghost" data-account-mode="password">${t('accountChangePassword')}</button><button class="btn ghost" data-account-command="import" ${account.hasGuestRecords()?'':'disabled'}>${t('accountImportGuest')}</button><p>${t(account.hasGuestRecords()?'accountImportHelp':'accountNoGuestRecords')}</p><button class="btn ghost" data-account-command="logout">${t('accountLogout')}</button></div>`:`${accountClose()}<h2 id="modal-title" tabindex="-1">${t(title)}</h2>${showIntro && mode==='login'?`<section class="account-start-note" aria-labelledby="account-start-title"><h3 id="account-start-title">${t('accountStartTitle')}</h3><p>${t('accountStartOtherDevice')}</p><p>${t('accountStartHere')}</p></section>`:`<p>${t(register?'accountCreateHelp':change?'accountPasswordHelp':'accountLoginHelp')}</p>`}<form id="account-form" class="account-form">${change?'':input('account-login-id','accountLoginId','text',`value="${e(account.user?.loginId || '')}" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" minlength="3" maxlength="32" pattern="[a-zA-Z0-9_]{3,32}"`)}${register?`<small>${t('accountIdHelp')}</small>`:''}${change?input('account-current-password','accountCurrentPassword','password','autocomplete="current-password" maxlength="128"'):''}${input('account-password',change?'accountNewPassword':'accountPassword','password',`autocomplete="${register || change?'new-password':'current-password'}" maxlength="128" ${register || change?'minlength="15"':''}`)}${register || change?`<small>${t('accountPasswordRule')}</small>${input('account-confirm','accountConfirmPassword','password','autocomplete="new-password" minlength="15" maxlength="128"')}`:''}${register?`${input('account-display-name','profileName','text',`value="${e(ranking.preferences()?.name || '')}" autocomplete="nickname" maxlength="40"`)}<small>${t('accountDisplayNameHelp')}</small><label class="account-check"><input type="checkbox" id="account-listed" ${ranking.preferences()?.choice==='joined'?'checked':''}>${t('rankingParticipation')}</label>`:''}<p class="error" id="account-error" role="alert" hidden></p><div class="modal-actions"><button class="btn primary" type="submit">${t(register?'accountCreate':change?'save':'accountLogin')}</button></div></form><div class="account-links">${account.user && account.expired?`<button class="text-btn" data-account-command="logout">${t('accountLogout')}</button>`:''}${mode==='login'?`<button class="text-btn" data-account-mode="register">${t('accountCreate')}</button><button class="text-btn" data-account-mode="help">${t('accountForgotPassword')}</button>`:`<button class="text-btn" data-account-mode="${signed && !account.expired?'manage':'login'}">${t('back')}</button>`}</div>`;
    const result=await dialog(content,finish=>{
      let busy=false;
      const run=async work=>{
        if(busy)return;busy=true;const controls=$$('button,input',modal).map(control=>({control,disabled:control.disabled}));controls.forEach(({control})=>control.disabled=true);const error=$('#account-error',modal);error.hidden=true;
        try{await work();}catch(err){error.textContent=message(err);error.hidden=false;}finally{busy=false;controls.filter(({control})=>control.isConnected).forEach(({control,disabled})=>control.disabled=disabled);}
      };
      modal.oncancel=event=>{event.preventDefault();if(!busy)finish(false);};
      modal.onclick=event=>{
        if(busy)return;
        const navigation=event.target.closest('[data-account-mode]'),command=event.target.closest('[data-account-command]');
        if(event.target.closest('[data-account-close]')){finish(false);return;}
        if(navigation){finish({mode:navigation.dataset.accountMode});return;}
        if(command)run(async()=>{
          const value=command.dataset.accountCommand;if(value==='sessions'){finish({mode:'sessions'});return;}
          if(value==='logout'){await account.logout();finish(false);return;}
          if(value==='import'){const transferred=await account.importGuest();await ranking.sync(true);if(transferred!==false)toast(t('accountImportDone'));}
          else{await account.sync();await ranking.sync(true);if(!account.user){finish(false);return;}toast(t('accountSynced'));}
          finish({mode:'manage'});
        });
      };
      modal.onsubmit=event=>{
        if(event.target.id!=='account-form')return;event.preventDefault();if(busy)return;
        const loginId=$('#account-login-id',modal)?.value,password=$('#account-password',modal).value,confirmation=$('#account-confirm',modal)?.value,name=$('#account-display-name',modal)?.value,enabled=$('#account-listed',modal)?.checked,currentPassword=$('#account-current-password',modal)?.value;
        run(async()=>{
          if(confirmation!==undefined && confirmation!==password)throw new Error('accountPasswordMismatch');
          if(register)await account.register({loginId,password,name,enabled});
          else if(change)await account.changePassword(currentPassword,password);
          else await account.login(loginId,password);
          event.target.reset();
          await ranking.sync(true).catch(()=>{});
          if(change)toast(t('accountPasswordChanged'));
          finish({mode:'manage'});
        });
      };
    });
    if(!result)return;
    if(result.mode==='sessions'){await sessionsDialog();mode='manage';continue;}
    mode=result.mode;
  }
}

function settingsContent() {
  return `<header class="settings-modal-header"><h2 id="modal-title" tabindex="-1">${t('settings')}</h2><button type="button" class="icon-btn modal-close" data-dialog="cancel" aria-label="${t('close')}">${icon('close')}</button></header><section class="settings-section" id="account-settings">${accountSettingsContent()}</section><div class="settings-section"><label for="theme-choice">${t('appearance')}<select id="theme-choice">${['auto','light','dark'].map(value=>`<option value="${value}" ${themeChoice===value?'selected':''}>${t(value)}</option>`).join('')}</select></label>${['light','dark'].map(mode=>`<label for="${mode}-palette">${t(mode==='light'?'lightTheme':'darkTheme')}<select id="${mode}-palette">${paletteChoices[mode].map(value=>`<option value="${value}" ${(mode==='light'?lightPalette:darkPalette)===value?'selected':''}>${t('palette_'+(value==='default'?mode+'_default':value))}</option>`).join('')}</select></label>`).join('')}<label for="settings-language">${t('language')}<select id="settings-language"><option value="auto" ${languageChoice==='auto'?'selected':''}>${t('auto')}</option><option value="en" ${languageChoice==='en'?'selected':''}>English</option><option value="ja" ${languageChoice==='ja'?'selected':''}>日本語</option></select></label><button class="btn ghost" data-settings-sound aria-pressed="${soundEnabled}">${icon(soundEnabled?'sound':'mute')}${t(soundEnabled?'soundOn':'soundOff')}</button></div><section class="settings-section" id="ranking-settings" aria-labelledby="ranking-settings-title" data-state="${e(rankingSettingsSignature())}">${rankingSettingsContent()}</section>${settingsDataContent()}<section class="settings-section settings-admin" id="admin-controls" aria-labelledby="admin-settings-title" data-state="${e(adminSignature())}">${adminSettingsContent()}</section><p class="app-version" dir="ltr">wordnest v${e(APP_VERSION)}</p>`;
}
async function settingsDialog() {
  let scroll=0;
  while(true){
    state.adminError='';
    const action=await dialog(settingsContent(),finish=>{
      modal.scrollTop=scroll;
      modal.onchange=event=>{
        if(event.target.tagName==='SELECT' && event.target.value===({'theme-choice':themeChoice,'light-palette':lightPalette,'dark-palette':darkPalette,'settings-language':languageChoice})[event.target.id])return;
        if(event.target.id==='theme-choice'){themeChoice=event.target.value;storage.set('wordnest-theme',themeChoice);applyTheme();}
        else if(event.target.id==='light-palette'){lightPalette=event.target.value;storage.set('wordnest-light-palette',lightPalette);applyTheme();}
        else if(event.target.id==='dark-palette'){darkPalette=event.target.value;storage.set('wordnest-dark-palette',darkPalette);applyTheme();}
        else if(event.target.id==='settings-language'){languageChoice=event.target.value;storage.set('wordnest-language',languageChoice);setLanguage();render();modal.innerHTML=settingsContent();$('#modal-title',modal)?.focus({preventScroll:true});}
      };
      modal.onclick=event=>{
        const deletion=event.target.closest('[data-delete-learning]');
        if(event.target.closest('[data-account-open]')){finish('account');return;}
        if(event.target.closest('[data-ranking-private-name]')){finish('private-name');return;}
        if(event.target.closest('[data-ranking-settings]')){finish(ranking.preferences()?.choice==='joined'?'ranking-off':'ranking-name');return;}
        if(deletion){finish({deleteData:deletion.dataset.deleteLearning,scroll:modal.scrollTop});return;}
        if(event.target.closest('[data-admin-elevate]')){finish('elevate');return;}
        if(event.target.closest('[data-admin-lock]')){finish('lock');return;}
        if(event.target.closest('[data-dialog]')){finish(false);return;}
        if(event.target.closest('[data-settings-sound]')){toggleSound();modal.innerHTML=settingsContent();$('#modal-title',modal)?.focus({preventScroll:true});return;}
      };
    });
    if(action==='elevate'){await elevateAdministrator();continue;}
    if(action==='account'){await accountDialog();continue;}
    if(action==='private-name'){await rankingNameDialog(false,true);continue;}
    if(action==='ranking-name'){await rankingNameDialog();continue;}
    if(action==='ranking-off'){ranking.decline().then(()=>{if(state.route==='rankings')refreshRankings(false);}).catch(error=>toast(message(error)));continue;}
    if(action?.deleteData){scroll=action.scroll;await deleteLearningData(action.deleteData);continue;}
    if(action==='lock' && state.authenticated)await actions.logout();
    return;
  }
}
async function exportDialog() {
  if(state.route!=='edit' || !state.authenticated)return;
  function content(){return `<button class="icon-btn modal-close" data-dialog="cancel" aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1">${t('export')}</h2><p>${t('selectionHelp')}</p><button class="text-btn" data-export-all>${t(state.selected.size===state.sets.length?'clearSelection':'selectAll')}</button><div class="import-list">${state.sets.map(s=>`<div class="import-item"><label><input type="checkbox" data-export-id="${e(s.id)}" ${state.selected.has(s.id)?'checked':''}><span><strong>${e(s.title)}</strong><small>${t('wordsCount',{n:s.words.length})}</small></span></label></div>`).join('')}</div><div class="modal-actions"><button class="btn ghost" data-dialog="cancel">${t('cancel')}</button><button class="btn primary" id="export-confirm" ${!state.selected.size?'disabled':''}>${t('exportSelected')} (${state.selected.size})</button></div>`;}
  await dialog(content(),finish=>{
    modal.onchange=event=>{
      const id=event.target.dataset.exportId;if(!id)return;
      if(event.target.checked)state.selected.add(id);else state.selected.delete(id);
      const button=$('#export-confirm',modal);button.disabled=!state.selected.size;button.textContent=`${t('exportSelected')} (${state.selected.size})`;
    };
    modal.onclick=event=>{
      if(event.target.closest('[data-dialog]')){finish(false);return;}
      if(event.target.closest('[data-export-all]')){state.selected=state.selected.size===state.sets.length?new Set():new Set(state.sets.map(s=>s.id));modal.innerHTML=content();$('#modal-title',modal)?.focus({preventScroll:true});return;}
      if(event.target.closest('#export-confirm') && state.selected.size){exportSets(state.sets.filter(s=>state.selected.has(s.id)));finish(true);}
    };
  });
}
async function importDialog() {
  if(state.route!=='edit' || !state.authenticated)return;
  if(!await discardGuard())return;
  let imported=[],sources=[],selected=new Set(),busy=false,readRevision=0;
  await dialog(`<button class="icon-btn modal-close" data-dialog="cancel" aria-label="${t('close')}">${icon('close')}</button><h2 id="modal-title" tabindex="-1">${t('importTitle')}</h2><p>${t('importHelp')}</p><label class="file-picker">${t('chooseFiles')}<small>${t('fileHint')}</small><input type="file" id="import-files" accept=".json,.zip,application/json,application/zip" multiple></label><div id="import-preview"></div><p class="error" id="import-error" role="alert" hidden></p><div class="modal-actions"><button class="btn ghost" data-dialog="cancel">${t('cancel')}</button><button class="btn primary" id="import-confirm" disabled>${t('import')}</button></div>`,finish=>{
    const error=$('#import-error',modal),preview=$('#import-preview',modal),submit=$('#import-confirm',modal),picker=$('#import-files',modal);
    const currentRead=revision=>revision===readRevision && picker.isConnected && modal.open;
    function updatePreview(){
      const titles=imported.map(set=>normalize(set.title)),duplicate=titles.some(title=>state.sets.some(set=>normalize(set.title)===title)) || new Set(titles).size<titles.length;
      preview.innerHTML=imported.length?`<p>${t('importReady',{n:imported.length,words:imported.reduce((n,set)=>n+set.words.length,0)})}</p><p>${t('importedSelection')}</p>${duplicate?`<p class="notice">${t('importDuplicateTitle')}</p>`:''}<div class="actions"><button class="text-btn" id="import-all">${t(selected.size===imported.length?'clearSelection':'selectAll')}</button></div><div class="import-list">${imported.map((set,index)=>`<div class="import-item import-entry"><label><input type="checkbox" data-import="${index}" ${selected.has(index)?'checked':''}><span><strong>${e(set.title)}</strong><small>${e(sources[index])}</small><small>${t('wordsCount',{n:set.words.length})}</small></span></label><details class="import-inspect" data-import-inspect="${index}"><summary>${t('importInspectWords')}</summary><ol></ol></details></div>`).join('')}</div>`:'';
      submit.disabled=!selected.size;submit.textContent=t('importConfirm',{n:selected.size});
    }
    picker.onchange=async event=>{
      if(busy)return;
      const revision=++readRevision,files=[...event.target.files];
      error.hidden=true;imported=[];sources=[];selected.clear();submit.disabled=true;preview.innerHTML=files.length?`<p role="status">${t('readingImport')}</p>`:'';
      if(!files.length)return;
      // Keep each read in its own batch: an older asynchronous read must never update a newer selection.
      const next=[],nextSources=[],append=(value,name)=>{const sets=parseImport(value);next.push(...sets);nextSources.push(...sets.map(()=>name));};
      try{
        if(files.length>100 || files.reduce((n,file)=>n+file.size,0)>8*1024*1024)throw new Error('tooLarge');
        let totalBytes=0;
        for(const file of files){
          if(/\.zip$/i.test(file.name)){
            const bytes=new Uint8Array(await file.arrayBuffer());let declared=0,count=0;
            const contents=unzipSync(bytes,{filter:entry=>{if(!/\.json$/i.test(entry.name) || entry.name.startsWith('__MACOSX/'))return false;declared+=entry.originalSize;count++;if(declared+totalBytes>1900000 || count>100)throw new Error('tooLarge');return true;}});
            const entries=Object.entries(contents);if(!entries.length)throw new Error('invalidImport');
            for(const [name,bytes] of entries){totalBytes+=bytes.length;if(totalBytes>1900000)throw new Error('tooLarge');append(JSON.parse(strFromU8(bytes)),file.name+' / '+name);}
          }else if(/\.json$/i.test(file.name)){
            totalBytes+=file.size;if(totalBytes>1900000)throw new Error('tooLarge');append(JSON.parse(await file.text()),file.name);
          }else throw new Error('invalidImport');
        }
        if(!next.length || next.length>100)throw new Error('invalidImport');
        if(strToU8(JSON.stringify({sets:next})).length>2*1024*1024)throw new Error('tooLarge');
        if(!currentRead(revision))return;
        imported=next;sources=nextSources;selected=new Set(imported.map((_,index)=>index));updatePreview();
      }catch(err){
        if(!currentRead(revision))return;
        imported=[];sources=[];selected.clear();preview.innerHTML='';error.textContent=messages.en[err.message]?message(err):t('invalidImport');error.hidden=false;submit.disabled=true;
      }
    };
    preview.addEventListener('toggle',event=>{
      const details=event.target;if(!details.matches('details[data-import-inspect]') || !details.open || details.dataset.loaded)return;
      const set=imported[Number(details.dataset.importInspect)];if(!set)return;
      $('ol',details).innerHTML=set.words.map(word=>`<li><strong>${e(word.english)}</strong><span>${e(word.meaning)}</span>${word.ipa?`<small class="import-ipa" lang="en-fonipa">[${ipaMarkup(word)}]</small>`:''}${word.explanation?`<small>${e(word.explanation)}</small>`:''}</li>`).join('');details.dataset.loaded='true';
    },true);
    preview.onclick=event=>{if(busy)return;if(event.target.id==='import-all'){selected=selected.size===imported.length?new Set():new Set(imported.map((_,index)=>index));updatePreview();}};
    preview.onchange=event=>{if(busy)return;if(event.target.dataset.import!==undefined){const index=Number(event.target.dataset.import);if(event.target.checked)selected.add(index);else selected.delete(index);submit.disabled=!selected.size;submit.textContent=t('importConfirm',{n:selected.size});}};
    submit.onclick=async()=>{
      if(busy || !selected.size)return;
      const requested=structuredClone(imported.filter((_,index)=>selected.has(index)));
      busy=true;readRevision++;submit.disabled=true;submit.textContent=t('importing');error.hidden=true;modal.oncancel=event=>event.preventDefault();$$('[data-dialog]',modal).forEach(button=>button.disabled=true);picker.disabled=true;$$('input,button',preview).forEach(element=>element.disabled=true);
      try{
        const data=await api('/api/sets',{method:'POST',body:JSON.stringify({sets:requested})});
        let matches=false;try{matches=Array.isArray(data.sets) && JSON.stringify(data.sets.map(validateSet))===JSON.stringify(requested.map(validateSet));}catch{}
        if(!matches)throw new Error('importMismatch');
        state.sets.unshift(...data.sets);synchronizeSetOrder(data);state.dirty=false;state.draft=structuredClone(data.sets[0]);state.error='';toast(t('importDone',{n:data.sets.length}));finish(true);render();
      }catch(err){
        error.textContent=message(err);error.hidden=false;busy=false;const mismatch=err.message==='importMismatch';submit.disabled=mismatch;submit.textContent=t('importConfirm',{n:selected.size});$$('[data-dialog]',modal).forEach(button=>button.disabled=false);picker.disabled=mismatch;$$('input,button',preview).forEach(element=>element.disabled=mismatch);modal.oncancel=event=>{event.preventDefault();finish(false);};
      }
    };
  });
  readRevision++;render();
}
function submitAnswer(answer,skipped=false,forceTimeout=false) {
  const qz=state.quiz;if(!qz || state.screen!=='quiz' || qz.answers[qz.index])return;
  qz.remainingMs=timeLeft(qz);const timedOut=forceTimeout || qz.remainingMs<=0;
  if(timedOut)qz.remainingMs=0;
  stopQuizClock();
  const q=qz.questions[qz.index],correct=!timedOut && !skipped && isCorrect(q,answer,qz.mode);
  qz.answers[qz.index]={answer:answer.trim(),correct,timedOut};learning.answer(correct,timedOut?qz.deadline:Date.now());personal.answer(q.sources,correct);render();play(correct?'correct':'incorrect');
}
let confettiFrame=0;
function confetti() {
  cancelAnimationFrame(confettiFrame);const canvas=$('#confetti'),ctx=canvas.getContext('2d');if(!ctx)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const width=innerWidth,height=innerHeight,ratio=Math.min(devicePixelRatio||1,2);canvas.width=width*ratio;canvas.height=height*ratio;ctx.scale(ratio,ratio);
  const colors=['#e9603b','#719168','#e6b451','#93aac2','#b69bc0'];const pieces=Array.from({length:160},()=>({x:Math.random()*width,y:-Math.random()*height*.9-20,v:1.8+Math.random()*3,w:4+Math.random()*5,angle:Math.random()*6.3,drift:Math.random()*2-1,color:colors[Math.floor(Math.random()*colors.length)]}));let start;
  function draw(time){if(!start)start=time;ctx.clearRect(0,0,width,height);const elapsed=time-start;for(const p of pieces){p.x+=p.drift;p.y+=p.v;p.angle+=.045;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.fillStyle=p.color;ctx.globalAlpha=elapsed>4500?Math.max(0,1-(elapsed-4500)/1200):1;ctx.fillRect(-p.w/2,-p.w/2,p.w,p.w*.55);ctx.restore();}if(elapsed<5700)confettiFrame=requestAnimationFrame(draw);else ctx.clearRect(0,0,width,height);}confettiFrame=requestAnimationFrame(draw);
}
const actions={
  settings:settingsDialog,
  'ranking-name':()=>rankingNameDialog(),
  'ranking-category':rankingCategoryDialog,
  'check-management':checkLearnerManagement,
  'admin-approve':approveAdministrator,
  'admin-audit':auditDialog,
  'admin-deletions':pendingDeletionsDialog,
  'admin-notify':notifyLearnerDialog,
  'admin-sessions':button=>sessionsDialog(button.dataset.id),
  'admin-permission':changeAdministratorPermission,
  'admin-refresh':()=>refreshAdministration(),
  'admin-more':()=>refreshAdministration(true),
  'admin-remove':removeRankingParticipant,
  'admin-account':manageAdministratorAccount,
  'admin-erase':eraseLearner,
  'admin-stats':button=>{if(!state.authenticated || state.route!=='admin')return;if(state.adminStatsId!==button.dataset.id)state.calendars.admin={month:null,date:null};state.adminStatsId=button.dataset.id;return refreshAdministratorStats();},
  'admin-stats-refresh':()=>refreshAdministratorStats(),
  'admin-stats-back':()=>{administratorStatsRequest++;state.adminStats=null;state.adminStatsId=null;state.adminStatsBusy=false;state.adminStatsError='';render();},
  'ranking-refresh':()=>refreshRankings(),
  'calendar-month'(button){const scope=button.dataset.calendarScope,source=calendarSource(scope);if(!source)return;const view=state.calendars[scope],{current,first}=calendarBounds(source.days,source.today),offset=Number(button.dataset.offset);if(![-1,1].includes(offset))return;const month=shiftCalendarMonth(view.month,offset);if(month<first || month>current)return;view.month=month;view.date=null;render();},
  'calendar-day'(button){const scope=button.dataset.calendarScope,source=calendarSource(scope);if(!source)return;const view=state.calendars[scope],date=button.dataset.date;if(!studyCalendar(view.month,source.days,Date.now(),source.today).cells.some(day=>day?.date===date && !day.future))return;view.date=date;render();},
  'library-tab'(button){state.libraryTab=button.dataset.tab;state.listLimit=100;state.collection=null;render();},
  'weak-scope'(button){state.weakScope=button.dataset.scope;state.listLimit=100;render();},
  'weak-mode'(button){state.weakMode=button.dataset.mode;state.weakSetId=null;state.listLimit=100;render();},
  'weak-select-all'(){const selected=weakSetIds();state.weakIds=selected.size===state.sets.length?new Set():new Set(state.sets.map(set=>set.id));state.listLimit=100;render();},
  'more-words'(){state.listLimit+=100;render();},
  favorite(button){const word=findCatalogWord(state.sets,button.dataset.wordKey);if(!word)return;personal.toggleFavorite(word.wordKey);render();if(modal.open)$$('[data-action="favorite"]',modal).forEach(button=>{const ref=findCatalogWord(state.sets,button.dataset.wordKey);if(ref)button.outerHTML=favoriteButton(ref,button.dataset.showWord==='true');});},
  'word-detail':wordDetail,
  'start-collection'(button){state.collection=buildCollection(button.dataset.kind);state.activity=button.dataset.activity;state.error='';state.order='original';state.setId=null;if(state.collection.kind==='weak'){state.mode=state.collection.mode;prepareCount();state.screen=state.activity==='cards'?'order':'count';}else state.screen='mode';render();window.scrollTo(0,0);},
  'manage-sets':manageSetsDialog,
  sound(){toggleSound();render();},
  async reload(){if(!await discardGuard())return;state.dirty=false;state.draft=null;state.selected.clear();state.loaded=false;state.screen='home';state.quiz=null;await load();},
  open(button){state.collection=null;state.setId=button.dataset.id;state.screen='activity';state.cards=null;state.error='';render();window.scrollTo(0,0);},
  account(){accountDialog();},
  'back-home'(){ranking.sync().catch(()=>{});state.collection=null;state.screen='home';state.quiz=null;state.cards=null;cancelAnimationFrame(confettiFrame);const c=$('#confetti');c.getContext('2d')?.clearRect(0,0,c.width,c.height);render();window.scrollTo(0,0);},
  'back-activity'(){if(state.collection){actions['back-home']();return;}state.screen='activity';state.error='';render();},
  activity(button){state.activity=button.dataset.activity;state.screen='mode';state.order='original';state.error='';render();},
  order(button){state.order=button.dataset.order;render();},
  'start-cards'(){state.cards={...bookmarks.start(cardContext(),activeCards(),state.mode,state.order),title:activeTitle()};state.screen='cards';render();window.scrollTo(0,0);},
  'resume-cards'(){const deck=savedCardDeck();if(!deck){render();return;}state.mode=deck.mode;state.order=deck.order;state.cards={...deck,title:activeTitle()};bookmarks.save(state.cards);state.screen='cards';render();window.scrollTo(0,0);},
  'back-order'(){state.screen='order';state.cards=null;render();},
  'insert-ipa':insertIpa,
  'ipa-group':changeIpaGroup,
  'ipa-shift':toggleIpaShift,
  'speak-card':speakCard,
  'speak-quiz':speakQuiz,
  'flip-card':flipCard,
  'next-card'(){moveCard(1);},
  'previous-card'(){moveCard(-1);},
  'back-mode'(){if(state.collection?.kind==='weak'){actions['back-home']();return;}state.screen='mode';state.error='';render();},
  mode(button){state.mode=button.dataset.mode;if(state.activity==='cards'){state.screen='order';render();return;}state.screen='count';prepareCount();render();},
  count(button){const value=button.dataset.count;state.custom=value==='custom';if(!state.custom){state.countChoice=value==='all'?'all':Number(value);state.count=value==='all'?activePool().length:Number(value);}state.error='';render();},
  start(){const max=activePool().length,count=state.custom?Number(state.customValue):state.count;if(!Number.isInteger(count)||count<1||count>max){state.error=t('invalidCount',{n:max});render();return;}try{const set=currentSet(),origin=state.collection?.kind || 'set';state.quiz={origin,setId:origin==='set'?set.id:null,setKey:origin==='set'?studyKey(set):null,allSelected:origin==='set' && !state.custom && state.countChoice==='all' && count===max,title:activeTitle(),mode:state.mode,questions:quizFromPool(activePool(),state.mode,count,activeMeanings(),state.collection?globalWordBank():set.words.map(word=>({...word,setId:set.id}))),index:0,answers:[],typed:''};state.screen='quiz';state.error='';startQuestionClock();render();window.scrollTo(0,0);}catch(err){state.error=message(err);render();}},
  answer(button){submitAnswer(state.quiz.questions[state.quiz.index].options[Number(button.dataset.option)]);},
  skip(){submitAnswer('',true);},
  next(){const qz=state.quiz;if(!qz.answers[qz.index])return;if(qz.index===qz.questions.length-1){state.screen='result';ranking.sync(true).catch(()=>{});const perfect=qz.answers.length===qz.questions.length && qz.answers.every(a=>a.correct);if(perfect)recordQuizClear(qz);render();if(perfect){play('confetti');confetti();}window.scrollTo(0,0);}else{qz.index++;qz.typed='';startQuestionClock();render();window.scrollTo(0,0);}},
  async quit(){if(await confirmDialog('quitTitle',t('quitHelp'),'confirmQuit'))actions['back-home']();},
  'retry-mistakes'(){
    const previous=state.quiz;if(state.screen!=='result' || !previous)return;
    const missed=previous.questions.filter((_,index)=>previous.answers[index] && !previous.answers[index].correct);
    if(!missed.length)return;
    const retryPool=shuffle(missed).map(question=>structuredClone(question));
    const questions=previous.mode==='en-ja'?balanceAnswerPositions(retryPool):retryPool;
    state.quiz={origin:previous.origin,setId:previous.setId,setKey:previous.setKey,allSelected:previous.allSelected,title:previous.title,mode:previous.mode,questions,index:0,answers:[],typed:'',isRetry:true};
    state.screen='quiz';state.error='';startQuestionClock();render();window.scrollTo(0,0);
  },
  again(){if(state.collection){state.collection=buildCollection(state.collection.kind);if(!activePool().length){actions['back-home']();return;}prepareCount();}state.screen='count';state.quiz=null;state.error='';render();window.scrollTo(0,0);},
  'select-all'(){state.selected=state.selected.size===state.sets.length?new Set():new Set(state.sets.map(s=>s.id));render();},
  'export-selected'(){exportSets(state.sets.filter(s=>state.selected.has(s.id)));},
  'export-draft'(){exportSets([state.draft]);},
  'toggle-publication'(){if(state.saving)return;state.draft.published=state.draft.published===false;markDirty();render();},
  async new(){if(!await discardGuard())return;state.draft={title:t('newTitle'),published:false,words:[{english:'',meaning:'',explanation:''}]};state.dirty=true;state.error='';render();},
  async 'edit-set'(button){if(state.draft?.id===button.dataset.id)return;if(!await discardGuard())return;state.draft=structuredClone(state.sets.find(s=>s.id===button.dataset.id));state.dirty=false;state.error='';render();},
  'nav-toggle'(){if(wideNav()){state.navCollapsed=!navCollapsed();storage.set(NAV_KEY,state.navCollapsed?'1':'0');}else state.navOpen=!state.navOpen;syncNav();},
  'nav-close'(){closeNav();},
  'add-word'(){state.draft.words.push({english:'',meaning:'',explanation:''});markDirty();render();const index=state.draft.words.length-1;$(`#word-${index}-english`)?.focus({preventScroll:true});$(`#word-${index}-english`)?.scrollIntoView({block:'center',behavior:'auto'});},
  async 'remove-word'(button){if(!await confirmDialog('removeTitle',t('removeHelp'),'remove',true))return;state.draft.words.splice(Number(button.dataset.index),1);markDirty();render();},
  async save(){if(state.saving)return;try{const data={...validateSet(state.draft),published:state.draft.published!==false},typingModes=state.draft.words.map(word=>ipaTypingModes.get(word)||false);state.saving=true;state.error='';render();let saved;if(state.draft.id){saved=(await api(`/api/sets/${state.draft.id}`,{method:'PUT',body:JSON.stringify({...data,revision:state.draft.revision})})).set;state.sets=state.sets.map(s=>s.id===saved.id?saved:s);}else{const response=await api('/api/sets',{method:'POST',body:JSON.stringify(data)});saved=response.sets[0];state.sets.unshift(saved);synchronizeSetOrder(response);}state.draft=structuredClone(saved);state.draft.words.forEach((word,index)=>ipaTypingModes.set(word,typingModes[index]));state.dirty=false;toast(t('saved'));}catch(err){state.error=message(err);}finally{state.saving=false;render();}},
  async delete(){const draft=state.draft;if(!await confirmDialog('deleteTitle',t('deleteHelp',{title:draft.title}),'delete',true))return;state.saving=true;render();try{await deleteSavedSet(draft);}catch(err){state.error=message(err);}finally{state.saving=false;render();}},
  async logout(){if(!await discardGuard())return;try{await api('/api/logout',{method:'POST'});state.authenticated=false;state.adminRole=null;state.administratorId=null;state.adminAccessList=null;state.adminData=null;state.adminStats=null;state.adminStatsId=null;restrictSetsToPublic();state.draft=null;state.dirty=false;state.error='';render();}catch(err){toast(message(err));}},
  import:importDialog,
  export:exportDialog,
};
let cardGesture=null, suppressFlipUntil=0;
document.addEventListener('pointerdown',event=>{
  const target=event.target.closest('.flashcard');
  if(event.target.closest('[data-action="speak-card"]'))return;
  if(!target || state.screen!=='cards' || modal.open || event.isPrimary===false || event.button>0)return;
  cardGesture={target,id:event.pointerId,x:event.clientX,y:event.clientY};
});
document.addEventListener('pointermove',event=>{
  const gesture=cardGesture;if(!gesture || event.pointerId!==gesture.id)return;
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
  if(Math.abs(dx)>12 && Math.abs(dx)>Math.abs(dy)*1.2){
    event.preventDefault();
    try{gesture.target.setPointerCapture?.(event.pointerId);}catch{}
    gesture.target.style.transform=`translateX(${Math.max(-80,Math.min(80,dx*.4))}px) rotate(${Math.max(-3,Math.min(3,dx*.015))}deg)`;
  }
},{passive:false});
function finishCardGesture(event,cancelled=false){
  const gesture=cardGesture;if(!gesture || event.pointerId!==gesture.id)return;
  cardGesture=null;gesture.target.style.transform='';
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
  if(cancelled || Math.abs(dx)>12 || Math.abs(dy)>12)suppressFlipUntil=Date.now()+400;
  if(cancelled || !gesture.target.isConnected || state.screen!=='cards' || modal.open)return;
  if(Math.abs(dx)>=48 && Math.abs(dx)>Math.abs(dy)*1.2)moveCard(dx<0?1:-1);
}
document.addEventListener('pointerup',event=>finishCardGesture(event));
document.addEventListener('pointercancel',event=>finishCardGesture(event,true));
document.addEventListener('keydown',event=>{
  if(event.target.closest('[data-action="speak-card"]'))return;
  if(state.screen!=='cards' || modal.open || event.altKey || event.metaKey || event.ctrlKey || event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
  if(event.key==='ArrowLeft' || event.key==='ArrowRight'){event.preventDefault();moveCard(event.key==='ArrowRight'?1:-1);}
  else if((event.key===' ' || event.key==='Enter') && (event.target===document.body || event.target.closest('.flashcard'))){event.preventDefault();if(!event.repeat)flipCard();}
});
document.addEventListener('focusin',event=>{if(event.target.matches('[data-field="ipa"]'))showIpaPalette(event.target);});
document.addEventListener('focusout',event=>{if(event.target===activeIpaInput){ipaSelection(event.target);hideIpaPalette();}});
document.addEventListener('selectionchange',()=>{if(document.activeElement?.matches('[data-field="ipa"]'))ipaSelection(document.activeElement);});
document.addEventListener('select',event=>{if(event.target.matches('[data-field="ipa"]'))ipaSelection(event.target);},true);
document.addEventListener('beforeinput',event=>{
  const input=event.target.closest('[data-field="ipa"]');if(!input || !state.draft)return;
  if(['insertParagraph','insertLineBreak'].includes(event.inputType)){event.preventDefault();return;}
  if(event.inputType?.startsWith('format')){event.preventDefault();return;}
  if(['historyUndo','historyRedo'].includes(event.inputType) && event.cancelable && undoIpaEdit(input,event.inputType==='historyRedo')){event.preventDefault();return;}
  let [start,end]=ipaSelection(input);const target=event.getTargetRanges?.()[0];
  if(target && input.contains(target.startContainer) && input.contains(target.endContainer)){
    const prefix=document.createRange();prefix.selectNodeContents(input);prefix.setEnd(target.startContainer,target.startOffset);start=prefix.toString().length;prefix.setEnd(target.endContainer,target.endOffset);end=prefix.toString().length;
  }
  if(!event.isComposing && event.cancelable && typeof event.data==='string' && event.inputType?.startsWith('insert') && input.textContent.length-(end-start)+event.data.length>200){event.preventDefault();toast(t('invalidIpa'));return;}
  ipaEdits.set(input,{start,end,inputType:event.inputType,italic:ipaTypingItalic(input)});
});
document.addEventListener('compositionstart',event=>{const input=event.target.closest('[data-field="ipa"]');if(input)ipaComposing.add(input);});
document.addEventListener('compositionend',event=>{const input=event.target.closest('[data-field="ipa"]');if(input){ipaComposing.delete(input);setTimeout(()=>{if(input.isConnected && !ipaComposing.has(input))updateIpaInput(input);},0);}});
function pasteIpaText(input,text){
  if(!text)return;
  const [start,end]=ipaSelection(input),available=200-input.textContent.length+end-start;
  const value=limitIpaText(text.replace(/[\r\n\t]+/g,' ').replace(/[\u0000-\u001f\u007f]/g,''),available);if(value)replaceIpaSelection(input,value);
}
document.addEventListener('paste',event=>{const input=event.target.closest('[data-field="ipa"]');if(!input)return;event.preventDefault();pasteIpaText(input,event.clipboardData?.getData('text/plain')||'');});
document.addEventListener('drop',event=>{
  const input=event.target.closest('[data-field="ipa"]');if(!input)return;event.preventDefault();
  const point=document.caretPositionFromPoint?.(event.clientX,event.clientY),range=point?null:document.caretRangeFromPoint?.(event.clientX,event.clientY);input.focus({preventScroll:true});
  if(point && input.contains(point.offsetNode)){const r=document.createRange();r.setStart(point.offsetNode,point.offset);r.collapse(true);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(r);}
  else if(range && input.contains(range.startContainer)){const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);}
  pasteIpaText(input,event.dataTransfer?.getData('text/plain')||'');
});
document.addEventListener('keydown',event=>{
  const input=event.target.closest('[data-field="ipa"]');if(!input || event.isComposing || ipaComposing.has(input))return;
  if(event.key==='Enter'){event.preventDefault();return;}
  if(!(event.ctrlKey || event.metaKey) || event.altKey || !state.authenticated || state.route!=='edit')return;
  if(event.key.toLowerCase()==='i')event.preventDefault(); // Keep native selection formatting disabled.
  else if(event.key.toLowerCase()==='z' && undoIpaEdit(input,event.shiftKey))event.preventDefault();
});
// Keep the caret and mobile keyboard while holding a key or selecting a variant.
document.addEventListener('pointerdown',beginIpaPress,true);
document.addEventListener('pointermove',moveIpaPress,{capture:true,passive:false});
document.addEventListener('pointerup',event=>finishIpaPress(event),true);
document.addEventListener('pointercancel',event=>finishIpaPress(event,true),true);
document.addEventListener('lostpointercapture',event=>finishIpaPress(event,true),true);
document.addEventListener('contextmenu',event=>{
  const button=event.target.closest('[data-ipa-variants]');
  if(event.target.closest('.ipa-variants'))event.preventDefault();
  if(!button || document.activeElement!==activeIpaInput)return;
  event.preventDefault();if(!ipaVariants){const opened=openIpaVariants(button);if(ipaPress)ipaPress.opened=opened;}
});
document.addEventListener('click',event=>{
  if(ipaSuppressedClick?.button===event.target.closest('[data-ipa-symbol]') && Date.now()<ipaSuppressedClick.until){event.preventDefault();event.stopImmediatePropagation();ipaSuppressedClick=null;}
},true);
document.addEventListener('keydown',event=>{if(event.key==='Escape' && (ipaVariants || ipaPress)){event.preventDefault();closeIpaVariants();}});
document.addEventListener('scroll',closeIpaVariants,{capture:true,passive:true});
window.addEventListener('resize',closeIpaVariants);
window.visualViewport?.addEventListener('resize',closeIpaVariants);
window.visualViewport?.addEventListener('scroll',closeIpaVariants);
document.addEventListener('mousedown',event=>{if(event.button===0 && event.target.closest('button,a'))event.preventDefault();},true);
document.addEventListener('click',async event=>{
  const ipaLabel=event.target.closest('.ipa-label');if(ipaLabel){const input=ipaLabel.closest('.ipa-editor').querySelector('[data-field="ipa"]'),selection=ipaSelections.get(input)||[input.textContent.length,input.textContent.length];input.focus({preventScroll:true});selectIpa(input,...selection);return;}
  const pressed=event.target.closest('button,a');if(pressed && document.activeElement===pressed)pressed.blur();
  const nav=event.target.closest('[data-nav]');if(nav){event.preventDefault();closeNav();await navigate(nav.dataset.nav);return;}
  const button=event.target.closest('[data-action]');
  if(!button && event.target.closest('.flashcard') && state.route==='home' && state.screen==='cards' && !modal.open){if(Date.now()>=suppressFlipUntil)flipCard();return;}
  if(button && !button.disabled){if(['new','import','export','export-draft','export-selected','manage-sets','toggle-publication','save','delete','add-word','remove-word','insert-ipa','ipa-group','ipa-shift'].includes(button.dataset.action) && (state.route!=='edit' || !state.authenticated))return;if(button.dataset.action==='flip-card' && Date.now()<suppressFlipUntil)return;try{await actions[button.dataset.action]?.(button);}catch(err){toast(message(err));}}
  if(event.detail>0 && event.target.closest('button'))document.activeElement?.closest('button')?.blur();
});
document.addEventListener('input',event=>{const el=event.target;if(el.id==='admin-search'){state.adminSearch=el.value;refreshAdministration();}else if(el.id==='word-search'){state.wordSearch=el.value;state.listLimit=100;render();}else if(el.id==='search'){state.search=el.value;render();}else if(el.id==='custom-count')state.customValue=el.value;else if(el.id==='typed-answer')state.quiz.typed=el.value;else if(el.id==='set-title'){state.draft.title=el.value;markDirty();}else if(el.dataset.word!==undefined){if(el.dataset.field==='ipa')updateIpaInput(el);else{state.draft.words[Number(el.dataset.word)][el.dataset.field]=el.value;markDirty();}}});
// Blur before change handlers redraw the app; never focus a committed native picker again.
document.addEventListener('change',event=>{
  const select=event.target;if(select.tagName!=='SELECT')return;
  select.blur();
  requestAnimationFrame(()=>{if(document.activeElement===select)select.blur();});
},true);
document.addEventListener('keyup',event=>{if(event.key==='Escape' && event.target.tagName==='SELECT')event.target.blur();});
document.addEventListener('change',event=>{const el=event.target;if(el.id==='admin-kind'){if(state.adminKind===el.value)return;state.adminKind=el.value;refreshAdministration();}else if(el.id==='admin-status'){if(state.adminStatus===el.value)return;state.adminStatus=el.value;refreshAdministration();}else if(el.id==='weak-set'){if(state.weakSetId===el.value)return;state.weakSetId=el.value;state.listLimit=100;render();}else if(el.id==='favorite-set'){if(state.favoriteSet===el.value)return;state.favoriteSet=el.value;state.listLimit=100;render();}else if(el.dataset.weakSet!==undefined){if(el.checked)state.weakIds.add(el.dataset.weakSet);else state.weakIds.delete(el.dataset.weakSet);state.listLimit=100;render();}else if(el.id==='language'){languageChoice=el.value;storage.set('wordnest-language',languageChoice);setLanguage();render();}else if(el.dataset.select){if(el.checked)state.selected.add(el.dataset.select);else state.selected.delete(el.dataset.select);render();}});
document.addEventListener('submit',async event=>{
  if(event.target.id==='answer-form'){event.preventDefault();if(!state.quiz.typed.trim())return;submitAnswer(state.quiz.typed);}
  if(event.target.id==='admin-login-form'){event.preventDefault();await submitAdmin(event.target);}
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'){stopEffects();stopSpeech();closeIpaVariants();}syncLearning();updateQuizClock();});
window.addEventListener('pageshow',()=>{syncLearning();updateQuizClock();});
window.addEventListener('pagehide',()=>{stopEffects();stopSpeech();closeIpaVariants();learning.setActive(false);ranking.flushOnExit();});
window.addEventListener('blur',()=>{stopSpeech();closeIpaVariants();learning.setActive(false);});
window.addEventListener('focus',()=>{syncLearning();if(account.user)ranking.sync(true).catch(()=>{});});
for(const type of ['pointerdown','click','keydown','input','scroll'])document.addEventListener(type,()=>{if(learning.active)learning.touch();},{capture:true,passive:true});
let rankingHeartbeatAt=0;
function learningHeartbeat(){learning.tick();learning.persist();if(Date.now()-rankingHeartbeatAt>=30000){rankingHeartbeatAt=Date.now();checkAdministratorAccess();checkLearnerManagement();ranking.sync().then(()=>{if(state.route==='rankings')refreshRankings(false);}).catch(()=>{});}if(state.route==='stats' && statsRenderedDay!==localDay(Date.now()))render();setTimeout(learningHeartbeat,1000);}
setTimeout(learningHeartbeat,1000);
window.addEventListener('storage',event=>{if((event.key?.startsWith('wordnest-learning-v1:') || event.key==='wordnest-reset-learning' || event.key===null) && state.route==='stats')render();});
window.addEventListener('storage',event=>{if(event.key==='wordnest-progress' && state.route==='home' && state.screen==='home')render();});
window.addEventListener('hashchange',()=>navigate(routeFromHash(),true));
document.addEventListener('keydown',event=>{if(event.key==='Escape' && state.navOpen && !modal.open){state.navOpen=false;syncNav();$('.nav-toggle')?.focus({preventScroll:true});}});
(typeof matchMedia==='function'?matchMedia('(min-width:1151px)'):null)?.addEventListener?.('change',()=>{state.navOpen=false;syncNav();});
window.addEventListener('beforeunload',event=>{learning.setActive(false);if(state.dirty||state.saving){event.preventDefault();event.returnValue='';}});
load();

window.addEventListener('storage',event=>{if(event.key?.startsWith('wordnest-personal-v1:') && state.route==='home' && state.screen==='home')render();});

window.addEventListener('storage',event=>{
  if(event.key==='wordnest-reset-learning'){learning.syncReset();if(state.route==='stats')render();}
  else if(['wordnest-reset-question','wordnest-reset-favorite'].includes(event.key)){personal.syncResets();if(state.route==='home')render();}
});

window.addEventListener('online',()=>account.initialize().then(()=>ranking.sync(true)).then(()=>{if(state.route==='rankings')refreshRankings(false);}).catch(()=>{}));
window.addEventListener('storage',event=>{if(event.key==='wordnest-ranking-v1' && !account.user && ranking.preferences()?.erased){account.clearErasedGuestTab();}if(event.key==='wordnest-ranking-v1' || event.key==='wordnest-reset-learning'){refreshRankingSettings();ranking.sync(true).then(()=>{if(state.route==='rankings')refreshRankings(false);}).catch(()=>{});if(state.route==='rankings')render();}});

window.addEventListener('storage',event=>{if((event.key?.startsWith('wordnest-cards-v1:') || event.key==='wordnest-reset-cards' || event.key===null) && state.route==='home' && ['mode','order'].includes(state.screen))render();});

window.addEventListener('storage',event=>{
  if(event.key==='wordnest-account-v1'){
    const user=account.cachedUser();if(user?.id!==account.user?.id){if(!user && account.guestSuccessor(account.user?.id)){account.convertDeletedAccount(account.user.id);}else{learning.setActive(false);account.user=user;account.expired=false;switchStudyAccount();}ranking.sync(true).catch(()=>{});}
  }else if(account.user && event.key?.startsWith(`wordnest-user:${account.user.id}:data:`)){
    personal.memory.clear();personal.syncResets();learning.syncReset();bookmarks.pending.clear();
    if(!learningScreen() && !modal.open && ['home','stats'].includes(state.route))render();
  }
});

window.addEventListener('online',checkAdministratorAccess);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkAdministratorAccess();});

window.addEventListener('online',checkLearnerManagement);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkLearnerManagement();});
