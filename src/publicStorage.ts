type Row=Record<string,unknown>&{id:number};
const read=(kind:string):Row[]=>{try{return JSON.parse(localStorage.getItem('nexus-public-'+kind)||'[]');}catch{return [];}};
const write=(kind:string,rows:Row[])=>localStorage.setItem('nexus-public-'+kind,JSON.stringify(rows));
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});

export function enableBrowserStorage() {
  const original=window.fetch.bind(window);
  window.fetch=async(input:RequestInfo|URL,init?:RequestInit)=>{
    const url=typeof input==='string'?input:input instanceof URL?input.pathname:input.url;
    const match=url.match(/^\/api\/(?:workspace\/)?(tasks|events)(?:\/(\d+))?$/);
    if(!match)return original(input,init);
    const [,kind,id]=match,method=(init?.method||'GET').toUpperCase(),rows=read(kind);
    if(method==='GET')return json(rows);
    const body=typeof init?.body==='string'?JSON.parse(init.body):{};
    if(method==='POST'&&!id){
      const row={...body,id:Math.max(0,...rows.map(r=>r.id))+1,...(kind==='tasks'?{done:0,priority:body.priority||'mittel'}:{})};
      write(kind,[...rows,row]);return json(row);
    }
    const index=rows.findIndex(r=>r.id===Number(id));
    if(index<0)return json({error:'Eintrag nicht gefunden.'},404);
    if(method==='PATCH'){rows[index]={...rows[index],...body,id:Number(id)};write(kind,rows);return json({ok:true});}
    if(method==='DELETE'){rows.splice(index,1);write(kind,rows);return json({ok:true});}
    return json({error:'Methode nicht verfügbar.'},405);
  };
}
