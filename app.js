/* Legacy Baseball club app: practice plans, schedule, drills, resources, help.
   Data lives in the artifact's shared database (collections: teams, players, plans,
   templates, events, drills, resources, settings). Without a database the app runs
   in a preview mode on sample data that is never saved. */
{
// ---------- small helpers ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = pYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const fmtLong = s => pYmd(s).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'});
const fmtMed = s => pYmd(s).toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric', year:'numeric'});
const fmtT = t => { if (!t || !/^\d{1,2}:\d{2}/.test(t)) return t || ''; const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`; };
const addMin = (t, n) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); const x = (h * 60 + m + (+n || 0)) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };
const safeUrl = u => /^https:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const Y0 = 2027, Y1 = 2050;
const clone = o => JSON.parse(JSON.stringify(o ?? null));
const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '') || (b.updatedAt || 0) - (a.updatedAt || 0);
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const ICON = {
  plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/></svg>',
  schedule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  drills: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M7 5.5c2 2 2 11 0 13M17 5.5c-2 2-2 11 0 13"/></svg>',
  resources: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.01"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  up: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  book: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  left: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
  arm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 18c4-1 6-4 8-8l3-5M15 5l4 2M12 10l5 3"/></svg>',
  slides: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'
};
const TABS = [['plan','Practice Plan'],['schedule','Schedule'],['drills','Drills'],['resources','Resources'],['help','Help']];
const CATS = ['Pitching','Hitting','Infield','Outfield','Catching','Baserunning','Throwing'];
const FIELDING = ['Infield','Outfield','Catching','Throwing'];
const RES_CATS = [['Throwing programs','arm'],['Presentations','slides'],['Documents & handouts','doc'],['Videos','video'],['Forms & links','link']];
const EV_TYPES = [['practice','Practice'],['game','Game'],['tournament','Tournament'],['other','Other / off day']];
const BOX = {
  warmup: {title:'Warm Up', list:'dl-warmup', sug:['High Knees','Butt Kicks','A-Skips','B-Skips','Carioca','Lateral Shuffle','Walking Lunge w/ Twist','Spiderman','Frankensteins','Inchworms','Build-Up Sprints']},
  tee: {title:'Tee Routine', list:'dl-tee', sug:['Walk Thrus','Step Backs','Hookems','High Tee','Low Tee','Oppo/Away','Pull/In','Middle/Middle']},
  soft: {title:'Soft Toss', list:'dl-soft', sug:['Top Hand','Bottom Hand','Rapid Fire','High/Low','In/Away','Two-Ball Call','Middle/Middle']},
  front: {title:'Front Toss', list:'dl-front', sug:['Middle/Middle','Oppo/Away','Pull/In','Ups and Downs','Off-Speed','Mixed']},
  custom: {title:'', list:'drill-list', sug:[]}
};
const WORK = {
  types: [['', 'Type of work'], ['pitching', 'Pitching'], ['hitting', 'Hitting'], ['fielding', 'Fielding'], ['baserunning', 'Baserunning']],
  hit: ['Tee', 'Self Toss', 'Front Toss', 'Machine', 'Coach BP', 'Live BP'],
  field: ['Infield', 'Outfield', 'Catching', 'Pitching'],
  pos: ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'],
  pit: ['Drill', 'Dry Work', 'Flat Ground', 'Short Box', 'Bullpen', 'Live'],
  throwing: ['Flat Ground', 'Short Box', 'Bullpen', 'Live'],
  rpe: [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100],
  tools: {
    'Plyo Ball': {equip: ['Plyo'], wt: ['100 g', '150 g', '225 g', '450 g', '1 kg', '2 kg']},
    'Baseball': {equip: [], wt: ['5 oz']},
    'Weighted Ball': {equip: [], wt: ['3 oz', '4 oz', '6 oz', '7 oz', '9 oz', '11 oz', '16 oz']},
    'PVC Pipe': {equip: [], wt: []},
    'Water Bag': {equip: ['Water bag', 'Water tube', 'Water vest'], wt: ['10 lb', '15 lb', '20 lb', '25 lb', '30 lb']},
    'Med Ball': {equip: ['Med ball', 'CVB + med ball'], wt: ['2 lb', '4 lb', '6 lb', '8 lb', '10 lb', '12 lb']},
    'Core Velocity Belt': {equip: ['CVB', 'CVB + water tube', 'CVB + med ball'], wt: []},
    'Bands / Arm Care': {equip: ['Arm care'], wt: ['Light', 'Medium', 'Heavy']},
    'Bodyweight': {equip: [], wt: []}
  },
  mix: ['Full Mix', 'FB Only', 'FB/CH Only', 'FB/BB Only']
};
const FIELD_CAT = {Infield: 'Infield', Outfield: 'Outfield', Catching: 'Catching'};
function workCat(w) {
  if (!w || !w.type) return 'All';
  if (w.type === 'fielding') return FIELD_CAT[w.field] || 'Fielding';
  return {pitching: 'Pitching', hitting: 'Hitting', baserunning: 'Baserunning'}[w.type];
}
const catList = c => c === 'All' ? 'drill-list' : 'dl-cat-' + c;
function workLine(w) {
  if (!w || !w.type) return '';
  if (w.type === 'hitting') return ['Hitting', w.hit].filter(Boolean).join(' · ');
  if (w.type === 'baserunning') return 'Baserunning';
  if (w.type === 'fielding') return ['Fielding', w.field, (w.pos || []).length ? w.pos.join(', ') : ''].filter(Boolean).join(' · ');
  const rpe = w.rpe && `RPE ${w.rpe}%`;
  if (!WORK.throwing.includes(w.pit)) {
    const vol = w.sets && w.reps ? `${w.sets} x ${w.reps}` : w.sets ? `${w.sets} sets` : w.reps ? `${w.reps} reps` : '';
    return ['Pitching', w.pit, w.tool, w.drill, w.weight, vol, rpe].filter(Boolean).join(' · ');
  }
  const sw = [w.stretch && `${w.stretch} stretch`, w.windup && `${w.windup} windup`].filter(Boolean).join(' / ');
  return ['Pitching', w.pit, w.pitches && `${w.pitches} pitches`, rpe, w.mix, sw].filter(Boolean).join(' · ');
}
const opt = (v, cur, label) => `<option value="${esc(v)}" ${String(v) === String(cur ?? '') ? 'selected' : ''}>${esc(label ?? v)}</option>`;
function workEditor(g, gi) {
  const w = g.work || {}, sel = (k, ph, list) => `<label class="f"><span>${ph}</span><select data-ed="gw" data-g="${gi}" data-k="${k}">${opt('', w[k], 'Select')}${list.map(x => opt(x, w[k])).join('')}</select></label>`;
  if (w.type === 'hitting') return `<div class="ed-work">${sel('hit', 'Hitting', WORK.hit)}</div>`;
  if (w.type === 'fielding') {
    const ps = w.pos || [];
    return `<div class="ed-work">${sel('field', 'Fielding', WORK.field)}
      <div class="f"><span>Positions</span><details class="msel"><summary><span class="msv">${esc(ps.length ? ps.join(', ') : 'Select positions')}</span>${ICON.down}</summary>
      <div class="msl">${WORK.pos.map(x => `<label><input type="checkbox" data-ed="gwpos" data-g="${gi}" value="${x}" ${ps.includes(x) ? 'checked' : ''}>${x}</label>`).join('')}</div></details></div></div>`;
  }
  if (w.type === 'pitching') {
    const num = (k, ph) => `<label class="f"><span>${ph}</span><input type="number" min="0" inputmode="numeric" value="${esc(w[k] || '')}" data-ed="gw" data-g="${gi}" data-k="${k}"></label>`;
    const rpe = `<label class="f"><span>RPE</span><select data-ed="gw" data-g="${gi}" data-k="rpe">${opt('', w.rpe, 'Select')}${WORK.rpe.map(x => opt(x, w.rpe, x + '%')).join('')}</select></label>`;
    if (!w.pit) return `<div class="ed-work">${sel('pit', 'Pitching', WORK.pit)}<p class="wsum mute">Pick Drill or Dry Work for drill work, or a throwing day for pitch counts.</p></div>`;
    if (WORK.throwing.includes(w.pit)) return `<div class="ed-work">${sel('pit', 'Pitching', WORK.pit)}${num('pitches', 'Pitches')}${rpe}
      ${sel('mix', 'Pitch mix', WORK.mix)}${num('stretch', 'From stretch')}${num('windup', 'From windup')}
      <p class="wsum mute" id="wsum${gi}">${esc(swNote(w))}</p></div>`;
    const T = WORK.tools[w.tool] || {equip: [], wt: []};
    const drills = allDrills().filter(x => inBand(x) && !isGame(x) && x.cat === 'Pitching' && (!T.equip.length || T.equip.includes(x.equip))).map(x => x.name);
    const txt = (k, ph, list, extra) => `<label class="f"${extra || ''}><span>${ph}</span><input value="${esc(w[k] || '')}" ${list ? `list="${list}"` : ''} data-ed="gw" data-g="${gi}" data-k="${k}" placeholder="${k === 'drill' ? 'Type or pick' : ''}"></label>`;
    return `<div class="ed-work">${sel('pit', 'Pitching', WORK.pit)}${sel('tool', 'Tool', Object.keys(WORK.tools))}
      ${txt('drill', 'Drill', `wdl${gi}`, ' style="flex:2 1 220px;max-width:340px"')}${T.wt.length || w.weight ? txt('weight', 'Weight', `wwt${gi}`) : ''}
      ${num('sets', 'Sets')}${num('reps', 'Reps')}${rpe}
      <datalist id="wdl${gi}">${[...new Set(drills)].sort().map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <datalist id="wwt${gi}">${T.wt.map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>`;
  }
  return '';
}
function swNote(w) {
  const t = +w.pitches || 0, a = (+w.stretch || 0) + (+w.windup || 0);
  if (!t || !a) return '';
  return a === t ? `Stretch + windup = ${a} of ${t} pitches.` : `Stretch + windup = ${a}, but the total is ${t} pitches.`;
}
const BUILTIN_ROUTINES = [{id:'r-tee', builtin:true, type:'tee', name:'Legacy Tee Routine', items: BOX.tee.sug.map(x => ({drill:x, reps:'5'}))}];
function normBlocks(bl) {
  let out = (clone(bl) || []).map(b => b.items ? {id: b.id || uid(), type: BOX[b.type] ? b.type : 'custom', title: b.title ?? '', items: b.items.map(i => ({id: i.id || uid(), drill: i.drill || '', drillId: i.drillId || '', reps: i.reps || ''}))}
    : {id: uid(), type: 'custom', title: b.title || '', items: String(b.text || '').split('\n').map(x => x.trim()).filter(Boolean).map(x => ({id: uid(), drill: x, drillId: '', reps: ''}))});
  const w = out.findIndex(b => b.type === 'warmup');
  const warm = w >= 0 ? out.splice(w, 1)[0] : {id: uid(), type: 'warmup', title: 'Warm Up', items: []};
  out.forEach(b => { if (b.type === 'warmup') b.type = 'custom'; });
  return [warm, ...out];
}
function multiPick(ed, label, opts, sel) {
  return `<div class="f"><span style="font-size:13px;font-weight:600;color:var(--mute)">${esc(label)}</span><details class="msel"><summary><span class="msv">${esc(sel.length ? sel.map(id => pName(pById(id))).join(', ') : 'None')}</span>${ICON.down}</summary>
    <div class="msl" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr));max-height:280px;overflow:auto">${opts.length ? opts.map(p => `<label><input type="checkbox" data-ed="${ed}" value="${esc(p.id)}" ${sel.includes(p.id) ? 'checked' : ''}>${esc(pName(p))}</label>`).join('') : '<span class="mute" style="padding:6px">No players on this roster yet.</span>'}</div></details></div>`;
}

// ---------- built-in templates (from the Legacy and Cleary practice-plan sheets) ----------
const R = (time, drill, dur, notes, lbl) => ({id: uid(), time: time || '', drill: drill || '', dur: dur || '', notes: notes || '', lbl: !!lbl});
const BUILTIN = [
  {id:'b-cage', builtin:true, name:'Cage Day', desc:'Sunday cage practice: team warm-up, then groups rotate through cage stations.', title:'Cage Day',
   groups:[
    {name:'Dome', rows:[R('14:15','Dynamic Warm Up',15), R('14:30','Cage Warm Up',10), R('15:25','Pick Up Cages',5)]},
    {name:'Cage 1', rows:[R('','Station 1: Tee Work','', '', true), R('14:40','Group 1',15), R('14:55','Group 3',15), R('15:10','Group 2',15), R('','Station 2: Flips, rounds of 8','', '', true), R('14:40','Group 2',15), R('14:55','Group 1',15), R('15:10','Group 3',15)]},
    {name:'Cage 2', rows:[R('','Station 3: Overhand BP, rounds of 8','', '', true), R('14:40','Group 3 BP',15), R('14:55','Group 2 BP',15), R('15:10','Group 1 BP',15)]}],
   blocks:[{type:'warmup', title:'Warm Up', items:[]},
           {type:'tee', title:'Tee Routine', items:['Walk Thrus','Step Backs','Hookems','High Tee','Low Tee','Oppo/Away','Pull/In','Middle/Middle'].map(x => ({drill:x, reps:'5'}))},
           {type:'custom', title:'Rotation', items:[{drill:'Station 1 to Station 2', reps:''}, {drill:'Station 2 to Station 3', reps:''}, {drill:'Station 3 to Station 1', reps:''}]}]},
  {id:'b-field', builtin:true, name:'Field Day', desc:'Tuesday field practice: team warm-up and catch, infield and outfield split, team PFP.', title:'Field Day',
   groups:[
    {name:'Dome', rows:[R('17:00','Dynamic Warm Up',10), R('17:10','Catch Play',10), R('18:10','3 Line PFP',15), R('18:25','Field Clean Up',5)]},
    {name:'Infield', rows:[R('','Group 1','', '', true), R('17:20','Mass Fungo',15), R('17:35','Slow Rollers',5), R('','Group 2','', '', true), R('17:45','Mass Fungo',15), R('18:00','Slow Rollers',5)]},
    {name:'Outfield', rows:[R('','Group 2','', '', true), R('17:20','Cone Routes',10), R('17:30','Quick Turn Points',10), R('17:40','Routes',5), R('','Group 1','', '', true), R('17:45','Cone Routes',10), R('17:55','Quick Turn Points',10), R('18:05','Routes',5)]}]},
  {id:'b-pitch', builtin:true, name:'Pitcher Day', desc:'Pitching staff day: team stretch and conditioning, individual throwing, bullpen slots by pitcher.', title:'Pitcher Day',
   groups:[
    {name:'Team', rows:[R('12:30','Stretch',15), R('13:45','Mobility',15), R('14:00','Conditioning',20)]},
    {name:'Individual', rows:[R('12:45','Pre-Throw / Plyo',15), R('13:00','Catch Play',30), R('','Post-Throw','', 'After throwing')]},
    {name:'Bullpen', label:'Pitcher', rows:[R('13:30','',15), R('13:30','',15), R('13:45','',15), R('13:45','',15)]}]},
  {id:'b-blank', builtin:true, name:'Blank Plan', desc:'Three empty columns. Title them anything, and add or delete columns.', title:'Practice',
   groups:[0, 1, 2].map(() => ({name:'', rows:[R(), R(), R()]}))}
];

// ---------- state ----------
const S = {
  mode: 'loading', sb: null, me: null, email: '', member: null, members: [], role: 'coach', readOnly: false,
  lib: {drills:[], matrix:[], rules:[]}, libById: {}, libReady: false,
  teams: [], players: [], plans: [], templates: [], events: [], drills: [], resources: [], settings: {}, staffnotes: [], routines: [],
  loaded: {}, stale: false, names: {}, demoRole: 'admin', lastLoad: 0,
  ui: {tab:'plan', teamId:null, date:today(), planSub:'today', viewAs:null, prevQ:'',
       y:Y0, m:0, schedTeam:'all', selDay:null,
       drillMode:'library', drillAge:'All', drillKind:'All', showYouth:true, drillCat:'All', drillStage:'All', drillQ:'', drillShow:60, fxCat:'Pitching', fxQ:'',
       resCat:'All', helpQ:''},
  draft: null, club: {view:'teams', teamId:null}
};
{ const t = new Date(); if (t.getFullYear() >= Y0 && t.getFullYear() <= Y1) { S.ui.y = t.getFullYear(); S.ui.m = t.getMonth(); } }

const isEditor = () => !S.readOnly && (S.role === 'admin' || S.role === 'coach');
const isAdmin = () => S.role === 'admin';
const teamById = id => S.teams.find(t => t.id === id);
const teamLabel = t => t ? `${t.name || 'Team'}${t.season ? ' · ' + t.season : ''}` : 'Team';
const teamName = id => id === 'all' ? 'All Legacy teams' : (teamById(id) ? teamLabel(teamById(id)) : 'Team');
const roster = teamId => S.players.filter(p => p.teamId === teamId).sort((a, b) => (a.last || '').localeCompare(b.last || '') || (a.first || '').localeCompare(b.first || ''));
const pName = p => p ? `${p.first || ''} ${p.last || ''}`.trim() || 'Player' : 'Player';
const pById = id => S.players.find(p => p.id === id);
const staffNote = id => S.staffnotes.find(n => n.id === id) || {};
const myPlayer = () => null; // coaches-only app: no player logins
const AGE_GROUPS = ['8U','9U','10U','11U','12U','13U','14U','15U','16U','17U','18U'];
const seasonStr = y => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
function seasonOf(d = new Date()) { const y = d.getFullYear(); return seasonStr(d.getMonth() >= 8 ? y : y - 1); }
const SEASONS = (() => { const out = []; for (let y = 2025; y <= 2040; y++) out.push(seasonStr(y)); return out; })();
function myTeams(all) {
  const vis = isAdmin() ? S.teams : S.teams.filter(t => (t.coachIds || []).includes(S.me));
  return vis.filter(t => all || !t.archived || t.id === S.ui.teamId)
    .sort((a, b) => (a.archived - b.archived) || (a.name || '').localeCompare(b.name || '') || (b.season || '').localeCompare(a.season || ''));
}
const canPlan = teamId => { const t = teamById(teamId); return isEditor() && !!t && !t.archived && (isAdmin() || (t.coachIds || []).includes(S.me)); };
function curTeam() {
  const ts = myTeams();
  if (!ts.find(t => t.id === S.ui.teamId)) S.ui.teamId = (ts.find(t => !t.archived) || ts[0])?.id || null;
  return teamById(S.ui.teamId);
}
// Age bands: 8U-13U teams only see youth drills; 14U-18U teams see everything, youth items labeled.
const ageNum = a => { const m = /(\d+)/.exec(a || ''); return m ? +m[1] : null; };
const teamBand = t => { const n = ageNum(t?.age); return n == null ? null : n <= 13 ? 'youth' : 'older'; };
const accessBand = () => teamBand((S.draft && teamById(S.draft.teamId)) || curTeam());
const youthOnly = d => !!d.youth && d.older === false;
const isGame = d => d.kind === 'game';
function inBand(d, band = accessBand()) {
  if (d.custom) return true;
  if (band === 'youth') return !!d.youth;
  return S.ui.showYouth || !youthOnly(d);
}
function libVisible(d) {
  if (!inBand(d)) return false;
  const af = accessBand() === 'youth' ? 'All' : S.ui.drillAge;
  if (!d.custom && af === 'youth' && !d.youth) return false;
  if (!d.custom && af === 'older' && youthOnly(d)) return false;
  if (S.ui.drillKind === 'game' && !isGame(d)) return false;
  if (S.ui.drillKind === 'drill' && isGame(d)) return false;
  return true;
}
const bandChips = d => `${isGame(d) ? '<span class="chip game">Game</span>' : ''}${youthOnly(d) ? `<span class="chip youth">Youth${d.ages ? ' · ' + esc(d.ages) : ''}</span>` : ''}`;
function computeRole() {
  if (S.mode === 'demo') { S.role = S.demoRole; S.me = 'demo-' + S.demoRole; return; }
  S.role = S.member?.role === 'admin' ? 'admin' : 'coach';
}

// ---------- drill library ----------
function syncLists() { if (S.libReady && accessBand() !== S._dlBand) libIndex(); }
function libIndex() {
  S._dlBand = accessBand();
  S.libById = {};
  S.lib.drills.sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat));
  for (const d of S.lib.drills) S.libById[d.id] = d;
  for (const d of S.drills) S.libById[d.id] = {...d, custom: true};
  const pool = allDrills().filter(d => inBand(d));
  const names = new Set(pool.map(d => d.name));
  $('#drill-list').innerHTML = [...names].sort().map(n => `<option value="${esc(n)}">`).join('');
  const hit = pool.filter(d => d.cat === 'Hitting' && !isGame(d)).map(d => d.name);
  let dl = '';
  for (const [k, v] of Object.entries(BOX)) if (k !== 'custom') {
    const ws = k === 'warmup' ? S.routines.filter(r => r.type === 'warmup').flatMap(r => (r.items || []).map(i => i.drill)) : [];
    dl += `<datalist id="${v.list}">${[...new Set([...v.sug, ...ws, ...(k === 'warmup' ? [] : hit)])].map(n => `<option value="${esc(n)}">`).join('')}</datalist>`;
  }
  for (const c of [...CATS, 'Fielding']) {
    const ns = [...new Set(pool.filter(d => c === 'Fielding' ? FIELDING.includes(d.cat) : d.cat === c).map(d => d.name))].sort();
    dl += `<datalist id="dl-cat-${c}">${ns.map(n => `<option value="${esc(n)}">`).join('')}</datalist>`;
  }
  let host = document.getElementById('box-lists'); if (!host) { host = document.createElement('div'); host.id = 'box-lists'; document.body.appendChild(host); }
  host.innerHTML = dl;
}
const allDrills = () => [...S.drills.map(d => ({...d, custom: true})), ...S.lib.drills];
function findDrillByName(name) {
  const n = norm(name); if (!n) return null;
  return allDrills().find(d => norm(d.name) === n) || null;
}

