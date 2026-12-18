import { useId } from 'react';

const outline='M24 89 L22 70 Q20 61 14 53 L7 40 Q5 35 9 33 Q13 31 17 36 L28 48 L24 24 Q23 19 27 18 Q32 17 34 23 L39 39 L37 12 Q37 7 42 7 Q47 7 48 13 L50 36 L54 10 Q55 5 60 6 Q65 7 64 13 L62 39 L70 19 Q72 14 76 16 Q80 18 78 24 L72 48 Q80 41 85 43 Q91 46 86 52 L73 67 Q68 76 64 89 Z';
export default function HoloHand() {
  const clip=useId().replace(/:/g,'');
  const points=Array.from({length:13},(_,y)=>Array.from({length:13},(_,x)=>({x:x*7+(y%2?3.5:0),y:y*7})));
  return <svg className="holo-hand" viewBox="0 0 100 100" aria-hidden="true">
    <defs><clipPath id={clip}><path d={outline}/></clipPath></defs>
    <g clipPath={`url(#${clip})`}>
      <path d={outline} fill="#149aff" opacity=".14"/>
      {points.slice(0,-1).flatMap((row,y)=>row.slice(0,-1).map((p,x)=>{
        const q=points[y+1][x],r=points[y][x+1],s=points[y+1][x+1];
        return <path key={`${x}-${y}`} d={`M${p.x} ${p.y}L${r.x} ${r.y}L${s.x} ${s.y}L${q.x} ${q.y}Z M${p.x} ${p.y}L${s.x} ${s.y}`} fill="none" stroke="#68ceff" strokeWidth=".48" opacity=".75"/>;
      }))}
      {points.flatMap((row,y)=>row.map((p,x)=><circle key={`${x}-${y}`} cx={p.x} cy={p.y} r=".8" fill="#b2f6ff"/>))}
    </g><path d={outline} fill="none" stroke="#9beaff" strokeWidth="1"/>
  </svg>;
}
