const fs=require('node:fs');
const path=require('node:path');
const Database=require('better-sqlite3');
const file=path.resolve(__dirname,'../data/jarvis.sqlite');
if(!fs.existsSync(file)){console.log('Noch keine lokale JARVIS-Datenbank vorhanden.');process.exit(0);}
const db=new Database(file,{readonly:true});
try{
  const rows=db.prepare('SELECT id,subject,message,created_at FROM support_requests ORDER BY id DESC').all();
  if(!rows.length)console.log('Noch keine Supportfälle vorhanden.');
  for(const row of rows)console.log(`\n#${row.id} · ${row.created_at} UTC\n${row.subject}\n${row.message}`);
}catch{console.log('Supporttabelle noch nicht vorhanden. Starte Nexus einmal.');}
finally{db.close();}
