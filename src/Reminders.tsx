import { useEffect, useRef, useState } from 'react';
import { playTimerSound, prepareTimerSound } from './timerSound';

type Reminder={id:string;label:string;at:number;sent:boolean};
type Choice={id:number;title:string};
function saved():Reminder[] {try{return JSON.parse(localStorage.getItem('jarvis-reminders')||'[]');}catch{return [];}}
export default function Reminders() {
  const [open,setOpen]=useState(false),[kind,setKind]=useState('tasks'),[choices,setChoices]=useState<Choice[]>([]);
  const [reminders,setReminders]=useState<Reminder[]>(saved),[notice,setNotice]=useState('');
  const current=useRef(reminders);
  useEffect(()=>{current.current=reminders;},[reminders]);
  const [selected,setSelected]=useState(''),[when,setWhen]=useState('');
  useEffect(()=>{
    if(!open)return;
    setSelected('');setChoices([]);
    fetch('/api/'+kind).then(r=>r.json()).then(data=>{if(Array.isArray(data))setChoices(data);}).catch(()=>setNotice('Einträge konnten nicht geladen werden.'));
  },[open,kind]);
  useEffect(()=>{localStorage.setItem('jarvis-reminders',JSON.stringify(reminders));},[reminders]);
  useEffect(()=>{
    const check=()=>{
      const due=current.current.filter(r=>!r.sent&&r.at<=Date.now());
      if(!due.length)return;
      for(const r of due){
        if('Notification' in window&&Notification.permission==='granted') {try{new Notification('NEXUS · Erinnerung',{body:r.label});}catch{}}
        setNotice('Erinnerung: '+r.label);playTimerSound('reminder');
      }
      const next=current.current.map(r=>due.some(d=>d.id===r.id)?{...r,sent:true}:r);
      current.current=next;setReminders(next);
    };
    check();const timer=setInterval(check,15000);return()=>clearInterval(timer);
  },[]);
  const add=async(e:React.FormEvent)=>{
    e.preventDefault();const choice=choices.find(c=>String(c.id)===selected),at=new Date(when).getTime();
    if(!choice||!Number.isFinite(at)||at<=Date.now()){setNotice('Bitte einen Eintrag und einen zukünftigen Zeitpunkt wählen.');return;}
    prepareTimerSound();
    if('Notification' in window && Notification.permission==='default') await Notification.requestPermission();
    setReminders(list=>[...list,{id:crypto.randomUUID(),label:choice.title,at,sent:false}]);
    setNotice('Erinnerung gespeichert. NEXUS muss geöffnet bleiben.');setOpen(false);setWhen('');
  };
  return <div className="reminder-control"><button onClick={()=>setOpen(!open)}>{open?'Erinnerungen schließen':'Erinnerung hinzufügen'}</button>
    {notice&&<small role="status">{notice}</small>}
    {open&&<form className="reminder-form" onSubmit={add}>
      <label>Art <select value={kind} onChange={e=>setKind(e.target.value)}><option value="tasks">Aufgabe</option><option value="events">Termin</option></select></label>
      <label>Eintrag <select required value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Bitte auswählen</option>{choices.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
      <label>Wann <input type="datetime-local" required value={when} onChange={e=>setWhen(e.target.value)}/></label>
      <button type="submit">Erinnerung speichern</button>
      <button type="button" onClick={()=>playTimerSound('reminder')}>Ton anhören</button>
      {reminders.filter(r=>!r.sent).map(r=><div key={r.id}>{r.label} · {new Date(r.at).toLocaleString('de-DE')} <button type="button" onClick={()=>setReminders(list=>list.filter(x=>x.id!==r.id))}>Entfernen</button></div>)}
    </form>}
  </div>;
}
