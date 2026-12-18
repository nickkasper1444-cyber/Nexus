export async function taskCommand(text:string):Promise<string|null> {
  const normalize=(s:string)=>s.toLocaleLowerCase('de-DE').replace(/[„“”"'.,!?]/g,'').trim();
  const clean=normalize(text);
  if(!/aufgabe|priorität|stufe|erledigt|abhaken|hake/.test(clean)) return null;
  const level=clean.match(/(?:stufe|priorität)\s*(eins|zwei|drei|[123]|grün|orange|rot)\b/);
  const priority=level ? ({eins:'niedrig','1':'niedrig',grün:'niedrig',zwei:'mittel','2':'mittel',orange:'mittel',drei:'hoch','3':'hoch',rot:'hoch'} as Record<string,string>)[level[1]] : '';
  const response=await fetch('/api/tasks');
  if(!response.ok) throw new Error('Aufgaben konnten nicht geladen werden.');
  const tasks:{id:number;title:string;done:number}[]=await response.json();
  const match=tasks.find(t=>clean.includes(normalize(t.title)));
  const update=async(id:number,body:object)=>{
    const r=await fetch('/api/tasks/'+id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!r.ok) throw new Error('Aufgabe konnte nicht geändert werden.');
  };
  if(priority && /stell|setz|priorität|stufe/.test(clean)) {
    if(!match) return 'Ich habe keine passende Aufgabe gefunden.';
    await update(match.id,{priority});
    const label=priority==='hoch'?'Rot, Stufe drei':priority==='mittel'?'Orange, Stufe zwei':'Grün, Stufe eins';
    return `Die Aufgabe ${match.title} hat jetzt ${label}.`;
  }
  if(/erledigt|abhaken|hake/.test(clean) && /aufgabe|markier|hake|abhaken/.test(clean)) {
    if(!match) return 'Ich habe keine passende Aufgabe gefunden.';
    await update(match.id,{done:true}); return `${match.title} ist erledigt.`;
  }
  const create=text.match(/(?:erstelle|lege|füge|neue)\s+(?:eine?\s+)?(?:neue\s+)?aufgabe(?:\s+(?:namens|mit dem titel|hinzu))?\s*[:„"-]?\s*(.+?)[“".!]?$/i);
  if(create) {
    const title=create[1].replace(/\s+hinzu[.!]?$/i,'').replace(/^[„" ]+|[“" .!]+$/g,'').trim();
    if(!title) return 'Bitte nenne einen Titel für die Aufgabe.';
    const r=await fetch('/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,priority:priority||'mittel',due:''})});
    if(!r.ok) throw new Error('Aufgabe konnte nicht erstellt werden.');
    return `Aufgabe ${title} wurde erstellt.`;
  }
  return null;
}
