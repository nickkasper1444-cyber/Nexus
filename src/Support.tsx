import { useState } from 'react';
import { X } from 'lucide-react';
import './workspace.css';

const questions=[
  ['Wie starte ich ein Sprachgespräch?','Klicke auf „Gespräch beginnen“ und erlaube den Mikrofonzugriff im Browser.'],
  ['Wie füge ich Aufgaben hinzu?','Öffne Aufgaben links im Menü und klicke auf „Neue Aufgabe hinzufügen“.'],
  ['Wie funktionieren Erinnerungen?','Wähle im Dashboard „Erinnerung hinzufügen“ und lege einen Zeitpunkt fest. NEXUS muss geöffnet bleiben.'],
  ['Wo finde ich meine Chats?','Unter Bibliothek oder direkt in der Seitenleiste. Mit der Stecknadel kannst du Chats anpinnen.']
];
export default function Support({onClose}:{onClose:()=>void}) {
  const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const submit=async(e:React.FormEvent<HTMLFormElement>)=>{
    e.preventDefault();const form=e.currentTarget;const data=Object.fromEntries(new FormData(form).entries());setBusy(true);setNotice('');
    try{
      const r=await fetch('/api/support',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      const result=await r.json();if(!r.ok)throw new Error(result.error||'Speichern fehlgeschlagen.');
      setNotice('Rückmeldung gespeichert. Nummer '+result.id+'.');form.reset();
    }catch(error){setNotice((error as Error).message);}finally{setBusy(false);}
  };
  return <div className="workspace-backdrop workspace-full"><section className="workspace-dialog" role="dialog" aria-modal="true" aria-label="Support">
    <header><div><small>NEXUS · HILFE</small><h2>Support</h2></div><button onClick={onClose} aria-label="Schließen"><X size={20}/></button></header>
    <div className="support-content"><h3>Häufige Fragen</h3>{questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      <form onSubmit={submit}><h3>Rückmeldung senden</h3><label>Betreff<input name="subject" required maxLength={120}/></label>
        <label>Nachricht<textarea name="message" required maxLength={3000} rows={5}/></label>
        <p>Bitte keine Passwörter oder API-Schlüssel eintragen. Rückmeldungen werden in der NEXUS-Datenbank gespeichert.</p>
        <button disabled={busy}>{busy?'Speichert …':'Rückmeldung speichern'}</button>{notice&&<p role="status">{notice}</p>}
      </form>
    </div>
  </section></div>;
}
