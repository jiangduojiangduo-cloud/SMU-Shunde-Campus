/* ================= multiplayer: zero-server WSS MQTT sync, 3D student avatars, chat & co-op ================= */
const MP_RELAYS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const MP_OUTFITS=[
 {zh:'白大褂',en:'Lab Coat',top:[.84,.86,.83],bot:[.18,.22,.30],acc:[.24,.48,.76],pack:[.26,.32,.42],dot:'#e4e8e2'},
 {zh:'南医蓝',en:'SMU Blue',top:[.18,.42,.72],bot:[.20,.22,.27],acc:[.82,.84,.80],pack:[.55,.42,.26],dot:'#4a90e2'},
 {zh:'砖红卫衣',en:'Crimson',top:[.72,.24,.22],bot:[.18,.20,.25],acc:[.86,.82,.72],pack:[.22,.24,.28],dot:'#d9534f'},
 {zh:'松绿外套',en:'Pine',top:[.20,.54,.36],bot:[.38,.34,.25],acc:[.84,.82,.74],pack:[.18,.24,.34],dot:'#3cb371'},
 {zh:'暖金外套',en:'Gold',top:[.78,.58,.20],bot:[.20,.22,.26],acc:[.88,.86,.78],pack:[.26,.22,.20],dot:'#e0b04a'},
 {zh:'紫荆卫衣',en:'Purple',top:[.54,.30,.64],bot:[.19,.20,.26],acc:[.88,.84,.86],pack:[.68,.64,.56],dot:'#a569bd'}
];
/* 12-bone upright human skeleton (~1.72m tall) reusing the mon shader */
const HBONE={root:[-1,0,0,.90],chest:[0,0,0,.08],head:[1,0,.01,.52],armL:[1,-.22,0,.44],foreL:[3,0,0,-.29],armR:[1,.22,0,.44],foreR:[5,0,0,-.29],legL:[0,-.11,0,-.02],shinL:[7,0,0,-.44],legR:[0,.11,0,-.02],shinR:[9,0,0,-.44],pack:[1,0,-.15,.26]},HBN=Object.keys(HBONE),HNB=HBN.length;
const PCLIPS={
 idle(t){const b=Math.sin(t*2.1);return{dz:b*.006,root:[0,0,0],chest:[.02+b*.01,0,0],head:[0,0,Math.sin(t*.7)*.08],armL:[.04+b*.02,.05,0],armR:[.04-b*.02,-.05,0],foreL:[-.12,0,0],foreR:[-.12,0,0],legL:[0,0,0],legR:[0,0,0],shinL:[0,0,0],shinR:[0,0,0],pack:[0,0,0]}},
 walk(t,p){const s=Math.sin(p),c=Math.cos(p);return{dz:-.025*Math.abs(s),root:[.04,c*.025,-s*.06],chest:[.06,-c*.02,s*.10],head:[-.04,0,0],armL:[.42*s,.06,0],armR:[-.42*s,-.06,0],foreL:[-.22-.12*Math.max(0,-s),0,0],foreR:[-.22-.12*Math.max(0,s),0,0],legL:[-.48*s,0,0],legR:[.48*s,0,0],shinL:[.06+.52*Math.max(0,c),0,0],shinR:[.06+.52*Math.max(0,-c),0,0],pack:[0,0,0]}},
 run(t,p){const s=Math.sin(p),c=Math.cos(p);return{dz:-.06+.035*Math.cos(2*p),root:[.14,c*.035,-s*.10],chest:[.16,-c*.03,s*.16],head:[-.16,0,0],armL:[.82*s-.18,.08,0],armR:[-.82*s-.18,-.08,0],foreL:[-.95,0,0],foreR:[-.95,0,0],legL:[-.84*s-.10,0,0],legR:[.84*s-.10,0,0],shinL:[.18+1.05*Math.max(0,c),0,0],shinR:[.18+1.05*Math.max(0,-c),0,0],pack:[.04,0,0]}}
};
class AvatarRig{
 constructor(){this.M=new Float32Array(16*16);for(let i=0;i<16;i++)this.M[i*16]=this.M[i*16+5]=this.M[i*16+10]=this.M[i*16+15]=1;this.t=Math.random()*20;this.ph=0;this.w={};this.x=this.y=this.z=this.h=this.pitch=0}
 update(dt,sp,torch,crouch){this.t+=dt;const clip=sp>4.8?'run':sp>.35?'walk':'idle',e=1-Math.exp(-dt*10);if(!Object.keys(this.w).length)this.w[clip]=1;
  for(const c in PCLIPS){const v=this.w[c]||0,n=v+((c==clip?1:0)-v)*e;if(n>.005)this.w[c]=n;else delete this.w[c]}
  const stride=1.6+1.2*clamp((sp-2)/4,0,1);this.ph+=sp*dt/stride*TAU;
  const P={dz:0};for(const b of HBN)P[b]=[0,0,0];let W=0;for(const c in this.w)W+=this.w[c];
  for(const c in this.w){const q=PCLIPS[c](this.t,this.ph),w=this.w[c]/W;P.dz+=q.dz*w;for(const b in q)if(b!='dz')for(let i=0;i<3;i++)P[b][i]+=q[b][i]*w}
  if(crouch){P.dz-=.32;P.chest[0]+=.32;P.legL[0]-=.55;P.shinL[0]+=.95;P.legR[0]-=.55;P.shinR[0]+=.95}
  P.head[0]+=clamp(-this.pitch*.6,-.5,.5);
  if(torch){P.armR[0]=-1.05+clamp(-this.pitch*.7,-.5,.5);P.foreR[0]=-.35}
  const T=new Float32Array(16),L=new Float32Array(16),s=Math.sin(this.h),c=Math.cos(this.h),base=[c,-s,0,0,s,c,0,0,0,0,1,0,this.x,this.y,this.z,1];
  HBN.forEach((b,i)=>{const[p,ox,oy,oz]=HBONE[b],[pt,rl,yw]=P[b],cp=Math.cos(pt),sp2=-Math.sin(pt),cr=Math.cos(rl),sr=Math.sin(rl),cy=Math.cos(yw),sy=-Math.sin(yw);
   L.set([cy*cr-sy*sp2*sr,sy*cr+cy*sp2*sr,-cp*sr,0,-sy*cp,cy*cp,sp2,0,cy*sr+sy*sp2*cr,sy*sr-cy*sp2*cr,cp*cr,0,ox,oy,oz+(i?0:P.dz),1]);
   if(p<0)mul4(base,L,this.M,0);else{T.set(this.M.subarray(p*16,p*16+16));mul4(T,L,this.M,i*16)}})}
}
let PLR_VAO=[],PLR_N=0;
function buildPlayerMeshes(){
 PLR_VAO=[];const skin=[.82,.68,.56],hair=[.13,.11,.10],shoe=[.82,.82,.80],dark=[.14,.15,.16],lamp=[1,.92,.65];
 for(let oi=0;oi<MP_OUTFITS.length;oi++){
  const O=MP_OUTFITS[oi],P=[],N=[],C=[],I=[],R=rng(71+oi*13);
  const box=(bn,a,b,wa,da,wb,db,col,e=0)=>{const bi=HBN.indexOf(bn),q=[[-1,-1],[1,-1],[1,1],[-1,1]],B=q.map(([u,v])=>[a[0]+u*wa,a[1]+v*da,a[2]]),T=q.map(([u,v])=>[b[0]+u*wb,b[1]+v*db,b[2]]),f=(...p)=>{const u=p[1].map((v,k)=>v-p[0][k]),w=p[3].map((v,k)=>v-p[0][k]);let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n)||1,k0=P.length/3,j=.93+R()*.14;n=n.map(v=>v/l);for(const v of p){P.push(...v);N.push(...n,bi);C.push(...col.map(c=>e?c:c*j),e)}I.push(k0,k0+1,k0+2,k0,k0+2,k0+3)};
   for(let k=0;k<4;k++){const m=(k+1)%4;f(B[k],B[m],T[m],T[k])}f(T[0],T[1],T[2],T[3]);f(B[3],B[2],B[1],B[0])};
  box('root',[0,0,-.06],[0,0,.11],.17,.11,.16,.11,O.bot);
  box('chest',[0,0,0],[0,0,.49],.17,.11,.20,.12,O.top);
  box('chest',[0,.112,.14],[0,.115,.46],.045,.012,.06,.012,O.acc); /* collar/shirt front */
  box('head',[0,0,-.03],[0,0,.06],.055,.055,.06,.06,skin);
  box('head',[0,0,.05],[0,0,.28],.105,.105,.105,.105,skin);
  box('head',[0,-.015,.22],[0,-.015,.315],.112,.116,.106,.11,hair); /* hair top */
  box('head',[0,-.075,.08],[0,-.075,.24],.11,.045,.11,.045,hair); /* hair back */
  for(const s of[-1,1])box('head',[s*.042,.106,.165],[s*.042,.106,.195],.014,.005,.014,.005,dark); /* eyes */
  box('pack',[0,0,-.18],[0,0,.18],.14,.08,.13,.07,O.pack);
  for(const S of['L','R']){
   box('arm'+S,[0,0,-.30],[0,0,.04],.058,.058,.065,.065,O.top);
   box('fore'+S,[0,0,-.24],[0,0,.02],.048,.048,.054,.054,O.top);
   box('fore'+S,[0,0,-.32],[0,0,-.23],.042,.042,.045,.045,skin);
   box('leg'+S,[0,0,-.45],[0,0,.03],.065,.070,.076,.080,O.bot);
   box('shin'+S,[0,0,-.39],[0,0,.02],.054,.058,.064,.068,O.bot);
   box('shin'+S,[0,.035,-.45],[0,.035,-.38],.060,.115,.056,.095,shoe);
  }
  /* handheld torch in right hand */
  box('foreR',[0,.05,-.29],[0,.16,-.29],.024,.024,.026,.026,dark);
  box('foreR',[0,.16,-.29],[0,.18,-.29],.025,.025,.025,.025,lamp,1);
  const v=gl.createVertexArray();gl.bindVertexArray(v);const at=(l,n,d)=>{buf(gl.ARRAY_BUFFER,new Float32Array(d));gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)};at(0,3,P);at(1,4,N);at(2,4,C);buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I));gl.bindVertexArray(null);
  PLR_VAO.push(v);PLR_N=I.length;
 }
}
/* ---- pure-JS MQTT 3.1.1 over WebSocket ---- */
const MP_TE=new TextEncoder(),MP_TD=new TextDecoder();
const mqLen=n=>{const o=[];do{let b=n%128;n=Math.floor(n/128);if(n>0)b|=128;o.push(b)}while(n>0);return o};
const mqStr=s=>{const b=MP_TE.encode(s);return[b.length>>8,b.length&255,...b]};
const mqPkt=(h,body)=>new Uint8Array([h,...mqLen(body.length),...body]);
function randCode(n=6){const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<n;i++)s+=c[Math.random()*c.length|0];return s}
function randId(){return Math.random().toString(36).slice(2,10)}

