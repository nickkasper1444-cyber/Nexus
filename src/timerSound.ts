let audioContext:AudioContext|null=null;
export function prepareTimerSound() {
  try {audioContext ||= new AudioContext();void audioContext.resume();} catch {}
}
export function playTimerSound(kind:'timer'|'reminder'='timer') {
  try {
    prepareTimerSound();
    const context=audioContext!;
    const notes=kind==='reminder'?[880,660,880,0,880,660,880]:[523,659,784,1047,784,1047];
    notes.forEach((frequency,i)=>{
      if(!frequency)return;
      const tone=context.createOscillator(), gain=context.createGain();
      const start=context.currentTime+i*.29;
      tone.type='sine';tone.frequency.value=frequency;gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(.38,start+.025);gain.gain.setValueAtTime(.32,start+.12);
      gain.gain.exponentialRampToValueAtTime(.001,start+.26);
      tone.connect(gain);gain.connect(context.destination);tone.start(start);tone.stop(start+.28);
    });
  } catch { /* The browser may not support audio output. */ }
}
