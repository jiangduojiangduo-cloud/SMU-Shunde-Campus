/* ================= first-person 3D held items (viewmodels), MC-style 5-slot hotbar & use animations ================= */
const HAND={
 slot:1,visSlot:1,sw:0,swDir:0,anim:'',at:0,adur:0,nameT:0,
 vao:[],cnt:[],M:new Float32Array(16*16),
 initGL(){
  this.vao=[];this.cnt=[];
  for(let i=0;i<16;i++){this.M[i*16]=this.M[i*16+5]=this.M[i*16+10]=this.M[i*16+15]=1}
  const skin=[.82,.68,.56],sleeve=[.84,.86,.83],cuff=[.24,.48,.76];
  const makeMesh=fn=>{
   const P=[],N=[],C=[],I=[],R=rng(99);
   const box=(a,b,wa,da,wb,db,col,e=0)=>{
    const q=[[-1,-1],[1,-1],[1,1],[-1,1]],B=q.map(([u,v])=>[a[0]+u*wa,a[1]+v*da,a[2]]),T=q.map(([u,v])=>[b[0]+u*wb,b[1]+v*db,b[2]]);
    const f=(...p)=>{const u=p[1].map((v,k)=>v-p[0][k]),w=p[3].map((v,k)=>v-p[0][k]);let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n)||1,k0=P.length/3,j=.94+R()*.12;n=n.map(v=>v/l);for(const v of p){P.push(...v);N.push(...n,0);C.push(...col.map(c=>e?c:c*j),e)}I.push(k0,k0+1,k0+2,k0,k0+2,k0+3)};
    for(let k=0;k<4;k++){const m=(k+1)%4;f(B[k],B[m],T[m],T[k])}f(T[0],T[1],T[2],T[3]);f(B[3],B[2],B[1],B[0])
   };
   /* right forearm sleeve + wrist + gripping hand (local space: +x right, +y forward, +z up) */
   box([.04,-.24,-.12],[.02,-.06,-.06],.048,.048,.042,.042,sleeve);
   box([.02,-.07,-.065],[.015,-.03,-.05],.044,.044,.041,.041,cuff);
   box([.01,-.035,-.055],[.0,.035,-.035],.038,.042,.038,.040,skin);
   box([-.032,-.005,-.025],[-.028,.028,.005],.014,.024,.012,.020,skin); /* thumb */
   fn(box);
   const v=gl.createVertexArray();gl.bindVertexArray(v);
   const at=(l,n,d)=>{buf(gl.ARRAY_BUFFER,new Float32Array(d));gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)};
   at(0,3,P);at(1,4,N);at(2,4,C);buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I));gl.bindVertexArray(null);
   return{v,n:I.length};
  };
  /* 0: Flashlight OFF (dark metal barrel + yellow grip band + dim lens) */
  const torchMesh=lit=>makeMesh(box=>{
   const dark=[.16,.18,.20],grip=[.28,.30,.32],gold=[.82,.64,.24],lens=lit?[1,.96,.78]:[.36,.40,.42];
   box([0,-.06,.005],[0,.14,.025],.028,.028,.028,.028,dark);
   box([0,-.02,.009],[0,.05,.016],.030,.030,.030,.030,grip);
   box([0,.07,.018],[0,.095,.021],.031,.031,.031,.031,gold); /* power button collar */
   box([0,.075,.046],[0,.095,.048],.012,.014,.010,.012,lit?[.3,.95,.45]:[.78,.22,.16],lit?1:0);
   box([0,.14,.025],[0,.21,.032],.032,.032,.044,.044,dark);
   box([0,.21,.032],[0,.22,.033],.038,.038,.038,.038,lens,lit?1:0);
  });
  /* 1: Decoy Flare (crimson cylinder, black bands, brass striker cap, fiery tip) */
  const flareMesh=makeMesh(box=>{
   box([0,-.02,-.05],[0,.01,.15],.026,.026,.025,.025,[.80,.18,.14]);
   box([0,-.01,.02],[0,.003,.045],.028,.028,.028,.028,[.14,.14,.16]);
   box([0,-.004,.08],[0,.007,.105],.028,.028,.028,.028,[.92,.76,.28]);
   box([0,.01,.15],[0,.014,.185],.027,.027,.024,.024,[.78,.60,.22]);
   box([0,.014,.185],[0,.016,.205],.018,.018,.012,.012,[1,.52,.18],1);
  });
  /* 2: Glucose Energy Drink Can (emerald & gold SMU medical energy can) */
  const drinkMesh=makeMesh(box=>{
   box([0,0,-.045],[0,0,.115],.034,.034,.034,.034,[.16,.62,.40]);
   box([0,0,-.005],[0,0,.065],.035,.035,.035,.035,[.86,.68,.22]);
   box([-.008,.035,.01],[.008,.037,.05],.010,.003,.010,.003,[.95,.96,.92]); /* medical cross V */
   box([-.022,.035,.024],[.022,.037,.036],.022,.003,.022,.003,[.95,.96,.92]); /* medical cross H */
   box([0,0,.115],[0,0,.128],.032,.032,.030,.030,[.78,.80,.82]);
   box([0,0,-.055],[0,0,-.045],.030,.030,.032,.032,[.74,.76,.78]);
   box([0,.01,.128],[0,.01,.135],.012,.016,.010,.014,[.88,.90,.92]); /* pull tab */
  });
  /* 3: UV Flashbang (gunmetal tactical cylinder + glowing violet rings) */
  const flashMesh=makeMesh(box=>{
   box([0,0,-.05],[0,0,.14],.030,.030,.030,.030,[.24,.26,.32]);
   box([0,0,.01],[0,0,.035],.033,.033,.033,.033,[.68,.48,1],1);
   box([0,0,.085],[0,0,.11],.033,.033,.033,.033,[.68,.48,1],1);
   box([0,0,.14],[0,0,.175],.022,.022,.018,.018,[.46,.48,.52]);
   box([-.022,.015,.155],[-.022,.015,.175],.016,.016,.016,.016,[.86,.72,.28]); /* safety ring */
  });
  /* 4: Portable Safe Lantern (dark iron cap/base + bright warm amber lantern core) */
  const lanternMesh=makeMesh(box=>{
   box([0,.03,-.06],[0,.03,-.02],.052,.052,.048,.048,[.18,.20,.22]);
   box([0,.03,-.02],[0,.03,.11],.042,.042,.042,.042,[1,.80,.36],1);
   for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]])box([sx*.044,.03+sy*.044,-.02],[sx*.044,.03+sy*.044,.11],.006,.006,.006,.006,[.16,.18,.20]);
   box([0,.03,.11],[0,.03,.145],.054,.054,.032,.032,[.22,.24,.26]);
   box([0,.03,.145],[0,.03,.185],.038,.006,.038,.006,[.62,.64,.66]); /* handle */
  });
  const mOff=torchMesh(false),mOn=torchMesh(true);
  /* indices: 0=torchOff, 1=torchOn, 2=flare, 3=drink, 4=flash, 5=lantern */
  for(const m of[mOff,mOn,flareMesh,drinkMesh,flashMesh,lanternMesh]){this.vao.push(m.v);this.cnt.push(m.n)}
 },
 hasSlot(n){if(n==1)return true;const b=gearBag();return(n==2?b.flares:n==3?b.drinks:n==4?b.flash:b.lanterns)>0},
 reset(){this.slot=this.visSlot=1;this.sw=0;this.anim='';this.at=0;this.adur=0;this.nameT=2.2},
 select(n,quiet){
  n=clamp(n|0,1,5);
  if(this.slot==n){if(!quiet)this.use();return}
  this.slot=n;this.sw=1;this.nameT=2.2;
  if(!quiet&&snd)fx('equip');
  updateGearUI();
 },
 scroll(dir){
  const n=((this.slot-1+dir)%5+5)%5+1;
  this.slot=n;this.sw=1;this.nameT=2.2;
  if(snd)fx('equip');
  updateGearUI();
 },
 playAnim(kind,dur){this.anim=kind;this.at=0;this.adur=dur},
 use(){
  if(!playing||trans||PANEL||MP.chatOpen||(S&&(S.win||S.fade)))return;
  if(this.slot==1)torchKey();
  else if(this.slot==2)flareKey();
  else if(this.slot==3)drinkKey();
  else if(this.slot==4)flashKey();
  else if(this.slot==5)lanternKey();
 },
 tick(dt){
  if(this.sw>0){
   this.sw=Math.max(0,this.sw-dt*5.5);
   if(this.sw<.5)this.visSlot=this.slot;
  }else this.visSlot=this.slot;
  if(this.anim){
   this.at+=dt;
   if(this.at>=this.adur){this.anim='';this.at=0}
  }
  if(this.nameT>0){
   this.nameT=Math.max(0,this.nameT-dt);
   const e=$('#gear-nm');if(e&&e.style)e.style.opacity=this.nameT>0?Math.min(1,this.nameT*2).toFixed(2):'0';
  }
 },
 draw(use,set,cam,lightIn){
  if(!this.vao.length||!playing||PANEL||!el.map.hidden||(BALL&&BALL.held)||(S&&S.grab))return;
  const s=this.visSlot;
  /* if countable item ran out and no use anim is playing, lower empty slot cleanly */
  if(s>1&&!this.hasSlot(s)&&!this.anim)return;
  const tOn=isTorchOn();
  const idx=s==1?(tOn?1:0):s;
  /* local viewmodel offset in camera space: x right, y forward, z up */
  const bob=me.bob,sp=Math.min(1,me.sp/5),t=performance.now()/1000;
  let lx=.27+Math.cos(bob)*.018*sp,ly=.53-Math.abs(Math.sin(bob))*.012*sp,lz=-.25+Math.sin(bob*2)*.016*sp+Math.sin(t*1.9)*.004;
  let rx=s==1?.06:.04,ry=s==1?-.05:-.08,rz=s==1?.22:.16;
  /* crouch tilt */
  if(me.crouch){lx-=.03;lz-=.02;ry-=.12}
  /* equip dip (MC swap motion) */
  if(this.sw>0){const dip=Math.sin(this.sw*Math.PI);lz-=dip*.22;rx-=dip*.35}
  /* item-specific use animation */
  if(this.anim&&this.adur>0){
   const u=clamp(this.at/this.adur,0,1);
   if(this.anim=='torch'){
    const k=Math.sin(u*Math.PI);ly+=k*.05;lz-=k*.02;rx-=k*.20;
   }else if(this.anim=='throw'){
    if(u<.32){const k=u/.32;ly-=k*.14;lz+=k*.09;rx+=k*.58}
    else{const k=(u-.32)/.68;ly-=(1-k)*.14-Math.sin(k*Math.PI)*.25;lz+=(1-k)*.09-Math.sin(k*Math.PI)*.15;rx+=(1-k)*.58-Math.sin(k*Math.PI)*1.2}
   }else if(this.anim=='drink'){
    const lift=u<.18?u/.18:u>.82?(1-u)/.18:1;
    const gulp=u>=.18&&u<=.82?Math.sin((u-.18)/.64*Math.PI*6)*.020:0;
    lx-=lift*.21;ly-=lift*.08;lz+=lift*.14+gulp;rx-=lift*.72;ry-=lift*.36;rz+=lift*.26;
   }else if(this.anim=='flash'){
    if(u<.26){const k=u/.26;lx-=k*.10;lz+=k*.09;rx+=k*.38}
    else{const k=(u-.26)/.74;const r=Math.sin(k*Math.PI);lx-=(1-k)*.10;ly-=r*.13;lz+=(1-k)*.09+r*.06;rx+=r*.78}
   }else if(this.anim=='place'){
    const k=Math.sin(u*Math.PI);ly+=k*.15;lz-=k*.17;rx-=k*.68;
   }
  }
  /* build camera-space basis & local Euler transform into world space */
  const cp=Math.cos(cam.p),sp2=Math.sin(cam.p),sh=Math.sin(cam.h),ch=Math.cos(cam.h);
  const f=[sh*cp,ch*cp,sp2],r=[ch,-sh,0],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  const cx=cam.e[0]+r[0]*lx+f[0]*ly+u[0]*lz,cy=cam.e[1]+r[1]*lx+f[1]*ly+u[1]*lz,cz=cam.e[2]+r[2]*lx+f[2]*ly+u[2]*lz;
  const C=new Float32Array([r[0],r[1],r[2],0, f[0],f[1],f[2],0, u[0],u[1],u[2],0, cx,cy,cz,1]);
  const cx2=Math.cos(rx),sx2=Math.sin(rx),cy2=Math.cos(ry),sy2=Math.sin(ry),cz2=Math.cos(rz),sz2=Math.sin(rz);
  const L=new Float32Array([
   cz2*cy2-sz2*sx2*sy2, sz2*cy2+cz2*sx2*sy2, -cx2*sy2, 0,
   -sz2*cx2, cz2*cx2, sx2, 0,
   cz2*sy2+sz2*sx2*cy2, sz2*sy2-cz2*sx2*cy2, cx2*cy2, 0,
   0,0,0,1
  ]);
  mul4(C,L,this.M,0);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  const U=use('mon');if(set)set(U);
  gl.bindVertexArray(this.vao[idx]);
  gl.uniformMatrix4fv(U.uB,false,this.M);
  gl.uniform1f(U.uA,1);
  gl.uniform1f(U.uIn,lightIn<0?(tOn?.78:mode=='walk'?.92:.52):Math.max(.50,lightIn));
  gl.uniform1f(U.uBurn,0);
  gl.drawElements(gl.TRIANGLES,this.cnt[idx],gl.UNSIGNED_SHORT,0);
 }
};
const GEAR_ICONS=[
 '<svg viewBox="0 0 16 16"><rect x="2" y="6" width="8" height="4" fill="#525a62"/><rect x="7" y="6" width="2" height="4" fill="#e0b04a"/><polygon points="10,5 14,3 14,13 10,11" fill="#3a4046"/><rect x="13" y="4" width="2" height="8" fill="#ffe98a"/></svg>',
 '<svg viewBox="0 0 16 16"><rect x="6" y="4" width="4" height="10" fill="#c83224"/><rect x="6" y="7" width="4" height="2" fill="#222528"/><rect x="6" y="10" width="4" height="2" fill="#e0b04a"/><rect x="6" y="2" width="4" height="2" fill="#f58a2c"/><rect x="7" y="1" width="2" height="2" fill="#fff0a0"/></svg>',
 '<svg viewBox="0 0 16 16"><rect x="4" y="3" width="8" height="11" rx="1" fill="#2c9c64"/><rect x="4" y="6" width="8" height="5" fill="#d9b038"/><rect x="7" y="7" width="2" height="3" fill="#fff"/><rect x="6.5" y="8" width="3" height="1" fill="#fff"/><rect x="5" y="2" width="6" height="1" fill="#cbd0d4"/></svg>',
 '<svg viewBox="0 0 16 16"><rect x="5" y="4" width="6" height="10" fill="#464b58"/><rect x="5" y="6" width="6" height="2" fill="#a87cff"/><rect x="5" y="10" width="6" height="2" fill="#a87cff"/><rect x="6" y="2" width="4" height="2" fill="#7c8290"/><circle cx="11" cy="3" r="1.5" fill="none" stroke="#e0b04a" stroke-width="1.2"/></svg>',
 '<svg viewBox="0 0 16 16"><rect x="4" y="4" width="8" height="2" fill="#3a4046"/><rect x="5" y="6" width="6" height="6" fill="#ffcf54"/><rect x="4" y="12" width="8" height="2" fill="#3a4046"/><path d="M5 4 Q8 0 11 4" fill="none" stroke="#9aa0a6" stroke-width="1.3"/></svg>'
];
