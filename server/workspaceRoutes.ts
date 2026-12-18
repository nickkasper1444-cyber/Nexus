import type { Express } from 'express';
import type Database from 'better-sqlite3';
export function registerWorkspace(app:Express,db:Database.Database) {
  db.exec(`CREATE TABLE IF NOT EXISTS support_requests(id INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT NOT NULL, message TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
  app.post('/api/support',(q,s)=>{
    const {subject,message}=q.body;
    if(typeof subject!=='string'||!subject.trim()||subject.length>120||typeof message!=='string'||!message.trim()||message.length>3000)
      return s.status(400).json({error:'Bitte Betreff und Nachricht ausfüllen.'});
    const result=db.prepare('INSERT INTO support_requests(subject,message) VALUES(?,?)').run(subject.trim(),message.trim());
    s.json({id:Number(result.lastInsertRowid)});
  });
  app.patch('/api/workspace/tasks/:id',(q,s)=>{
    const {title,priority,due}=q.body;
    if(typeof title!=='string'||!title.trim()||!['niedrig','mittel','hoch'].includes(priority)) return s.status(400).json({error:'Ungültige Aufgabe.'});
    db.prepare('UPDATE tasks SET title=?,priority=?,due=? WHERE id=?').run(title.trim().slice(0,200),priority,String(due||'').slice(0,10),q.params.id);s.json({ok:true});
  });
  app.patch('/api/workspace/events/:id',(q,s)=>{
    const {title,date,time,description}=q.body;
    if(typeof title!=='string'||!title.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time)) return s.status(400).json({error:'Ungültiger Termin.'});
    db.prepare('UPDATE events SET title=?,date=?,time=?,description=? WHERE id=?').run(title.trim().slice(0,200),date,time,String(description||'').slice(0,1000),q.params.id);s.json({ok:true});
  });
}