// ---------- data layer (Supabase: lc_ tables in the velo-house project) ----------
const COLS = ['teams','players','plans','templates','events','drills','resources','settings','staffnotes','routines'];
const TABLE = {teams:'lc_teams', players:'lc_players', plans:'lc_plans', staffnotes:'lc_staffnotes', events:'lc_events',
  templates:'lc_templates', drills:'lc_drills', routines:'lc_routines', resources:'lc_resources', settings:'lc_settings'};
const TEAM_SCOPED = ['players','plans','staffnotes','events'];
function fromRow(col, r) {
  const d = r.data || {};
  if (col === 'teams') return {...d, id: r.id, name: r.name, age: r.age_group, season: r.season, archived: !!r.archived, coachIds: r.coach_ids || []};
  if (TEAM_SCOPED.includes(col)) return {...d, id: r.id, teamId: r.team_id, updatedAt: Date.parse(r.updated_at) || 0, updatedBy: r.updated_by};
  return {...d, id: r.id, createdBy: r.created_by};
}
function toRow(col, id, o) {
  const d = clone(o) || {};
  for (const k of ['id', 'updatedAt', 'updatedBy']) delete d[k];
  const base = {id, updated_at: new Date().toISOString(), updated_by: S.me};
  if (col === 'teams') { const {name, age, season, archived, coachIds, ...rest} = d; return {...base, name: name || '', age_group: age || '', season: season || '', archived: !!archived, coach_ids: coachIds || [], data: rest}; }
  if (TEAM_SCOPED.includes(col)) { const {teamId, ...rest} = d; return {...base, team_id: teamId || '', data: rest}; }
  const {createdBy, ...rest} = d; return {...base, created_by: createdBy || S.me, data: rest};
}
function upsertLocal(col, rec) {
  if (col === 'settings') { if (rec.id === 'club') S.settings = rec; return; }
  const arr = S[col], i = arr.findIndex(x => x.id === rec.id);
  if (i >= 0) arr[i] = rec; else arr.push(rec);
  if (col === 'drills' || col === 'routines') libIndex();
}
async function put(col, id, data) {
  if (S.readOnly) { toast("Your access doesn't allow changes."); return false; }
  if (S.mode === 'demo') { upsertLocal(col, {...clone(data), id, createdBy: data.createdBy || S.me, updatedAt: Date.now(), updatedBy: S.me}); scheduleRender(); return true; }
  const row = toRow(col, id, data);
  const {error} = await S.sb.from(TABLE[col]).upsert(row);
  if (error) { writeErr(error); return false; }
  upsertLocal(col, fromRow(col, row)); scheduleRender(); return true;
}
async function del(col, id) {
  if (S.readOnly) return false;
  if (S.mode !== 'demo') {
    const {error} = await S.sb.from(TABLE[col]).delete().eq('id', id);
    if (error) { writeErr(error); return false; }
  }
  S[col] = S[col].filter(x => x.id !== id); if (col === 'drills' || col === 'routines') libIndex(); scheduleRender(); return true;
}
function writeErr(e) {
  const m = String(e?.message || '');
  if (e?.code === '42501' || /row-level security|permission|admins only|only club admins/i.test(m)) toast("That wasn't saved: you can only change your own team's data.");
  else if (/jwt|session|token|not authenticated/i.test(m)) { if (S.draft) { stashDraft(); closeTop(); } toast('Your sign-in expired. Please sign in again.'); showLogin(); }
  else toast("That wasn't saved. " + (m ? m.slice(0, 140) : 'Check your connection and try again.'));
}
async function fetchAll(table) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const {data, error} = await S.sb.from(table).select('*').range(from, from + 999);
    if (error) throw error;
    out.push(...data); if (data.length < 1000) break;
  }
  return out;
}
async function loadMembers() {
  if (S.mode === 'demo') return;
  const {data} = await S.sb.from('lc_members').select('*').order('full_name');
  S.members = data || [];
  for (const m of S.members) S.names[m.user_id] = m.full_name || m.email;
  const mine = S.members.find(m => m.user_id === S.me); if (mine) { S.member = mine; computeRole(); }
}
async function loadAll() {
  try {
    const res = await Promise.all(COLS.map(c => fetchAll(TABLE[c])));
    COLS.forEach((c, i) => { const docs = res[i].map(r => fromRow(c, r)); if (c === 'settings') S.settings = docs.find(d => d.id === 'club') || {}; else S[c] = docs; });
    await loadMembers();
    libIndex(); S.stale = false; S.lastLoad = Date.now(); S.mode = 'cloud';
  } catch (e) { S.stale = true; toast('Could not load the club data. ' + (e?.message || '')); if (S.mode === 'loading') S.mode = 'cloud'; }
  scheduleRender();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.mode === 'cloud' && Date.now() - S.lastLoad > 30000 && !S.draft) loadAll(); });

// ---------- sign in ----------
function showGate(html) { document.body.classList.add('gated'); $('#gate').innerHTML = html; }
function hideGate() { document.body.classList.remove('gated'); $('#gate').innerHTML = ''; }
const gateHead = (title, sub) => `<img src="logo.png" alt="Legacy running man logo" class="glogo"><h1>${title}</h1>${sub ? `<p class="mute">${sub}</p>` : ''}`;
function showLogin(msg) {
  showGate(`<div class="gbox">${gateHead('Legacy Club App', 'Coaches sign in with the email and password from your club admin.')}
    <form id="loginForm" data-on="login" class="gform" autocomplete="on">
      <label class="f"><span>Email</span><input type="email" name="email" id="li-email" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" required></label>
      <label class="f"><span>Password</span><input type="password" name="password" id="li-pw" autocomplete="current-password" required></label>
      ${msg ? `<p class="gerr" role="alert">${esc(msg)}</p>` : ''}
      <button class="btn pri big">Sign in</button></form>
    <p class="mute small">Forgot your password? Ask a club admin to reset it.</p></div>`);
}
function showChangePw(msg) {
  showGate(`<div class="gbox">${gateHead('Set your password', 'You signed in with the starter password. Choose your own to finish setting up.')}
    <form data-on="changepw" class="gform">
      <input type="email" name="username" autocomplete="username" value="${esc(S.email)}" hidden readonly>
      <label class="f"><span>New password (8+ characters)</span><input type="password" name="pw1" id="cp-1" autocomplete="new-password" minlength="8" required></label>
      <label class="f"><span>Type it again</span><input type="password" name="pw2" id="cp-2" autocomplete="new-password" minlength="8" required></label>
      ${msg ? `<p class="gerr" role="alert">${esc(msg)}</p>` : ''}
      <button class="btn pri big">Save password</button></form>
    <button class="btn ghost" data-act="signout">Sign out</button></div>`);
}
async function afterSignIn(user) {
  S.me = user.id; S.email = user.email || '';
  const {data: m, error} = await S.sb.from('lc_members').select('*').eq('user_id', S.me).maybeSingle();
  if (error || !m || !m.active) {
    await S.sb.auth.signOut();
    showLogin(error ? 'Could not reach the club. Check your connection and try again.' : "This login doesn't have access to the Legacy Club App. Ask a club admin to add you.");
    return;
  }
  S.member = m; computeRole();
  if (m.must_change_pw) { showChangePw(); return; }
  hideGate(); S.mode = 'loading'; render();
  await loadAll(); seasonCheck();
}
async function changePassword(pw1, pw2, again) {
  if (pw1 !== pw2) return 'Those two passwords don\u2019t match.';
  if (pw1.length < 8) return 'Use at least 8 characters.';
  if (pw1.toLowerCase() === 'legacybaseball') return 'Pick something other than the starter password.';
  if (S.mode === 'demo') return '';
  const {error} = await S.sb.auth.updateUser({password: pw1});
  if (error) return error.message || 'That didn\u2019t work. Try again.';
  await S.sb.rpc('lc_password_changed');
  if (S.member) S.member.must_change_pw = false;
  return '';
}

// Sample data for ?demo only (never saved)
function startDemo() {
  S.mode = 'demo'; hideGate();
  const t1 = 'demo-t1', t2 = 'demo-t2';
  S.teams = [{id:t1, name:'14U Legacy', age:'14U', season:seasonOf(), coachIds:['demo-coach','demo-admin']},
             {id:t2, name:'16U Legacy', age:'16U', season:seasonOf(), coachIds:['demo-admin']},
             {id:'demo-t10', name:'10U Legacy', age:'10U', season:seasonOf(), coachIds:['demo-coach','demo-admin']},
             {id:'demo-t0', name:'13U Legacy', age:'13U', season:SEASONS[SEASONS.indexOf(seasonOf()) - 1], archived:true, coachIds:['demo-coach','demo-admin']}];
  const nm = [['Jake','Miller','SS, RHP'],['Owen','Brooks','C'],['Ty','Russo','CF'],['Caleb','Nguyen','2B'],['Ryan','Ortiz','RHP, 1B'],['Luke','Hayes','3B'],['Evan','Price','LF, LHP'],['Mason','Cole','RF']];
  S.players = nm.map((n, i) => ({id:'demo-p' + i, first:n[0], last:n[1], positions:n[2], number:String(4 + i * 3), grad:'2031', teamId:t1}))
    .concat([['Noah','Fischer','RHP'],['Drew','Kline','C']].map((n, i) => ({id:'demo-q' + i, first:n[0], last:n[1], positions:n[2], number:String(10 + i), grad:'2029', teamId:t2})));
  const mk = (tpl, date, extra) => ({...clone(tpl), id: uid(), teamId: t1, date, scope:'team', playerIds:[], quote:'“It’s not that we have a short time, it’s that we waste a lot of it by not being dialed in.” — Seneca', ...extra});
  S.plans = [mk(BUILTIN[1], today(), {}), mk(BUILTIN[0], addDays(today(), -2), {}), mk(BUILTIN[1], addDays(today(), -5), {})];
  S.staffnotes = [{id: S.plans[0].id, teamId: t1, limitedIds: ['demo-p1']}];
  S.routines = [];
  S.plans[0].groups[1].playerIds = ['demo-p0','demo-p3','demo-p5'];
  S.plans[0].groups[2].playerIds = ['demo-p2','demo-p6','demo-p7'];
  S.events = [];
  for (let d = new Date(Y0, 0, 1); d < new Date(Y0, 2, 1); d.setDate(d.getDate() + 1)) {
    if (d.getDay() === 2) S.events.push({id:uid(), date:ymd(d), type:'practice', teamId:t1, start:'17:00', end:'18:30', title:'Practice', location:'Legacy Center field house'});
  }
  S.events.push({id:uid(), date:`${Y0}-02-13`, type:'tournament', teamId:'all', start:'08:00', end:'18:00', title:'Winter Classic (sample)', location:'Legacy Center'});
  S.resources = [];
  S.settings = {id:'club', clubName:'Legacy'};
  S.members = [{user_id:'demo-admin', full_name:'Coach Marty', email:'marty@example.com', role:'admin', active:true, club_only:false},
               {user_id:'demo-coach', full_name:'Sample Coach', email:'coach@example.com', role:'coach', active:true, club_only:true}];
  S.names = {'demo-admin':'Coach Marty', 'demo-coach':'Sample Coach'};
  for (const c of COLS) S.loaded[c] = true;
  computeRole(); scheduleRender();
}
const nameOf = id => S.names[id] || (id === S.me ? 'You' : 'Coach');

// ---------- render plumbing ----------
let rq = 0;
function scheduleRender() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; render(); }); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', 3600); }
let undoFn = null;
function toastUndo(msg, fn) {
  toast(msg); const t = $('#toast'), b = document.createElement('button');
  b.textContent = 'Undo'; b.dataset.act = 'undo'; t.append(b); undoFn = fn;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.style.display = 'none'; undoFn = null; }, 8000);
}
// take one item out of a list in the open plan, with a few seconds to put it back
function cutItem(arr, i, msg) {
  const d = S.draft, [item] = arr.splice(i, 1); drawEditor();
  toastUndo(msg, () => { if (S.draft !== d) return; arr.splice(Math.min(i, arr.length), 0, item); drawEditor(); });
}
const ov = () => document.querySelectorAll('#modals .ov');

function render() {
  const tab = S.ui.tab;
  $('#nav').innerHTML = TABS.map(([k, l]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${l}</a>`).join('');
  $('#tabbar').innerHTML = TABS.map(([k, l]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${ICON[k]}<span>${l.replace('Practice ', '')}</span></a>`).join('');
  $('#clubName').textContent = (S.settings.clubName || 'Legacy').toUpperCase();
  renderWho(); renderBanner();
  const v = $('#view');
  // keep focus and caret in a text field of the main view across re-renders
  const a = document.activeElement, keep = a && v.contains(a) && a.id ? {id: a.id, s: a.selectionStart, e: a.selectionEnd} : null;
  syncLists();
  v.innerHTML = ({plan: vPlan, schedule: vSchedule, drills: vDrills, resources: vResources, help: vHelp}[tab] || vPlan)();
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.e); } catch {} } }
  const ae = document.activeElement;
  if (S.club.open && !(ae && ae.closest && ae.closest('#m-club') && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) renderClub();
}
function renderWho() {
  if (S.mode === 'loading' && !S.teams.length) { $('#who').innerHTML = ''; return; }
  const ts = myTeams(); const t = curTeam();
  const showSel = ts.length > 0 && (S.ui.tab === 'plan' || S.ui.tab === 'schedule' || S.ui.tab === 'drills');
  $('#who').innerHTML = (showSel ? `<label class="sr" for="teamSel">Team</label><select id="teamSel" data-on="team">${ts.map(x => `<option value="${esc(x.id)}" ${x.id === t?.id ? 'selected' : ''}>${esc(teamLabel(x))}${x.archived ? ' (past)' : ''}</option>`).join('')}</select>` : '')
    + `<span class="role">${isAdmin() ? 'Admin' : 'Coach'}${S.mode === 'demo' ? ' · preview' : ''}</span>`
    + `<button class="btn icon" data-act="club" title="Teams, coaches and your account" aria-label="Teams, coaches and your account">${ICON.gear}</button>`;
}
function renderBanner() {
  const b = $('#banner'), parts = [], t = teamById(S.ui.teamId);
  if (S.mode === 'demo') {
    parts.push(`<b>Preview mode:</b> <span>sample data, nothing is saved.</span>`, '<span class="sp"></span><span class="hide-sm">See it as:</span>',
      ...['admin','coach'].map(r => `<button data-act="demo-role" data-r="${r}" class="${S.demoRole === r ? 'on' : ''}">${r[0].toUpperCase() + r.slice(1)}</button>`));
  } else if (S.mode === 'loading') parts.push('Loading the club\u2019s data\u2026');
  else if (S.stale) parts.push('Can\u2019t reach the club\u2019s data right now. What you see may be out of date.', '<button data-act="reload">Try again</button>');
  if (t?.archived && (S.ui.tab === 'plan' || S.ui.tab === 'schedule')) parts.push(`Viewing the <b>${esc(t.season)}</b> season of ${esc(t.name)}. Past seasons are read-only.`, `<button data-act="exit-archive">Back to this season</button>`);
  b.style.display = parts.length ? 'block' : 'none';
  $('#bannerIn').innerHTML = parts.join(' ');
}

