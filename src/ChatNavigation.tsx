import { useEffect, useRef, useState } from 'react';
import { BookOpen, Ellipsis, MessageSquarePlus, X } from 'lucide-react';

type Message={role:string;content:string};
type Conversation={id:string;title:string;updated:number;messages:Message[];pinned?:boolean;customTitle?:boolean};
function readLibrary():Conversation[]{try{return JSON.parse(localStorage.getItem('jarvis-chat-library')||'[]');}catch{return [];}}

export default function ChatNavigation({chat,setChat,loading,onOpen}:{chat:Message[];setChat:(chat:Message[])=>void;loading:boolean;onOpen:()=>void}) {
  const [library,setLibrary]=useState<Conversation[]>(readLibrary);
  const [open,setOpen]=useState(false);
  const current=useRef<string>(crypto.randomUUID());
  useEffect(()=>{
    if(!chat.length)return;
    const entry:Conversation={id:current.current,title:(chat.find(m=>m.role==='user')?.content||'Gespräch').slice(0,55),updated:Date.now(),messages:chat};
    setLibrary(list=>{const old=list.find(c=>c.id===entry.id);return [{...entry,pinned:old?.pinned,customTitle:old?.customTitle,title:old?.customTitle?old.title:entry.title},...list.filter(c=>c.id!==entry.id)].slice(0,100);});
  },[chat]);
  useEffect(()=>{localStorage.setItem('jarvis-chat-library',JSON.stringify(library));},[library]);
  const focus=()=>{setTimeout(()=>{const input=document.getElementById('chat-input');input?.scrollIntoView({behavior:'smooth',block:'center'});input?.focus();},50);};
  const newChat=()=>{current.current=crypto.randomUUID();setChat([]);setOpen(false);onOpen();focus();};
  const load=(entry:Conversation)=>{current.current=entry.id;setChat(entry.messages);setOpen(false);onOpen();focus();};
  const pin=(id:string)=>setLibrary(list=>list.map(c=>c.id===id?{...c,pinned:!c.pinned}:c));
  const rename=(entry:Conversation)=>{const title=prompt('Neuer Chatname',entry.title)?.trim();if(title)setLibrary(list=>list.map(c=>c.id===entry.id?{...c,title:title.slice(0,80),customTitle:true}:c));};
  const remove=(id:string)=>{if(!confirm('Chat löschen?'))return;setLibrary(list=>list.filter(c=>c.id!==id));if(current.current===id){current.current=crypto.randomUUID();setChat([]);}};
  const row=(entry:Conversation)=><div className={'chat-nav-row '+(current.current===entry.id?'selected':'')} key={entry.id}>
    <button className="chat-nav-title" onClick={()=>load(entry)} disabled={loading} title={entry.title}>{entry.title}</button>
    <details className="chat-menu"><summary aria-label={'Menü für '+entry.title}><Ellipsis size={17}/></summary><div>
      <button onClick={e=>{pin(entry.id);e.currentTarget.closest('details')?.removeAttribute('open');}}>{entry.pinned?'Anpinnen lösen':'Anpinnen'}</button>
      <button onClick={e=>{rename(entry);e.currentTarget.closest('details')?.removeAttribute('open');}}>Umbenennen</button>
      <button onClick={()=>remove(entry.id)}>Löschen</button>
    </div></details>
  </div>;
  const pinned=library.filter(c=>c.pinned),recent=library.filter(c=>!c.pinned).sort((a,b)=>b.updated-a.updated);
  return <><div className="chat-nav-divider"/>
    <button className="nav-item" onClick={newChat} disabled={loading}><MessageSquarePlus size={17}/>Neuer Chat</button>
    <button className="nav-item" onClick={()=>setOpen(true)} disabled={loading}><BookOpen size={17}/>Bibliothek</button>
    <div className="chat-nav-history">
      <div className="chat-nav-label">ANGEPINNTE CHATS</div>
      {pinned.length?pinned.map(row):<div className="chat-nav-empty">Noch keine angepinnt</div>}
      <div className="chat-nav-divider"/>
      <div className="chat-nav-label">LETZTE CHATS</div>
      {recent.length?recent.map(row):<div className="chat-nav-empty">Noch keine Chats</div>}
    </div>
    {open&&<div className="workspace-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
      <section className="workspace-dialog" role="dialog" aria-modal="true" aria-label="Chat-Bibliothek">
        <header><div><small>NEXUS · GESPRÄCHE</small><h2>Bibliothek</h2></div><button onClick={()=>setOpen(false)} aria-label="Schließen"><X size={20}/></button></header>
        <div className="workspace-items">{library.map(entry=><article key={entry.id}><div><b>{entry.title}</b><small>{new Date(entry.updated).toLocaleString('de-DE')}</small></div><button onClick={()=>pin(entry.id)}>{entry.pinned?'Lösen':'Anpinnen'}</button><button onClick={()=>load(entry)}>Öffnen</button></article>)}{!library.length&&<p>Noch keine gespeicherten Gespräche.</p>}</div>
      </section>
    </div>}
  </>;
}
