import { useState } from 'react';

function CodeBlock({language,code}:{language:string;code:string}) {
  const [copied,setCopied]=useState(false);
  const copy=async()=>{
    try {await navigator.clipboard.writeText(code);setCopied(true);setTimeout(()=>setCopied(false),1800);} catch {setCopied(false);}
  };
  return <div className="code-block"><div><span>{language||'Code'}</span><button onClick={()=>void copy()}>{copied?'Kopiert':'Kopieren'}</button></div><pre><code>{code}</code></pre></div>;
}
export default function CodeMessage({text}:{text:string}) {
  const image=text.match(/^!\[Bild\]\((\/api\/images\/[a-f0-9-]{36})\)$/);
  if(image)return <img className="generated-image" src={image[1]} alt="Erstelltes Bild"/>;
  const parts=text.split(/```([^\n`]*)\n?([\s\S]*?)```/g);
  return <>{parts.map((part,i)=>i%3===0?<span key={i} style={{whiteSpace:'pre-wrap'}}>{part}</span>:i%3===1?<CodeBlock key={i} language={part.trim()} code={parts[i+1]?.trimEnd()||''}/>:null)}</>;
}
