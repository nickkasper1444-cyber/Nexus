import type { Express } from 'express';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export function registerSpeech(app: Express) {
  app.post('/api/speech', async (req, res) => {
    const key = process.env.FISH_API_KEY;
    if (!key) return res.status(503).json({error:'Bitte FISH_API_KEY in .env eintragen und den Server neu starten.'});
    const text = req.body?.text;
    if (typeof text !== 'string' || !text.trim() || text.length > 5000) return res.status(400).json({error:'Text fehlt oder ist zu lang.'});
    try {
      const response = await fetch('https://api.fish.audio/v1/tts', {
        method:'POST', headers:{Authorization:`Bearer ${key}`, 'Content-Type':'application/json', model:'s3-pro-free'},
        body:JSON.stringify({text, reference_id:process.env.FISH_VOICE_ID || '032f933919b345e6b0b30d9c2a33c319', format:'mp3', language:'de'}),
        signal:AbortSignal.timeout(60000)
      });
      if (!response.ok) return res.status(502).json({error:`Fish Audio konnte die Stimme nicht erzeugen (HTTP ${response.status}). Prüfe API-Schlüssel, Guthaben und Stimmzugriff.`});
      res.type('audio/mpeg');
      if (!response.body) return res.status(502).json({error:'Keine Audiodaten erhalten.'});
      await pipeline(Readable.fromWeb(response.body as any), res);
    } catch {
      if (!res.headersSent && !res.destroyed) res.status(502).json({error:'Fish Audio ist gerade nicht erreichbar.'});
      else res.destroy();
    }
  });
}
