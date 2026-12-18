import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import './workspace.css';

type Item={id:number;title?:string;name?:string;entity?:string;done?:number;priority?:string;due?:string;date?:string;time?:string;description?:string};
const request=async(path:string,method='GET',body?:object)=>{
  const r=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  const data=await r.json(); if(!r.ok) throw new Error(data.error||'Anfrage fehlgeschlagen.'); return data;
};
export default function WorkspaceDialog({section,onClose,onChanged}:{section:string;onClose:()=>void;onChanged:()=>void}) {
  const [items,setItems]=useState<Item[]>([]),[error,setError]=useState(''),[editing,setEditing]=useState<Item|null>(null);
  const [creating,setCreating]=useState(false);
  const [states,setStates]=useState<Record<number,string>>({});
  const path=section==='Aufgaben'?'/tasks':section==='Kalender'?'/events':'/home/devices';
  const reload=()=>request(path).then(setItems).catch(e=>setError(e.message));
  useEffect(()=>{setItems([]);setEditing(null);setError('');void reload();},[section]);
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[onClose]);
  const changed=()=>{void reload();onChanged();};
  const action=async(fn:()=>Promise<unknown>)=>{try{setError('');await fn();changed();}catch(e){setError((e as Error).message);}};
  const save=async(e:React.FormEvent<HTMLFormElement>)=>{
    e.preventDefault(); const form=e.currentTarget; const f=new FormData(form); const data=Object.fromEntries(f.entries());
    await action(async()=>{
      if(editing?.id && section!=='Smart Home') await request('/workspace'+path+'/'+editing.id,'PATCH',data);
      else await request(path,'POST',data);
      setEditing(null);setCreating(false);form.reset();
    });
  };
  return <div className={'workspace-backdrop '+(['Aufgaben','Kalender'].includes(section)?'workspace-full':'')} onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section className="workspace-dialog" role="dialog" aria-modal="true" aria-label={section}>
      <header><div><small>NEXUS · SYSTEM</small><h2>{section}</h2></div><button onClick={onClose} aria-label="Fenster schließen"><X size={20}/></button></header>
      {section==='Aufgaben'&&<button className="new-task-button" onClick={()=>{setEditing(null);setCreating(true);}}>+ Neue Aufgabe hinzufügen</button>}
      {section==='Kalender'&&<button className="new-task-button" onClick={()=>{setEditing(null);setCreating(true);}}>+ Neuen Termin hinzufügen</button>}
      {error&&<p role="alert" className="workspace-error">{error}</p>}
      <div className="workspace-items">{items.map(item=><article key={item.id}>
        <div><b>{item.title||item.name}</b><small>{section==='Aufgaben'?`${item.priority} · ${item.due||'Ohne Fälligkeit'}`:section==='Kalender'?`${item.date} · ${item.time}`:`${item.entity} · ${states[item.id]||'Status unbekannt'}`}</small></div>
        {section==='Aufgaben'&&<button onClick={()=>void action(()=>request(path+'/'+item.id,'PATCH',{done:!item.done}))}>{item.done?'Erledigt ✓':'Abhaken'}</button>}
        {section!=='Smart Home'&&<button onClick={()=>setEditing(item)}>Bearbeiten</button>}
        {section==='Smart Home'&&<><button onClick={()=>void action(async()=>{const state=await request(path+'/'+item.id+'/state');setStates(s=>({...s,[item.id]:state.state}));})}>Status</button>
        {/^(light|switch)\./.test(item.entity||'')&&[true,false].map(on=><button key={String(on)} onClick={()=>void action(async()=>{await request(path+'/'+item.id+'/power','POST',{on});setStates(s=>({...s,[item.id]:on?'on':'off'}));})}>{on?'An':'Aus'}</button>)}</>}
        <button onClick={()=>{if(confirm('Eintrag entfernen?'))void action(()=>request(path+'/'+item.id,'DELETE'));}}>Löschen</button>
      </article>)}{!items.length&&<p>Keine Einträge vorhanden.</p>}</div>
      {(!['Aufgaben','Kalender'].includes(section)||creating||editing)&&<form key={editing?.id||section} onSubmit={save}>
        <h3>{editing?'Eintrag bearbeiten':section==='Smart Home'?'Gerät hinzufügen':section==='Kalender'?'Termin hinzufügen':'Aufgabe hinzufügen'}</h3>
        {section==='Smart Home'?<><label>Name<input name="name" required placeholder="Zimmerlicht"/></label><label>Home Assistant Entitäts-ID<input name="entity" required placeholder="light.zimmerlicht"/></label><p>Home Assistant muss über die .env verbunden sein. Unterstützt werden Licht, Schalter und Sensoren.</p></>:<>
          <label>Titel<input name="title" required defaultValue={editing?.title}/></label>
          {section==='Aufgaben'?<><label>Priorität<select name="priority" defaultValue={editing?.priority||'mittel'}><option value="niedrig">Grün · Stufe 1</option><option value="mittel">Orange · Stufe 2</option><option value="hoch">Rot · Stufe 3</option></select></label><label>Fällig am<input type="date" name="due" defaultValue={editing?.due}/></label></>:<>
          <label>Datum<input type="date" name="date" required defaultValue={editing?.date}/></label><label>Uhrzeit<input type="time" name="time" required defaultValue={editing?.time||'12:00'}/></label><label>Beschreibung<input name="description" defaultValue={editing?.description}/></label></>}
        </>}
        <div><button type="submit">Speichern</button>{(editing||creating)&&<button type="button" onClick={()=>{setEditing(null);setCreating(false);}}>Abbrechen</button>}</div>
      </form>}
    </section>
  </div>;
}
