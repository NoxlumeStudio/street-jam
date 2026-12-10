export class Music {
 async start(muted){
   this.stop();
   const Audio = window.AudioContext || window.webkitAudioContext;
   this.ctx ||= Audio ? new Audio() : null;
   if(!this.ctx)return;
   await this.ctx.resume();
   this.bus=this.ctx.createGain();
   this.bus.gain.value=muted?0:0.7;
   this.bus.connect(this.ctx.destination);
   this.noise=this.ctx.createBuffer(1,this.ctx.sampleRate/4,this.ctx.sampleRate);
   const data=this.noise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 }
 stop(){if(this.bus){this.bus.disconnect();this.bus=null;}}
 mute(on){if(this.bus)this.bus.gain.setTargetAtTime(on?0:0.7,this.ctx.currentTime,.015);}
 tone(t,n,d,v,type='sine',end=n){
   if(!this.bus)return;
   const a=this.ctx, o=a.createOscillator(), g=a.createGain();
   o.type=type;o.frequency.setValueAtTime(n,t);o.frequency.exponentialRampToValueAtTime(end,t+d);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);
   o.connect(g).connect(this.bus);o.start(t);o.stop(t+d+.015);
 }
 hit(t,d,v,f){
   if(!this.bus)return;
   const a=this.ctx, s=a.createBufferSource(), filter=a.createBiquadFilter(), g=a.createGain();
   s.buffer=this.noise;filter.type='bandpass';filter.frequency.value=f;
   g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
   s.connect(filter).connect(g).connect(this.bus);s.start(t);s.stop(t+d);
 }
 voice(t,n){
   const a=this.ctx, o=a.createOscillator(), g=a.createGain();
   o.type='sawtooth';o.frequency.setValueAtTime(n,t);o.frequency.linearRampToValueAtTime(n*.88,t+.14);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.065,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.18);
   for(const f of [750,1250]){
     const filter=a.createBiquadFilter();filter.type='bandpass';filter.frequency.value=f;filter.Q.value=4;
     o.connect(filter).connect(g);
   }
   g.connect(this.bus);o.start(t);o.stop(t+.19);
 }
 feedback(result){
   if(!this.bus)return;
   const t=this.ctx.currentTime+.003;
   if(result==='MISS')this.hit(t,.045,.05,900);
   else this.tone(t,result==='PERFECT'?1046.5:783.99,.075,.065,'triangle');
 }
 schedule(i,t,parts,config,liveLinks){
   if(!this.bus)return;
   const bar=config.beatsPerBar*4, b=i%bar;
   const barIndex=Math.floor(i/bar)%config.loopBars;
   const [offset,chord]=config.chords[barIndex];
   const section=config.sections?.[Math.floor(barIndex*config.sections.length/config.loopBars)];
   const root=config.tonic+offset, midi=n=>440*2**((n-69)/12);
   const motif=[...chord,12];
   if((section?.kick??config.kick).includes(b))this.tone(t,105,.115,.20,'sine',43);
   if(config.hat.includes(b))this.hit(t,.035,.065,7200);
   if(parts.DRUM){
     if(b===4||b===bar-4)this.hit(t,.13,.22,1850);
     if((parts.DRUM.variant?[3,10,15]:[7,14]).includes(b))this.tone(t,116,.095,.13,'sine',46);
   }
   if(parts.BASS&&config.bass.includes((b+(parts.BASS.variant?1:0))%bar))
     this.tone(t,midi(root-12+(b===14?12:0)),.15,.11,parts.BASS.variant?'sine':'triangle');
   if(parts.SYNTH&&b%8===(parts.SYNTH.variant?5:2))for(const note of chord)
     this.tone(t,midi(root+12+note),.24,.022,section?.wave??config.wave);
   if(parts.MELODY&&config.lead.includes((b+(parts.MELODY.variant?2:0))%bar))
     this.tone(t,midi(root+24+motif[(b+Math.floor(i/bar))%4]),.13,.045,section?.wave??config.wave);
   if(parts.PERC&&b%4===3){
     this.hit(t,.075,.10,3300);this.tone(t,331,.08,.035,'triangle',130);
   }
   if(parts.VOICE&&(b===7||b===bar-1))this.voice(t,midi(root+12+(b===7?7:0)));
   if(parts.HARM&&b%8===0)for(const note of chord)
     this.tone(t,midi(root+12+note),.34,.022,'sine');
   if(parts.AUX&&b%8===5)this.tone(t,midi(root+31),.08,.035,'triangle');
   if(liveLinks&&b%8===4)this.tone(t,midi(root+24+(liveLinks>1?7:0)),.21,.05,'triangle');
 }
}
