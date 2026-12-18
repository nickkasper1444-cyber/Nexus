import { useEffect, useState } from 'react';
import { playTimerSound, prepareTimerSound } from './timerSound';

export async function dailyBriefing() {
  const [tasks,events,weather]=await Promise.all([
    fetch('/api/tasks').then(r=>r.ok?r.json():[]).catch(()=>[]),
    fetch('/api/events').then(r=>r.ok?r.json():[]).catch(()=>[]),
    fetch('/api/weather?location=G%C3%B6rlitz').then(r=>r.ok?r.json():null).catch(()=>null)
  ]);
  const now=new Date();
  const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  const open=Array.isArray(tasks)?tasks.filter(t=>!t.done):[];
  const appointments=Array.isArray(events)?events.filter(e=>e.date===today):[];
  return [
    `Heute ist ${now.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}.`,
    weather?`In Görlitz sind es ${Math.round(weather.temp)} Grad, ${weather.description}.`:'Wetterdaten sind gerade nicht verfügbar.',
    `Du hast ${open.length} offene Aufgaben.`,
    ...open.slice(0,5).map(t=>`${t.title}, Priorität ${t.priority}.`),
    appointments.length?`Heute stehen ${appointments.length} Termine an.`:'Heute sind keine Termine eingetragen.',
    ...appointments.map(e=>`${e.time} Uhr, ${e.title}.`)
  ].join(' ');
}

export default function DailyTools() {
  const [brief,setBrief]=useState('');
  const [seconds,setSeconds]=useState(25*60);
  const [minutes,setMinutes]=useState(25);
  const [running,setRunning]=useState(false);
  const [finished,setFinished]=useState(false);
  useEffect(()=>{
    if(!running) return;
    const end=Date.now()+seconds*1000;
    const timer=setInterval(()=>{
      const left=Math.max(0,Math.ceil((end-Date.now())/1000));
      setSeconds(left);
      if(!left){setRunning(false);setFinished(true);playTimerSound();}
    },250);
    return ()=>clearInterval(timer);
  },[running]);
  return <section className="daily-tools">
    <article><span>TAGESBRIEFING</span><button onClick={()=>void dailyBriefing().then(setBrief)}>Briefing anzeigen</button>{brief&&<p>{brief}</p>}</article>
    <article><span>TIMER</span><label>Minuten <input type="number" min="1" max="1440" value={minutes} disabled={running} onChange={e=>{const n=Math.max(1,Math.min(1440,Number(e.target.value)||1));setMinutes(n);setSeconds(n*60);setFinished(false);}}/></label><strong>{String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')}</strong>
      <div><button onClick={()=>{prepareTimerSound();if(!seconds)setSeconds(minutes*60);setFinished(false);setRunning(!running);}}>{running?'Pause':'Start'}</button>
      <button onClick={()=>{setRunning(false);setSeconds(minutes*60);setFinished(false);}}>Reset</button><button onClick={()=>playTimerSound('timer')}>Ton anhören</button></div>{finished&&<p>Timer beendet.</p>}</article>
  </section>;
}
