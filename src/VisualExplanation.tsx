import { useEffect, useId, useState } from 'react';
import { Box, Brain, Cog, FileText, Globe, House, Layers, Leaf, Sun, Cpu, Waves, Zap, X } from 'lucide-react';
import HouseVisual from './HouseVisual';
import './visuals.css';

type Node={label:string;detail:string;icon:string};
type Visual={type:'house'|'process'|'cycle'|'structure'|'comparison';title:string;nodes?:Node[]};
const cache=new Map<string,Promise<Visual|null>>();
const icons:Record<string,typeof Box>={house:House,sun:Sun,globe:Globe,cpu:Cpu,leaf:Leaf,brain:Brain,layers:Layers,zap:Zap,box:Box,water:Waves,cog:Cog,file:FileText};
function getVisual(question:string,answer:string) {
  if(/hausaufbau|aufbau (?:eines |des |dem )?hauses|wie ist (?:das |ein )?haus aufgebaut/i.test(question))
    return Promise.resolve<Visual>({type:'house',title:'Aufbau eines Beispielhauses'});
  const key=question+'\n'+answer;
  if(!cache.has(key)) {
    const request=fetch('/api/visuals',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:question.slice(0,3000),answer:answer.slice(0,12000)})})
      .then(r=>r.ok?r.json():null).then(data=>data?.visual as Visual|null).catch(()=>null);
    cache.set(key,request);
    if(cache.size>100)cache.delete(cache.keys().next().value!);
  }
  return cache.get(key)!;
}
function Diagram({visual}:{visual:Visual}) {
  const id=useId().replace(/:/g,'');const nodes=(visual.nodes||[]).slice(0,6);const n=nodes.length;
  if(n<2)return null;
  const positions=nodes.map((_,i)=>{
    if(visual.type==='cycle') {const a=-Math.PI/2+i*2*Math.PI/n;return [360+210*Math.cos(a),185+120*Math.sin(a)];}
    if(visual.type==='structure')return i===0?[360,68]:[80+(i-.5)*560/(n-1),245];
    const cols=n>3?3:n;return [360+(i%cols-(cols-1)/2)*215, n>3?95+Math.floor(i/cols)*175:180];
  });
  const edges=visual.type==='structure'?nodes.slice(1).map((_,i)=>[0,i+1]):nodes.slice(1).map((_,i)=>[i,i+1]);
  if(visual.type==='cycle')edges.push([n-1,0]);
  return <svg className="concept-visual" viewBox="0 0 720 380" role="img" aria-label={visual.title}>
    <defs><marker id={id} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#56d9ff"/></marker></defs>
    {edges.map(([a,b],i)=><path key={i} className="concept-edge" d={`M${positions[a][0]} ${positions[a][1]} L${positions[b][0]} ${positions[b][1]}`} markerEnd={`url(#${id})`} style={{animationDelay:`${i*.16}s`}}/>)}
    {nodes.map((node,i)=>{const [x,y]=positions[i],Icon=icons[node.icon]||Box;return <g key={i} className="concept-node" style={{animationDelay:`${.2+i*.18}s`}}>
      <rect x={x-76} y={y-43} width="152" height="86" rx="12"/>
      <Icon x={x-12} y={y-35} width={24} height={24} color="#7ae7ff"/>
      <text x={x} y={y+6} textAnchor="middle">{node.label.slice(0,24)}</text>
      <text className="concept-detail" x={x} y={y+24} textAnchor="middle">{node.detail.slice(0,25)}{node.detail.length>25?'…':''}</text>
    </g>;})}
  </svg>;
}
export default function VisualExplanation({question,answer}:{question:string;answer:string}) {
  const [visual,setVisual]=useState<Visual|null>(null),[closed,setClosed]=useState(false);
  useEffect(()=>{
    let active=true;setVisual(null);setClosed(false);
    if(question.trim().length<12||answer.includes('```'))return;
    void getVisual(question,answer).then(v=>{if(active)setVisual(v);});return()=>{active=false;};
  },[question,answer]);
  if(!visual||closed)return null;
  return <section className="visual-explanation"><header><div><small>NEXUS · VISUELLE ERKLÄRUNG</small><h3>{visual.title}</h3></div><button onClick={()=>setClosed(true)} aria-label="Visualisierung schließen"><X size={16}/></button></header>
    {visual.type==='house'?<HouseVisual/>:<Diagram visual={visual}/>}</section>;
}
