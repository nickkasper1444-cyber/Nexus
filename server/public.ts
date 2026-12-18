import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import Database from 'better-sqlite3';
import { registerSpeech } from './speech.js';
import { registerVisuals } from './visuals.js';
import { registerAssistantRoutes } from './assistantRoutes.js';

const app=express();
app.use(express.json({limit:'30kb'}));
mkdirSync(path.resolve('data'),{recursive:true});
const db=new Database(path.resolve('data/jarvis.sqlite'));
db.exec(`CREATE TABLE IF NOT EXISTS support_requests(id INTEGER PRIMARY KEY AUTOINCREMENT,subject TEXT NOT NULL,message TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
app.post('/api/support',(req,res)=>{
  const {subject,message}=req.body;
  if(typeof subject!=='string'||!subject.trim()||subject.length>120||typeof message!=='string'||!message.trim()||message.length>3000)
    return res.status(400).json({error:'Bitte Betreff und Nachricht ausfüllen.'});
  const result=db.prepare('INSERT INTO support_requests(subject,message) VALUES(?,?)').run(subject.trim(),message.trim());
  res.json({id:Number(result.lastInsertRowid)});
});
registerAssistantRoutes(app);registerSpeech(app);registerVisuals(app);
const frontend=path.resolve('dist-public');
app.use(express.static(frontend));
app.get('*',(req,res,next)=>{if(req.path.startsWith('/api/'))return next();res.sendFile(path.join(frontend,'index.html'),err=>{if(err)next();});});
app.listen(Number(process.env.PORT)||3001,()=>console.log('Nexus Web läuft.'));
