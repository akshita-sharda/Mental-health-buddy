import { useEffect, useState } from 'react';
import { useBuddy } from './store';
export function useReducedMotion(){const preference=useBuddy(s=>s.reduceMotion);const [system,setSystem]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);useEffect(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setSystem(q.matches);q.addEventListener('change',change);return()=>q.removeEventListener('change',change);},[]);return preference||system;}
export const haptic=(length=12)=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!useBuddy.getState().reduceMotion)navigator.vibrate?.(length);};
