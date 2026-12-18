import { useEffect, useRef, useState } from 'react';
import { Mic, X } from 'lucide-react';
import './voice.css';
import './voice-hud.css';
import { canStreamSpeech, streamSpeech } from './speechStream';
import { taskCommand } from './taskCommands';
import { dailyBriefing } from './DailyTools';
import VisualExplanation from './VisualExplanation';
import WaveRings from './WaveRings';

function spokenText(text: string) {
  return text.replace(/```[\s\S]*?```/g, ' Codeblock ausgelassen. ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s*\|?\s*:?-{2,}[^\n]*$/gm, '')
    .replace(/\*\*|__|`/g, '').replace(/^\s*#{1,6}\s*/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '').replace(/\|/g, ', ')
    .replace(/\n{2,}/g, '. ').replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
}

type VoiceMessage={role:string;content:string};
export default function VoiceScreen({ onClose, initialMessages=[], onConversation }: { onClose: () => void; initialMessages?:VoiceMessage[]; onConversation?:(messages:VoiceMessage[])=>void }) {
  const [status, setStatus] = useState('Bereit');
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const [spotifyLink, setSpotifyLink] = useState('');
  const [visual,setVisual]=useState<{question:string;answer:string}|null>(null);
  const [clock, setClock] = useState(new Date());
  const [nextEvent, setNextEvent] = useState<{title:string;date:string;time:string}|null>(null);
  useEffect(() => {
    const timer=setInterval(()=>setClock(new Date()),1000);
    return ()=>clearInterval(timer);
  }, []);
  const [weather, setWeather] = useState<{temp:number; description:string} | null>(null);
  const [tasks, setTasks] = useState<{id:number; title:string; done:number}[]>([]);
  const [weatherFailed, setWeatherFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/weather?location=G%C3%B6rlitz', {signal:controller.signal}).then(r => {
      if (!r.ok) throw new Error('Wetter nicht verfügbar'); return r.json();
    }).then(setWeather).catch(() => { if (!controller.signal.aborted) setWeatherFailed(true); });
    fetch('/api/tasks', {signal:controller.signal}).then(r => r.json()).then(data => {
      if (Array.isArray(data)) setTasks(data.filter(task => !task.done));
    }).catch(() => {});
    fetch('/api/events',{signal:controller.signal}).then(r=>r.json()).then(data=>{
      if(Array.isArray(data)) setNextEvent(data.find(e=>new Date(e.date+'T'+e.time).getTime()>=Date.now()) || null);
    }).catch(()=>{});
    return () => controller.abort();
  }, []);
  const active = useRef(true);
  const recognition = useRef<any>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const audioUrl = useRef('');
  const interruptMonitor = useRef<{stream:MediaStream; context:AudioContext; frame:number} | null>(null);
  const speechCache = useRef(new Map<string, Blob>());
  const stopInterruptMonitor = () => {
    const m = interruptMonitor.current;
    if (m) { cancelAnimationFrame(m.frame); m.stream.getTracks().forEach(t=>t.stop()); void m.context.close(); interruptMonitor.current=null; }
  };
  const monitorInterruption = async (player:HTMLAudioElement) => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true}});
      if (!active.current || player.paused || player.ended) { stream.getTracks().forEach(t=>t.stop()); return; }
      const context = new AudioContext(); await context.resume();
      const analyser=context.createAnalyser(); analyser.fftSize=512;
      context.createMediaStreamSource(stream).connect(analyser);
      const data=new Uint8Array(analyser.fftSize); let loudFrames=0;
      interruptMonitor.current={stream,context,frame:0};
      const tick=()=>{
        if (!interruptMonitor.current) return;
        analyser.getByteTimeDomainData(data);
        const rms=Math.sqrt(data.reduce((s,v)=>s+((v-128)/128)**2,0)/data.length);
        loudFrames=rms>.045 ? loudFrames+1 : Math.max(0,loudFrames-2);
        if (loudFrames>12) {
          player.pause(); stopInterruptMonitor(); stopPlaybackMeter(); setStatus('Hört zu');
          timer.current=setTimeout(listen,250); return;
        }
        interruptMonitor.current.frame=requestAnimationFrame(tick);
      }; tick();
    } catch { /* Normal conversation remains available without interruption detection. */ }
  };
  const playbackMeter = useRef<{context: AudioContext; frame: number} | null>(null);
  const stopPlaybackMeter = () => {
    if (playbackMeter.current) {
      cancelAnimationFrame(playbackMeter.current.frame);
      void playbackMeter.current.context.close(); playbackMeter.current = null;
    }
    orb.current?.style.setProperty('--level', '0');
  };
  const startPlaybackMeter = (player: HTMLAudioElement) => {
    stopPlaybackMeter();
    try {
      const context = new AudioContext();
      const analyser = context.createAnalyser(); analyser.fftSize = 256;
      context.createMediaElementSource(player).connect(analyser); analyser.connect(context.destination);
      const data = new Uint8Array(analyser.fftSize);
      playbackMeter.current = {context, frame:0};
      void context.resume();
      const tick = () => {
        if (!playbackMeter.current) return;
        analyser.getByteTimeDomainData(data);
        const rms = Math.sqrt(data.reduce((sum, value) => sum + ((value - 128) / 128) ** 2, 0) / data.length);
        orb.current?.style.setProperty('--level', String(Math.min(1, rms * 5)));
        playbackMeter.current.frame = requestAnimationFrame(tick);
      };
      tick();
    } catch { /* Audio playback remains available if metering is unsupported. */ }
  };
  const orb = useRef<HTMLDivElement>(null);
  const meter = useRef<{stream: MediaStream; context: AudioContext; frame: number} | null>(null);
  const meterGeneration = useRef(0);
  const stopMeter = () => {
    meterGeneration.current++;
    if (meter.current) {
      cancelAnimationFrame(meter.current.frame);
      meter.current.stream.getTracks().forEach(track => track.stop());
      void meter.current.context.close(); meter.current = null;
    }
    orb.current?.style.setProperty('--level', '0');
  };
  const startMeter = async () => {
    if (!navigator.mediaDevices?.getUserMedia || meter.current) return;
    const generation = ++meterGeneration.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (!active.current || generation !== meterGeneration.current) { stream.getTracks().forEach(track => track.stop()); return; }
      const context = new AudioContext();
      void context.resume();
      const analyser = context.createAnalyser(); analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      meter.current = {stream, context, frame:0};
      const tick = () => {
        if (!meter.current) return;
        analyser.getByteTimeDomainData(data);
        const rms = Math.sqrt(data.reduce((sum, value) => sum + ((value - 128) / 128) ** 2, 0) / data.length);
        orb.current?.style.setProperty('--level', String(Math.min(1, rms * 7)));
        meter.current.frame = requestAnimationFrame(tick);
      };
      tick();
    } catch { setError('Mikrofonpegel nicht verfügbar. Bitte Mikrofonzugriff prüfen.'); }
  };
  const messages = useRef<VoiceMessage[]>([...initialMessages]);
  const reply=(text:string)=>{
    const question=[...messages.current].reverse().find(m=>m.role==='user')?.content||'';
    setVisual({question,answer:text});
    messages.current.push({role:'assistant',content:text});onConversation?.([...messages.current]);void speak(text);
  };
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const listen = () => {
    if (!active.current) return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setError('Bitte Chrome oder Edge mit Spracherkennung verwenden.'); setStatus('Nicht verfügbar'); return; }
    const rec = new SR(); recognition.current = rec;
    rec.lang = 'de-DE'; rec.interimResults = false; rec.continuous = false;
    rec.onstart = () => { setStatus('Hört zu'); void startMeter(); };
    rec.onerror = (e: any) => {
      stopMeter();
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setError('Bitte Mikrofonzugriff im Browser erlauben.'); setStatus('Mikrofon gesperrt'); active.current = false;
      } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
        setError('Spracherkennung: ' + e.error); setStatus('Unterbrochen'); active.current = false;
      }
    };
    rec.onend = () => { stopMeter(); if (active.current && recognition.current === rec) timer.current = setTimeout(listen, 500); };
    rec.onresult = async (e: any) => {
      const heard = e.results[e.results.length - 1][0].transcript.trim();
      const text = heard;
      if (!text) return;
      recognition.current = null; stopMeter(); rec.stop(); setTranscript(text); setStatus('Denkt nach');
      messages.current.push({role:'user', content:text});
      try {
        if(/tagesbriefing|briefing|was steht heute an/i.test(text)) { reply(await dailyBriefing()); return; }
        const taskReply=await taskCommand(text);
        if(taskReply) { reply(taskReply);return; }
      } catch(e) { reply((e as Error).message); return; }
      const spotify = text.match(/(?:spiele?|spiel)\s+(.+?)(?:\s+(?:in|auf|bei)\s+spotify)(?:\s+ab)?[.!?]?$/i);
      if (spotify) {
        const url='https://open.spotify.com/search/'+encodeURIComponent(spotify[1].trim());
        setSpotifyLink(url); reply('Hier ist die Spotify Suche. Tippe auf den Link, um sie zu öffnen.'); return;
      }
      try {
        const response = await fetch('/api/chat', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({messages:messages.current.slice(-12)})});
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'KI nicht erreichbar');
        if (!active.current) return;
        reply(data.reply);
      } catch (e) { if (active.current) { setError((e as Error).message); setStatus('Unterbrochen'); active.current = false; } }
    };
    try { rec.start(); } catch { setError('Mikrofon konnte nicht gestartet werden.'); setStatus('Unterbrochen'); active.current = false; }
  };
  const speak = async (text: string) => {
    if (!active.current) return;
    setTranscript(text); setStatus('Lädt Stimme');
    try {
      const clean=spokenText(text).slice(0,5000);
      let blob=speechCache.current.get(clean);
      let response:Response | undefined;
      if (!blob) {
        response = await fetch('/api/speech', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({text:clean})});
        if (!response.ok) throw new Error((await response.json()).error || 'Sprachausgabe fehlgeschlagen.');
        if (!canStreamSpeech()) { blob=await response.blob(); speechCache.current.set(clean,blob); }
      }
      if (!active.current) return;
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
      const player = new Audio(); audio.current = player;
      if (blob) { audioUrl.current=URL.createObjectURL(blob); player.src=audioUrl.current; }
      else if (response) {
        audioUrl.current=streamSpeech(response,player,complete=>speechCache.current.set(clean,complete),message=>{
          if (active.current) { setError(message); setStatus('Unterbrochen'); }
        });
      }
      player.onplay = () => { setStatus('Spricht'); startPlaybackMeter(player); void monitorInterruption(player); };
      player.onended = () => { stopInterruptMonitor(); stopPlaybackMeter(); if (active.current) timer.current = setTimeout(listen, 350); };
      player.onerror = () => { setError('Audio konnte nicht abgespielt werden.'); setStatus('Unterbrochen'); };
      try { await player.play(); } catch { setStatus('Wiedergabe starten'); setError('Der Browser blockiert die automatische Wiedergabe.'); }
    } catch (e) { if (active.current) { setError((e as Error).message); setStatus('Unterbrochen'); } }
  };
  useEffect(() => {
    active.current = true;
    speak('Hallo Boss, wie kann ich dir heute weiterhelfen?');
    const closeOnEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => { active.current = false; stopMeter(); stopInterruptMonitor(); stopPlaybackMeter(); clearTimeout(timer.current); recognition.current?.abort(); audio.current?.pause(); if(audioUrl.current) URL.revokeObjectURL(audioUrl.current); window.removeEventListener('keydown', closeOnEscape); };
  }, []);
  return <div className={'voice-screen state-'+(status==='Spricht'?'speaking':status==='Hört zu'?'listening':status==='Denkt nach'?'thinking':'idle')} role="dialog" aria-modal="true" aria-label="NEXUS Sprachgespräch">
    <header><span><i/> NEXUS · SPRACHMODUS</span><time>{clock.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}</time><button onClick={onClose} aria-label="Gespräch beenden"><X size={21}/></button></header>
    <aside className="voice-info voice-tasks"><span>AUFGABEN</span><b>{tasks.length} offen</b>{tasks.slice(0,3).map(task=><p key={task.id}>{task.title}</p>)}{!tasks.length&&<p>Keine offenen Aufgaben</p>}</aside>
    <aside className="voice-info voice-weather"><span>WETTER · GÖRLITZ</span><b>{weather ? Math.round(weather.temp)+'°C' : '—'}</b><p>{weather?.description || (weatherFailed ? 'Nicht verfügbar' : 'Wird geladen…')}</p><span style={{marginTop:12}}>NÄCHSTER TERMIN</span><p>{nextEvent ? nextEvent.time+' · '+nextEvent.title : 'Kein Termin geplant'}</p></aside>
    <div className="voice-center"><div ref={orb} className={'voice-orb nexus-core ' + (status === 'Spricht' ? 'talking' : status === 'Hört zu' ? 'hearing' : '')} aria-hidden="true"><WaveRings/><div className="orb-ring"/><div className="orb-ring inner"/><div className="voice-core"/></div>
      <div className="voice-status" aria-live="polite">{status}</div>{error && <p role="alert">{error}</p>}
      {visual&&<VisualExplanation question={visual.question} answer={visual.answer}/>}
      <details className="voice-examples"><summary>Beispiele</summary><p>„Was steht heute an?“ · „Erstelle eine Aufgabe Mathe lernen.“ · „Stelle die Aufgabe Mathe lernen auf Stufe drei.“</p></details>
    </div>{spotifyLink && <a className="spotify-link" href={spotifyLink} target="_blank" rel="noreferrer">Spotify-Suche öffnen ↗</a>}{status === 'Wiedergabe starten' && <button onClick={()=>{audio.current?.play().catch(()=>setError('Wiedergabe fehlgeschlagen.'));}}>Stimme abspielen</button>}{status === 'Unterbrochen' && <button onClick={()=>{setError('');active.current=true;void speak(transcript || 'Hallo Boss, wie kann ich dir heute weiterhelfen?');}}>Erneut versuchen</button>}<button className="voice-stop" onClick={onClose}><Mic size={16}/> Gespräch beenden</button>
  </div>;
}