const MP={
 on:false,state:'off',room:'',id:randId(),nick:'',outfit:0,ws:null,relayIdx:0,pingT:0,pubT:0,reconnT:0,
 peers:new Map(),pings:[],chatLog:[],chatOpen:false,panelOpen:false,tags:[],
 init(){
  try{
   this.nick=localStorage.getItem('shunde-nick')||'';
   this.outfit=+(localStorage.getItem('shunde-outfit')??(Math.random()*MP_OUTFITS.length|0))%MP_OUTFITS.length;
  }catch{}
  if(!this.nick)this.nick='SMU-'+this.id.slice(0,4).toUpperCase();
  const q=new URLSearchParams(location.search),r=(q.get('room')||(location.hash.match(/room=([A-Za-z0-9_-]+)/)||[])[1]||'').toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,12);
  this.room=r||randCode(6);
  const ni=$('#mp-nick'),ri=$('#mp-room');
  if(ni)ni.value=this.nick;
  if(ri)ri.value=this.room;
  if(r)this.panelOpen=true;
  this.bindUI();
  this.refreshUI();
  setInterval(()=>{if(this.state=='ready'){try{this.ws&&this.ws.readyState===1&&this.ws.send(new Uint8Array([0xC0,0x00]))}catch{}this.sendPose()}},4500);
  addEventListener('pagehide',()=>this.disconnect(true));
 },
 initGL(){buildPlayerMeshes()},
 bindUI(){
  $('#go3').onclick=()=>{this.panelOpen=!this.panelOpen;this.refreshUI()};
  $('#mp-nick').addEventListener('input',e=>{this.nick=e.target.value.trim().slice(0,16)||('SMU-'+this.id.slice(0,4).toUpperCase());try{localStorage.setItem('shunde-nick',this.nick)}catch{}});
  $('#mp-room').addEventListener('input',e=>{const v=e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,12);e.target.value=v;if(v)this.room=v});
  $('#mp-rand').onclick=()=>{this.room=randCode(6);$('#mp-room').value=this.room;this.refreshUI()};
  $('#mp-outfit').onclick=()=>{this.outfit=(this.outfit+1)%MP_OUTFITS.length;try{localStorage.setItem('shunde-outfit',this.outfit)}catch{};this.refreshUI()};
  $('#mp-copy').onclick=()=>{const u=this.inviteUrl();if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(()=>this.flashStatus(tr('已复制邀请链接！发给好友即可同屏联机。','Invite link copied! Share it with friends.'))).catch(()=>this.flashStatus(u));else this.flashStatus(u)};
  $('#mp-shift').onclick=()=>this.joinMode('shift');
  $('#mp-walk').onclick=()=>this.joinMode('walk');
  $('#mp-leave').onclick=()=>{this.disconnect();this.refreshUI()};
  $('#t-chat').addEventListener('pointerdown',e=>{e.preventDefault();this.openChat()});
  $('#chat-form').addEventListener('submit',e=>{e.preventDefault();this.submitChat()});
  $('#chat-in').addEventListener('keydown',e=>{e.stopPropagation();if(e.code=='Escape'){e.preventDefault();this.closeChat()}});
 },
 inviteUrl(){const u=new URL(location.href);u.searchParams.set('room',this.room);u.hash='';return u.toString()},
 flashStatus(txt){const e=$('#mp-st');if(!e)return;e.textContent=txt;clearTimeout(this._ft);this._ft=setTimeout(()=>this.refreshUI(),3200)},
 joinMode(m){
  const rv=$('#mp-room').value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,12);
  this.room=rv||randCode(6);$('#mp-room').value=this.room;
  const nv=$('#mp-nick').value.trim().slice(0,16);
  if(nv){this.nick=nv;try{localStorage.setItem('shunde-nick',nv)}catch{}}
  try{history.replaceState(null,'','?room='+encodeURIComponent(this.room))}catch{}
  const fresh=!begun||over||mode!=m;
  if(m=='shift'){if(fresh)startShift()}
  else{if(fresh){startWalk();if(!begun)reset()}}
  if(fresh&&!LV){me.x=START.x+(Math.random()-.5)*4.2;me.y=START.y+(Math.random()-.5)*2.0;for(const k in was)was[k]=me[k]}
  begun=true;
  this.connect();
  this.panelOpen=false;
  this.refreshUI();
  play();
 },
 topic(){return'smu-shunde/v1/'+this.room},
 connect(retryIdx=0){
  this.closeWS();
  this.on=true;this.state='connecting';this.relayIdx=retryIdx;this.peers.clear();
  clearTimeout(this.reconnT);
  const url=MP_RELAYS[retryIdx%MP_RELAYS.length];
  let opened=false;
  try{
   const ws=this.ws=new WebSocket(url,'mqtt');ws.binaryType='arraybuffer';
   const timeout=setTimeout(()=>{if(!opened&&this.ws===ws){ws.close()}},5500);
   ws.onopen=()=>{
    opened=true;clearTimeout(timeout);
    const cid='smu_'+this.id+'_'+Math.random().toString(36).slice(2,6);
    const will=JSON.stringify({t:'lv',id:this.id});
    const body=[0,4,77,81,84,84,4,0x06,0,30,...mqStr(cid),...mqStr(this.topic()),...mqStr(will)];
    ws.send(mqPkt(0x10,body));
   };
   ws.onmessage=ev=>{if(ev.data instanceof ArrayBuffer)this.onBin(ev.data)};
   ws.onerror=()=>{};
   ws.onclose=()=>{
    clearTimeout(timeout);
    if(this.ws!==ws)return;
    this.ws=null;
    if(!this.on)return;
    this.state='connecting';this.refreshUI();
    this.reconnT=setTimeout(()=>{if(this.on)this.connect((this.relayIdx+1)%MP_RELAYS.length)},opened?2500:800);
   };
  }catch{
   this.state='error';this.refreshUI();
  }
  this.refreshUI();
 },
 closeWS(){
  clearTimeout(this.reconnT);
  if(this.ws){
   const w=this.ws;this.ws=null;
   try{if(w.readyState===1){this.rawPub({t:'lv',id:this.id},w);w.send(new Uint8Array([0xE0,0x00]))}w.close()}catch{}
  }
 },
 disconnect(silent){
  this.on=false;this.state='off';this.closeWS();this.peers.clear();this.clearTags();this.closeChat();
  if(!silent){this.addChat('sys',tr('已断开多人联机。','Disconnected from multiplayer.'));this.refreshUI()}
 },
 rawPub(obj,ws=this.ws){
  if(!ws||ws.readyState!==1)return;
  const body=[...mqStr(this.topic()),...MP_TE.encode(JSON.stringify(obj))];
  ws.send(mqPkt(0x30,body));
 },
 send(obj){if(this.state=='ready')this.rawPub({...obj,id:this.id})},
 onBin(ab){
  const u=new Uint8Array(ab);let i=0;
  while(i<u.length){
   const h=u[i++],type=h>>4;let mul=1,len=0,b;
   do{if(i>=u.length)return;b=u[i++];len+=(b&127)*mul;mul*=128}while(b&128);
   const end=i+len;if(end>u.length)return;
   if(type==2&&u[i+1]===0){
    /* CONNACK OK -> subscribe */
    this.ws.send(mqPkt(0x82,[0,1,...mqStr(this.topic()),0]));
    this.state='ready';this.pingT=0;this.pubT=0;
    this.send({t:'hi',n:this.nick,o:this.outfit,m:mode});
    this.addChat('sys',tr(`已加入联机房间 ${this.room}，按 Enter 键聊天。`,`Joined room ${this.room}. Press Enter to chat.`));
    this.refreshUI();
   }else if(type==3){
    const tl=(u[i]<<8)|u[i+1],qos=(h>>1)&3,p=i+2+tl+(qos?2:0);
    if(p<=end)this.onMsg(MP_TD.decode(u.subarray(p,end)));
   }
   i=end;
  }
 },
 onMsg(str){
  let d;try{d=JSON.parse(str)}catch{return}
  if(!d||!d.id||d.id==this.id)return;
  const now=performance.now();
  if(d.t=='lv'){
   const old=this.peers.get(d.id);
   if(old){this.peers.delete(d.id);this.addChat('sys',tr(`${old.n} 离开了房间`,`${old.n} left the room`));this.refreshUI()}
   return;
  }
  let p=this.peers.get(d.id);
  const isNew=!p;
  if(isNew){
   p={id:d.id,n:String(d.n||'SMU').slice(0,16),o:(d.o|0)%MP_OUTFITS.length,x:me.x,y:me.y,z:0,tx:me.x,ty:me.y,tz:0,h:0,th:0,p:0,sp:0,lv:'',torch:0,m:d.m||'walk',seen:now,rig:new AvatarRig(),bub:'',bubT:0,hasPos:false};
   this.peers.set(d.id,p);
  }
  p.seen=now;
  if(d.n)p.n=String(d.n).slice(0,16);
  if(d.o!==undefined)p.o=Math.abs(d.o|0)%MP_OUTFITS.length;
  if(d.m)p.m=d.m;
  if(d.t=='hi'){
   if(isNew){this.addChat('sys',tr(`${p.n} 加入了校园`,`${p.n} joined the campus`));this.refreshUI()}
   /* reply with our current pose & co-op shift state */
   this.sendPose(true);
   if(mode=='shift'&&S)this.send({t:'st',on:AREA.slice(0,6).map(a=>a.on?1:0),cctv:S.cctv?1:0});
  }else if(d.t=='p'){
   if(!p.hasPos){p.x=p.tx=d.x;p.y=p.ty=d.y;p.z=p.tz=d.z;p.h=p.th=d.h;p.hasPos=true;p.rig.x=d.x;p.rig.y=d.y;p.rig.z=d.z;p.rig.h=d.h}
   else{p.tx=d.x;p.ty=d.y;p.tz=d.z;p.th=d.h}
   p.p=d.p||0;p.sp=d.sp||0;p.lv=d.lv||'';p.torch=d.tr?1:0;p.cr=d.cr?1:0;
   if(isNew)this.refreshUI();
  }else if(d.t=='ch'&&d.s){
   const txt=String(d.s).slice(0,120);
   p.bub=txt;p.bubT=now+5500;
   this.addChat('msg',txt,p.n,MP_OUTFITS[p.o].dot);
   if(snd)fx('page');
  }else if(d.t=='fl'){
   spawnFlare(d.x,d.y,d.z,d.vx||0,d.vy||0,d.vz||0,d.lv||'',true);
   this.addChat('sys',tr(`${p.n} 投掷了声光诱饵！`,`${p.n} tossed a decoy flare!`));
  }else if(d.t=='ln'){
   spawnLantern(d.x,d.y,d.z||0,d.lv||'',true);
   this.addChat('sys',tr(`${p.n} 部署了便携应急灯（临时安全区）！`,`${p.n} deployed a safe lantern!`));
  }else if(d.t=='fb'){
   const myLv=LV?LV.key:'';
   if(d.lv==myLv&&Math.hypot((d.x||0)-me.x,(d.y||0)-me.y)<28){triggerFlashFX();if(S&&S.g.st=='hunt'){S.g.st='flee';fx('repel')}}
   this.addChat('sys',tr(`${p.n} 引爆了紫外闪光弹！`,`${p.n} fired a UV flashbang!`));
  }else if(d.t=='cr'){
   this.addChat('sys',tr(`${p.n} 开启了补给箱：${d.zh||''}`,`${p.n} looted a crate: ${d.en||''}`));
  }else if(d.t=='pg'){
   this.pings.push({x:d.x,y:d.y,z:d.z||1.5,lv:d.lv||'',who:p.n,t:now+7500});
   if(snd)fx('beep');
   const b=d.lv&&PLACES[d.lv];
   this.addChat('sys',tr(`⚡ ${p.n} 发出集合信号${b?'（'+pn(b)+'）':''}！`,`⚡ ${p.n} sent a team ping${b?' ('+pn(b)+')':''}!`));
  }else if(d.t=='ct'){
   this.addChat('sys',tr(`⚠️ ${p.n} 在黑暗中遭遇了袭击！`,`⚠️ ${p.n} was caught in the dark!`));
  }else if(d.t=='pw'&&mode=='shift'&&S&&!S.win){
   const a=AREA[d.i];if(a&&!a.on){powerOn(a,true,p.n)}
  }else if(d.t=='cctv'&&mode=='shift'&&S&&!S.cctv){
   S.cctv=true;fx('unlock');
   this.addChat('sys',tr(`${p.n} 启动了行政楼监控系统！`,`${p.n} started the security cameras!`));
   sayNow(tr(`${p.n} 启动了监控系统，地图现已追踪目标位置！`,`${p.n} started the cameras. Your map now tracks the figure!`),4500);
   if(LV&&LV.key=='admin')shipLevel();hud();
  }else if(d.t=='ev'&&d.k=='fuse'){
   const b=PLACES[d.b];const bn=b?pn(b):'';
   this.addChat('sys',tr(`${p.n} 在${bn||'建筑内'}找到了备用保险丝！`,`${p.n} found a fuse${bn?' in '+bn:''}!`));
  }else if(d.t=='st'&&mode=='shift'&&S&&!S.win){
   let chg=false;
   if(Array.isArray(d.on))d.on.forEach((v,i)=>{if(v&&AREA[i]&&!AREA[i].on){AREA[i].on=true;AREA[i].pw=AREA[i].p0=1;S.done++;chg=true}});
   if(d.cctv&&!S.cctv){S.cctv=true;chg=true}
   if(chg){if(S.done>=6){S.win=.001;S.torch=false;ghostAway(1e9);fx('dawn')}hud()}
  }
 },
 sendPose(force){
  if(this.state!='ready')return;
  this.send({t:'p',n:this.nick,o:this.outfit,m:mode,x:+me.x.toFixed(2),y:+me.y.toFixed(2),z:+me.z.toFixed(2),h:+me.h.toFixed(2),p:+me.p.toFixed(2),sp:+me.sp.toFixed(1),lv:LV?LV.key:'',tr:S&&S.torch?1:0,cr:me.crouch?1:0});
 },
 sendPower(i){this.send({t:'pw',i})},
 sendCCTV(){this.send({t:'cctv'})},
 sendFuse(b){this.send({t:'ev',k:'fuse',b:b||''})},
 sendFlare(x,y,z,vx,vy,vz,lv){this.send({t:'fl',x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),vx:+vx.toFixed(2),vy:+vy.toFixed(2),vz:+vz.toFixed(2),lv})},
 sendLantern(x,y,z,lv){this.send({t:'ln',x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),lv})},
 sendFlash(x,y,z,lv){this.send({t:'fb',x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),lv})},
 sendCrate(zh,en){this.send({t:'cr',zh,en})},
 sendCaught(){this.send({t:'ct'})},
 sendPing(){
  if(!this.on)return;
  const lv=LV?LV.key:'';
  this.send({t:'pg',x:+me.x.toFixed(1),y:+me.y.toFixed(1),z:+(me.z+1.6).toFixed(1),lv});
  this.pings.push({x:me.x,y:me.y,z:me.z+1.6,lv,who:this.nick,t:performance.now()+7500});
  if(snd)fx('beep');
  this.addChat('sys',tr('⚡ 你发出了团队集合信号！','⚡ You sent a team ping!'));
 },
 addChat(kind,txt,who,col){
  this.chatLog.push({kind,txt,who,col,t:performance.now()});
  if(this.chatLog.length>6)this.chatLog.shift();
  this.renderChat();
 },
 renderChat(){
  const box=$('#chat-log');if(!box)return;
  box.innerHTML='';
  for(const m of this.chatLog){
   const d=document.createElement('div');d.className='c-line '+(m.kind=='sys'?'c-sys':'');
   if(m.who){const b=document.createElement('b');b.style.color=m.col||'#e0c077';b.textContent=m.who+'：';d.append(b)}
   d.append(document.createTextNode(m.txt));
   box.append(d);
  }
  $('#chat').classList.add('active');
  clearTimeout(this._ct);this._ct=setTimeout(()=>{if(!this.chatOpen)$('#chat').classList.remove('active')},9000);
 },
 openChat(){
  if(!this.on||this.chatOpen||PANEL||trans)return;
  this.chatOpen=true;clearPlayerInput();
  if(document.pointerLockElement)document.exitPointerLock();
  $('#chat-form').hidden=false;$('#chat').classList.add('active');
  const inp=$('#chat-in');inp.value='';inp.placeholder=tr('输入消息，按 Enter 发送，Esc 取消…','Type message, Enter to send, Esc to cancel...');
  setTimeout(()=>inp.focus(),20);
 },
 closeChat(){
  this.chatOpen=false;$('#chat-form').hidden=true;$('#chat-in').blur();
  if(playing)cv.focus();
 },
 submitChat(){
  const inp=$('#chat-in'),txt=inp.value.trim().slice(0,120);
  this.closeChat();
  if(!txt)return;
  this.send({t:'ch',s:txt,n:this.nick,o:this.outfit});
  this.addChat('msg',txt,this.nick,MP_OUTFITS[this.outfit].dot);
  if(snd)fx('page');
 },
 clearTags(){for(const e of this.tags)e.hidden=true},
 getTag(i){
  while(this.tags.length<=i){const e=document.createElement('div');e.className='ptag';e.innerHTML='<div class="pbub" hidden></div><div class="pnm"><i></i><span></span></div>';$('#peers').append(e);this.tags.push(e)}
  return this.tags[i];
 },
 tick(dt,now){
  if(!this.on){this.clearTags();return}
  /* keepalive ping & pose broadcast */
  if(this.state=='ready'){
   this.pingT+=dt;if(this.pingT>20){this.pingT=0;try{this.ws&&this.ws.readyState===1&&this.ws.send(new Uint8Array([0xC0,0x00]))}catch{}}
   this.pubT+=dt;if(this.pubT>=0.08){this.pubT=0;this.sendPose()}
  }
  /* prune timed-out peers & interpolate avatars */
  let removed=false;
  const myLv=LV?LV.key:'',e=1-Math.exp(-dt*12);
  for(const[id,p]of this.peers){
   if(now-p.seen>14000){this.peers.delete(id);this.addChat('sys',tr(`${p.n} 已离线`,`${p.n} went offline`));removed=true;continue}
   if(!p.hasPos)continue;
   if(Math.hypot(p.tx-p.x,p.ty-p.y)>12){p.x=p.tx;p.y=p.ty;p.z=p.tz}
   else{p.x+=(p.tx-p.x)*e;p.y+=(p.ty-p.y)*e;p.z+=(p.tz-p.z)*e}
   let dh=((p.th-p.h+Math.PI*5)%TAU)-Math.PI;p.h+=dh*e;
   p.rig.x=p.x;p.rig.y=p.y;p.rig.z=p.z;p.rig.h=p.h;p.rig.pitch=p.p;
   p.rig.update(dt,p.sp,p.torch,p.cr);
   /* peer flashlight glow beacon when in same space */
   if(playing&&p.lv==myLv&&p.torch){
    const fx2=p.x+Math.sin(p.h)*.5,fy2=p.y+Math.cos(p.h)*.5;
    beacons.push({x:fx2,y:fy2,z:p.z+(p.cr?.95:1.35),s:2.1,c:[.95,.85,.55]});
   }
  }
  /* active team pings glow in 3D space */
  for(let i=this.pings.length-1;i>=0;i--){
   const pg=this.pings[i];if(now>pg.t){this.pings.splice(i,1);continue}
   if(playing&&pg.lv==myLv){const pu=.75+.25*Math.sin(now/120);beacons.push({x:pg.x,y:pg.y,z:pg.z+.5,s:3.5*pu,c:[.35*pu,.75*pu,1*pu]})}
  }
  if(removed)this.refreshUI();
 },
 projectTags(now){
  if(!this.on||!playing||!VPM||!el.map.hidden||PANEL){this.clearTags();return}
  const myLv=LV?LV.key:'';let ti=0;
  for(const p of this.peers.values()){
   if(!p.hasPos||p.lv!=myLv)continue;
   const hx=p.x,hy=p.y,hz=p.z+1.98,dist=Math.hypot(hx-me.x,hy-me.y);
   const q=[0,1,3].map(r=>VPM[r]*hx+VPM[4+r]*hy+VPM[8+r]*hz+VPM[12+r]);
   if(q[2]>.35&&Math.abs(q[0]/q[2])<.98&&Math.abs(q[1]/q[2])<.95&&dist<180&&(dist<12||sight(me.x,me.y,hx,hy))){
    const elT=this.getTag(ti++);elT.hidden=false;
    elT.style.transform=`translate(${clamp((q[0]/q[2]*.5+.5)*innerWidth,56,innerWidth-56).toFixed(1)}px,${clamp((.5-q[1]/q[2]*.5)*innerHeight,48,innerHeight-36).toFixed(1)}px)`;
    const dot=elT.querySelector('i'),sp=elT.querySelector('span'),bub=elT.querySelector('.pbub');
    dot.style.background=MP_OUTFITS[p.o].dot;
    sp.textContent=dist>10?`${p.n} ${Math.round(dist)}${tr('米','m')}`:p.n;
    if(p.bub&&now<p.bubT){bub.hidden=false;bub.textContent=p.bub}else bub.hidden=true;
   }
  }
  for(let j=ti;j<this.tags.length;j++)this.tags[j].hidden=true;
 },
 draw(use,set,lightIn){
  if(!this.on||!PLR_VAO.length)return;
  const myLv=LV?LV.key:'';
  for(const p of this.peers.values()){
   if(!p.hasPos||p.lv!=myLv)continue;
   const U=use('mon');if(set)set(U);
   gl.bindVertexArray(PLR_VAO[p.o%PLR_VAO.length]);
   gl.uniformMatrix4fv(U.uB,false,p.rig.M);
   gl.uniform1f(U.uA,1);
   gl.uniform1f(U.uIn,lightIn);
   gl.uniform1f(U.uBurn,0);
   gl.drawElements(gl.TRIANGLES,PLR_N,gl.UNSIGNED_SHORT,0);
  }
 },
 drawMap(q,k){
  if(!this.on)return;
  for(const p of this.peers.values()){
   if(!p.hasPos)continue;
   const b=p.lv&&PLACES[p.lv];
   const px=b?b.door[0]:p.x,py=b?b.door[1]:p.y;
   const x=px-X0,y=Y1-py,col=MP_OUTFITS[p.o].dot;
   q.save();q.translate(x,y);q.rotate(p.h);
   q.beginPath();q.moveTo(0,-10*k);q.lineTo(6.5*k,7*k);q.lineTo(0,3*k);q.lineTo(-6.5*k,7*k);q.closePath();
   q.fillStyle=col;q.strokeStyle='#15120a';q.lineWidth=2*k;q.stroke();q.fill();q.restore();
   const lbl=b?`${p.n} (${pn(b)})`:p.n;
   q.font=`bold ${11.5*k}px "SimHei","Microsoft YaHei","Lucida Console",Consolas,monospace`;
   q.textAlign='center';q.lineWidth=3.5*k;q.strokeStyle='#d2c59d';q.strokeText(lbl,x,y-14*k);
   q.fillStyle='#15120a';q.fillText(lbl,x,y-14*k);
  }
  const now=performance.now();
  for(const pg of this.pings){
   if(now>pg.t)continue;
   const b=pg.lv&&PLACES[pg.lv],px=b?b.door[0]:pg.x,py=b?b.door[1]:pg.y,x=px-X0,y=Y1-py;
   const r=(10+8*((now%900)/900))*k;
   q.beginPath();q.arc(x,y,r,0,7);q.strokeStyle='#2b82d9';q.lineWidth=3*k;q.stroke();
  }
 },
 refreshUI(){
  const cnt=this.peers.size+1;
  const b3=$('#go3');
  if(b3){
   b3.hidden=$('#go').disabled;
   b3.textContent=this.on?tr(`联机中 (${cnt})`,`Online (${cnt})`):tr('多人联机','Multiplayer');
   b3.className=this.on?'mp-on':'';
  }
  const mp=$('#mp-panel'),ky=$('#keys');
  if(mp)mp.hidden=!this.panelOpen||$('#go').disabled;
  if(ky)ky.hidden=this.panelOpen&&!$('#go').disabled;
  const hudB=$('#mp-hud');
  if(hudB){
   hudB.hidden=!this.on;
   hudB.innerHTML=`<i style="background:${this.state=='ready'?'#4fd17b':'#e0b04a'}"></i>${this.room} · ${tr(cnt+' 人在线',cnt+' online')}`;
  }
  $('#t-chat').hidden=!this.on;
  $('#chat').hidden=!this.on;
  /* panel labels & status */
  if($('#mp-lnick'))$('#mp-lnick').textContent=tr('昵称','Name');
  if($('#mp-lroom'))$('#mp-lroom').textContent=tr('房间号','Room');
  if($('#mp-rand'))$('#mp-rand').textContent=tr('随机','New');
  if($('#mp-copy'))$('#mp-copy').textContent=tr('复制链接','Copy Link');
  if($('#mp-shift'))$('#mp-shift').textContent=tr('联机夜班','Co-op Night');
  if($('#mp-walk'))$('#mp-walk').textContent=tr('联机漫游','Co-op Walk');
  if($('#mp-leave')){$('#mp-leave').hidden=!this.on;$('#mp-leave').textContent=tr('断开','Leave')}
  const ob=$('#mp-outfit');
  if(ob){const O=MP_OUTFITS[this.outfit];ob.innerHTML=`<i style="background:${O.dot}"></i>${tr(O.zh,O.en)}`}
  const st=$('#mp-st');
  if(st){
   if(!this.on)st.textContent=tr('输入相同房间号或发送链接，即可与好友公网实时同屏游玩。','Share the room code or link to explore & survive together online.');
   else if(this.state=='connecting')st.textContent=tr(`正在连接公网联机节点（房间 ${this.room}）…`,`Connecting to online relay (room ${this.room})...`);
   else if(this.state=='ready'){
    const names=[this.nick,...[...this.peers.values()].map(p=>p.n)].join('、');
    st.textContent=tr(`已连接 · 房间 ${this.room}（${cnt} 人）：${names}`,`Connected · Room ${this.room} (${cnt}): ${names}`);
   }else st.textContent=tr('联机连接失败，请检查网络后重试。','Connection failed. Check your network and try again.');
  }
 }
};