// ---------- PRACTICE PLAN ----------
function plansFor(teamId, date) {
  return S.plans.filter(p => p.teamId === teamId && p.date === date).sort((a, b) => (a.scope === 'players') - (b.scope === 'players') || (a.updatedAt || 0) - (b.updatedAt || 0));
}
function vPlan() {
  const t = curTeam(), sub = S.ui.planSub, me = myPlayer();
  const head = `<div class="vh"><div><h1>Practice Plan</h1><p>${t ? esc(t.name) : 'No team yet'}${me ? ' · ' + esc(pName(me)) : ''}</p></div><span class="sp"></span>
    ${t && canPlan(t.id) && !S.ui.viewAs ? `<button class="btn pri" data-act="new-plan">New plan</button>` : ''}</div>`;
  if (!t) return head + noTeam();
  const subs = [['today', me ? 'My day' : 'Today'], ['previous', 'All plans'], ...(isEditor() && !S.ui.viewAs ? [['templates', 'Templates']] : [])];
  if (!subs.find(s => s[0] === sub)) S.ui.planSub = 'today';
  const nav = `<div class="sub" role="tablist">${subs.map(([k, l]) => `<button role="tab" aria-selected="${k === S.ui.planSub}" class="${k === S.ui.planSub ? 'on' : ''}" data-act="plansub" data-k="${k}">${l}</button>`).join('')}</div>`;
  const body = S.ui.planSub === 'previous' ? vPrev(t) : S.ui.planSub === 'templates' ? vTemplates(t) : vToday(t);
  return head + nav + draftsBar() + body;
}
function noTeam() {
  if (S.mode === 'loading') return `<div class="empty"><h3>Loading\u2026</h3></div>`;
  if (S.role === 'admin') return `<div class="empty"><h3>Create your first team</h3><p>Add a team with its age group and season, assign its coaches and build the roster.</p><button class="btn pri" data-act="club-newteam">Create a team</button></div>`;
  return `<div class="empty"><h3>You're not on a team yet</h3><p>Create your team now, or ask a club admin to add you to one.</p><button class="btn pri" data-act="club-newteam">Create my team</button></div>`;
}
function vToday(t) {
  const d = S.ui.date, me = myPlayer(), editable = canPlan(t.id) && !S.ui.viewAs;
  let plans = plansFor(t.id, d);
  if (me) plans = plans.filter(p => p.scope !== 'players' || (p.playerIds || []).includes(me.id));
  else if (S.role === 'player') plans = plans.filter(p => p.scope !== 'players');
  const preview = '';
  const bar = `<div class="dayhead"><span class="dl">${esc(fmtLong(d))}</span>
    <button class="btn icon" data-act="day" data-n="-1" aria-label="Previous day">${ICON.left}</button>
    <label class="sr" for="planDate">Date</label><input type="date" id="planDate" value="${esc(d)}" data-on="plandate">
    <button class="btn icon" data-act="day" data-n="1" aria-label="Next day">${ICON.right}</button>
    ${d !== today() ? `<button class="btn" data-act="day" data-n="0">Today</button>` : ''} ${preview}</div>`;
  if (!plans.length) {
    const evs = S.events.filter(e => e.date === d && (e.teamId === t.id || e.teamId === 'all'));
    return bar + `<div class="empty"><h3>No practice plan for this day</h3>
      ${evs.length ? `<p>On the schedule: ${evs.map(e => esc(evTitle(e)) + (e.start ? ' at ' + fmtT(e.start) : '')).join(', ')}</p>` : '<p>Nothing is planned yet.</p>'}
      ${editable ? `<div class="row" style="justify-content:center"><button class="btn pri" data-act="new-plan">Create a plan</button><button class="btn" data-act="plansub" data-k="templates">Start from a template</button></div>` : ''}</div>`;
  }
  return bar + plans.map(p => sheetHTML(p, {me, editable})).join('');
}
function sheetHTML(p, {me, editable}) {
  const t = teamById(p.teamId);
  let groups = p.groups || [];
  if (me) groups = groups.filter(g => !(g.playerIds || []).length || g.playerIds.includes(me.id));
  const n = Math.max(groups.length, 1);
  const who = p.scope === 'players' ? 'For: ' + (p.playerIds || []).map(id => pName(pById(id))).join(', ') : 'Whole team';
  const cols = groups.map(g => {
    const gp = (g.playerIds || []).length ? (g.playerIds.length <= 4 ? g.playerIds.map(id => pName(pById(id))).join(', ') : g.playerIds.length + ' players') : '';
    const mineG = me && (g.playerIds || []).includes(me.id);
    return `<section class="sh-col ${mineG ? 'mine' : ''}"><h4>${esc(g.name) || '&nbsp;'}</h4>${gp || workLine(g.work) ? `<div class="sh-work">${esc([workLine(g.work), gp].filter(Boolean).join(' · '))}</div>` : ''}<table><thead><tr><th>${esc(headOf(g))}</th><th>${esc(g.label || 'Event')}</th></tr></thead><tbody>
      ${(g.rows || []).filter(r => r.time || r.drill || r.notes).map(r => {
        const d = r.drillId && S.libById[r.drillId];
        const name = d ? `<button class="dl" data-act="drill" data-id="${esc(r.drillId)}">${esc(r.drill || d.name)}</button>` : esc(r.drill);
        if (r.lbl) return `<tr class="lbl"><td colspan="2">${esc(r.drill)}</td></tr>`;
        const sub = [r.dur ? r.dur + ' min' : '', r.notes].filter(Boolean).join(' · ');
        return `<tr><td class="t">${esc(cellT(g, r.time))}</td><td>${name}${sub ? `<span class="n">${esc(sub)}</span>` : ''}</td></tr>`;
      }).join('') || '<tr><td colspan="2" class="mute">Nothing listed</td></tr>'}</tbody></table></section>`;
  }).join('');
  const foot = [];
  if (p.quote) foot.push(`<div><h5>Quote of the week</h5><blockquote>${esc(p.quote)}</blockquote></div>`);
  const sn = staffNote(p.id), names = (ids, txt) => [...(ids || []).map(id => pName(pById(id))), ...(txt ? [txt] : [])].join(', ');
  const inj = names(sn.injuredIds, sn.injured), lim = names(sn.limitedIds, sn.limited);
  if (isEditor() && !S.ui.viewAs && (inj || lim)) foot.push(`<div><h5>Injured / limited</h5>${inj ? `<p style="margin:0"><b>Injured:</b> ${esc(inj)}</p>` : ''}${lim ? `<p style="margin:0"><b>Limited:</b> ${esc(lim)}</p>` : ''}</div>`);
  const jobs = (p.jobs || []).filter(j => j.j);
  if (jobs.length) foot.push(`<div><h5>Practice jobs</h5>${jobs.map(j => `<p style="margin:0"><b>${esc(j.j)}</b>${j.w ? ': ' + esc(j.w) : ''}</p>`).join('')}</div>`);
  const allB = normBlocks(p.blocks), warmB = allB[0], warmIts = warmB.items.filter(i => i.drill || i.reps);
  const boxes = allB.slice(1).filter(b => b.items.some(i => i.drill || i.reps));
  const warmHTML = warmIts.length ? `<section class="sh-warm"><h4>${esc(warmB.title || 'Warm Up')}</h4><ol>${warmIts.map(i => { const d = i.drillId && S.libById[i.drillId];
    return `<li><span>${d ? `<button class="dl" data-act="drill" data-id="${esc(i.drillId)}">${esc(i.drill)}</button>` : esc(i.drill)}</span>${i.reps ? `<b>${esc(i.reps)}</b>` : ''}</li>`; }).join('')}</ol></section>` : '';
  const boxHTML = boxes.map(b => `<div class="bxv"><h5>${esc(b.title || BOX[b.type].title || 'Notes')}</h5><table>${b.items.filter(i => i.drill || i.reps).map(i => {
    const d = i.drillId && S.libById[i.drillId];
    return `<tr><td>${d ? `<button class="dl" data-act="drill" data-id="${esc(i.drillId)}">${esc(i.drill)}</button>` : esc(i.drill)}</td><td class="rp">${esc(i.reps)}</td></tr>`; }).join('')}</table></div>`).join('');
  return `<article class="sheet">
    <header class="sh-top"><img src="logo-cb.png" alt=""><div><h2>Legacy Baseball</h2><div class="t2">${esc([t?.name, p.title].filter(Boolean).join(' · '))}</div><div class="t3">${esc(fmtLong(p.date))}${p.scope === 'players' ? ' · ' + esc(who) : ''}</div></div><img src="logo-cb.png" alt=""></header>
    ${warmHTML}
    ${cols ? `<div class="sh-grid" style="--n:${n}">${cols}</div>` : ''}
    ${boxHTML ? `<div class="sh-boxes">${boxHTML}</div>` : ''}
    ${foot.length ? `<div class="sh-foot">${foot.join('')}</div>` : ''}
    <div class="sh-acts">${editable ? `<button class="btn sm pri" data-act="edit-plan" data-id="${esc(p.id)}">Edit</button>
      <button class="btn sm" data-act="dup-plan" data-id="${esc(p.id)}">Duplicate</button>
      <button class="btn sm" data-act="tpl-from-plan" data-id="${esc(p.id)}">Save as template</button>` : ''}
      <button class="btn sm" data-act="pdf-plan" data-id="${esc(p.id)}">Save as PDF</button>
      <button class="btn sm" data-act="copy-plan" data-id="${esc(p.id)}">Copy as text</button>
      ${editable ? `<span class="sp"></span><button class="btn sm danger" data-act="del-plan" data-id="${esc(p.id)}" data-confirm="Tap again to delete">Delete</button>` : ''}</div>
  </article>`;
}
function vPrev(t) {
  const me = myPlayer(), q = norm(S.ui.prevQ);
  let ps = S.plans.filter(p => p.teamId === t.id && (!me || p.scope !== 'players' || (p.playerIds || []).includes(me.id)));
  if (q) ps = ps.filter(p => norm([p.title, p.quote, ...(p.groups || []).flatMap(g => [g.name, ...(g.rows || []).map(r => r.drill)])].join(' ')).includes(q));
  ps.sort(byDateDesc);
  const td = today(), up = ps.filter(p => p.date > td).reverse(), past = ps.filter(p => p.date <= td);
  const item = p => {
    const dd = pYmd(p.date), drills = (p.groups || []).flatMap(g => (g.rows || []).filter(r => r.drill && !r.lbl).map(r => r.drill));
    return `<div class="card pitem"><div class="dt">${MONTHS[dd.getMonth()].slice(0, 3)}<b>${dd.getDate()}</b>${dd.getFullYear()}</div>
      <div><h3>${esc(p.title || 'Practice')}${p.scope === 'players' ? ' <span class="chip">Individual</span>' : ''}</h3><div class="mute" style="font-size:13.5px">${esc(DOW[dd.getDay()])} · ${(p.groups || []).length} column${(p.groups || []).length === 1 ? '' : 's'} · ${esc(drills.slice(0, 5).join(', '))}${drills.length > 5 ? '…' : ''}</div></div>
      <div class="row"><button class="btn sm" data-act="open-plan" data-date="${esc(p.date)}">Open</button>${canPlan(t.id) && !S.ui.viewAs ? `<button class="btn sm" data-act="dup-plan" data-id="${esc(p.id)}">Duplicate</button>` : ''}</div></div>`;
  };
  return `<div class="row" style="margin-bottom:14px"><label class="sr" for="prevQ">Search plans</label><input id="prevQ" data-on="prevq" placeholder="Search plans by title or drill" value="${esc(S.ui.prevQ)}" style="max-width:380px"></div>
    ${up.length ? `<h3 class="sect">Upcoming</h3><div class="plist">${up.map(item).join('')}</div>` : ''}
    <h3 class="sect">${up.length ? 'Past plans' : 'Plans'}</h3>${past.length ? `<div class="plist">${past.map(item).join('')}</div>` : `<div class="empty"><p>${q ? 'No plans match that search.' : 'Saved plans show up here.'}</p></div>`}`;
}
function vTemplates(t) {
  const card = (tp, mine) => `<div class="card tpl"><h3>${esc(tp.name)}</h3><p class="mute" style="margin:0;font-size:13.5px">${esc(tp.desc || '')}</p>
    <div class="cols">${(tp.groups || []).filter(g => g.name).map(g => `<span>${esc(g.name)}</span>`).join('')}</div>
    <div class="row"><button class="btn sm pri" data-act="use-tpl" data-id="${esc(tp.id)}">Use for ${esc(fmtMed(S.ui.date).replace(/, \d{4}$/, ''))}</button>
    ${mine && (isAdmin() || tp.createdBy === S.me) ? `<button class="btn sm" data-act="edit-tpl" data-id="${esc(tp.id)}">Edit</button><button class="btn sm danger" data-act="del-tpl" data-id="${esc(tp.id)}" data-confirm="Tap again">Delete</button>` : ''}</div></div>`;
  return `<p class="mute">Pick a template to start a plan for <b>${esc(fmtLong(S.ui.date))}</b>. Change the date on the Today tab first if you need a different day.</p>
    <h3 class="sect">Club templates</h3><div class="tplgrid">${S.templates.map(x => card(x, true)).join('') || `<div class="empty" style="grid-column:1/-1"><p>Save any plan as a template and it shows up here for every coach.</p></div>`}</div>
    <h3 class="sect">Starter templates</h3><div class="tplgrid">${BUILTIN.map(x => card(x, false)).join('')}</div>`;
}

// ---------- plan editor ----------
// Times are typed the way coaches write them (530, 5:30, "After throwing") and shown without am/pm.
// Plans saved before Dec 30, 2026 hold 24-hour times (17:30); clk() shows those the same way.
function clk(v) {
  v = String(v ?? '').trim();
  const m = v.match(/^(\d{1,2}):?(\d{2})\s*(?:[ap]\.?m?\.?)?$/i) || v.match(/^(\d{1,2})\s*(?:[ap]\.?m?\.?)?$/i);
  if (!m) return v;
  const h = +m[1], n = +(m[2] || 0);
  if (h > 23 || n > 59 || (m[2] === undefined && (h > 12 || h < 1))) return v;
  return `${h % 12 || 12}:${pad(n)}`;
}
const headOf = g => (g.head || '').trim() || 'Time';
const isClock = g => /^time$/i.test(headOf(g));
const cellT = (g, v) => isClock(g) ? clk(v) : String(v ?? '').trim();
function addClk(t, n) { const x = /^(\d{1,2}):(\d{2})$/.exec(clk(t)); if (!x) return ''; const v = (((+x[1] % 12) * 60 + +x[2] + (+n || 0)) % 720 + 720) % 720; return `${Math.floor(v / 60) || 12}:${pad(v % 60)}`; }
// for sorting only: 1:00 to 7:59 count as afternoon
function clkMin(t) { const x = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim()); if (!x) return null; const h = +x[1]; return (h >= 1 && h < 8 && x[1].length === 1 ? h + 12 : h) * 60 + +x[2]; }
const newRow = (time = '') => R(time);
const newCol = () => ({id: uid(), name: '', head: '', label: '', work: {}, playerIds: [], rows: [newRow(), newRow(), newRow()]});
const colUsed = g => !!((g.name || '').trim() || (g.work && g.work.type) || (g.rows || []).some(r => r.time || r.drill || r.notes));

