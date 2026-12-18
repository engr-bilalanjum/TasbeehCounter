import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, ChevronDown, CircleHelp, Clock3, Download, History, Home, Moon, Plus, RotateCcw, Settings, Sparkles, Sun, Trash2, Undo2, X } from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import type { AppData, Session, Tasbeeh } from './types';
import { firebaseReady } from './firebase';

const STORE = 'tasbeeh-counter-v1';
const starter: Tasbeeh[] = [
  {id:'starter-subhan',title:'SubhanAllah',arabic:'سُبْحَانَ اللّٰهِ',transliteration:'SubhanAllah',meaning:'Glory be to Allah',category:'Daily',lifetime:0,createdAt:new Date().toISOString()},
  {id:'starter-hamd',title:'Alhamdulillah',arabic:'الْحَمْدُ لِلّٰهِ',transliteration:'Alhamdulillah',meaning:'All praise is for Allah',category:'Daily',lifetime:0,createdAt:new Date().toISOString()},
  {id:'starter-akbar',title:'Allahu Akbar',arabic:'اللّٰهُ أَكْبَرُ',transliteration:'Allahu Akbar',meaning:'Allah is the Greatest',category:'Daily',lifetime:0,createdAt:new Date().toISOString()},
  {id:'starter-istighfar',title:'Astaghfirullah',arabic:'أَسْتَغْفِرُ اللّٰهَ',transliteration:'Astaghfirullah',meaning:'I seek forgiveness from Allah',category:'Daily',lifetime:0,createdAt:new Date().toISOString()},
  {id:'starter-tahlil',title:'La ilaha illallah',arabic:'لَا إِلٰهَ إِلَّا اللّٰهُ',transliteration:'La ilaha illallah',meaning:'There is no deity except Allah',category:'Daily',lifetime:0,createdAt:new Date().toISOString()}
];
const empty: AppData = {tasbeehs:starter,sessions:[],activeSessionId:null};
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2,9)}`;
const fmt = (d:string) => new Date(d).toLocaleString();
function App(){
  const [data,setData] = useState<AppData>(empty);
  const [loaded,setLoaded] = useState(false);
  const [tab,setTab] = useState<'counter'|'library'|'history'|'stats'|'settings'>('counter');
  const [selected,setSelected] = useState('starter-subhan');
  const [modal,setModal] = useState(false);
  const [editId,setEditId] = useState<string|null>(null);
  const [title,setTitle] = useState(''); const [arabic,setArabic] = useState('');
  const [translit,setTranslit] = useState(''); const [meaning,setMeaning] = useState('');
  const [category,setCategory] = useState('Personal'); const [target,setTarget] = useState('');
  const [notes,setNotes] = useState('');
  const [confirmReset,setConfirmReset] = useState(false);
  const [dark,setDark] = useState(false); const [vibrate,setVibrate] = useState(true);
  const [notice,setNotice] = useState('');
  const [showArchived,setShowArchived] = useState(false);

  useEffect(()=>{(async()=>{
    try { const saved = await Preferences.get({key:STORE}); if(saved.value){const parsed=JSON.parse(saved.value) as AppData; setData(parsed); if(parsed.activeSessionId){const s=parsed.sessions.find(x=>x.id===parsed.activeSessionId);if(s)setSelected(s.tasbeehId);}}}
    catch { const raw=localStorage.getItem(STORE); if(raw)setData(JSON.parse(raw)); }
    setLoaded(true);
  })();},[]);
  useEffect(()=>{if(loaded){const raw=JSON.stringify(data);localStorage.setItem(STORE,raw);Preferences.set({key:STORE,value:raw}).catch(()=>{});}},[data,loaded]);
  const activeTasbeeh = data.tasbeehs.find(t=>t.id===selected && !t.archived) || data.tasbeehs.find(t=>!t.archived) || starter[0];
  const activeSession = data.sessions.find(s=>s.id===data.activeSessionId && s.status==='active') || null;
  const currentCount = activeSession?.tasbeehId===activeTasbeeh.id ? activeSession.count : 0;
  const total = data.tasbeehs.reduce((a,t)=>a+t.lifetime,0);
  const today = new Date().toDateString();
  const todayTotal = data.sessions.filter(s=>new Date(s.startedAt).toDateString()===today).reduce((a,s)=>a+s.count,0);
  const progress = activeTasbeeh.target ? Math.min(100,currentCount/activeTasbeeh.target*100) : 0;
  const notify=(m:string)=>{setNotice(m);setTimeout(()=>setNotice(''),2500);};
  const startSession=(t:Tasbeeh)=>{
    let s=data.sessions.find(x=>x.status==='active'&&x.tasbeehId===t.id);
    if(!s){s={id:uid(),tasbeehId:t.id,title:t.title,count:0,target:t.target,startedAt:new Date().toISOString(),status:'active'};setData(p=>({...p,sessions:[...p.sessions,s!],activeSessionId:s!.id}));}
    else setData(p=>({...p,activeSessionId:s!.id}));
    setSelected(t.id);setTab('counter');
  };
  const count=async()=>{
    let s=activeSession;
    if(!s || s.tasbeehId!==activeTasbeeh.id){s={id:uid(),tasbeehId:activeTasbeeh.id,title:activeTasbeeh.title,count:0,target:activeTasbeeh.target,startedAt:new Date().toISOString(),status:'active'};}
    const next={...s,count:s.count+1};
    setData(p=>({...p,sessions:s.id===p.activeSessionId?p.sessions.map(x=>x.id===s!.id?next:x):[...p.sessions,next],activeSessionId:s!.id,tasbeehs:p.tasbeehs.map(t=>t.id===activeTasbeeh.id?{...t,lifetime:t.lifetime+1}:t)}));
    if(vibrate)Haptics.impact({style:ImpactStyle.Light}).catch(()=>{});
    if(next.target&&next.count===next.target)notify('Target completed — MashaAllah!');
  };
  const undo=()=>{
    if(!activeSession||activeSession.tasbeehId!==activeTasbeeh.id||activeSession.count<=0)return;
    setData(p=>({...p,sessions:p.sessions.map(s=>s.id===activeSession.id?{...s,count:s.count-1}:s),tasbeehs:p.tasbeehs.map(t=>t.id===activeTasbeeh.id?{...t,lifetime:Math.max(0,t.lifetime-1)}:t)}));
  };
  const reset=()=>{
    if(!activeSession||activeSession.count===0){setConfirmReset(false);return;}
    setData(p=>({...p,sessions:p.sessions.map(s=>s.id===activeSession.id?{...s,status:'ended',endedAt:new Date().toISOString()}:s),activeSessionId:null}));
    setConfirmReset(false);notify('Session saved in history. Counter reset.');
  };
  const complete=()=>{
    if(!activeSession)return;
    setData(p=>({...p,sessions:p.sessions.map(s=>s.id===activeSession.id?{...s,status:'completed',endedAt:new Date().toISOString()}:s),activeSessionId:null}));
    notify('Session completed and saved.');
  };
  const openForm=(t?:Tasbeeh)=>{setEditId(t?.id||null);setTitle(t?.title||'');setArabic(t?.arabic||'');setTranslit(t?.transliteration||'');setMeaning(t?.meaning||'');setCategory(t?.category||'Personal');setTarget(t?.target?String(t.target):'');setNotes(t?.notes||'');setModal(true);};
  const saveTasbeeh=()=>{
    if(!title.trim()){notify('Please enter a Tasbeeh name.');return;}
    if(target&&(!Number.isInteger(Number(target))||Number(target)<=0)){notify('Target must be a positive whole number.');return;}
    const record:Tasbeeh={id:editId||uid(),title:title.trim(),arabic:arabic.trim(),transliteration:translit.trim(),meaning:meaning.trim(),category:category.trim()||'Personal',notes:notes.trim(),target:target?Number(target):undefined,lifetime:editId?(data.tasbeehs.find(t=>t.id===editId)?.lifetime||0):0,createdAt:editId?(data.tasbeehs.find(t=>t.id===editId)?.createdAt||new Date().toISOString()):new Date().toISOString()};
    setData(p=>({...p,tasbeehs:editId?p.tasbeehs.map(t=>t.id===editId?record:t):[record,...p.tasbeehs]}));setSelected(record.id);setModal(false);notify(editId?'Tasbeeh updated.':'New Tasbeeh added.');
  };
  const archive=(id:string)=>{if(!confirm('Archive this Tasbeeh? Its history and totals will be kept.'))return;setData(p=>({...p,tasbeehs:p.tasbeehs.map(t=>t.id===id?{...t,archived:true}:t)}));};
  const exportData=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='tasbeeh-backup.json';a.click();URL.revokeObjectURL(a.href);};
  const restore=async(e:React.ChangeEvent<HTMLInputElement>)=>{const f=e.target.files?.[0];if(!f)return;try{const parsed=JSON.parse(await f.text()) as AppData;if(!parsed.tasbeehs||!parsed.sessions)throw new Error();setData(parsed);notify('Backup restored.');}catch{notify('Invalid backup file.');}};
  const stats=useMemo(()=>({week:data.sessions.filter(s=>Date.now()-new Date(s.startedAt).getTime()<7*86400000).reduce((a,s)=>a+s.count,0),month:data.sessions.filter(s=>Date.now()-new Date(s.startedAt).getTime()<30*86400000).reduce((a,s)=>a+s.count,0)}),[data.sessions]);
  if(!loaded)return <div className="loading">Loading your Tasbeeh…</div>;
  return <div className={dark?'app dark':'app'}>
    <header className="topbar"><div className="brand"><div className="brandmark">۞</div><div><strong>Tasbeeh</strong><small>Quiet remembrance</small></div></div><button className="iconbtn" onClick={()=>setDark(!dark)} aria-label="Toggle theme">{dark?<Sun/>:<Moon/>}</button></header>
    <main>
      <div className="welcome"><div><span className="eyebrow">YOUR DAILY DHIKR</span><h1>Remember Allah,<br/><em>one count at a time.</em></h1></div><div className="ornament">✦</div></div>
      <div className="quickstats"><div><span>Today</span><b>{todayTotal.toLocaleString()}</b></div><div><span>Lifetime</span><b>{total.toLocaleString()}</b></div><div><span>Dhikr saved</span><b>{data.tasbeehs.filter(t=>!t.archived).length}</b></div></div>
      <nav className="tabs">{[['counter',Home,'Counter'],['library',BookOpen,'My Tasbeeh'],['history',History,'History'],['stats',Sparkles,'Progress'],['settings',Settings,'Settings']].map(([key,Icon,label])=><button key={key as string} className={tab===key?'active':''} onClick={()=>setTab(key as typeof tab)}><Icon/><span>{label as string}</span></button>)}</nav>
      {tab==='counter'&&<section className="counter-panel">
        <div className="select-row"><label htmlFor="tas-select">CURRENT TASBEEH</label><select id="tas-select" value={activeTasbeeh.id} onChange={e=>startSession(data.tasbeehs.find(t=>t.id===e.target.value)!)}>{data.tasbeehs.filter(t=>!t.archived).map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select><button className="mini-add" onClick={()=>openForm()}><Plus size={17}/> Add</button></div>
        <div className="dhikr-card"><div className="arabic" dir="rtl">{activeTasbeeh.arabic||'ذِكْرُ اللّٰهِ'}</div><h2>{activeTasbeeh.title}</h2>{activeTasbeeh.meaning&&<p>{activeTasbeeh.meaning}</p>}<div className="counter-number">{currentCount.toLocaleString()}</div><div className="counter-caption">CURRENT SESSION COUNT</div>
          {activeTasbeeh.target&&<div className="progress-wrap"><div className="progress-label"><span>Progress to {activeTasbeeh.target}</span><span>{Math.round(progress)}%</span></div><div className="progress"><span style={{width:`${progress}%`}}/></div></div>}
          <button className="count-button" onClick={count}><span className="count-inner"><span className="tap-symbol">+</span><strong>COUNT</strong><small>Tap to remember</small></span></button>
          <div className="counter-actions"><button onClick={undo} disabled={currentCount===0}><Undo2/> Undo last</button><button onClick={()=>setConfirmReset(true)}><RotateCcw/> Reset session</button>{activeSession&&activeSession.count>0&&<button onClick={complete}><Check/> Finish</button>}</div>
        </div><div className="hint"><CircleHelp size={16}/> Your count saves automatically on this device. Keep a backup in Settings.</div>
      </section>}
      {tab==='library'&&<section className="content-panel"><div className="section-head"><div><span className="eyebrow">YOUR COLLECTION</span><h2>My Tasbeeh</h2></div><button className="primary small" onClick={()=>openForm()}><Plus/> Add new</button></div><button className="text-toggle" onClick={()=>setShowArchived(!showArchived)}>{showArchived?'Hide archived':'Show archived'} <ChevronDown size={15}/></button><div className="tas-list">{data.tasbeehs.filter(t=>showArchived||!t.archived).map(t=><article className="tas-card" key={t.id}><div className="tas-symbol">۞</div><div className="tas-info"><strong>{t.title}</strong>{t.arabic&&<span className="arabic-small">{t.arabic}</span>}<small>{t.category||'Personal'} · {t.lifetime.toLocaleString()} total</small></div><div className="tas-buttons"><button aria-label="Start counting" onClick={()=>startSession(t)}><Home/></button><button aria-label="Edit" onClick={()=>openForm(t)}><Settings/></button><button aria-label="Archive" onClick={()=>archive(t.id)}><Trash2/></button></div></article>)}</div></section>}
      {tab==='history'&&<section className="content-panel"><div className="section-head"><div><span className="eyebrow">YOUR JOURNEY</span><h2>Saved sessions</h2></div><span className="count-pill">{data.sessions.length} sessions</span></div>{data.sessions.length===0?<div className="empty"><Clock3/><h3>No sessions yet</h3><p>Your completed and reset sessions will appear here.</p></div>:<div className="history-list">{[...data.sessions].sort((a,b)=>b.startedAt.localeCompare(a.startedAt)).map(s=><article className="history-card" key={s.id}><div><strong>{s.title}</strong><small>{fmt(s.startedAt)}</small><span className={`status ${s.status}`}>{s.status==='active'?'In progress':s.status==='completed'?'Completed':'Saved / ended'}</span></div><b>{s.count.toLocaleString()} <small>counts</small></b></article>)}</div>}</section>}
      {tab==='stats'&&<section className="content-panel"><div className="section-head"><div><span className="eyebrow">CONSISTENCY & PROGRESS</span><h2>Your remembrance</h2></div></div><div className="stats-grid"><div className="stat-card"><span>Today</span><b>{todayTotal.toLocaleString()}</b><small>recitations</small></div><div className="stat-card"><span>Last 7 days</span><b>{stats.week.toLocaleString()}</b><small>recitations</small></div><div className="stat-card"><span>Last 30 days</span><b>{stats.month.toLocaleString()}</b><small>recitations</small></div><div className="stat-card"><span>Lifetime</span><b>{total.toLocaleString()}</b><small>recitations</small></div></div><h3 className="subhead">Totals by Tasbeeh</h3>{data.tasbeehs.map(t=><div className="total-row" key={t.id}><span>{t.title}</span><b>{t.lifetime.toLocaleString()}</b></div>)}</section>}
      {tab==='settings'&&<section className="content-panel"><div className="section-head"><div><span className="eyebrow">PERSONALIZE</span><h2>Settings & backup</h2></div></div><div className="setting-row"><div><strong>Dark theme</strong><small>Use a calm dark appearance</small></div><input type="checkbox" checked={dark} onChange={e=>setDark(e.target.checked)}/></div><div className="setting-row"><div><strong>Tap vibration</strong><small>Light haptic feedback on count</small></div><input type="checkbox" checked={vibrate} onChange={e=>setVibrate(e.target.checked)}/></div><div className="backup-box"><Download/><div><strong>Export your data</strong><small>Download a JSON backup of Tasbeehs and session history.</small></div><button className="primary small" onClick={exportData}>Export</button></div><div className="backup-box"><BookOpen/><div><strong>Restore backup</strong><small>Import a previously exported JSON file.</small></div><label className="secondary small upload">Import<input type="file" accept=".json,application/json" onChange={restore}/></label></div><div className="cloud-status"><span className={firebaseReady?'online-dot':'local-dot'}/><div><strong>{firebaseReady?'Firebase configured':'Local mode'}</strong><small>{firebaseReady?'Firebase keys detected. Sign-in and cloud sync still need to be enabled in the project.':'Your data is saved on this device. Configure Firebase for account-based online sync.'}</small></div></div><p className="footnote">App version 1.0 · Your data stays on this device unless you export it or configure cloud sync.</p></section>}
    </main>
    <footer><span>۞</span> A little remembrance, a lot of peace <span>۞</span></footer>
    {notice&&<div className="toast">{notice}</div>}
    {confirmReset&&<div className="overlay"><div className="dialog"><button className="close" onClick={()=>setConfirmReset(false)}><X/></button><div className="dialog-icon"><RotateCcw/></div><h3>Reset this session?</h3><p>Your current count will be saved to History. Your lifetime total will not be erased.</p><div className="dialog-actions"><button className="secondary" onClick={()=>setConfirmReset(false)}>Cancel</button><button className="primary" onClick={reset}>Save & reset</button></div></div></div>}
    {modal&&<div className="overlay"><div className="dialog form-dialog"><button className="close" onClick={()=>setModal(false)}><X/></button><span className="eyebrow">{editId?'EDIT DHIKR':'PERSONAL COLLECTION'}</span><h3>{editId?'Edit Tasbeeh':'Add new Tasbeeh'}</h3><p>Create as many personal Tasbeeh entries as you like.</p><div className="form-fields"><label>Name *<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Salawat" required/></label><label>Arabic text<input value={arabic} onChange={e=>setArabic(e.target.value)} dir="rtl" placeholder="Optional Arabic"/></label><label>Transliteration<input value={translit} onChange={e=>setTranslit(e.target.value)} placeholder="Optional"/></label><label>Meaning / translation<input value={meaning} onChange={e=>setMeaning(e.target.value)} placeholder="Optional"/></label><div className="form-two"><label>Category<input value={category} onChange={e=>setCategory(e.target.value)} placeholder="Personal"/></label><label>Target count<input type="number" min="1" step="1" value={target} onChange={e=>setTarget(e.target.value)} placeholder="Optional"/></label></div><label>Notes<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Personal notes (optional)"/></label></div><div className="dialog-actions"><button className="secondary" onClick={()=>setModal(false)}>Cancel</button><button className="primary" onClick={saveTasbeeh}>{editId?'Save changes':'Save Tasbeeh'}</button></div></div></div>}
  </div>;
}
export default App;
