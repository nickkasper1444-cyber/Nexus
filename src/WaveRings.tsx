import { useEffect, useRef } from 'react';

export default function WaveRings() {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const root = svg.current;
    if (!root) return;
    const bars = Array.from(root.querySelectorAll('line'));
    const orb = root.closest('.voice-orb') as HTMLElement | null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0, level = 0;
    const draw = (time: number) => {
      const raw = Number(orb?.style.getPropertyValue('--level')) || 0;
      const target = Math.max(0, Math.min(1, (raw - .025) / .975));
      level += (target - level) * (target > level ? .35 : .13);
      if (level < .006 && target === 0) level = 0;
      bars.forEach((bar, i) => {
        const angle = i / bars.length * Math.PI * 2 - Math.PI / 2;
        const wave = .48 + .27 * Math.sin(i * .28 + time / 170) + .25 * Math.sin(i * .53 - time / 230);
        const length = 2.2 + (reduced ? 0 : Math.sqrt(level) * (8 + 34 * wave));
        const radius = 43;
        bar.setAttribute('x1', String(50 + radius * Math.cos(angle)));
        bar.setAttribute('y1', String(50 + radius * Math.sin(angle)));
        bar.setAttribute('x2', String(50 + (radius + length) * Math.cos(angle)));
        bar.setAttribute('y2', String(50 + (radius + length) * Math.sin(angle)));
      });
      if (!reduced) frame = requestAnimationFrame(draw);
    };
    draw(0);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <svg ref={svg} className="wave-contours" viewBox="0 0 100 100" aria-hidden="true">
    {Array.from({length:96}, (_, i)=><line key={i} stroke="currentColor" strokeWidth=".65" strokeLinecap="round"/>)}
  </svg>;
}