function newDraft(base, teamId, date) {
  const b = clone(base) || {};
  const lastQuote = S.plans.filter(p => p.teamId === teamId && p.quote && p.date <= date && p.date >= addDays(date, -7)).sort(byDateDesc)[0]?.quote || '';
  return {mode:'plan', id: null, teamId, date, title: b.title || b.name || 'Practice', quote: b.quote || lastQuote, scope: b.scope || 'team', playerIds: b.playerIds || [],
    groups: (b.groups || [newCol(), newCol(), newCol()]).map(g => ({id: uid(), name: g.name || '', head: g.head || '', label: g.label || '', work: clone(g.work) || {}, playerIds: g.playerIds || [], rows: (g.rows || []).map(r => ({...r, id: uid()}))})),
    injuredIds: [], limitedIds: [], injured: '', limited: '', blocks: normBlocks(b.blocks), jobs: clone(b.jobs) || [], showOpt: {}, open: {}, did: uid()};
}
const draftKey = d => JSON.stringify(d, (k, v) => ['showOpt', 'open', 'snap', 'from', 'x', 'shift'].includes(k) ? undefined : v);
const draftDirty = () => !!S.draft && S.draft.snap !== draftKey(S.draft);
function prepDraft(d) {
  if (d.blocks?.[0] && !d.blocks[0].items.length) d.blocks[0].items = [1, 2, 3].map(() => ({id: uid(), drill: '', drillId: '', reps: ''}));
  d.groups.forEach(g => { if (!(g.rows ||= []).length) g.rows.push(newRow()); });
  d.groups.forEach(g => (g.rows || []).forEach(r => { if (!r.lbl) r.time = cellT(g, r.time); }));
  d.open.warm ??= d.blocks[0].items.some(i => i.drill); d.open.boxes ??= d.blocks.length > 1; d.open.who ??= d.scope === 'players';
  d.snap = draftKey(d); return d;
}
function openEditor(d) { S.draft = prepDraft(d); ensureModal('editor', 'wide'); drawEditor(); }
// A question in the footer in place of the Save buttons
let askYes = null, askAlt = null;
function askBar(text, yes, fn, alt, altFn) {
  const f = document.querySelector('#m-editor .bf'); if (!f) return;
  askYes = fn; askAlt = altFn;
  f.innerHTML = `<b class="ask" role="alert">${esc(text)}</b><span class="sp"></span><button class="btn"  data-act="ed-askno">Keep editing</button>${alt ? `<button class="btn" data-act="ed-askalt">${esc(alt)}</button>` : ''}<button class="btn danger" data-act="ed-askyes">${esc(yes)}</button>`;
  f.querySelector('button').focus();
}
function tryClose() {
  const all = ov(), top = all[all.length - 1];
  if (top?.dataset.name === 'editor' && draftDirty()) askBar('This plan isn\u2019t saved yet.', 'Discard changes', () => { dropDraft(S.draft.did); closeTop(); render(); }, 'Finish later', () => { const ok = stashDraft(); if (!ok) { toast('This device won\u2019t hold a draft. Save the plan instead.'); drawEditor(); return; } closeTop(); render(); toast('Kept on this device. Continue it from Practice Plan.'); }); else { if (top?.dataset.name === 'editor') dropDraft(S.draft.did); closeTop(); }
}
function startFrom(v) {
  const d = S.draft, [k, id] = [v.slice(0, 2), v.slice(2)];
  const base = k === 'p:' ? S.plans.find(p => p.id === id) : [...S.templates, ...BUILTIN].find(t => t.id === id); if (!base) return;
  const load = () => { const n = newDraft(base, d.teamId, d.date); n.from = v; n.did = d.did; if (k === 'p:' && base.teamId !== d.teamId) { n.scope = 'team'; n.playerIds = []; } S.draft = prepDraft(n); S.draft.snap = ''; drawEditor(); };
  if (draftDirty()) askBar('Replace what you have typed so far?', 'Replace', load); else load();
}
function shiftTimes(n) {
  let c = 0;
  for (const g of S.draft.groups) if (isClock(g)) for (const r of g.rows) { const t = r.lbl ? '' : addClk(r.time, n); if (t) { r.time = t; c++; } }
  drawEditor(); return c;
}
function shiftGo() {
  const d = S.draft, m = Number(d.shift.n);
  if (!/^\d+$/.test(d.shift.n) || m < 1 || m > 600) { toast('Type how many minutes, from 1 to 600.'); document.getElementById('ed-shiftn')?.focus(); return; }
  const n = m * d.shift.sign;
  if (!shiftTimes(n)) { toast('No times to move yet.'); return; }
  toastUndo(`Every time moved ${m} min ${n > 0 ? 'later' : 'earlier'}.`, () => { if (S.draft === d) shiftTimes(-n); });
}
const longT = v => String(v || '').length > 7;
// ---------- unfinished plans, kept on this device until saved or discarded ----------
const draftStore = () => 'lc-drafts-' + S.me;
function readDrafts() { try { const o = JSON.parse(localStorage.getItem(draftStore()) || '{}') || {}; for (const k in o) if (!o[k]?.d || Date.now() - o[k].at > 14 * 864e5) delete o[k]; return o; } catch { return {}; } }
function writeDrafts(o) { try { localStorage.setItem(draftStore(), JSON.stringify(o)); return true; } catch { return false; } }
function dropDraft(id) { const o = readDrafts(); if (id in o) { delete o[id]; writeDrafts(o); } }
function stashDraft() {
  clearTimeout(stashDraft.t); const d = S.draft; if (!d || !d.did) return false;
  if (!draftDirty()) { dropDraft(d.did); return false; }
  const o = readDrafts(); o[d.did] = {at: Date.now(), d}; return writeDrafts(o);
}
const stashSoon = () => { clearTimeout(stashDraft.t); stashDraft.t = setTimeout(stashDraft, 400); };
addEventListener('pagehide', stashDraft);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') stashDraft(); });
function resumeDraft(id) { const x = readDrafts()[id]; if (!x) { render(); return; } openEditor(x.d); S.draft.snap = ''; drawEditor(); }
function draftsBar() {
  if (S.draft || S.readOnly) return '';
  return Object.entries(readDrafts()).filter(([, x]) => x.d.mode === 'template' || canPlan(x.d.teamId)).sort((a, b) => b[1].at - a[1].at).map(([id, {at, d}]) => `<div class="card dcard"><div><b>Unfinished ${d.mode === 'template' ? 'template' : 'plan'}: ${esc(d.mode === 'template' ? d.tplName || 'Untitled' : [d.title || 'Practice', teamById(d.teamId)?.name, d.date && fmtMed(d.date)].filter(Boolean).join(' · '))}</b><small>Last typed ${esc(new Date(at).toLocaleString('en-US', {weekday: 'short', hour: 'numeric', minute: '2-digit'}))}. Only on this device.</small></div><span class="sp"></span><button class="btn sm pri" data-act="draft-open" data-id="${esc(id)}">Continue</button><button class="btn sm" data-act="draft-drop" data-id="${esc(id)}" data-confirm="Tap again">Discard</button></div>`).join('');
}
// ---------- checks before a plan is saved ----------
// the saved copy of a plan right now: {row} (row is null if it was deleted) or {error}
async function newest(id) {
  if (S.mode === 'demo') return {row: S.plans.find(p => p.id === id) || null};
  const {data, error} = await S.sb.from(TABLE.plans).select('*').eq('id', id).maybeSingle();
  if (error) return {error};
  if (!data && !(await S.sb.auth.getSession()).data?.session) return {error: {message: 'session expired'}};
  return {row: data ? fromRow('plans', data) : null};
}
async function sameDay(d) {
  const mine = p => p.id !== d.id && p.scope !== 'players' && p.date === d.date && p.teamId === d.teamId;
  if (S.mode === 'demo') return {rows: S.plans.filter(mine)};
  const {data, error} = await S.sb.from(TABLE.plans).select('*').eq('team_id', d.teamId).eq('data->>date', d.date);
  return error ? {error} : {rows: data.map(r => fromRow('plans', r)).filter(mine)};
}
async function openNewest(row) {
  upsertLocal('plans', row);
  if (S.mode !== 'demo') { const {data} = await S.sb.from(TABLE.staffnotes).select('*').eq('id', row.id).maybeSingle(); if (data) upsertLocal('staffnotes', fromRow('staffnotes', data)); }
  openEditor(planDraft(row)); scheduleRender();
}
// a plan opened from an older list is swapped for the newest copy before anyone types
async function freshen(d) {
  if (S.mode === 'demo') return;
  try { const {row} = await newest(d.id); if (row && S.draft === d && !draftDirty() && row.updatedAt !== d.seen) await openNewest(row); } catch {}
}
function planDraft(p) {
  const d = newDraft(p, p.teamId, p.date), sn = staffNote(p.id); d.id = p.id; d.seen = p.updatedAt || 0; d.was = [p.teamId, p.date, p.scope || 'team'].join();
  d.groups = clone(p.groups || []).map(g => ({...g, id: g.id || uid(), playerIds: g.playerIds || [], rows: (g.rows || []).map(r => ({...r, id: r.id || uid()}))}));
  d.quote = p.quote || ''; d.injuredIds = [...(sn.injuredIds || [])]; d.limitedIds = [...(sn.limitedIds || [])]; d.injured = sn.injured || ''; d.limited = sn.limited || '';
  return d;
}
function rowEditor(g, gi, r, ri) {
  const at = `data-g="${gi}" data-r="${ri}"`, n = ri + 1, col = esc(g.name || 'Column ' + (gi + 1));
  const linked = r.drillId && S.libById[r.drillId], sum = [r.dur && r.dur + ' min', r.notes].filter(Boolean).join(' · ');
  return `<div class="pr ${r.lbl ? 'lbl' : longT(r.time) ? 'long' : ''}">
    ${r.lbl ? '' : `<input data-ed="r" ${at} data-k="time" value="${esc(r.time)}" placeholder="${esc(headOf(g))}" aria-label="${col}, ${esc(headOf(g))} ${n}" autocomplete="off" enterkeyhint="next">`}
    <input data-ed="r" ${at} data-k="drill" ${r.lbl ? '' : `list="${catList(workCat(g.work))}"`} class="${linked ? 'linked' : ''}" value="${esc(r.drill)}" placeholder="${r.lbl ? 'Label, like Group 1' : esc(g.label || 'Event')}" aria-label="${col}, ${r.lbl ? 'label' : 'event'} ${n}" autocomplete="off" enterkeyhint="next">
    <button class="btn icon" data-act="ed-more" ${at} aria-expanded="${!!r.x}" aria-label="Minutes, notes, drill library, move or remove">⋯</button>
    ${!r.x && sum && !r.lbl ? `<button class="prs" data-act="ed-more" ${at}>${esc(sum)}</button>` : ''}
    ${r.x ? `<div class="prx">${r.lbl ? '' : `<input type="number" min="0" step="5" inputmode="numeric" data-ed="r" ${at} data-k="dur" value="${esc(r.dur)}" placeholder="Min" aria-label="Minutes"><input data-ed="r" ${at} data-k="notes" value="${esc(r.notes)}" placeholder="Notes (optional)" aria-label="Notes">`}
      <div class="pra">${r.lbl ? '' : `<button class="btn sm" data-act="ed-pick" ${at}>${ICON.book} Drill library</button>`}<span class="sp"></span>
      <button class="btn sm icon" data-act="ed-mvr" ${at} data-n="-1" aria-label="Move up" ${ri ? '' : 'disabled'}>${ICON.up}</button><button class="btn sm icon" data-act="ed-mvr" ${at} data-n="1" aria-label="Move down" ${ri < g.rows.length - 1 ? '' : 'disabled'}>${ICON.down}</button><button class="btn sm icon" data-act="ed-delr" ${at} aria-label="Remove row">${ICON.x}</button></div></div>` : ''}</div>`;
}
function colEditor(g, gi, d, isT, pchk) {
  const at = `data-g="${gi}"`, o = d.showOpt[g.id], who = (g.playerIds || []).length;
  const set = [workLine(g.work), !isT && who ? who + (who === 1 ? ' player' : ' players') : ''].filter(Boolean).join(' · ');
  return `<section class="pc"><div class="pch"><input data-ed="g" ${at} data-k="name" value="${esc(g.name)}" placeholder="Column title" aria-label="Title of column ${gi + 1}" maxlength="40" autocomplete="off">
      <button class="btn icon" data-act="ed-opt" ${at} aria-expanded="${!!o}" aria-label="Column options">⋯</button>
      <button class="btn icon" data-act="ed-delg" ${at} aria-label="Delete column" title="Delete column">${ICON.x}</button></div>
    ${!o && set ? `<button class="pcs" data-act="ed-opt" ${at}>${esc(set)}</button>` : ''}
    ${o ? `<div class="pco"><div class="row"><b>Move column</b><span class="sp"></span><button class="btn sm icon" data-act="ed-mvg" ${at} data-n="-1" aria-label="Move column left" ${gi ? '' : 'disabled'}>${ICON.left}</button><button class="btn sm icon" data-act="ed-mvg" ${at} data-n="1" aria-label="Move column right" ${gi < d.groups.length - 1 ? '' : 'disabled'}>${ICON.right}</button></div>
      <button class="btn sm" data-act="ed-copyg" ${at}>Copy this column</button>
      <div class="pc2"><label class="f"><span>First heading</span><input data-ed="g" ${at} data-k="head" value="${esc(g.head)}" placeholder="Time" maxlength="16" autocomplete="off"></label>
      <label class="f"><span>Second heading</span><input data-ed="g" ${at} data-k="label" value="${esc(g.label)}" placeholder="Event" maxlength="16" autocomplete="off"></label></div>
      <label class="f"><span>Type of work (narrows the drill list)</span><select data-ed="gwtype" ${at}>${WORK.types.map(([k, l]) => opt(k, (g.work || {}).type, k ? l : 'Any')).join('')}</select></label>
      ${workEditor(g, gi)}
      ${isT ? '' : `<div><b>Who does this column?</b><div class="mute" style="font-size:13px">Leave everyone unchecked for the whole ${d.scope === 'players' ? 'plan group' : 'team'}.</div>${pchk(g.playerIds || [], `data-ed="gp" ${at}`)}</div>`}
      <button class="btn sm" data-act="ed-opt" ${at}>Done</button></div>` : ''}
    <div class="prows">${g.rows.map((r, ri) => rowEditor(g, gi, r, ri)).join('')}</div>
    <div class="pcf"><button class="btn sm" data-act="ed-addr" ${at}>+ Add row</button>${isClock(g) ? `<button class="btn sm" data-act="ed-auto" ${at} title="Each time is the row above plus its minutes">Auto-fill times</button>` : ''}<button class="btn sm ghost" data-act="ed-addl" ${at}>+ Label</button></div></section>`;
}
function drawEditor() {
  const d = S.draft; if (!d) return;
  syncLists();
  const box = document.querySelector('#m-editor'); if (!box) return;
  const isT = d.mode === 'template', ros = d.teamId ? roster(d.teamId) : [];
  const teams = myTeams().filter(t => isAdmin() || canPlan(t.id));
  const pchk = (sel, attrs) => ros.length ? `<div class="pck">${ros.map(p => `<label><input type="checkbox" ${attrs} value="${esc(p.id)}" ${sel.includes(p.id) ? 'checked' : ''}>${esc(pName(p))}</label>`).join('')}</div>` : '<p class="mute" style="margin:8px 0 0">This team has no players yet. Add them under Teams &amp; rosters.</p>';
  const past = S.plans.filter(p => p.teamId === d.teamId).sort(byDateDesc).slice(0, 15);
  const og = (l, a) => a.length ? `<optgroup label="${l}">${a.join('')}</optgroup>` : '';
  const body = `
    <div class="ed-top">
      ${isT ? `<label class="f"><span>Template name</span><input id="ed-tn" value="${esc(d.tplName)}" data-ed="top" data-k="tplName" placeholder="Field Day"></label>
               <label class="f"><span>Description</span><input id="ed-td" value="${esc(d.tplDesc)}" data-ed="top" data-k="tplDesc" placeholder="What this practice is for"></label>`
      : `<label class="f"><span>Date</span><input id="ed-date" type="date" value="${esc(d.date)}" data-ed="top" data-k="date"></label>
         ${d.id ? '' : `<label class="f"><span>Start from</span><select id="ed-from" data-ed="from"><option value="">Choose…</option>${og('Past plans', past.map(p => opt('p:' + p.id, d.from, `${fmtMed(p.date)} · ${p.title || 'Practice'}`)))}${og('Club templates', S.templates.map(t => opt('t:' + t.id, d.from, t.name)))}${og('Starter templates', BUILTIN.map(t => opt('t:' + t.id, d.from, t.name)))}</select></label>`}
         ${teams.length > 1 ? `<label class="f"><span>Team</span><select id="ed-team" data-ed="team">${teams.map(t => opt(t.id, d.teamId, t.name)).join('')}</select></label>` : ''}`}
      <label class="f"><span>Plan title</span><input id="ed-title" value="${esc(d.title)}" data-ed="top" data-k="title" placeholder="Field Day"></label>
    </div>
    <details class="pdt" data-dt="warm" ${d.open.warm ? 'open' : ''}><summary>Warm Up <small>${d.blocks[0].items.filter(i => i.drill).length || 'No'} drills, top of the plan</small>${ICON.down}</summary>${boxEditor(d.blocks[0], 0)}</details>
    <div class="ptip"><p class="mute">Type times like 530 or 5:30, or words like “After throwing”. Press Enter to jump to the next box.</p><span class="sp"></span>
      ${d.shift ? `<div class="pshift" role="group" aria-label="Move every time"><b>Move every time</b><span class="pseg">${[[-1, '\u2212', 'Earlier'], [1, '+', 'Later']].map(([k, l, w]) => `<button class="btn sm" data-act="ed-sign" data-n="${k}" aria-pressed="${d.shift.sign === k}" aria-label="${w}" title="${w}">${l}</button>`).join('')}</span><input id="ed-shiftn" data-ed="shift" value="${esc(d.shift.n)}" inputmode="numeric" maxlength="4" autocomplete="off" enterkeyhint="done" aria-label="Minutes to move"><span>min</span><button class="btn sm pri" data-act="ed-shiftgo">Shift</button><button class="btn sm" data-act="ed-shift">Done</button></div>` : `<button class="btn sm" data-act="ed-shift">Shift times</button>`}</div>
    <div class="pcs-grid">${d.groups.map((g, gi) => colEditor(g, gi, d, isT, pchk)).join('')}
      <button class="pcadd" data-act="ed-addg">+ Add column</button></div>
    <section class="pex"><p class="mute">Everything below is optional. Blank parts don't show on the plan.</p>
      <label class="f"><span>Quote of the week</span><input id="ed-q" data-ed="top" data-k="quote" value="${esc(d.quote)}" maxlength="240"></label>
      ${!isT ? `<div class="grid2">${multiPick('inj', 'Injured (coaches only)', ros, d.injuredIds) + multiPick('lim', 'Limited (coaches only)', ros, d.limitedIds)}</div>${d.injured || d.limited ? `<p class="mute" style="font-size:13px;margin:0">Earlier note: ${esc([d.injured, d.limited].filter(Boolean).join(' · '))}</p>` : ''}` : ''}
      ${d.jobs.map((j, i) => `<div class="pjob"><input data-ed="job" data-i="${i}" data-k="j" value="${esc(j.j)}" placeholder="Practice job" aria-label="Job ${i + 1}" maxlength="60"><input data-ed="job" data-i="${i}" data-k="w" value="${esc(j.w)}" placeholder="Who" aria-label="Who does job ${i + 1}" maxlength="80"><button class="btn icon" data-act="ed-deljob" data-i="${i}" aria-label="Delete job ${i + 1}">${ICON.x}</button></div>`).join('')}
      <button class="btn sm" style="justify-self:start" data-act="ed-addjob">+ Add job</button>
      <details class="pdt" data-dt="boxes" ${d.open.boxes ? 'open' : ''}><summary>Routines and lists <small>${d.blocks.length - 1 || 'None'}${d.blocks.length > 1 ? '' : ' yet'}: tee routine, soft toss, front toss or your own</small>${ICON.down}</summary>
        <div class="bxgrid">${d.blocks.map((b, bi) => bi ? boxEditor(b, bi) : '').join('')}
        <label class="f bxadd"><span>Add a list</span><select data-ed="addbox" id="addbox"><option value="">Choose…</option><option value="tee">Tee Routine</option><option value="soft">Soft Toss</option><option value="front">Front Toss</option><option value="custom">Your own list</option></select></label></div></details>
      ${!isT ? `<details class="pdt" data-dt="who" ${d.open.who ? 'open' : ''}><summary>Who is this plan for? <small>${d.scope === 'players' ? d.playerIds.length + ' selected' : 'Whole team'}</small>${ICON.down}</summary><div class="ed-scope">
        <label><input type="radio" name="scope" value="team" data-ed="scope" ${d.scope === 'team' ? 'checked' : ''}>Whole team</label>
        <label><input type="radio" name="scope" value="players" data-ed="scope" ${d.scope === 'players' ? 'checked' : ''}>Selected players only</label>
        ${d.scope === 'players' ? pchk(d.playerIds, 'data-ed="pp"') : ''}</div></details>` : ''}
    </section>`;
  const top = box.closest('.ov').scrollTop;
  box.innerHTML = `<div class="bh"><h2>${isT ? (d.id ? 'Edit template' : 'New template') : (d.id ? 'Edit plan' : 'New plan')}</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">${ICON.x}</button></div>
    <div class="bb">${body}</div>
    <div class="bf">${!isT ? `<button class="btn" data-act="ed-astpl">Save as template</button>` : ''}<span class="sp"></span><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="ed-save">${isT ? 'Save template' : 'Save plan'}</button></div>`;
  box.closest('.ov').scrollTop = top; stashSoon();
}
const focusCell = (g, r, k) => document.querySelector(`#m-editor [data-ed="r"][data-g="${g}"][data-r="${r}"][data-k="${k}"]`)?.focus();
function addRow(gi) { const g = S.draft.groups[gi], last = g.rows[g.rows.length - 1]; g.rows.push(newRow(last && !last.lbl && last.dur && isClock(g) ? addClk(last.time, last.dur) : '')); drawEditor(); const n = g.rows.length - 1; focusCell(gi, n, g.rows[n].time ? 'drill' : 'time'); }
// Enter moves along the row, then to the next row (and adds one at the end)
document.addEventListener('keydown', e => {
  const el = e.target; if (e.key !== 'Enter' || e.isComposing || !S.draft || !el.dataset) return;
  if (el.dataset.ed === 'shift') { e.preventDefault(); shiftGo(); return; }
  if (el.dataset.ed === 'g' && el.dataset.k === 'name') { e.preventDefault(); focusCell(+el.dataset.g, 0, 'time'); return; }
  if (el.dataset.ed !== 'r') return;
  e.preventDefault(); const gi = +el.dataset.g, ri = +el.dataset.r, g = S.draft.groups[gi];
  if (el.dataset.k === 'time') { focusCell(gi, ri, 'drill'); return; }
  if (el.dataset.k === 'dur') { focusCell(gi, ri, 'notes'); return; }
  if (ri === g.rows.length - 1) addRow(gi); else focusCell(gi, ri + 1, g.rows[ri + 1].lbl ? 'drill' : 'time');
});
document.addEventListener('toggle', e => { const k = e.target.dataset?.dt; if (k && S.draft) S.draft.open[k] = e.target.open; }, true);
function boxEditor(b, bi) {
  const T = BOX[b.type] || BOX.custom, saved = [...(b.type === 'tee' ? BUILTIN_ROUTINES : []), ...S.routines.filter(r => r.type === b.type)];
  return `<div class="card bx ${b.type === 'warmup' ? 'warm' : ''}">
    <div class="bxh"><input value="${esc(b.title)}" placeholder="${esc(T.title || 'Box title')}" aria-label="Box title" data-ed="bt" data-b="${bi}">
      ${b.type === 'warmup' ? '<span class="chip">Top of the plan</span>' : `<button class="btn icon sm" data-act="ed-delb" data-b="${bi}" aria-label="Remove list">${ICON.x}</button>`}</div>
    <div class="bxr bxhead"><span>Drill</span><span>Reps</span><span></span></div>
    ${b.items.map((i, ii) => `<div class="bxr"><input list="${T.list}" value="${esc(i.drill)}" class="${i.drillId && S.libById[i.drillId] ? 'linked' : ''}" placeholder="Type or pick" aria-label="Drill" data-ed="bi" data-b="${bi}" data-i="${ii}" data-k="drill">
      <input value="${esc(i.reps)}" placeholder="Reps" aria-label="Reps" data-ed="bi" data-b="${bi}" data-i="${ii}" data-k="reps">
      <button class="btn icon sm" data-act="ed-delbi" data-b="${bi}" data-i="${ii}" aria-label="Remove drill">${ICON.x}</button></div>`).join('')}
    <div class="row" style="gap:6px"><button class="btn sm" data-act="ed-addbi" data-b="${bi}">Add drill</button>
      ${saved.length ? `<select class="sm" data-ed="bload" data-b="${bi}" aria-label="Load a saved ${esc(T.title || 'list')}"><option value="">Load saved…</option>${saved.map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select>` : ''}
      ${b.type !== 'custom' ? `<button class="btn sm ghost" data-act="ed-saverout" data-b="${bi}" title="Save this list so any coach can load it later">Save for reuse</button>` : ''}</div></div>`;
}
function edInput(el) {
  const d = S.draft; if (!d) return;
  const k = el.dataset.k, gi = +el.dataset.g, ri = +el.dataset.r;
  switch (el.dataset.ed) {
    case 'top': d[k] = el.value; break;
    case 'g': d.groups[gi][k] = el.value; break;
    case 'shift': { const v = el.value.trim(), sg = /^[-\u2212\u2013]/.test(v) ? -1 : /^\+/.test(v) ? 1 : 0; d.shift.n = v.replace(/\D/g, '');
      if (sg) { d.shift.sign = sg; document.querySelectorAll('#m-editor [data-act="ed-sign"]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === sg)); }
      if (el.value !== d.shift.n) el.value = d.shift.n; break; }
    case 'job': d.jobs[+el.dataset.i][k] = el.value; break;
    case 'bt': d.blocks[+el.dataset.b].title = el.value; break;
    case 'gw': { const w = (d.groups[gi].work ||= {}); w[k] = el.value; if (k === 'drill') { const m = findDrillByName(el.value); w.drillId = m ? m.id : ''; } const n = document.getElementById('wsum' + gi); if (n) n.textContent = swNote(w); break; }
    case 'bi': { const it = d.blocks[+el.dataset.b].items[+el.dataset.i]; it[k] = el.value;
      if (k === 'drill') { const m = findDrillByName(el.value); it.drillId = m ? m.id : ''; el.classList.toggle('linked', !!m); } break; }
    case 'r': {
      const r = d.groups[gi].rows[ri]; r[k] = el.value;
      if (k === 'time') el.closest('.pr').classList.toggle('long', longT(el.value));
      if (k === 'drill' && !r.lbl) { const m = findDrillByName(el.value); r.drillId = m ? m.id : ''; el.classList.toggle('linked', !!m); }
      break;
    }
  }
}
function edChange(el) {
  const d = S.draft; if (!d) return;
  const ed = el.dataset.ed;
  if (ed === 'r') { if (el.dataset.k === 'time') { const g = d.groups[+el.dataset.g]; el.value = g.rows[+el.dataset.r].time = cellT(g, el.value); el.closest('.pr').classList.toggle('long', longT(el.value)); } }
  else if (ed === 'g') { if (el.dataset.k !== 'name') drawEditor(); }
  else if (ed === 'from') { if (el.value) startFrom(el.value); }
  else if (ed === 'team') { d.teamId = el.value; d.playerIds = []; d.injuredIds = []; d.limitedIds = []; d.groups.forEach(g => g.playerIds = []); drawEditor(); }
  else if (ed === 'gwtype') { const g = d.groups[+el.dataset.g]; g.work = el.value ? {type: el.value} : {}; drawEditor(); }
  else if (ed === 'gw') { const w = (d.groups[+el.dataset.g].work ||= {}); w[el.dataset.k] = el.value; if (['field', 'pit', 'tool'].includes(el.dataset.k)) drawEditor(); }
  else if (ed === 'gwpos') {
    const w = (d.groups[+el.dataset.g].work ||= {}), arr = (w.pos ||= []), i = arr.indexOf(el.value);
    if (el.checked && i < 0) arr.push(el.value); if (!el.checked && i >= 0) arr.splice(i, 1);
    w.pos = WORK.pos.filter(x => arr.includes(x));
    el.closest('details').querySelector('.msv').textContent = w.pos.length ? w.pos.join(', ') : 'Select positions';
  }
  else if (ed === 'inj' || ed === 'lim') {
    const arr = ed === 'inj' ? d.injuredIds : d.limitedIds, i = arr.indexOf(el.value);
    if (el.checked && i < 0) arr.push(el.value); if (!el.checked && i >= 0) arr.splice(i, 1);
    el.closest('details').querySelector('.msv').textContent = arr.length ? arr.map(id => pName(pById(id))).join(', ') : 'None';
  }
  else if (ed === 'addbox') { if (el.value) { d.blocks.push({id: uid(), type: el.value, title: BOX[el.value].title, items: [1, 2, 3].map(() => ({id: uid(), drill: '', drillId: '', reps: ''}))}); drawEditor(); } }
  else if (ed === 'bload') {
    const r = [...BUILTIN_ROUTINES, ...S.routines].find(x => x.id === el.value), b = d.blocks[+el.dataset.b];
    if (r) { b.items = (r.items || []).map(i => { const m = findDrillByName(i.drill); return {id: uid(), drill: i.drill, drillId: m ? m.id : '', reps: i.reps || ''}; }); if (!b.title || b.title === BOX[b.type].title) b.title = r.name; drawEditor(); toast(`Loaded ${r.name}.`); }
  }
  else if (ed === 'scope') { d.scope = el.value; drawEditor(); }
  else if (ed === 'pp' || ed === 'gp') {
    const arr = ed === 'pp' ? d.playerIds : (d.groups[+el.dataset.g].playerIds ||= []);
    const i = arr.indexOf(el.value); if (el.checked && i < 0) arr.push(el.value); if (!el.checked && i >= 0) arr.splice(i, 1);
  }
}
let saving = false;
async function saveDraft(asTemplate, ok) {
  if (saving) return; saving = true;
  try { await saveNow(asTemplate, ok || {}); } catch (e) { writeErr(e); } finally { saving = false; }
}
async function saveNow(asTemplate, okd) {
  const d = S.draft; if (!d) return;
  const clean = {title: (d.title || '').trim(), quote: (d.quote || '').trim(),
    blocks: (d.blocks || []).map(b => ({id: b.id, type: b.type, title: (b.title || '').trim(), items: b.items.filter(i => i.drill || i.reps).map(i => ({id: i.id, drill: (i.drill || '').trim(), drillId: i.drillId || '', reps: (i.reps || '').trim()}))})).filter(b => b.type === 'warmup' || b.items.length),
    jobs: (d.jobs || []).map(j => ({j: (j.j || '').trim(), w: (j.w || '').trim()})).filter(j => j.j),
    groups: d.groups.filter(colUsed).map(g => ({id: g.id, name: (g.name || '').trim(), head: (g.head || '').trim(), label: (g.label || '').trim(), work: g.work && g.work.type ? clone(g.work) : {}, playerIds: asTemplate ? [] : (g.playerIds || []),
      rows: (g.rows || []).filter(r => r.time || r.drill || r.notes).map(r => ({id: r.id, time: r.lbl ? '' : cellT(g, r.time), drill: (r.drill || '').trim(), drillId: r.drillId || '', dur: r.dur || '', notes: (r.notes || '').trim(), lbl: !!r.lbl}))}))};
  if (!clean.groups.length && !clean.blocks.some(b => b.items.length)) { toast('Add a column title or a row first.'); return; }
  if (asTemplate || d.mode === 'template') {
    const name = (d.tplName || d.title || '').trim();
    if (!name) { toast('Give the template a name.'); document.getElementById('ed-tn')?.focus(); return; }
    const id = d.mode === 'template' && d.id ? d.id : uid();
    const old = S.templates.find(x => x.id === id);
    if (await put('templates', id, {...clean, name, desc: (d.tplDesc || '').trim(), createdBy: old?.createdBy || S.me})) { toast('Template saved for every coach.'); if (d.mode === 'template') { dropDraft(d.did); closeTop(); } }
    return;
  }
  if (!d.teamId) { toast('Pick a team.'); return; }
  if (!d.date) { toast('Pick a date.'); return; }
  if (d.scope === 'players' && !d.playerIds.length) { toast('Check at least one player, or choose Whole team.'); return; }
  const again = more => () => saveDraft(false, {...okd, ...more});
  if (d.id && !okd.changed) {
    const n = await newest(d.id); if (S.draft !== d) return;
    if (n.error) { writeErr(n.error); return; }
    if (!n.row) { askBar('Someone deleted this plan while you had it open.', 'Save it anyway', again({changed: true})); return; }
    if ((n.row.updatedAt || 0) !== d.seen) {
      const who = n.row.updatedBy === S.me ? 'You' : S.names[n.row.updatedBy] || 'Another coach';
      askBar(`${who} changed this plan${who === 'You' ? ' somewhere else' : ''} at ${new Date(n.row.updatedAt).toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'})}, after you opened it.`, 'Replace with mine', again({changed: true}),
        who === 'You' ? 'Open the newer one' : 'Open theirs', () => { dropDraft(d.did); openNewest(n.row); });
      return;
    }
  }
  if (d.scope === 'team' && d.was !== [d.teamId, d.date, 'team'].join() && !okd.day) {
    const n = await sameDay(d); if (S.draft !== d) return;
    if (n.error) { writeErr(n.error); return; }
    if (n.rows.length) {
      askBar(`${teamById(d.teamId)?.name || 'This team'} already has ${n.rows.length > 1 ? n.rows.length + ' plans' : `a plan (${n.rows[0].title || 'Practice'})`} for ${fmtMed(d.date)}.`, n.rows.length > 1 ? 'Replace them' : 'Replace it', again({day: 'replace', gone: n.rows.map(p => p.id)}), 'Keep both', again({day: 'both'}));
      return;
    }
  }
  const id = d.id || uid();
  const old = S.plans.find(x => x.id === id);
  const ok = await put('plans', id, {...clean, teamId: d.teamId, date: d.date, scope: d.scope, playerIds: d.scope === 'players' ? d.playerIds : [],
    createdBy: old?.createdBy || S.me});
  const oldN = staffNote(id), has = n => (n.injuredIds || []).length || (n.limitedIds || []).length || n.injured || n.limited;
  const note = {injuredIds: d.injuredIds || [], limitedIds: d.limitedIds || [], injured: d.injured || '', limited: d.limited || '', teamId: d.teamId, date: d.date};
  if (ok && (has(note) || has(oldN))) await put('staffnotes', id, note);
  if (!ok) { drawEditor(); return; }
  let left = 0;
  for (const x of okd.gone || []) { if (!await del('plans', x)) left++; else if (staffNote(x).id) await del('staffnotes', x); }
  dropDraft(d.did);
  if (ok) {
    S.ui.date = d.date; S.ui.teamId = d.teamId; S.ui.planSub = 'today'; S.draft = null; closeTop();
    toast(left ? 'Plan saved, but the old one is still there. Delete it from this page.' : 'Plan saved.');
    go('plan');
  }
}

// ---------- drill picker / detail ----------
let pick = {q:'', cat:'All', target:null};
function openPicker(target) { const g = S.draft?.groups[target.g]; pick = {q:'', cat: g ? workCat(g.work) : (pick.cat || 'All'), target}; ensureModal('picker'); drawPicker(); setTimeout(() => document.getElementById('pk-q')?.focus(), 30); }
function drillMatches(d, q, cat) {
  if (cat !== 'All' && (cat === 'Club drills' ? !d.custom : cat === 'Fielding' ? !FIELDING.includes(d.cat) : d.cat !== cat)) return false;
  if (!q) return true;
  return norm([d.name, d.cat, d.equip, d.focus, d.what, d.cue, d.setup, d.skill, d.teaches, ...(d.faults || []), ...(d.stages || [])].join(' ')).includes(q);
}
function drawPicker() {
  const box = document.querySelector('#m-picker'); if (!box) return;
  const q = norm(pick.q), list = allDrills().filter(d => inBand(d) && drillMatches(d, q, pick.cat));
  const chips = ['All', 'Pitching', 'Hitting', 'Fielding', ...FIELDING, 'Baserunning', ...(S.drills.length ? ['Club drills'] : [])].map(c => `<button class="chip ${c === pick.cat ? 'on' : ''}" data-act="pk-cat" data-c="${esc(c)}">${esc(c)}</button>`).join('');
  const rows = list.slice(0, 80).map(d => `<div class="dayitem"><div style="flex:1;min-width:200px"><b>${esc(d.name)}</b> ${bandChips(d)}<div class="mute" style="font-size:12.5px">${esc([d.cat, ...(d.stages || []).slice(0, 2)].join(' · '))}${(d.faults || []).length ? ' · Fixes: ' + esc(d.faults.slice(0, 2).join('; ')) : ''}</div></div>
    <button class="btn sm" data-act="drill" data-id="${esc(d.id)}">Details</button><button class="btn sm pri" data-act="pk-use" data-id="${esc(d.id)}">Use</button></div>`).join('');
  const results = box.querySelector('#pk-res');
  if (results) { results.innerHTML = rows || '<p class="mute">No drills match.</p>'; box.querySelector('#pk-chips').innerHTML = chips; box.querySelector('#pk-n').textContent = `${list.length} drill${list.length === 1 ? '' : 's'}${list.length > 80 ? ', showing 80. Narrow the search' : ''}`; return; }
  box.innerHTML = `<div class="bh"><h2>Drill library</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">${ICON.x}</button></div>
    <div class="bb"><div class="dtools"><input id="pk-q" data-on="pkq" placeholder="Search by drill, fault or cue, like “drifts open”" value="${esc(pick.q)}"><div class="chips" id="pk-chips">${chips}</div><div class="mute" id="pk-n" style="font-size:13px"></div></div><div id="pk-res"></div></div>`;
  drawPicker();
}
function drillDetail(id) {
  const d = S.libById[id]; if (!d) { toast('That drill is no longer in the library.'); return; }
  ensureModal('drill', 'narrow');
  const url = safeUrl(d.url);
  const rows = (isGame(d) ? [['Skill', d.skill], ['Ages', d.ages], ['Setup', d.setup], ['Rules and scoring', d.what], ['What it teaches', d.teaches], ['Source', d.source], ['Video length', d.length]] : [['What it shows', d.what], ['Key cue', d.cue], ['Ages', d.ages || d.youthAges], ['Focus', d.focus], ['Equipment', d.equip], ['Weight & dose', d.dose], ['Source', d.source], ['Video length', d.length]]).filter(x => x[1]);
  document.querySelector('#m-drill').innerHTML = `<div class="bh"><h2 style="font-size:24px">${esc(d.name)}</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">${ICON.x}</button></div>
    <div class="bb" style="display:grid;gap:12px"><div class="chips"><span class="chip cat-${esc(d.cat)}">${esc(d.cat)}</span>${bandChips(d)}${(d.stages || []).map(s => `<span class="chip">${esc(s)}</span>`).join('')}${d.custom ? '<span class="chip">Club drill</span>' : ''}</div>
    ${(d.faults || []).length ? `<div><b>Fixes</b><ul style="margin:4px 0 0;padding-left:20px">${d.faults.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
    ${rows.map(([k, v]) => `<div><b>${esc(k)}</b><div>${esc(v)}</div></div>`).join('')}
    ${url ? `<a class="btn pri" href="${esc(url)}" target="_blank" rel="noopener">Watch the video</a>${/abca\.org/i.test(url) ? '<p class="mute" style="margin:0;font-size:13px">ABCA videos are for members: sign in at abca.org first.</p>' : ''}` : ''}
    ${d.custom && (isAdmin() || d.createdBy === S.me) ? `<div class="row"><button class="btn sm" data-act="edit-drill" data-id="${esc(d.id)}">Edit</button><button class="btn sm danger" data-act="del-drill" data-id="${esc(d.id)}" data-confirm="Tap again to delete">Delete</button></div>` : ''}</div>`;
}

// ---------- SCHEDULE ----------
const evTitle = e => e.title || (e.type === 'game' ? (e.opponent ? 'vs ' + e.opponent : 'Game') : (EV_TYPES.find(x => x[0] === e.type)?.[1] || 'Event'));
function schedTeams() {
  const ts = myTeams();
  if (S.role === 'player' && myPlayer()) return ts;
  return ts;
}
function itemsOn(date) {
  const ts = schedTeams().map(t => t.id), f = S.ui.schedTeam, me = myPlayer();
  const okTeam = id => id === 'all' || (f === 'all' ? ts.includes(id) : id === f);
  const evs = S.events.filter(e => e.date === date && okTeam(e.teamId)).map(e => ({k:'ev', e, t: e.start || ''}));
  const pls = S.plans.filter(p => p.date === date && p.teamId !== 'all' && okTeam(p.teamId) && (!me || p.scope !== 'players' || (p.playerIds || []).includes(me.id))).map(p => ({k:'plan', p, t: firstTime(p)}));
  return [...evs, ...pls].sort((a, b) => (a.t || '99').localeCompare(b.t || '99'));
}
const firstTime = p => { const t = (p.groups || []).filter(isClock).flatMap(g => (g.rows || []).map(r => clkMin(r.time))).filter(x => x != null); if (!t.length) return ''; const m = Math.min(...t); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
function vSchedule() {
  const {y, m} = S.ui, ts = schedTeams();
  if (S.ui.schedTeam !== 'all' && !ts.find(t => t.id === S.ui.schedTeam)) S.ui.schedTeam = 'all';
  const first = new Date(y, m, 1), start = new Date(y, m, 1 - first.getDay());
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    if (i >= 35 && d.getMonth() !== m) break;
    const ds = ymd(d), items = itemsOn(ds), out = d.getMonth() !== m;
    const chips = items.slice(0, 3).map(it => it.k === 'ev'
      ? `<span class="ev ${esc(it.e.type || 'other')}" title="${esc(evTitle(it.e))}">${it.e.start ? esc(fmtT(it.e.start).replace(':00', '').replace(' ', '')) + ' ' : ''}${esc(evTitle(it.e))}</span>`
      : `<span class="ev plan" title="Practice plan: ${esc(it.p.title || '')}">Plan: ${esc(it.p.title || 'Practice')}</span>`).join('');
    cells.push(`<button class="c ${out ? 'out' : ''} ${ds === today() ? 'today' : ''} ${ds === S.ui.selDay ? 'sel' : ''}" data-act="selday" data-d="${ds}" aria-label="${esc(fmtLong(ds))}, ${items.length} item${items.length === 1 ? '' : 's'}"><span class="num">${d.getDate()}</span><span class="evs">${chips}${items.length > 3 ? `<span class="ev more">+${items.length - 3} more</span>` : ''}</span></button>`);
  }
  const yrs = []; for (let i = Y0; i <= Y1; i++) yrs.push(i);
  const teamF = ts.length > 1 || (S.role !== 'player' && ts.length) ? `<label class="sr" for="schedTeam">Team</label><select id="schedTeam" data-on="schedteam"><option value="all">All my teams</option>${ts.map(t => `<option value="${esc(t.id)}" ${t.id === S.ui.schedTeam ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>` : '';
  return `<div class="vh"><div><h1>Schedule</h1><p>Practices, games and every saved practice plan, January ${Y0} through December ${Y1}.</p></div><span class="sp"></span>
      ${isEditor() && ts.length ? `<button class="btn pri" data-act="new-ev">Add event</button>` : ''}</div>
    <div class="cal-bar">
      <h2>${MONTHS[m]} ${y}</h2>
      <button class="btn icon" data-act="mon" data-n="-1" aria-label="Previous month" ${y === Y0 && m === 0 ? 'disabled' : ''}>${ICON.left}</button>
      <button class="btn icon" data-act="mon" data-n="1" aria-label="Next month" ${y === Y1 && m === 11 ? 'disabled' : ''}>${ICON.right}</button>
      <label class="sr" for="selM">Month</label><select id="selM" data-on="selm">${MONTHS.map((n, i) => `<option value="${i}" ${i === m ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <label class="sr" for="selY">Year</label><select id="selY" data-on="sely">${yrs.map(n => `<option ${n === y ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <form class="srch" data-on="msearch"><label class="sr" for="mq">Find a month</label><input id="mq" placeholder="Find a month, like June 2031" autocomplete="off"><button class="btn">Go</button></form>
      ${teamF}
    </div>
    <div class="cal">${DOW.map(d => `<div class="dow">${d}</div>`).join('')}${cells.join('')}</div>
    <div class="legend"><span><i style="background:var(--cb)"></i>Practice</span><span><i style="background:var(--black)"></i>Game</span><span><i style="background:var(--red)"></i>Tournament</span><span><i style="border:1.5px solid var(--cb)"></i>Practice plan</span><span><i style="background:#D6DBE0"></i>Other</span></div>
    ${S.ui.selDay ? dayPanel(S.ui.selDay) : ''}`;
}
function dayPanel(ds) {
  const items = itemsOn(ds), ts = schedTeams();
  const plannable = ts.filter(t => canPlan(t.id));
  return `<section class="card daypanel" id="daypanel"><div class="row"><h3>${esc(fmtLong(ds))}</h3><span class="sp"></span>
    ${isEditor() && ts.length ? `<button class="btn sm" data-act="new-ev" data-d="${ds}">Add event</button>` : ''}
    ${plannable.length ? `<button class="btn sm pri" data-act="plan-on" data-d="${ds}">Create practice plan</button>` : ''}</div>
    ${items.length ? items.map(it => it.k === 'ev' ? `<div class="dayitem"><span class="tm">${esc(it.e.start ? fmtT(it.e.start) + (it.e.end ? ' – ' + fmtT(it.e.end) : '') : 'All day')}</span>
        <span class="ev ${esc(it.e.type)}" style="flex:none">${esc(EV_TYPES.find(x => x[0] === it.e.type)?.[1] || 'Event')}</span>
        <div style="flex:1;min-width:180px"><b>${esc(evTitle(it.e))}</b><div class="mute" style="font-size:13px">${esc([teamName(it.e.teamId), it.e.location].filter(Boolean).join(' · '))}${it.e.notes ? '<br>' + esc(it.e.notes) : ''}</div></div>
        ${isEditor() && (it.e.teamId === 'all' ? isAdmin() : canPlan(it.e.teamId)) ? `<button class="btn sm" data-act="edit-ev" data-id="${esc(it.e.id)}">Edit</button><button class="btn sm danger" data-act="del-ev" data-id="${esc(it.e.id)}" data-confirm="Tap again">Delete</button>` : ''}</div>`
      : `<div class="dayitem"><span class="tm">${esc(it.t ? fmtT(it.t) : '')}</span><span class="ev plan" style="flex:none">Plan</span><div style="flex:1;min-width:180px"><b>${esc(it.p.title || 'Practice')}</b><div class="mute" style="font-size:13px">${esc(teamName(it.p.teamId))}${it.p.scope === 'players' ? ' · individual' : ''}</div></div>
        <button class="btn sm" data-act="open-plan" data-date="${esc(ds)}" data-team="${esc(it.p.teamId)}">Open plan</button></div>`).join('')
      : '<p class="mute">Nothing scheduled.</p>'}</section>`;
}
function parseMonth(q) {
  q = String(q || '').trim().toLowerCase(); if (!q) return null;
  let m = null, y = null;
  const num = q.match(/^(\d{4})[-/. ](\d{1,2})$/) || null;
  if (num) { y = +num[1]; m = +num[2] - 1; }
  const md = q.match(/^(\d{1,2})[-/. ](\d{2}|\d{4})$/);
  if (!num && md) { m = +md[1] - 1; y = +md[2]; }
  if (m === null) {
    const name = MONTHS.findIndex(n => q.includes(n.toLowerCase()) || q.split(/[\s,]+/).includes(n.toLowerCase().slice(0, 3)) || q.split(/[\s,]+/).includes(n.toLowerCase().slice(0, 4)));
    if (name >= 0) m = name;
    const yy = q.match(/\b(\d{4}|\d{2})\b/); if (yy) y = +yy[1];
    if (m === null && yy && yy[1].length === 4) m = 0;
  }
  if (y !== null && y < 100) y += 2000;
  if (y === null) y = S.ui.y;
  if (m === null || m < 0 || m > 11 || isNaN(y)) return null;
  return {y, m};
}
function evForm(e) {
  ensureModal('event', 'narrow');
  const ts = schedTeams().filter(t => canPlan(t.id)), isNew = !e.id;
  document.querySelector('#m-event').innerHTML = `<div class="bh"><h2>${isNew ? 'Add event' : 'Edit event'}</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">${ICON.x}</button></div>
  <form class="bb" data-on="evsave" style="display:grid;gap:12px" id="evform">
    <input type="hidden" name="id" value="${esc(e.id || '')}">
    <div class="grid2"><label class="f"><span>Type</span><select name="type" id="ev-type">${EV_TYPES.map(([k, l]) => `<option value="${k}" ${k === (e.type || 'practice') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="f"><span>Team</span><select name="teamId" id="ev-team">${isAdmin() ? `<option value="all" ${e.teamId === 'all' ? 'selected' : ''}>All Legacy teams</option>` : ''}${ts.map(t => `<option value="${esc(t.id)}" ${t.id === (e.teamId || S.ui.teamId) ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label></div>
    <label class="f"><span>Title (optional)</span><input name="title" id="ev-title" value="${esc(e.title || '')}" placeholder="Practice, vs Brighton Bulldogs, Winter Classic…"></label>
    <div class="grid2"><label class="f"><span>Date</span><input type="date" name="date" id="ev-date" required min="${Y0}-01-01" max="${Y1}-12-31" value="${esc(e.date || '')}"></label>
    <label class="f"><span>Start</span><input type="time" name="start" id="ev-start" value="${esc(e.start || '')}"></label>
    <label class="f"><span>End</span><input type="time" name="end" id="ev-end" value="${esc(e.end || '')}"></label></div>
    <div class="grid2"><label class="f"><span>Opponent (games)</span><input name="opponent" id="ev-opp" value="${esc(e.opponent || '')}"></label>
    <label class="f"><span>Location</span><input name="location" id="ev-loc" value="${esc(e.location || '')}" placeholder="Legacy Center"></label></div>
    <label class="f"><span>Notes</span><textarea name="notes" id="ev-notes" rows="2">${esc(e.notes || '')}</textarea></label>
    ${isNew ? `<label class="f"><span>Repeat every week until (optional)</span><input type="date" name="until" id="ev-until" max="${Y1}-12-31"></label>` : ''}
    <div class="row"><span class="sp"></span><button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri">Save event</button></div>
  </form>`;
}
async function saveEvent(form) {
  const f = Object.fromEntries(new FormData(form).entries());
  if (!f.date) { toast('Pick a date.'); return; }
  if (f.date < `${Y0}-01-01` || f.date > `${Y1}-12-31`) { toast(`The schedule covers January ${Y0} through December ${Y1}.`); return; }
  const base = {type: f.type, teamId: f.teamId, title: f.title.trim(), start: f.start, end: f.end, opponent: f.opponent.trim(), location: f.location.trim(), notes: f.notes.trim()};
  const dates = [f.date];
  if (!f.id && f.until && f.until > f.date) { let d = f.date; while ((d = addDays(d, 7)) <= f.until && dates.length < 60) dates.push(d); }
  let ok = true;
  for (const d of dates) { const id = f.id || uid(); const old = S.events.find(x => x.id === id); ok = await put('events', id, {...base, date: d, createdBy: old?.createdBy || S.me}) && ok; if (!ok) break; }
  if (ok) { closeTop(); toast(dates.length > 1 ? `Added ${dates.length} weekly events.` : 'Event saved.'); const d = pYmd(f.date); S.ui.y = d.getFullYear(); S.ui.m = d.getMonth(); S.ui.selDay = f.date; render(); }
}

// ---------- DRILLS ----------
function vDrills() {
  const mode = S.ui.drillMode;
  const head = `<div class="vh"><div><h1>Drills</h1><p>${S.libReady ? `${allDrills().filter(d => inBand(d) && !isGame(d)).length} drills and ${allDrills().filter(d => inBand(d) && isGame(d)).length} games${accessBand() === 'youth' ? ' for 8U-13U teams' : ''}.` : 'Loading the drill library…'}</p></div><span class="sp"></span>
    ${isEditor() ? `<button class="btn pri" data-act="new-drill">Add a club drill</button>` : ''}</div>
    <div class="sub"><button class="${mode === 'library' ? 'on' : ''}" data-act="dmode" data-k="library">Library</button><button class="${mode === 'faults' ? 'on' : ''}" data-act="dmode" data-k="faults">Fault finder</button></div>`;
  if (S.libErr) return head + `<div class="empty"><h3>The drill library didn't load</h3><p>Reload the app to try again.</p></div>`;
  return head + (mode === 'faults' ? vFaults() : vLibrary());
}
function stageOpts(cat) {
  const s = new Set(); for (const d of allDrills()) if (libVisible(d) && (cat === 'All' || d.cat === cat)) for (const x of d.stages || []) s.add(x);
  return [...s].sort();
}
function vLibrary() {
  const {drillCat: cat, drillStage: st} = S.ui, q = norm(S.ui.drillQ);
  const stages = cat === 'All' || cat === 'Club drills' ? [] : stageOpts(cat);
  if (!stages.includes(st)) S.ui.drillStage = 'All';
  const list = allDrills().filter(d => libVisible(d) && drillMatches(d, q, cat) && (S.ui.drillStage === 'All' || (d.stages || []).includes(S.ui.drillStage)));
  const shown = list.slice(0, S.ui.drillShow);
  return `<div class="dtools"><div class="q"><label class="sr" for="dq">Search drills</label><input id="dq" data-on="dq" placeholder="Search drills, faults or cues, like “casting” or “leaks open”" value="${esc(S.ui.drillQ)}"></div>
    ${bandTools()}
    <div class="chips">${['All', ...CATS.filter(c => allDrills().some(d => d.cat === c && libVisible(d))), ...(S.drills.length ? ['Club drills'] : [])].map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-act="dcat" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    ${stages.length ? `<div class="row"><label class="f" style="display:flex;align-items:center;gap:8px"><span>${cat === 'Pitching' ? 'Equipment' : 'Stage'}</span><select id="dstage" data-on="dstage" style="width:auto"><option value="All">All</option>${stages.map(s => `<option ${s === S.ui.drillStage ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label></div>` : ''}
    <div class="mute" style="font-size:13px">${list.length} result${list.length === 1 ? '' : 's'}</div></div>
    <div class="dgrid">${shown.map(d => `<article class="card dc"><div class="chips"><span class="chip cat-${esc(d.cat)}">${esc(d.cat)}</span>${bandChips(d)}${(d.stages || []).slice(0, 2).map(s => `<span class="chip">${esc(s)}</span>`).join('')}${d.custom ? '<span class="chip">Club</span>' : ''}</div>
      <h3>${esc(d.name)}</h3>${d.what || d.cue ? `<p>${esc(d.cue || d.what)}</p>` : ''}${(d.faults || []).length ? `<div class="fx">Fixes: ${esc(d.faults.slice(0, 3).join('; '))}</div>` : ''}${d.dose ? `<div class="fx">Dose: ${esc(d.dose)}</div>` : ''}
      <div class="acts"><button class="btn sm" data-act="drill" data-id="${esc(d.id)}">Details</button>${safeUrl(d.url) ? `<a class="btn sm" href="${esc(safeUrl(d.url))}" target="_blank" rel="noopener">Video${d.length ? ' · ' + esc(d.length) : ''}</a>` : ''}</div></article>`).join('') || '<div class="empty" style="grid-column:1/-1"><p>No drills match.</p></div>'}</div>
    ${list.length > shown.length ? `<div class="row" style="justify-content:center;margin-top:16px"><button class="btn" data-act="dmore">Show more (${list.length - shown.length} left)</button></div>` : ''}`;
}
function bandTools(faults) {
  const band = accessBand(), t = (S.draft && teamById(S.draft.teamId)) || curTeam();
  if (band === 'youth') return `<div class="bandnote mute">Showing youth drills and games for ${esc(t?.name || 'this team')} (${esc(t?.age || '')}). 14U-18U teams see the full library.</div>${faults ? '' : kindChips()}`;
  const ages = [['All', 'All ages'], ['youth', '8U-13U'], ['older', '14U-18U']];
  return `<div class="row bandrow">${faults ? '' : `<div class="chips">${ages.map(([k, l]) => `<button class="chip ${S.ui.drillAge === k ? 'on' : ''}" data-act="dage" data-k="${k}">${l}</button>`).join('')}</div>${kindChips()}`}
    <label class="tog"><input type="checkbox" data-on="dyouth" ${S.ui.showYouth ? 'checked' : ''}> Show youth-only ${faults ? 'rows' : 'drills and games'}</label></div>`;
}
const kindChips = () => `<div class="chips">${[['All', 'Drills + games'], ['drill', 'Drills'], ['game', 'Games']].map(([k, l]) => `<button class="chip ${S.ui.drillKind === k ? 'on' : ''}" data-act="dkind" data-k="${k}">${l}</button>`).join('')}</div>`;
function fxVisible(m) { const band = accessBand(); return band === 'youth' ? !!m.youth : (!m.youth || S.ui.showYouth); }
function vFaults() {
  const vis = S.lib.matrix.filter(fxVisible), cats = (accessBand() === 'youth' ? ['Throwing', ...CATS.filter(c => c !== 'Throwing')] : CATS).filter(c => vis.some(m => m.cat === c));
  if (!cats.includes(S.ui.fxCat)) S.ui.fxCat = cats[0] || 'Pitching';
  const cat = S.ui.fxCat, q = norm(S.ui.fxQ);
  const rows = vis.filter(m => m.cat === cat && (!q || norm(m.fault + ' ' + m.cue).includes(q)));
  const ps = S.lib.pitchSmart;
  const it = x => x.id && S.libById[x.id] ? `<button class="it" data-act="drill" data-id="${esc(x.id)}">${esc(x.n)}</button>` : `<span class="it nolink">${esc(x.n)}</span>`;
  return `<p class="mute" style="margin-top:0">Pick the fault you see. Read each row left to right: isolate the skill, build it with reps, then compete at game speed.${cat === 'Pitching' ? ' For pitching, each column is the tool to use.' : ''}</p>
    <div class="dtools">${bandTools(true)}<div class="chips">${cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-act="fxcat" data-c="${c}">${c}</button>`).join('')}</div>
    <label class="sr" for="fxq">Filter faults</label><input id="fxq" data-on="fxq" placeholder="Filter faults, like “late” or “glove”" value="${esc(S.ui.fxQ)}"></div>
    <div class="fl">${rows.map(m => `<div class="card fx-row"><h3>${esc(m.fault)}${m.youth && accessBand() !== 'youth' ? ' <span class="chip youth">Youth</span>' : ''}${m.youth && m.ages ? ` <span class="chip">${esc(m.ages)}</span>` : ''}</h3>
      <div class="fx-cols">${m.order.map(col => `<div><h5>${esc(col)}</h5>${(m.cols[col] || []).length ? m.cols[col].map(it).join('') : '<span class="mute">—</span>'}</div>`).join('')}</div>
      ${m.cue ? `<div class="cue"><b>Look for:</b> ${esc(m.cue)}</div>` : ''}</div>`).join('') || '<div class="empty"><p>No faults match.</p></div>'}</div>
    ${cat === 'Pitching' && ps && rows.some(m => m.youth) ? `<div class="card rules ps" style="margin-top:14px"><h3>Pitch Smart pitch counts and rest</h3><div class="tblwrap"><table class="pst"><thead><tr><th>Age</th><th>Daily max</th><th>0 days rest</th><th>1 day</th><th>2 days</th><th>3 days</th><th>4 days</th></tr></thead><tbody>${ps.rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div><ul>${ps.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul><a href="${esc(ps.url)}" target="_blank" rel="noopener">Full Pitch Smart guidelines</a></div>` : ''}
    ${cat === 'Pitching' && S.lib.rules.length && accessBand() !== 'youth' ? `<div class="card rules" style="margin-top:14px"><h3>Staff rules</h3><dl>${S.lib.rules.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div>` : ''}`;
}
function drillForm(d) {
  ensureModal('dform', 'narrow');
  document.querySelector('#m-dform').innerHTML = `<div class="bh"><h2>${d.id ? 'Edit club drill' : 'Add a club drill'}</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">${ICON.x}</button></div>
  <form class="bb" data-on="dsave" style="display:grid;gap:12px"><input type="hidden" name="id" value="${esc(d.id || '')}">
    <label class="f"><span>Drill name</span><input name="name" id="df-name" required value="${esc(d.name || '')}"></label>
    <div class="grid2"><label class="f"><span>Category</span><select name="cat" id="df-cat">${CATS.map(c => `<option ${c === d.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label class="f"><span>Stage or equipment</span><input name="stage" id="df-stage" value="${esc((d.stages || [])[0] || '')}" placeholder="Isolate, Build, Plyo…"></label></div>
    <label class="f"><span>Video link (https)</span><input name="url" id="df-url" type="url" value="${esc(d.url || '')}" placeholder="https://www.youtube.com/…"></label>
    <label class="f"><span>Faults it fixes (one per line)</span><textarea name="faults" id="df-faults" rows="2">${esc((d.faults || []).join('\n'))}</textarea></label>
    <label class="f"><span>Key cue</span><textarea name="cue" id="df-cue" rows="2">${esc(d.cue || '')}</textarea></label>
    <label class="f"><span>Dose or setup</span><input name="dose" id="df-dose" value="${esc(d.dose || '')}"></label>
    <div class="row"><span class="sp"></span><button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri">Save drill</button></div></form>`;
}

// ---------- RESOURCES ----------
function vResources() {
  const cat = S.ui.resCat;
  const vis = S.resources.filter(r => (S.role !== 'player' && !S.ui.viewAs) || r.audience !== 'coaches');
  const list = vis.filter(r => cat === 'All' || r.cat === cat).sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  const icon = c => ICON[(RES_CATS.find(x => x[0] === c) || [0, 'link'])[1]];
  return `<div class="vh"><div><h1>Resources</h1><p>Throwing programs, presentations and handouts for Legacy coaches and players.</p></div><span class="sp"></span>
    ${isAdmin() ? `<button class="btn pri" data-act="new-res">Add resource</button>` : ''}</div>
    <div class="chips" style="margin-bottom:16px">${['All', ...RES_CATS.map(x => x[0])].map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-act="rcat" data-c="${esc(c)}">${esc(c)}${c !== 'All' ? ` · ${vis.filter(r => r.cat === c).length}` : ''}</button>`).join('')}</div>
    ${list.length ? `<div class="rgrid">${list.map(r => { const u = safeUrl(r.url); return `<article class="card rc"><div class="ic">${icon(r.cat)}</div><div><h3>${esc(r.title)}</h3>
      <div class="chips" style="margin-top:4px"><span class="chip">${esc(r.cat)}</span>${r.audience === 'coaches' ? '<span class="chip">Coaches only</span>' : ''}</div>
      ${r.desc ? `<p>${esc(r.desc)}</p>` : '<p></p>'}
      <div class="row">${u ? `<a class="btn sm pri" href="${esc(u)}" target="_blank" rel="noopener">Open</a>` : '<span class="mute" style="font-size:13px">No link yet</span>'}
      ${isAdmin() ? `<button class="btn sm" data-act="edit-res" data-id="${esc(r.id)}">Edit</button><button class="btn sm danger" data-act="del-res" data-id="${esc(r.id)}" data-confirm="Tap again">Delete</button>` : ''}</div></div></article>`; }).join('')}</div>`
    : `<div class="empty"><h3>${cat === 'All' ? 'No resources yet' : 'Nothing in ' + esc(cat) + ' yet'}</h3><p>${isAdmin() ? 'Add a link to a throwing program, a Google Slides or PowerPoint deck, a PDF or a video. Make sure the file is shared so coaches and players can open it.' : 'Your club admin adds programs and presentations here.'}</p>${isAdmin() ? '<button class="btn pri" data-act="new-res">Add resource</button>' : ''}</div>`}`;
}
function resForm(r) {
  ensureModal('rform', 'narrow');
  document.querySelector('#m-rform').innerHTML = `<div class="bh"><h2>${r.id ? 'Edit resource' : 'Add resource'}</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">${ICON.x}</button></div>
  <form class="bb" data-on="rsave" style="display:grid;gap:12px"><input type="hidden" name="id" value="${esc(r.id || '')}">
    <label class="f"><span>Title</span><input name="title" id="rf-title" required value="${esc(r.title || '')}" placeholder="Return to Throw program"></label>
    <div class="grid2"><label class="f"><span>Category</span><select name="cat" id="rf-cat">${RES_CATS.map(([c]) => `<option ${c === (r.cat || S.ui.resCat) ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
</div>
    <label class="f"><span>Link (https): Google Slides, Drive, PDF, YouTube…</span><input name="url" id="rf-url" type="url" value="${esc(r.url || '')}" placeholder="https://"></label>
    <label class="f"><span>Short description</span><textarea name="desc" id="rf-desc" rows="3">${esc(r.desc || '')}</textarea></label>
    <div class="row"><span class="sp"></span><button type="button" class="btn" data-act="close">Cancel</button><button class="btn pri">Save resource</button></div></form>`;
}

// ---------- HELP ----------
const HELP = [
  ['start','Getting started', `<p>The Legacy Club App is for Legacy coaches. Sign in with the email and starter password your club admin gave you, then choose your own password. On that phone or computer you stay signed in until you sign out.</p>
   <div class="roles"><div><b>Coach</b>Sees and plans only for their own team: practice plans, roster, schedule and the shared drill library.</div><div><b>Admin</b>Sees every team, can plan for or change any team's practices (the Legacy Way staples), adds and removes coaches, and manages templates and resources.</div></div>
   <p>Use the tabs to move around: <b>Practice Plan</b>, <b>Schedule</b>, <b>Drills</b>, <b>Resources</b> and <b>Help</b>. On a phone they sit along the bottom. The gear button holds your team, roster, past seasons and account.</p>`],
  ['phone','Put the app on your phone', `<ul><li><b>iPhone:</b> open the app in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>. When you sign in, tap <b>Save Password</b> so your iPhone fills it in next time.</li><li><b>Android:</b> open the browser menu and tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ul>`],
  ['access','Adding and removing coaches (admins)', `<ol><li>Open the gear button, then <b>Coaches</b>.</li><li>Enter the coach's name and email, pick their team and role, and tap <b>Add coach</b>.</li><li>New coaches sign in with the starter password <b>Legacybaseball</b> and must choose their own the first time.</li><li><b>Reset password</b> puts a coach back on the starter password. <b>Remove</b> ends their access right away.</li><li>Make someone an <b>Admin</b> with the role menu next to their name.</li></ol>`],
  ['plan','Making a practice plan', `<ol><li>Go to <b>Practice Plan</b>, pick the team in the top bar and choose the day.</li><li>Tap <b>New plan</b>. Use <b>Start from</b> to load a past plan or a template, or build from blank.</li><li>Type a <b>title</b> on each column: Individual, Team, Cage 1, anything you want. <b>Add column</b> adds one and the <b>X</b> deletes one.</li><li>Fill in the rows. Type times like <b>530</b> or <b>5:30</b>, or words like <b>After throwing</b>. Press Enter to jump to the next box, and it adds a row when you reach the end.</li><li>Tap <b>\u22ef</b> on a row for minutes, notes, the drill library, and to move or remove it. Drills from the library become video links.</li><li>Tap <b>\u22ef</b> on a column to move it, rename its headings (Innings or Pitches instead of Time), set its type of work, or pick who does it.</li><li><b>Auto-fill times</b> sets each time from the row above plus its minutes. <b>+ Label</b> adds a heading inside a column, like Group 1.</li><li>The <b>Warm Up</b>, quote, injured and limited players, practice jobs and routines are optional.</li><li><b>Shift times</b> moves every time in the plan: pick + for later or \u2212 for earlier, type the minutes and tap <b>Shift</b>. <b>Copy this column</b>, under a column's <b>\u22ef</b>, makes a second one to change.</li><li>Delete something by mistake? Tap <b>Undo</b> at the bottom.</li><li>Tap <b>Save plan</b>. If another coach changed the plan while you had it open, or the team already has a plan that day, the app asks before replacing anything.</li></ol><p>If the app closes before you save, your plan is kept on that phone or computer for two weeks. Tap <b>Continue</b> on the Practice Plan page.</p>`],
  ['individual','Programming for one player or a few', `<ul><li><b>One column for some players:</b> in a team plan, tap <b>\u22ef</b> on a column and check the players who do it.</li><li><b>A separate plan:</b> under <b>Who is this plan for?</b> choose <b>Selected players only</b>. Use it for arm care, a return-to-throw day or extra work.</li></ul>`],
  ['pdf','Saving or printing a plan', `<p>Tap <b>Save as PDF</b> under any plan. On a computer, choose <b>Save as PDF</b> as the printer. On an iPhone, the print screen's <b>Share</b> button saves or sends the PDF. <b>Copy as text</b> pastes the plan into a text or email.</p>`],
  ['templates','Templates and past plans', `<p><b>Templates</b> hold a practice you run often. Save any plan as a template and every Legacy coach can use it. <b>All plans</b> lists every saved plan for your team, upcoming and past.</p>`],
  ['roster','Rosters', `<p>Open the gear button, then your team. Add players one at a time with positions, grad year and bats/throws, or paste a list with one player per line. Edit or remove players anytime.</p>`],
  ['seasons','Seasons and past seasons', `<p>Every team has an age group and a season, like 14U · 2027-28. Starting September 1, the app asks coaches to set up the new season: confirm the team name, age group and season, and bring the roster over if you want. The old season, with its plans, schedule and roster, moves to <b>Past seasons</b> under the gear button, where you can still look at it. You can also tap <b>Start next season</b> on your team anytime.</p>`],
  ['schedule','Schedule', `<p>The schedule runs month by month from January ${Y0} through December ${Y1}. Use the arrows, pick a month and year, or type a month like <i>June 2031</i> into <b>Find a month</b>. Tap a day to see everything on it, add an event or start a plan. Saved practice plans show on their day automatically.</p>`],
  ['drills','Drills and the fault finder', `<p>The <b>Library</b> holds every drill from the club's pitching and position-player drill sheets, with videos, cues and the faults each one fixes. The <b>Fault finder</b> starts from what you see: pick the fault, then read across from isolate, to build, to compete. Coaches can add club drills of their own.</p><p><b>Age groups:</b> teams set to 8U-13U see the youth library only: youth drills, practice games and the youth fault finder, with Pitch Smart pitch counts under Pitching. Teams set to 14U-18U see everything. Youth-only drills and games carry a yellow <b>Youth</b> label, and the <b>Show youth-only</b> box hides or shows them. Use the age and <b>Drills / Games</b> buttons to filter. The team picker at the top decides which library you see.</p>`],
  ['resources','Resources', `<p>Throwing programs, presentations, handouts and videos live here as links. Admins add them.</p>`],
  ['faq','Questions', `<ul><li><b>Can I see other teams?</b> Coaches see only their own team. Admins see every team.</li><li><b>I forgot my password.</b> Ask a club admin to reset it, then sign in with Legacybaseball and choose a new one.</li><li><b>Where are injured and limited notes?</b> At the bottom of a plan, for that team's coaches and admins only.</li></ul>`]
];
function vHelp() {
  const q = norm(S.ui.helpQ);
  const secs = HELP.filter(([, t, b]) => !q || norm(t + ' ' + b.replace(/<[^>]+>/g, ' ')).includes(q));
  return `<div class="vh"><div><h1>Help</h1><p>How to find your way around and get the most out of the app.</p></div></div>
    <div class="help"><nav aria-label="Help topics"><label class="sr" for="hq">Search help</label><input id="hq" data-on="hq" placeholder="Search help" value="${esc(S.ui.helpQ)}" style="margin-bottom:8px">${secs.map(([k, t]) => `<a href="#help" data-act="hjump" data-k="${k}">${t}</a>`).join('')}</nav>
    <div>${secs.map(([k, t, b]) => `<section class="card" id="h-${k}"><h2>${t}</h2>${b}</section>`).join('') || '<div class="empty"><p>No help topics match.</p></div>'}</div></div>`;
}

// ---------- CLUB PANEL (teams, rosters, seasons, coaches, account) ----------
function openClub(view, teamId) { S.club = {open: true, view: view || 'teams', teamId: teamId || null, editP: null, pw: false}; ensureModal('club'); renderClub(); if (view === 'coaches') loadMembers().then(renderClub); }
function renderClub() {
  const box = document.querySelector('#m-club'); if (!box) { S.club.open = false; return; }
  const c = S.club;
  const views = [['teams', 'Teams & rosters'], ['archive', 'Past seasons'], ...(isAdmin() ? [['coaches', 'Coaches']] : []), ['account', 'My account'], ...(isAdmin() ? [['settings', 'Club settings']] : [])];
  const tabs = `<div class="sub">${views.map(([k, l]) => `<button class="${c.view === k || (k === 'teams' && c.view === 'team') ? 'on' : ''}" data-act="club-view" data-k="${k}">${l}</button>`).join('')}</div>`;
  const body = ({teams: clubTeams, team: clubTeam, archive: clubArchive, coaches: clubCoaches, account: clubAccount, settings: clubSettings}[c.view] || clubTeams)();
  const title = (views.find(v => v[0] === c.view) || ['', 'Teams & rosters'])[1];
  const top = box.closest('.ov').scrollTop;
  box.innerHTML = `<div class="bh"><h2>${esc(title)}</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">${ICON.x}</button></div><div class="bb">${tabs}${body}</div>`;
  box.closest('.ov').scrollTop = top;
}
function clubTeams() {
  const ts = myTeams(true).filter(t => !t.archived);
  return `<div class="row" style="margin-bottom:12px"><span class="mute">${isAdmin() ? 'Every Legacy team this season.' : 'Your team.'}</span><span class="sp"></span><button class="btn pri sm" data-act="club-newteam">New team</button></div>
    <div class="tlist">${ts.map(t => `<div class="card titem"><div style="flex:1"><h3>${esc(t.name)}</h3><div class="mute" style="font-size:13px">${esc([t.age, t.season].filter(Boolean).join(' · ') || 'No age group or season yet')} · ${roster(t.id).length} players · Coaches: ${esc((t.coachIds || []).map(nameOf).join(', ') || 'none yet')}</div></div><button class="btn sm" data-act="club-team" data-id="${esc(t.id)}">Open</button></div>`).join('') || '<div class="empty"><p>No teams yet.</p></div>'}</div>`;
}
function coachPicker(sel) {
  const ms = S.members.filter(m => m.active);
  return `<div class="f"><span style="font-size:13px;font-weight:600;color:var(--mute)">Coaches</span><details class="msel"><summary><span class="msv">${esc(sel.length ? sel.map(nameOf).join(', ') : 'Select coaches')}</span>${ICON.down}</summary>
    <div class="msl" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr));max-height:280px;overflow:auto">${ms.map(m => `<label><input type="checkbox" name="coach" data-on="coachpick" value="${esc(m.user_id)}" ${sel.includes(m.user_id) ? 'checked' : ''}>${esc(m.full_name || m.email)}</label>`).join('') || '<span class="mute" style="padding:6px">Add coaches on the Coaches tab first.</span>'}</div></details></div>`;
}
function clubTeam() {
  const c = S.club, t = teamById(c.teamId) || {id: null, name: '', age: '', season: seasonOf(), coachIds: []};
  const editable = !t.archived && (!t.id || isAdmin() || (t.coachIds || []).includes(S.me));
  const ros = t.id ? roster(t.id) : [], dis = editable ? '' : 'disabled';
  return `<button class="btn sm ghost" data-act="club-view" data-k="${t.archived ? 'archive' : 'teams'}">${ICON.left} ${t.archived ? 'Past seasons' : 'All teams'}</button>
    ${t.archived ? `<p class="chip" style="margin:10px 0 0">Archived season · read-only</p>` : ''}
    <form data-on="teamsave" style="display:grid;gap:12px;margin-top:10px"><input type="hidden" name="id" value="${esc(t.id || '')}">
      <div class="grid2"><label class="f"><span>Team name</span><input name="name" id="tf-name" required value="${esc(t.name || '')}" placeholder="Legacy Gold" ${dis}></label>
      <label class="f"><span>Age group</span><select name="age" id="tf-age" ${dis}>${opt('', t.age, 'Select')}${AGE_GROUPS.map(a => opt(a, t.age)).join('')}</select></label>
      <label class="f"><span>Season</span><select name="season" id="tf-season" ${dis}>${SEASONS.map(s => opt(s, t.season)).join('')}</select></label></div>
      ${isAdmin() && editable ? coachPicker(t.coachIds || (t.id ? [] : [])) : `<p class="mute" style="margin:0">Coaches: ${esc((t.coachIds || []).map(nameOf).join(', ') || (t.id ? 'none yet' : 'you'))}</p>`}
      ${editable ? `<div class="row"><button class="btn pri sm">${t.id ? 'Save team' : 'Create team'}</button>
        ${t.id ? `<button type="button" class="btn sm" data-act="season-open" data-id="${esc(t.id)}">Start next season</button>` : ''}
        ${t.id && isAdmin() ? `<span class="sp"></span><button type="button" class="btn sm danger" data-act="club-delteam" data-id="${esc(t.id)}" data-confirm="Tap again: deletes the team and its roster">Delete team</button>` : ''}</div>` : ''}
      ${t.archived && isAdmin() ? `<div class="row"><button type="button" class="btn sm" data-act="arch-restore" data-id="${esc(t.id)}">Restore this season</button></div>` : ''}
    </form>
    ${t.id ? `<h3 class="sect">Roster · ${ros.length}</h3>
      ${ros.length ? `<div class="scroll"><table class="roster stack"><thead><tr><th>#</th><th>Name</th><th>Positions</th><th>Grad</th><th>B/T</th><th></th></tr></thead><tbody>
        ${ros.map(p => `<tr><td>${esc(p.number || '')}</td><td><b>${esc(pName(p))}</b></td><td>${esc(p.positions || '')}</td><td>${esc(p.grad || '')}</td><td>${esc(p.bt || '')}</td>
          <td>${editable ? `<div class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn sm" data-act="club-editp" data-id="${esc(p.id)}">Edit</button><button class="btn sm danger" data-act="club-rmp" data-id="${esc(p.id)}" data-confirm="Tap again">Remove</button></div>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mute">No players yet.</p>'}
      ${editable ? playerForm(c.editP ? pById(c.editP) : null) + `<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:600">Paste a list of players</summary>
        <form data-on="bulkadd" style="display:grid;gap:8px;margin-top:8px"><label class="f"><span>One player per line: First Last, number, positions</span><textarea name="list" id="bulk" rows="5" placeholder="Jake Miller, 4, SS RHP&#10;Owen Brooks, 7, C"></textarea></label><div><button class="btn sm pri">Add players</button></div></form></details>` : ''}` : ''}`;
}
function clubArchive() {
  const ts = myTeams(true).filter(t => t.archived);
  return `<p class="mute" style="margin-top:0">When a team starts a new season, the old season moves here with its roster, plans and schedule. Past seasons are read-only.</p>
    <div class="tlist">${ts.map(t => `<div class="card titem"><div style="flex:1"><h3>${esc(t.name)}</h3><div class="mute" style="font-size:13px">${esc([t.age, t.season].filter(Boolean).join(' · '))} · ${roster(t.id).length} players · ${S.plans.filter(p => p.teamId === t.id).length} plans</div></div>
      <button class="btn sm" data-act="arch-view" data-id="${esc(t.id)}">View plans</button><button class="btn sm" data-act="club-team" data-id="${esc(t.id)}">Roster</button></div>`).join('') || '<div class="empty"><p>No past seasons yet.</p></div>'}</div>`;
}
function clubCoaches() {
  const active = myTeams(true).filter(t => !t.archived);
  const teamsOf = id => S.teams.filter(t => !t.archived && (t.coachIds || []).includes(id)).map(t => t.name).join(', ');
  return `<form data-on="addcoach" class="card" style="padding:14px;display:grid;gap:10px;margin-bottom:16px"><b>Add a coach</b>
      <div class="grid2"><label class="f"><span>Name</span><input name="name" id="ac-name" required placeholder="First Last" autocomplete="off"></label>
      <label class="f"><span>Email</span><input name="email" id="ac-email" type="email" required autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label class="f"><span>Team (optional)</span><select name="team" id="ac-team"><option value="">No team yet</option>${active.map(t => `<option value="${esc(t.id)}">${esc(teamLabel(t))}</option>`).join('')}</select></label>
      <label class="f"><span>Role</span><select name="role" id="ac-role"><option value="coach">Coach: their team only</option><option value="admin">Admin: every team</option></select></label></div>
      <p class="mute" style="margin:0;font-size:13px">New coaches sign in with the starter password <b>Legacybaseball</b> and choose their own the first time. Someone who already has a Velo House login keeps their current password.</p>
      <div><button class="btn pri sm" id="ac-go">Add coach</button></div></form>
    <div class="scroll"><table class="roster stack"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Teams</th><th>Login</th><th></th></tr></thead><tbody>
    ${S.members.map(m => `<tr><td><b>${esc(m.full_name || '—')}</b></td><td>${esc(m.email)}</td>
      <td>${m.user_id === S.me ? 'Admin (you)' : `<select data-on="mrole" data-id="${esc(m.user_id)}" aria-label="Role for ${esc(m.full_name || m.email)}" style="width:auto">${opt('coach', m.role, 'Coach')}${opt('admin', m.role, 'Admin')}</select>`}</td>
      <td>${esc(teamsOf(m.user_id) || '—')}</td><td>${m.club_only ? (m.must_change_pw ? 'Starter password' : 'Club only') : 'Shared with Velo House'}</td>
      <td>${m.user_id === S.me ? '' : `<div class="row" style="gap:4px;flex-wrap:nowrap">${m.club_only ? `<button class="btn sm" data-act="m-reset" data-id="${esc(m.user_id)}" data-confirm="Tap again: back to Legacybaseball">Reset password</button>` : ''}<button class="btn sm danger" data-act="m-remove" data-id="${esc(m.user_id)}" data-confirm="Tap again: removes their access">Remove</button></div>`}</td></tr>`).join('')}</tbody></table></div>`;
}
function clubAccount() {
  const m = S.member || S.members.find(x => x.user_id === S.me) || {};
  return `<p style="margin-top:0"><b>${esc(m.full_name || nameOf(S.me))}</b><br><span class="mute">${esc(m.email || S.email)} · ${isAdmin() ? 'Admin' : 'Coach'}</span></p>
    ${S.club.pw ? `<form data-on="changepw2" class="card" style="padding:14px;display:grid;gap:10px;max-width:420px">
        <input type="email" name="username" autocomplete="username" value="${esc(m.email || S.email)}" hidden readonly>
        <label class="f"><span>New password (8+ characters)</span><input type="password" name="pw1" id="ap-1" autocomplete="new-password" minlength="8" required></label>
        <label class="f"><span>Type it again</span><input type="password" name="pw2" id="ap-2" autocomplete="new-password" minlength="8" required></label>
        ${m.club_only === false ? '<p class="mute" style="margin:0;font-size:13px">This login is shared with Velo House, so the new password works there too.</p>' : ''}
        <div class="row"><button class="btn pri sm">Save password</button><button type="button" class="btn sm" data-act="acct-pw" data-k="0">Cancel</button></div></form>`
      : `<div class="row"><button class="btn sm" data-act="acct-pw" data-k="1">Change password</button><button class="btn sm" data-act="signout">Sign out</button></div>`}
    <h3 class="sect">Put the app on your phone</h3><p class="mute" style="margin-top:0">iPhone: open this page in Safari, tap Share, then <b>Add to Home Screen</b>. Android: tap the browser menu, then <b>Install app</b> or <b>Add to Home screen</b>. You stay signed in on that device until you sign out.</p>`;
}
function clubSettings() {
  return `<form data-on="setsave" style="display:grid;gap:12px;max-width:420px"><label class="f"><span>Club name in the top bar</span><input name="clubName" id="st-name" value="${esc(S.settings.clubName || 'Legacy')}"></label><div><button class="btn pri sm">Save</button></div></form>`;
}
async function addCoach(f) {
  const v = Object.fromEntries(new FormData(f).entries()), email = v.email.trim().toLowerCase(), name = v.name.trim();
  const btn = document.getElementById('ac-go'); if (btn) { btn.disabled = true; btn.textContent = 'Adding…'; }
  try {
    let id;
    if (S.mode === 'demo') { id = 'demo-' + uid(); S.members.push({user_id: id, full_name: name, email, role: 'coach', active: true, club_only: true, must_change_pw: true}); S.names[id] = name; }
    else {
      const found = await S.sb.rpc('lc_find_user', {p_email: email}); if (found.error) throw found.error;
      if (found.data) {
        id = found.data;
        if (S.members.some(m => m.user_id === id)) throw new Error(`${email} is already in the club app.`);
        const r = await S.sb.rpc('lc_add_existing', {p_uid: id, p_name: name}); if (r.error) throw r.error;
      } else {
        const tmp = window.supabase.createClient(LC_CONFIG.supabaseUrl, LC_CONFIG.supabaseKey, {auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'lc-new-login'}});
        const su = await tmp.auth.signUp({email, password: 'Legacybaseball', options: {data: {full_name: name}}});
        if (su.error) throw su.error;
        id = su.data?.user?.id; if (!id) throw new Error('Supabase did not create the login.');
        const r = await S.sb.rpc('lc_claim_new_user', {p_uid: id, p_name: name}); if (r.error) throw r.error;
      }
      if (v.role === 'admin') { const r = await S.sb.from('lc_members').update({role: 'admin'}).eq('user_id', id); if (r.error) throw r.error; }
      await loadMembers();
    }
    const t = teamById(v.team);
    if (t && !(t.coachIds || []).includes(id)) await put('teams', t.id, {...t, coachIds: [...(t.coachIds || []), id]});
    toast(`${name} added.${S.members.find(m => m.user_id === id)?.club_only ? ' Starter password: Legacybaseball' : ' They use their current password.'}`);
    f.reset();
  } catch (e) { toast('Coach not added: ' + (e?.message || 'something went wrong')); }
  renderClub();
}
async function memberAction(fn, id, ok) {
  if (S.mode === 'demo') { if (fn === 'lc_remove_member') S.members = S.members.filter(m => m.user_id !== id); toast(ok); renderClub(); return; }
  const r = await S.sb.rpc(fn, {p_uid: id});
  if (r.error) { toast('That didn\u2019t work: ' + r.error.message); return; }
  toast(ok); await loadMembers();
  if (fn === 'lc_remove_member') S.teams.forEach(t => { t.coachIds = (t.coachIds || []).filter(x => x !== id); });
  renderClub(); scheduleRender();
}

// ---------- seasons ----------
function seasonCheck() {
  const cur = seasonOf(), curY = +cur.slice(0, 4);
  const due = myTeams().filter(t => !t.archived && canPlan(t.id) && t.season && +t.season.slice(0, 4) < curY && !snoozed(t.id));
  if (due.length && !document.querySelector('#modals .ov')) openSeason(due[0].id, false);
}
function snoozed(id) { try { return +(localStorage.getItem('lc-season-snooze-' + id) || 0) > Date.now(); } catch { return false; } }
function openSeason(id, manual) {
  const t = teamById(id); if (!t) return;
  const next = SEASONS.find(s => s > (t.season || '')) || seasonOf();
  const ns = manual ? next : (seasonOf() > (t.season || '') ? seasonOf() : next);
  ensureModal('season', 'narrow');
  document.querySelector('#m-season').innerHTML = `<div class="bh"><h2>${manual ? 'Start next season' : 'New season'}</h2><span class="sp"></span><button class="btn icon ghost" data-act="close" aria-label="Close">${ICON.x}</button></div>
  <form class="bb" data-on="newseason" style="display:grid;gap:12px"><input type="hidden" name="id" value="${esc(t.id)}">
    <p style="margin:0">${manual ? '' : `It's a new season. `}Set up <b>${esc(t.name)}</b> for ${esc(ns)}. The ${esc(t.season || 'current')} season, with its plans, schedule and roster, moves to <b>Past seasons</b>.</p>
    <div class="grid2"><label class="f"><span>Team name</span><input name="name" id="ns-name" required value="${esc(t.name)}"></label>
    <label class="f"><span>Age group</span><select name="age" id="ns-age">${AGE_GROUPS.map(a => opt(a, t.age)).join('')}</select></label>
    <label class="f"><span>Season</span><select name="season" id="ns-season">${SEASONS.map(s => opt(s, ns)).join('')}</select></label></div>
    <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" name="copy" id="ns-copy" checked style="width:18px;height:18px;flex:none">Bring this season's roster over (you can edit it after)</label>
    <div class="row"><button class="btn pri">Start ${esc(ns)}</button>${manual ? '<button type="button" class="btn" data-act="close">Cancel</button>' : `<button type="button" class="btn" data-act="season-snooze" data-id="${esc(t.id)}">Remind me in a week</button>`}</div></form>`;
}
async function newSeason(f) {
  const v = Object.fromEntries(new FormData(f).entries()), old = teamById(v.id); if (!old) return;
  const nid = uid();
  if (!await put('teams', nid, {name: v.name.trim(), age: v.age, season: v.season, archived: false, coachIds: old.coachIds || []})) return;
  if (v.copy) for (const p of roster(old.id)) { const np = {...p, teamId: nid}; delete np.id; await put('players', uid(), np); }
  await put('teams', old.id, {...old, archived: true});
  S.ui.teamId = nid; closeTop(); if (S.club.open) { S.club.view = 'team'; S.club.teamId = nid; renderClub(); }
  toast(`${v.name} is set for ${v.season}. The old season is under Past seasons.`); scheduleRender();
}

const POSITIONS = ['RHP','LHP','C','1B','2B','3B','SS','LF','CF','RF','DH','UTIL'];
const BATS = [['R','Right'],['L','Left'],['S','Switch']], THROWS = [['R','Right'],['L','Left']];
const posList = s => { const up = String(s || '').toUpperCase().split(/[\s,/]+/).filter(Boolean); return POSITIONS.filter(x => up.includes(x) || (x === 'RHP' && up.includes('P') && !up.includes('LHP'))); };
const btPart = (p, i) => (p.bats !== undefined || p.throws !== undefined) ? (i ? p.throws : p.bats) || '' : (String(p.bt || '').toUpperCase().split('/')[i] || '').trim().slice(0, 1);
function gradYears(cur) { const y = new Date().getFullYear(), out = []; for (let i = y; i <= y + 14; i++) out.push(i); if (cur && !out.includes(+cur)) out.unshift(+cur); return out; }
const posSummary = sel => sel.length ? sel.join(', ') : 'Select positions';
function posPicker(sel) {
  return `<details class="msel"><summary aria-labelledby="pf-pos-l"><span class="msv">${esc(posSummary(sel))}</span>${ICON.down}</summary><div class="msl">${POSITIONS.map(x => `<label><input type="checkbox" name="pos" value="${x}" ${sel.includes(x) ? 'checked' : ''}>${x}</label>`).join('')}</div></details>`;
}
function playerForm(p) {
  p = p || {};
  return `<form data-on="psave" class="card" style="padding:12px;margin-top:12px;display:grid;gap:10px"><b>${p.id ? 'Edit ' + esc(pName(p)) : 'Add a player'}</b><input type="hidden" name="id" value="${esc(p.id || '')}">
    <div class="grid2"><label class="f"><span>First name</span><input name="first" id="pf-first" required value="${esc(p.first || '')}"></label><label class="f"><span>Last name</span><input name="last" id="pf-last" value="${esc(p.last || '')}"></label>
    <label class="f"><span>Number</span><input name="number" id="pf-num" value="${esc(p.number || '')}" inputmode="numeric"></label>
    <div class="f"><span id="pf-pos-l" style="font-size:13px;font-weight:600;color:var(--mute)">Positions</span>${posPicker(posList(p.positions))}</div>
    <label class="f"><span>Grad year</span><select name="grad" id="pf-grad"><option value="">Select</option>${gradYears(p.grad).map(y => `<option ${String(y) === String(p.grad) ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
    <div class="grid2" style="grid-template-columns:1fr 1fr;gap:10px"><label class="f"><span>Bats</span><select name="bats" id="pf-bats"><option value="">Select</option>${BATS.map(([k, l]) => `<option value="${k}" ${k === btPart(p, 0) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="f"><span>Throws</span><select name="throws" id="pf-throws"><option value="">Select</option>${THROWS.map(([k, l]) => `<option value="${k}" ${k === btPart(p, 1) ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div></div>
    <div class="row"><button class="btn pri sm">${p.id ? 'Save player' : 'Add player'}</button>${p.id ? '<button type="button" class="btn sm" data-act="club-canceledit">Cancel</button>' : ''}</div></form>`;
}
// ---------- modals ----------
function ensureModal(name, size) {
  if (document.getElementById('m-' + name)) return;
  const w = document.createElement('div'); w.className = 'ov'; w.dataset.name = name;
  w.innerHTML = `<div class="box ${size === 'narrow' ? 'narrow' : ''}" role="dialog" aria-modal="true" id="m-${name}"></div>`;
  $('#modals').appendChild(w); document.body.style.overflow = 'hidden';
}
function closeTop() {
  const all = ov(); const top = all[all.length - 1]; if (!top) return;
  if (top.dataset.name === 'editor') S.draft = null;
  if (top.dataset.name === 'club') S.club.open = false;
  top.remove(); if (!ov().length) document.body.style.overflow = '';
}

// ---------- copy plan as text ----------
function planText(p) {
  const t = teamById(p.teamId), lines = [`LEGACY BASEBALL · ${t?.name || ''}${p.title ? ' · ' + p.title : ''}`, fmtLong(p.date), ''];
  for (const g of p.groups || []) { lines.push(`${(g.name || '').toUpperCase()}${workLine(g.work) ? ' · ' + workLine(g.work) : ''}`); for (const r of g.rows || []) lines.push(r.lbl ? `  ${r.drill}` : `  ${cellT(g, r.time).padEnd(9)} ${r.drill}${r.dur ? ` (${r.dur} min)` : ''}${r.notes ? ' · ' + r.notes : ''}`); lines.push(''); }
  for (const b of normBlocks(p.blocks)) { const its = b.items.filter(i => i.drill || i.reps); if (!its.length) continue; lines.push(`${(b.title || BOX[b.type].title || '').toUpperCase()}`, ...its.map(i => `  ${i.reps ? i.reps + ' ' : ''}${i.drill}`), ''); }
  const jobs = (p.jobs || []).filter(j => j.j); if (jobs.length) lines.push('PRACTICE JOBS', ...jobs.map(j => `  ${j.j}${j.w ? ': ' + j.w : ''}`), '');
  if (p.quote) lines.push('Quote of the week: ' + p.quote);
  return lines.join('\n');
}

// ---------- navigation ----------
function go(tab) { if (location.hash !== '#' + tab) location.hash = tab; else { S.ui.tab = tab; render(); } }
function fromHash() { const h = location.hash.slice(1); S.ui.tab = TABS.find(t => t[0] === h) ? h : 'plan'; render(); window.scrollTo(0, 0); }
addEventListener('hashchange', fromHash);

// ---------- events ----------
const ACT = {
  close: () => tryClose(),
  'demo-role': a => { S.demoRole = a.dataset.r; S.ui.viewAs = null; computeRole(); render(); },
  'exit-viewas': () => { S.ui.viewAs = null; render(); },
  plansub: a => { S.ui.planSub = a.dataset.k; if (S.ui.tab !== 'plan') go('plan'); else render(); },
  day: a => { const n = +a.dataset.n; S.ui.date = n === 0 ? today() : addDays(S.ui.date, n); render(); },
  'new-plan': () => { const t = curTeam(); if (!t) return; openEditor(newDraft(BUILTIN[3], t.id, S.ui.date)); },
  'plan-on': a => { const t = S.ui.schedTeam !== 'all' && canPlan(S.ui.schedTeam) ? teamById(S.ui.schedTeam) : myTeams().find(x => canPlan(x.id)); if (!t) return; S.ui.date = a.dataset.d; S.ui.teamId = t.id; openEditor(newDraft(BUILTIN[3], t.id, a.dataset.d)); },
  'edit-plan': a => { const p = S.plans.find(x => x.id === a.dataset.id); if (!p) return; openEditor(planDraft(p)); freshen(S.draft); },
  'dup-plan': a => { const p = S.plans.find(x => x.id === a.dataset.id); if (!p) return; const d = newDraft(p, p.teamId, S.ui.date === p.date ? addDays(p.date, 7) : S.ui.date); d.quote = p.quote || d.quote; openEditor(d); toast('Copy ready. Pick the new date, then save.'); },
  'del-plan': async a => { if (await del('plans', a.dataset.id)) { if (staffNote(a.dataset.id).id) await del('staffnotes', a.dataset.id); toast('Plan deleted.'); } },
  'copy-plan': async a => { const p = S.plans.find(x => x.id === a.dataset.id); if (!p) return; try { await navigator.clipboard.writeText(planText(p)); toast('Plan copied. Paste it into a text, email or doc.'); } catch { toast('Copying is blocked here. Select the plan and copy it instead.'); } },
  'tpl-from-plan': a => { const p = S.plans.find(x => x.id === a.dataset.id); if (!p) return; const d = newDraft(p, p.teamId, p.date); d.mode = 'template'; d.tplName = p.title || ''; d.tplDesc = ''; d.quote = ''; openEditor(d); },
  'open-plan': a => { S.ui.date = a.dataset.date; if (a.dataset.team) S.ui.teamId = a.dataset.team; S.ui.planSub = 'today'; go('plan'); },
  'use-tpl': a => { const tp = [...S.templates, ...BUILTIN].find(x => x.id === a.dataset.id); const t = curTeam(); if (!tp || !t) return; openEditor(newDraft(tp, t.id, S.ui.date)); },
  'edit-tpl': a => { const tp = S.templates.find(x => x.id === a.dataset.id); if (!tp) return; const d = newDraft(tp, S.ui.teamId, S.ui.date); d.mode = 'template'; d.id = tp.id; d.tplName = tp.name; d.tplDesc = tp.desc || ''; d.quote = tp.quote || ''; openEditor(d); },
  'del-tpl': async a => { if (await del('templates', a.dataset.id)) toast('Template deleted.'); },
  // editor
  'ed-addg': () => { const g = S.draft.groups; g.push(newCol()); drawEditor(); document.querySelector(`#m-editor [data-ed="g"][data-k="name"][data-g="${g.length - 1}"]`)?.focus(); },
  'ed-askyes': () => { const f = askYes; askYes = null; if (f) f(); },
  'ed-askno': () => { askYes = null; drawEditor(); },
  'ed-opt': a => { const g = S.draft.groups[+a.dataset.g]; S.draft.showOpt[g.id] = !S.draft.showOpt[g.id]; drawEditor(); },
  'ed-more': a => { const r = S.draft.groups[+a.dataset.g].rows[+a.dataset.r]; r.x = !r.x; drawEditor(); if (r.x) focusCell(+a.dataset.g, +a.dataset.r, 'dur'); },
  'ed-addjob': () => { S.draft.jobs.push({j: '', w: ''}); drawEditor(); [...document.querySelectorAll('#m-editor [data-ed="job"][data-k="j"]')].pop()?.focus(); },
  'ed-deljob': a => cutItem(S.draft.jobs, +a.dataset.i, 'Job deleted.'),
  'ed-delg': a => { const g = S.draft.groups[+a.dataset.g]; cutItem(S.draft.groups, +a.dataset.g, `Deleted ${(g.name || '').trim() || 'column'}.`); },
  'ed-copyg': a => { const gs = S.draft.groups, i = +a.dataset.g, c = clone(gs[i]); c.id = uid(); c.name = c.name ? c.name + ' copy' : ''; c.rows.forEach(r => { r.id = uid(); r.x = false; }); S.draft.showOpt[gs[i].id] = false; gs.splice(i + 1, 0, c); drawEditor(); const el = document.querySelector(`#m-editor [data-ed="g"][data-k="name"][data-g="${i + 1}"]`); el?.focus(); el?.select(); },
  undo: () => { const f = undoFn; undoFn = null; $('#toast').style.display = 'none'; if (f) f(); },
  'ed-shift': () => { S.draft.shift = S.draft.shift ? null : {sign: 1, n: ''}; drawEditor(); document.getElementById('ed-shiftn')?.focus(); },
  'ed-sign': a => { S.draft.shift.sign = +a.dataset.n; drawEditor(); document.getElementById('ed-shiftn')?.focus(); },
  'ed-shiftgo': () => shiftGo(),
  'draft-open': a => resumeDraft(a.dataset.id),
  'draft-drop': a => { dropDraft(a.dataset.id); render(); },
  'ed-askalt': () => { const f = askAlt; askYes = askAlt = null; if (f) f(); },
  'ed-mvg': a => { const g = S.draft.groups, i = +a.dataset.g, j = i + +a.dataset.n; if (j < 0 || j >= g.length) return; [g[i], g[j]] = [g[j], g[i]]; drawEditor(); },
  'ed-addr': a => addRow(+a.dataset.g),
  'ed-addl': a => { S.draft.groups[+a.dataset.g].rows.push(R('', '', '', '', true)); drawEditor(); focusCell(+a.dataset.g, S.draft.groups[+a.dataset.g].rows.length - 1, 'drill'); },
  'ed-delr': a => cutItem(S.draft.groups[+a.dataset.g].rows, +a.dataset.r, 'Row deleted.'),
  'ed-mvr': a => { const rows = S.draft.groups[+a.dataset.g].rows, i = +a.dataset.r, j = i + +a.dataset.n; if (j < 0 || j >= rows.length) return; [rows[i], rows[j]] = [rows[j], rows[i]]; drawEditor(); },
  'ed-auto': a => { let prev = null, n = 0; for (const r of S.draft.groups[+a.dataset.g].rows) { if (r.lbl || !(r.drill || r.time || r.dur)) continue; const t = prev && prev.time && prev.dur ? addClk(prev.time, prev.dur) : ''; if (t && r.drill) { r.time = t; n++; } prev = r; } drawEditor(); toast(n ? 'Times filled.' : 'Tap ⋯ on each row to add minutes first.'); },
  'ed-delb': a => { if (+a.dataset.b > 0) cutItem(S.draft.blocks, +a.dataset.b, 'List deleted.'); },
  'ed-addbi': a => { S.draft.blocks[+a.dataset.b].items.push({id: uid(), drill: '', drillId: '', reps: ''}); drawEditor(); },
  'ed-delbi': a => cutItem(S.draft.blocks[+a.dataset.b].items, +a.dataset.i, 'Drill deleted.'),
  'ed-saverout': async a => {
    const b = S.draft.blocks[+a.dataset.b], items = b.items.filter(i => i.drill).map(i => ({drill: i.drill.trim(), reps: (i.reps || '').trim()}));
    if (!items.length) { toast('Add at least one drill first.'); return; }
    const name = (b.title || BOX[b.type].title).trim(), old = S.routines.find(r => r.type === b.type && norm(r.name) === norm(name));
    if (await put('routines', old ? old.id : uid(), {type: b.type, name, items, createdBy: old?.createdBy || S.me})) { toast(old ? `Updated “${name}”. Rename the box to save a new one.` : `Saved “${name}”. Any coach can load it now.`); drawEditor(); }
  },
  'ed-pick': a => openPicker({g: +a.dataset.g, r: +a.dataset.r}),
  'ed-save': () => saveDraft(false),
  'ed-astpl': () => { const d = S.draft; d.tplName = d.tplName || d.title; saveDraft(true); },
  'pk-cat': a => { pick.cat = a.dataset.c; drawPicker(); },
  'pk-use': a => { const d = S.libById[a.dataset.id]; const tg = pick.target; if (d && tg && S.draft) { const r = S.draft.groups[tg.g].rows[tg.r]; r.drill = d.name; r.drillId = d.id; closeTop(); drawEditor(); } },
  drill: a => drillDetail(a.dataset.id),
  // schedule
  mon: a => { let {y, m} = S.ui; m += +a.dataset.n; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } if (y < Y0 || y > Y1) return; S.ui.y = y; S.ui.m = m; S.ui.selDay = null; render(); },
  selday: a => { S.ui.selDay = a.dataset.d === S.ui.selDay ? null : a.dataset.d; render(); if (S.ui.selDay) document.getElementById('daypanel')?.scrollIntoView({block: 'nearest', behavior: 'smooth'}); },
  'new-ev': a => evForm({date: a.dataset.d || S.ui.selDay || `${S.ui.y}-${pad(S.ui.m + 1)}-01`, teamId: S.ui.schedTeam !== 'all' ? S.ui.schedTeam : S.ui.teamId, type: 'practice', location: 'Legacy Center'}),
  'edit-ev': a => { const e = S.events.find(x => x.id === a.dataset.id); if (e) evForm(e); },
  'del-ev': async a => { if (await del('events', a.dataset.id)) toast('Event deleted.'); },
  // drills
  dmode: a => { S.ui.drillMode = a.dataset.k; render(); },
  dcat: a => { S.ui.drillCat = a.dataset.c; S.ui.drillShow = 60; render(); },
  dmore: () => { S.ui.drillShow += 60; render(); },
  dage: a => { S.ui.drillAge = a.dataset.k; S.ui.drillShow = 60; render(); },
  dkind: a => { S.ui.drillKind = a.dataset.k; S.ui.drillShow = 60; render(); },
  fxcat: a => { S.ui.fxCat = a.dataset.c; render(); },
  'new-drill': () => drillForm({cat: CATS.includes(S.ui.drillCat) ? S.ui.drillCat : 'Pitching'}),
  'edit-drill': a => { const d = S.drills.find(x => x.id === a.dataset.id); if (d) { closeTop(); drillForm(d); } },
  'del-drill': async a => { if (await del('drills', a.dataset.id)) { closeTop(); toast('Drill deleted.'); } },
  // resources
  rcat: a => { S.ui.resCat = a.dataset.c; render(); },
  'new-res': () => resForm({}),
  'edit-res': a => { const r = S.resources.find(x => x.id === a.dataset.id); if (r) resForm(r); },
  'del-res': async a => { if (await del('resources', a.dataset.id)) toast('Resource deleted.'); },
  hjump: (a, e) => { e.preventDefault(); document.getElementById('h-' + a.dataset.k)?.scrollIntoView({behavior: 'smooth', block: 'start'}); },
  // club
  club: () => openClub('teams'),
  'club-view': a => { S.club.view = a.dataset.k; S.club.editP = null; renderClub(); },
  'club-newteam': () => { if (!S.club.open) openClub('team', null); else { S.club.view = 'team'; S.club.teamId = null; renderClub(); } },
  'club-team': a => { S.club.view = 'team'; S.club.teamId = a.dataset.id; S.club.editP = null; renderClub(); },
  'club-delteam': async a => { const id = a.dataset.id; if (await del('teams', id)) { for (const p of roster(id)) await del('players', p.id); S.club.view = 'teams'; renderClub(); toast('Team deleted.'); } },
  'club-editp': a => { S.club.editP = a.dataset.id; S.club.target = null; renderClub(); document.getElementById('pf-first')?.focus(); },
  'club-canceledit': () => { S.club.editP = null; renderClub(); },
  'club-rmp': async a => { if (await del('players', a.dataset.id)) { if (S.club.editP === a.dataset.id) S.club.editP = null; renderClub(); toast('Player removed from the roster.'); } },
  signout: async () => { if (S.mode === 'demo') { toast('Preview mode has no sign-in.'); return; } await S.sb.auth.signOut(); location.reload(); },
  reload: () => loadAll(),
  'acct-pw': a => { S.club.pw = a.dataset.k === '1'; renderClub(); if (S.club.pw) document.getElementById('ap-1')?.focus(); },
  'm-reset': a => memberAction('lc_reset_password', a.dataset.id, 'Password reset to Legacybaseball. They\u2019ll choose a new one when they sign in.'),
  'm-remove': a => memberAction('lc_remove_member', a.dataset.id, 'Coach removed. Their access ended right away.'),
  'arch-view': a => { S.ui.teamId = a.dataset.id; S.ui.planSub = 'previous'; closeTop(); go('plan'); },
  'arch-restore': async a => { const t = teamById(a.dataset.id); if (t && await put('teams', t.id, {...t, archived: false})) { toast('Season restored.'); renderClub(); } },
  'exit-archive': () => { S.ui.teamId = null; S.ui.planSub = 'today'; render(); },
  'season-open': a => openSeason(a.dataset.id, true),
  'season-snooze': a => { try { localStorage.setItem('lc-season-snooze-' + a.dataset.id, String(Date.now() + 7 * 864e5)); } catch {} closeTop(); toast('We\u2019ll remind you next week.'); },
  'pdf-plan': a => {
    const art = a.closest('.sheet'); if (!art) return;
    art.classList.add('print-me'); document.body.classList.add('printing');
    const done = () => { art.classList.remove('print-me'); document.body.classList.remove('printing'); removeEventListener('afterprint', done); };
    addEventListener('afterprint', done);
    setTimeout(() => { try { window.print(); } catch { done(); toast('Printing isn\u2019t available here. Use Copy as text.'); } }, 60);
  }
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a || a.disabled) return;
  if (a.dataset.confirm && a.dataset.armed !== '1') {
    e.preventDefault(); a.dataset.armed = '1'; const old = a.innerHTML; a.textContent = a.dataset.confirm;
    setTimeout(() => { if (a.isConnected) { a.dataset.armed = ''; a.innerHTML = old; } }, 3000); return;
  }
  const f = ACT[a.dataset.act]; if (f) f(a, e);
});
document.addEventListener('click', e => { if (e.target.classList?.contains('ov')) tryClose(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ov().length) tryClose(); });

let qT = 0;
const debounce = fn => { clearTimeout(qT); qT = setTimeout(fn, 160); };
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.ed) stashSoon();
  if (el.dataset.ed) { if (el.type !== 'checkbox' && el.type !== 'radio' && el.tagName !== 'SELECT') edInput(el); return; }
  switch (el.dataset.on) {
    case 'prevq': S.ui.prevQ = el.value; debounce(render); break;
    case 'dq': S.ui.drillQ = el.value; S.ui.drillShow = 60; debounce(render); break;
    case 'fxq': S.ui.fxQ = el.value; debounce(render); break;
    case 'hq': S.ui.helpQ = el.value; debounce(render); break;
    case 'pkq': pick.q = el.value; debounce(drawPicker); break;
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.ed) stashSoon();
  if (el.dataset.ed) { if (el.type === 'checkbox' || el.type === 'radio' || el.tagName === 'SELECT' || el.dataset.ed === 'r' || el.dataset.ed === 'g') edChange(el); return; }
  if (el.name === 'pos') { const d = el.closest('details'); d.querySelector('.msv').textContent = posSummary([...d.querySelectorAll('input:checked')].map(i => i.value)); return; }
  switch (el.dataset.on) {
    case 'team': S.ui.teamId = el.value; S.ui.viewAs = null; render(); break;
    case 'coachpick': { const d = el.closest('details'); d.querySelector('.msv').textContent = [...d.querySelectorAll('input:checked')].map(i => nameOf(i.value)).join(', ') || 'Select coaches'; break; }
    case 'mrole': (async () => { if (S.mode !== 'demo') { const r = await S.sb.from('lc_members').update({role: el.value}).eq('user_id', el.dataset.id); if (r.error) { toast('Role not changed: ' + r.error.message); return; } await loadMembers(); } else { const m = S.members.find(x => x.user_id === el.dataset.id); if (m) m.role = el.value; } toast('Role updated.'); renderClub(); })(); break;
    case 'viewas': S.ui.viewAs = el.value || null; render(); window.scrollTo(0, 0); break;
    case 'plandate': if (el.value) { S.ui.date = el.value; render(); } break;
    case 'selm': S.ui.m = +el.value; S.ui.selDay = null; render(); break;
    case 'sely': S.ui.y = +el.value; S.ui.selDay = null; render(); break;
    case 'schedteam': S.ui.schedTeam = el.value; render(); break;
    case 'dstage': S.ui.drillStage = el.value; S.ui.drillShow = 60; render(); break;
    case 'dyouth': S.ui.showYouth = el.checked; S.ui.drillShow = 60; libIndex(); render(); break;
  }
});
document.addEventListener('submit', async e => {
  const f = e.target, kind = f.dataset.on; if (!kind) return;
  e.preventDefault();
  const v = Object.fromEntries(new FormData(f).entries());
  if (kind === 'msearch') {
    const r = parseMonth(f.querySelector('input').value);
    if (!r) { toast('Try a month and year, like June 2031 or 6/2031.'); return; }
    if (r.y < Y0 || r.y > Y1) { toast(`The schedule covers January ${Y0} through December ${Y1}.`); return; }
    S.ui.y = r.y; S.ui.m = r.m; S.ui.selDay = null; render(); return;
  }
  if (kind === 'evsave') return saveEvent(f);
  if (kind === 'dsave') {
    const id = v.id || 'club-' + uid(); const old = S.drills.find(x => x.id === id);
    if (await put('drills', id, {name: v.name.trim(), cat: v.cat, stages: v.stage.trim() ? [v.stage.trim()] : [], url: safeUrl(v.url), faults: v.faults.split('\n').map(s => s.trim()).filter(Boolean), cue: v.cue.trim(), dose: v.dose.trim(), createdBy: old?.createdBy || S.me})) { closeTop(); toast('Drill saved to the club library.'); }
    return;
  }
  if (kind === 'rsave') {
    if (v.url && !safeUrl(v.url)) { toast('Links need to start with https://'); return; }
    const id = v.id || uid();
    if (await put('resources', id, {title: v.title.trim(), cat: v.cat, audience: v.audience, url: safeUrl(v.url), desc: v.desc.trim()})) { closeTop(); toast('Resource saved.'); }
    return;
  }
  if (kind === 'teamsave') {
    const id = v.id || uid(), old = teamById(id);
    let coachIds = old?.coachIds || [];
    if (isAdmin()) coachIds = new FormData(f).getAll('coach');
    else if (!old) coachIds = [S.me];
    if (await put('teams', id, {...(old || {}), name: v.name.trim(), age: v.age || '', season: v.season || seasonOf(), archived: !!old?.archived, coachIds})) { S.club.teamId = id; S.ui.teamId = id; toast(old ? 'Team saved.' : 'Team created. Now add the roster.'); renderClub(); }
    return;
  }
  if (kind === 'psave') {
    const id = v.id || uid(), old = pById(id);
    const pos = new FormData(f).getAll('pos'), bt = v.bats || v.throws ? `${v.bats || '?'}/${v.throws || '?'}` : '';
    if (await put('players', id, {...(old || {}), first: v.first.trim(), last: v.last.trim(), number: v.number.trim(), positions: POSITIONS.filter(x => pos.includes(x)).join(', '), grad: v.grad, bats: v.bats, throws: v.throws, bt, teamId: old?.teamId || S.club.teamId})) {
      S.club.editP = null; toast(old ? 'Player saved.' : 'Player added.'); renderClub(); document.getElementById('pf-first')?.focus();
    }
    return;
  }
  if (kind === 'bulkadd') {
    const lines = (v.list || '').split('\n').map(s => s.trim()).filter(Boolean); let n = 0;
    for (const line of lines.slice(0, 60)) {
      const [nm, num, ...pos] = line.split(',').map(s => s.trim()); const parts = (nm || '').split(/\s+/);
      if (!parts[0]) continue;
      if (await put('players', uid(), {first: parts[0], last: parts.slice(1).join(' '), number: num || '', positions: pos.join(', '), grad: '', bt: '', teamId: S.club.teamId})) n++; else break;
    }
    toast(`Added ${n} player${n === 1 ? '' : 's'}.`); renderClub(); return;
  }
  if (kind === 'login') {
    const btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Signing in\u2026';
    const {data, error} = await S.sb.auth.signInWithPassword({email: v.email.trim(), password: v.password});
    if (error) { showLogin(/invalid/i.test(error.message) ? 'That email and password don\u2019t match. Try again.' : error.message); document.getElementById('li-email').value = v.email; return; }
    return afterSignIn(data.user);
  }
  if (kind === 'changepw') {
    const err = await changePassword(v.pw1, v.pw2); if (err) { showChangePw(err); return; }
    toast('Password saved.'); hideGate(); S.mode = 'loading'; render(); await loadAll(); seasonCheck(); return;
  }
  if (kind === 'changepw2') { const err = await changePassword(v.pw1, v.pw2); if (err) { toast(err); return; } S.club.pw = false; toast('Password changed.'); renderClub(); return; }
  if (kind === 'addcoach') return addCoach(f);
  if (kind === 'newseason') return newSeason(f);
  if (kind === 'setsave') { await put('settings', 'club', {...S.settings, clubName: v.clubName.trim() || 'Legacy'}); toast('Saved.'); renderClub(); }
});

// ---------- boot ----------
async function start() {
  fromHash();
  fetch('library.json').then(r => r.json()).then(j => { S.lib = j; S.libReady = true; libIndex(); scheduleRender(); }).catch(() => { S.libErr = true; scheduleRender(); });
  if (/[?&]demo\b/.test(location.search)) { startDemo(); return; }
  if (!window.supabase || !window.LC_CONFIG) { showGate(`<div class="gbox">${gateHead('Legacy Club App', 'The app couldn\u2019t load. Check your connection, then reload the page.')}</div>`); return; }
  S.sb = window.supabase.createClient(LC_CONFIG.supabaseUrl, LC_CONFIG.supabaseKey, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'lc-club-auth'}});
  const {data} = await S.sb.auth.getSession();
  if (data?.session?.user) afterSignIn(data.session.user); else showLogin();
}
start();
}
