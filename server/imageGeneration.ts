import type { Express } from 'express';
import path from 'node:path';

// Keep previously saved chat images available.
export function registerImages(app:Express) {
  const directory=path.resolve('data/images');
  app.get('/api/images/:id',(req,res)=>{
    if(!/^[a-f0-9-]{36}$/.test(req.params.id))return res.sendStatus(404);
    res.sendFile(path.join(directory,req.params.id+'.png'),err=>{if(err&&!res.headersSent)res.sendStatus(404);});
  });
}
