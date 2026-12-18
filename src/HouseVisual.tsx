import { useId } from 'react';
export default function HouseVisual() {
  const id=useId().replace(/:/g,'');
  const front='M190 210 L320 125 L450 210 L450 355 L190 355 Z';
  const side='M450 210 L550 157 L550 300 L450 355 Z';
  const roof='M320 125 L420 72 L550 157 L450 210 Z';
  const labels=[['Dach',500,48,414,105],['Fenster',14,174,257,253],['Fassade',550,225,465,270],['Eingang',18,332,320,319]] as const;
  return <svg className="house-visual" viewBox="0 0 720 410" role="img" aria-label="Schematische Darstellung eines Beispielhauses mit Dach, Fenstern, Fassade und Eingang">
    <defs><clipPath id={id+'front'}><path d={front}/></clipPath><clipPath id={id+'side'}><path d={side}/></clipPath><clipPath id={id+'roof'}><path d={roof}/></clipPath></defs>
    <ellipse className="house-ground" cx="370" cy="355" rx="235" ry="33"/>
    <g className="house-build"><path className="house-line" d={front} pathLength="1"/><path className="house-line" d={side} pathLength="1"/><path className="house-line" d={roof} pathLength="1"/>
      {[['front',front],['side',side],['roof',roof]].map(([key])=><g key={key} clipPath={`url(#${id+key})`} className="house-grid">
        {Array.from({length:28},(_,i)=><path key={i} d={`M${150+i*16} 65 V370 M170 ${75+i*12} H565`}/>)}
      </g>)}
      <g className="house-details"><path d="M225 233h48v52h-48z M249 233v52 M225 259h48 M365 233h48v52h-48z M389 233v52 M365 259h48 M300 291h40v64h-40z M479 229l38-20v46l-38 20z"/></g>
    </g>
    {labels.map(([label,x,y,tx,ty],i)=><g key={label} className="house-label" style={{animationDelay:`${1.1+i*.24}s`}}>
      <path d={`M${x+45} ${y+15} L${tx} ${ty}`}/><circle cx={tx} cy={ty} r="4"/><rect x={x} y={y} width="90" height="30" rx="5"/><text x={x+45} y={y+20} textAnchor="middle">{label}</text>
    </g>)}
  </svg>;
}
