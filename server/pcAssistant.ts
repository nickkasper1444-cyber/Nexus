import type { Express } from 'express';
import type Database from 'better-sqlite3';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';

export function registerPcAssistant(app:Express,db:Database.Database) {
  db.exec(`CREATE TABLE IF NOT EXISTS pc_apps(id TEXT PRIMARY KEY,name TEXT NOT NULL,target TEXT NOT NULL UNIQUE,favorite INTEGER NOT NULL DEFAULT 0,last_used INTEGER);
    CREATE TABLE IF NOT EXISTS pc_groups(id TEXT PRIMARY KEY,name TEXT NOT NULL,apps TEXT NOT NULL);`);
  let indexed:Promise<void>|null=null;
  const indexApps=()=>indexed ||= (async()=>{
    const add=db.prepare('INSERT OR IGNORE INTO pc_apps(id,name,target) VALUES(?,?,?)');
    const scan=async(dir:string,depth:number)=>{
      if(depth<0)return;
      let entries;try{entries=await fs.readdir(dir,{withFileTypes:true});}catch{return;}
      for(const entry of entries){
        const target=path.join(dir,entry.name);
        if(entry.isDirectory())await scan(target,depth-1);
        else if(entry.isFile()&&path.extname(entry.name).toLowerCase()==='.lnk')add.run(randomUUID(),path.basename(entry.name,'.lnk'),target);
      }
    };
    for(const base of [process.env.APPDATA,process.env.ProgramData])if(base)await scan(path.join(base,'Microsoft','Windows','Start Menu','Programs'),5);
  })();
  const launch=(target:string)=>new Promise<void>((resolve,reject)=>{
    const link=path.extname(target).toLowerCase()==='.lnk';
    const child=spawn(link?'explorer.exe':target,link?[target]:[],{detached:true,stdio:'ignore'});
    child.once('error',reject);child.once('spawn',()=>{child.unref();resolve();});
  });
  app.get('/api/pc/apps',async(_q,s)=>{await indexApps();s.json(db.prepare('SELECT id,name,favorite,last_used FROM pc_apps ORDER BY favorite DESC,name COLLATE NOCASE').all());});
  app.post('/api/pc/apps',async(q,s)=>{
    const target=String(q.body.target||'').trim();
    if(!path.isAbsolute(target)||!['.exe','.lnk'].includes(path.extname(target).toLowerCase()))return s.status(400).json({error:'Bitte einen vollständigen Pfad zu einer EXE- oder LNK-Datei eingeben.'});
    try{
      if(!(await fs.stat(target)).isFile())throw Error();
      db.prepare('INSERT OR IGNORE INTO pc_apps(id,name,target,favorite) VALUES(?,?,?,1)').run(randomUUID(),String(q.body.name||path.basename(target,path.extname(target))).slice(0,100),target);
      s.json({ok:true});
    }catch{s.status(404).json({error:'App-Datei nicht gefunden.'});}
  });
  app.patch('/api/pc/apps/:id', (q,s)=>{db.prepare('UPDATE pc_apps SET favorite=? WHERE id=?').run(q.body.favorite?1:0,q.params.id);s.json({ok:true});});
  app.post('/api/pc/apps/:id/open',async(q,s)=>{
    const item=db.prepare('SELECT target FROM pc_apps WHERE id=?').get(q.params.id) as {target:string}|undefined;
    if(!item)return s.status(404).json({error:'App nicht gefunden.'});
    try{await launch(item.target);db.prepare('UPDATE pc_apps SET last_used=? WHERE id=?').run(Date.now(),q.params.id);s.json({ok:true});}
    catch{s.status(404).json({error:'App konnte nicht geöffnet werden.'});}
  });
  app.get('/api/pc/groups',(_q,s)=>s.json(db.prepare('SELECT * FROM pc_groups ORDER BY name').all()));
  app.post('/api/pc/groups',(q,s)=>{
    const name=String(q.body.name||'').trim(),ids=q.body.apps;
    if(!name||!Array.isArray(ids)||!ids.length||ids.length>8||ids.some(id=>typeof id!=='string'))return s.status(400).json({error:'Name und bis zu acht Apps auswählen.'});
    db.prepare('INSERT INTO pc_groups(id,name,apps) VALUES(?,?,?)').run(randomUUID(),name.slice(0,80),JSON.stringify([...new Set(ids)]));s.json({ok:true});
  });
  app.delete('/api/pc/groups/:id',(q,s)=>{db.prepare('DELETE FROM pc_groups WHERE id=?').run(q.params.id);s.json({ok:true});});
  app.post('/api/pc/groups/:id/open',async(q,s)=>{
    const group=db.prepare('SELECT apps FROM pc_groups WHERE id=?').get(q.params.id) as {apps:string}|undefined;
    if(!group)return s.status(404).json({error:'Startgruppe nicht gefunden.'});
    const ids:string[]=JSON.parse(group.apps);let opened=0;
    for(const id of ids){const item=db.prepare('SELECT target FROM pc_apps WHERE id=?').get(id) as {target:string}|undefined;
      if(item)try{await launch(item.target);opened++;db.prepare('UPDATE pc_apps SET last_used=? WHERE id=?').run(Date.now(),id);}catch{}
    }s.json({opened,total:ids.length});
  });
}
