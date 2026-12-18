import { useEffect, useState } from 'react';
import { X, Star, Play, Layers } from 'lucide-react';
import './workspace.css';
type App={id:string;name:string;favorite:number;last_used:number|null};
type Group={id:string;name:string;apps:string};
export default function PcAssistant({onClose}:{onClose:()=>void}) {
  const [apps,setApps]=useState<App[]>([]),[groups,setGroups]=useState<Group[]>([]),[tab,setTab]=useState('Favoriten');
  const [query,setQuery]=useState(''),[notice,setNotice]=useState(''),[target,setTarget]=useState(''),[groupName,setGroupName]=useState(''),[selected,setSelected]=useState<string[]>([]);
  const request=async(path:string,method='GET',body?:object)=>{
    const r=await fetch('/api/pc'+path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    const data=await r.json();if(!r.ok)throw new Error(data.error||'Anfrage fehlgeschlagen.');return data;
  };
  const reload=async()=>{setApps(await request('/apps'));setGroups(await request('/groups'));};
  const run=async(fn:()=>Promise<void>)=>{try{setNotice('');await fn();}catch(e){setNotice((e as Error).message);}};
  useEffect(()=>{void run(reload);},[]);
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[onClose]);
  const shown=apps.filter(a=>(tab==='Favoriten'?a.favorite:tab==='Zuletzt geöffnet'?!!a.last_used:true)&&a.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a,b)=>tab==='Zuletzt geöffnet'?(b.last_used||0)-(a.last_used||0):a.name.localeCompare(b.name));
  return <div className="workspace-backdrop workspace-full"><section className="workspace-dialog" role="dialog" aria-modal="true" aria-label="PC-Assistent">
    <header><div><small>NEXUS · APP-ZENTRALE</small><h2>PC-Assistent</h2></div><button onClick={onClose} aria-label="Schließen"><X size={20}/></button></header>
    <nav className="pc-tabs">{['Favoriten','Alle Apps','Zuletzt geöffnet','Startgruppen'].map(t=><button key={t} className={tab===t?'chosen':''} onClick={()=>{setTab(t);setQuery('');}}>{t}</button>)}</nav>
    {notice&&<p role="status">{notice}</p>}
    {tab==='Startgruppen'?<div className="pc-grid">
      {groups.map(g=><article key={g.id}><Layers size={20}/><h3>{g.name}</h3><p>{JSON.parse(g.apps).map((id:string)=>apps.find(a=>a.id===id)?.name||'Unbekannt').join(' · ')}</p>
        <button onClick={()=>void run(async()=>{const r=await request('/groups/'+g.id+'/open','POST',{});setNotice(`${r.opened} von ${r.total} Apps gestartet.`);await reload();})}><Play size={14}/> Gruppe starten</button>
        <button onClick={()=>{if(confirm('Startgruppe entfernen?'))void run(async()=>{await request('/groups/'+g.id,'DELETE');await reload();});}}>Entfernen</button></article>)}
      <article><h3>Neue Startgruppe</h3><form onSubmit={e=>{e.preventDefault();void run(async()=>{await request('/groups','POST',{name:groupName,apps:selected});setGroupName('');setSelected([]);await reload();});}}>
        <label>Name<input value={groupName} onChange={e=>setGroupName(e.target.value)} required placeholder="Zum Beispiel Lernmodus"/></label>
        <div className="pc-choices">{apps.map(a=><label key={a.id}><input type="checkbox" checked={selected.includes(a.id)} onChange={e=>setSelected(s=>e.target.checked?[...s,a.id].slice(0,8):s.filter(id=>id!==a.id))}/>{a.name}</label>)}</div>
        <button disabled={!selected.length}>Gruppe speichern</button></form></article>
    </div>:<><label className="pc-search">Apps filtern<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Programmname"/></label>
      <div className="pc-grid">{shown.map(a=><article key={a.id} className="pc-app"><h3>{a.name}</h3>
        <button onClick={()=>void run(async()=>{await request('/apps/'+a.id+'/open','POST',{});setNotice(a.name+' geöffnet.');await reload();})}><Play size={14}/> Öffnen</button>
        <button aria-label="Favorit umschalten" onClick={()=>void run(async()=>{await request('/apps/'+a.id,'PATCH',{favorite:!a.favorite});await reload();})}><Star size={15} fill={a.favorite?'currentColor':'none'}/></button>
      </article>)}</div>{!shown.length&&<p>Keine passenden Apps. Wähle „Alle Apps“ und markiere Favoriten.</p>}
      {tab==='Alle Apps'&&<form className="pc-add" onSubmit={e=>{e.preventDefault();void run(async()=>{await request('/apps','POST',{target});setTarget('');await reload();});}}>
        <label>Eigene App hinzufügen<input value={target} onChange={e=>setTarget(e.target.value)} required placeholder="Vollständiger Pfad zur EXE oder LNK"/></label><button>Hinzufügen</button></form>}
    </>}
  </section></div>;
}
