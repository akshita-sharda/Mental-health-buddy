import { Component,lazy,Suspense,useEffect,useId,useRef,useState,type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { scenePalette,useBuddy,type Mood } from '../lib/store';
import { haptic,useReducedMotion } from '../lib/hooks';
import type { BreathSignal } from '../lib/breathing.ts';
const Scene=lazy(()=>import('./CompanionScene'));
// Still version of the face (no WebGL, or reduced motion). It shows the mood without any movement.
const staticFaces: Record<Mood, { mouth: string; eyeRy: number; brow: number }> = {
  calm: { mouth: 'M140 164q10 9 20 0', eyeRy: 7, brow: 0 },
  happy: { mouth: 'M134 160q16 18 32 0', eyeRy: 7, brow: -4 },
  celebrating: { mouth: 'M130 158q20 24 40 0', eyeRy: 8, brow: -6 },
  concerned: { mouth: 'M140 172q10 -9 20 0', eyeRy: 6, brow: 10 },
  listening: { mouth: 'M143 166h14', eyeRy: 8, brow: 5 },
  sleepy: { mouth: 'M144 166q6 4 12 0', eyeRy: 2.5, brow: 2 },
};
function StaticSpirit() {
  const mood = useBuddy(s => s.mood);
  const color = useBuddy(s => s.color);
  const palette = scenePalette(mood, color);
  const face = staticFaces[mood];
  const id = useId();
  return (
    <svg viewBox="0 0 300 280" className="static-spirit" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#fff1e0" />
          <stop offset=".6" stopColor={palette[0]} />
          <stop offset="1" stopColor={palette[1]} />
        </radialGradient>
      </defs>
      <path d="M80 87Q48 11 70 28L115 65Q150 46 185 65L230 28Q252 11 220 87C277 163 224 236 150 239 76 236 23 163 80 87Z" fill={`url(#${id})`} />
      <ellipse cx="125" cy="142" rx="5" ry={face.eyeRy} fill="#2a1722" />
      <ellipse cx="175" cy="142" rx="5" ry={face.eyeRy} fill="#2a1722" />
      <path d={`M114 ${126 + face.brow / 2}L136 ${126 - face.brow / 2}M186 ${126 + face.brow / 2}L164 ${126 - face.brow / 2}`} stroke="#3a2330" strokeWidth="3" strokeLinecap="round" opacity=".55" />
      <path d={face.mouth} stroke="#3a2330" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
class SceneBoundary extends Component<{children:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true};}render(){return this.state.failed?<StaticSpirit/>:this.props.children;}}
export default function Companion({className='',bubble=false,breath=null}:{className?:string;bubble?:boolean;breath?:BreathSignal|null}){
 const name=useBuddy(s=>s.name);const typing=useBuddy(s=>s.typing);const thinking=useBuddy(s=>s.thinking);const mood=useBuddy(s=>s.mood);const reduced=useReducedMotion();const ref=useRef<HTMLDivElement>(null);const [active,setActive]=useState(true);const [hug,setHug]=useState(false);const [message,setMessage]=useState('');const taps=useRef(0);const press=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const [webgl]=useState(()=>{try{const canvas=document.createElement('canvas');const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');const supported=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();return supported;}catch{return false;}});
 useEffect(()=>{const node=ref.current;if(!node)return;let inView=true;const sync=()=>setActive(inView&&!document.hidden);const observer=new IntersectionObserver(([e])=>{inView=e.isIntersecting;sync();});observer.observe(node);document.addEventListener('visibilitychange',sync);return()=>{observer.disconnect();document.removeEventListener('visibilitychange',sync);clearTimeout(press.current);clearTimeout(timer.current);};},[]);
 useEffect(()=>{if(!bubble||reduced)return;let i=0;const messages=["i'm here if you want to talk.",'no pressure. take your time.','a small pause counts, too.'];const interval=setInterval(()=>{setMessage(messages[i++%messages.length]);timer.current=setTimeout(()=>setMessage(''),4500);},18000);return()=>{clearInterval(interval);clearTimeout(timer.current);};},[bubble,reduced]);
 function say(text:string){clearTimeout(timer.current);setMessage(text);timer.current=setTimeout(()=>{setMessage('');setHug(false);},3400);}
 function cuddle(){haptic(25);setHug(true);say('a little warmth, just for you.');}
 return <div ref={ref} className={`companion-stage ${className} ${hug?'is-hugging':''} ${typing||thinking?'energized':''}`} data-expression={mood}><div className="companion-halo"/><div className="orbit orbit-one"/><div className="orbit orbit-two"/><motion.div className="companion-render" animate={reduced?{}:{scale:hug?1.13:1,rotate:hug?-5:0}} transition={{type:'spring',stiffness:120,damping:12}}><SceneBoundary>{webgl&&!reduced?<Suspense fallback={<StaticSpirit/>}><Scene active={active} reduced={reduced} energy={typing||thinking||hug} breath={breath}/></Suspense>:<StaticSpirit/>}</SceneBoundary></motion.div><button className="companion-touch" onContextMenu={e=>e.preventDefault()} aria-label={`Say hello to ${name}. Hold for a hug.`} onPointerDown={()=>{press.current=setTimeout(cuddle,650);}} onPointerUp={()=>clearTimeout(press.current)} onPointerCancel={()=>clearTimeout(press.current)} onPointerLeave={()=>clearTimeout(press.current)} onClick={()=>{haptic();taps.current++;if(taps.current>=4){say('hehe. okay, you got me.');taps.current=0;}else if(!hug)say('hey, you.');}} onKeyDown={e=>{if(e.key==='h'){e.preventDefault();cuddle();}}}/><div className="companion-floor"/>{message&&<motion.div key={message} className="spirit-bubble" role="status" initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}}>{message}</motion.div>}<span className="companion-caption">{thinking?'finding the words…':typing?'listening, at your pace':name.toLowerCase()+', right here'}</span></div>;
}
