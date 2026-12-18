export function canStreamSpeech() {
  return typeof MediaSource !== 'undefined' && MediaSource.isTypeSupported('audio/mpeg');
}

export function streamSpeech(response: Response, player: HTMLAudioElement,
  complete: (blob: Blob) => void, failed: (message: string) => void) {
  const media = new MediaSource();
  const url = URL.createObjectURL(media);
  player.src = url;
  media.addEventListener('sourceopen', () => {
    void (async () => {
      if (!response.body) throw new Error('Keine Audiodaten erhalten.');
      const buffer = media.addSourceBuffer('audio/mpeg');
      const reader = response.body.getReader();
      const chunks: BlobPart[] = [];
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        const chunk = new Uint8Array(value).buffer;
        chunks.push(chunk);
        await new Promise<void>((resolve, reject) => {
          const end = () => { buffer.removeEventListener('error', error); resolve(); };
          const error = () => { buffer.removeEventListener('updateend', end); reject(new Error('Audio konnte nicht geladen werden.')); };
          buffer.addEventListener('updateend', end, {once:true});
          buffer.addEventListener('error', error, {once:true});
          buffer.appendBuffer(chunk);
        });
      }
      if (media.readyState === 'open') media.endOfStream();
      complete(new Blob(chunks, {type:'audio/mpeg'}));
    })().catch(e => failed((e as Error).message));
  }, {once:true});
  return url;
}
