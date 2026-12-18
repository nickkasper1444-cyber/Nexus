import type { Express } from 'express';

export function registerVisuals(app:Express) {
  app.post('/api/visuals',async(req,res)=>{
    const {question,answer}=req.body;
    if(typeof question!=='string'||typeof answer!=='string'||question.length>3000||answer.length>12000)return res.status(400).json({visual:null});
    if(!process.env.GROQ_API_KEY)return res.json({visual:null});
    try{
      const response=await fetch('https://api.groq.com/openai/v1/chat/completions',{
        method:'POST',headers:{Authorization:`Bearer ${process.env.GROQ_API_KEY}`,'Content-Type':'application/json'},
        body:JSON.stringify({model:process.env.GROQ_MODEL||'openai/gpt-oss-120b',response_format:{type:'json_object'},temperature:0.2,max_tokens:650,messages:[
          {role:'system',content:'Entscheide, ob eine sachliche Visualisierung beim Erklären hilft. Für Begrüßungen, Smalltalk und einfache Antworten visual:null. Antworte nur als JSON mit visual. Bei Hausaufbau nutze visual:{type:"house",title:"Aufbau eines Beispielhauses"}. Sonst visual:{type:"process"|"cycle"|"structure"|"comparison",title:string,nodes:[{label:string,detail:string,icon:"house"|"sun"|"globe"|"cpu"|"leaf"|"brain"|"layers"|"zap"|"box"|"water"|"cog"|"file"}]}. 2 bis 6 kurze Knoten in sinnvoller Reihenfolge. Nutze nur Informationen aus der Antwort. Keine erfundenen Messwerte. Wähle eine passende Struktur.'},
          {role:'user',content:JSON.stringify({question,answer})}
        ]}),signal:AbortSignal.timeout(30000)
      });
      if(!response.ok)return res.json({visual:null});
      const data:any=await response.json();const parsed=JSON.parse(data.choices?.[0]?.message?.content||'{}');
      const v=parsed.visual;
      if(!v||!['house','process','cycle','structure','comparison'].includes(v.type)||typeof v.title!=='string')return res.json({visual:null});
      if(v.type==='house')return res.json({visual:{type:'house',title:'Aufbau eines Beispielhauses'}});
      if(!Array.isArray(v.nodes)||v.nodes.length<2)return res.json({visual:null});
      res.json({visual:{type:v.type,title:v.title.slice(0,100),nodes:v.nodes.slice(0,6).filter((n:any)=>typeof n.label==='string').map((n:any)=>({label:n.label.slice(0,45),detail:String(n.detail||'').slice(0,100),icon:String(n.icon||'box')}))}});
    }catch{res.json({visual:null});}
  });
}
