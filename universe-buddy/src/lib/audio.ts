// On-device synthetic ambience. Audio only starts after a user gesture.
export type Soundscape = 'rain'|'forest'|'lofi'|'ocean';
export class AmbientAudio {
 private context:AudioContext|null=null;private gain:GainNode|null=null;private nodes:AudioScheduledSourceNode[]=[];private generation=0;
 async play(kind:Soundscape,volume=.3){const generation=++this.generation;await this.stopCurrent();if(generation!==this.generation)return;const ctx=new AudioContext();this.context=ctx;await ctx.resume();if(this.context!==ctx||generation!==this.generation){await ctx.close().catch(()=>{});return;}const gain=ctx.createGain();gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(volume*.25,ctx.currentTime+.7);gain.connect(ctx.destination);this.gain=gain;
 if(kind==='lofi'){for(const hz of [130.81,164.81,196,246.94]){const osc=ctx.createOscillator(),amp=ctx.createGain();osc.type='sine';osc.frequency.value=hz;amp.gain.value=.075;osc.connect(amp).connect(gain);osc.start();this.nodes.push(osc);}return;}
 const buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=buffer.getChannelData(0);let previous=0;for(let i=0;i<data.length;i++){const white=Math.random()*2-1;previous=(previous+.025*white)/1.025;data[i]=kind==='rain'?white*.4:previous*5;}
 const noise=ctx.createBufferSource();noise.buffer=buffer;noise.loop=true;const filter=ctx.createBiquadFilter();filter.type=kind==='rain'?'lowpass':'bandpass';filter.frequency.value=kind==='rain'?1600:kind==='forest'?1500:450;filter.Q.value=.4;const texture=ctx.createGain();texture.gain.value=.7;noise.connect(filter).connect(texture).connect(gain);noise.start();this.nodes.push(noise);
 if(kind==='ocean'){const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.frequency.value=.12;depth.gain.value=.3;lfo.connect(depth).connect(texture.gain);lfo.start();this.nodes.push(lfo);}
 if(kind==='forest'){for(const hz of [1300,2200]){const chirp=ctx.createOscillator(),amp=ctx.createGain(),lfo=ctx.createOscillator(),depth=ctx.createGain();chirp.frequency.value=hz;amp.gain.value=.008;lfo.frequency.value=hz===1300?.42:.29;depth.gain.value=.008;lfo.connect(depth).connect(amp.gain);chirp.connect(amp).connect(gain);chirp.start();lfo.start();this.nodes.push(chirp,lfo);}}
 }
 /** Gently lowers the sound to silence over `seconds`, then stops. A newer play/stop call wins. */
 async fadeOutAndStop(seconds=10){const ctx=this.context,gain=this.gain;if(!ctx||!gain)return;const generation=this.generation;const now=ctx.currentTime;gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(gain.gain.value,now);gain.gain.linearRampToValueAtTime(0,now+seconds);await new Promise<void>(resolve=>setTimeout(resolve,seconds*1000+150));if(generation===this.generation)await this.stop();}
 volume(value:number){if(this.context&&this.gain)this.gain.gain.setTargetAtTime(value*.25,this.context.currentTime,.1);}
 async stop(){++this.generation;await this.stopCurrent();}
 private async stopCurrent(){const ctx=this.context;this.context=null;this.gain=null;this.nodes.forEach(n=>{try{n.stop();}catch{}});this.nodes=[];if(ctx&&ctx.state!=='closed')await ctx.close().catch(()=>{});}
}
