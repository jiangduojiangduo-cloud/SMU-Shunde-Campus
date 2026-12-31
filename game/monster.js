/* ================= the figure: a jointed low-poly body with blended animation clips =================
   Model space: x right, y forward, z up. Angles are [pitch, roll, yaw]; positive pitch leans the top of a part forward,
   so a hanging arm or leg swings forward on a negative pitch. */
const BONE={root:[-1,0,0,1.14],chest:[0,0,.02,.10],head:[1,0,.05,.62],jaw:[2,0,.05,.07],armL:[1,-.27,0,.52],foreL:[4,0,0,-.54],handL:[5,0,0,-.58],armR:[1,.27,0,.52],foreR:[7,0,0,-.54],handR:[8,0,0,-.58],legL:[0,-.13,0,-.02],shinL:[10,0,0,-.56],legR:[0,.13,0,-.02],shinR:[12,0,0,-.56],tailF:[0,0,.05,.12],tailB:[0,0,-.05,.12]},BN=Object.keys(BONE),NB=BN.length;
const CLIPS={
 idle(t){const b=Math.sin(t*1.5),s=Math.sin(t*.62);return{dz:-.02+b*.008,root:[.04,s*.03,0],chest:[.24+b*.025,s*.05,s*.06],head:[-.16,Math.sin(t*.41)*.24,0],jaw:[.05],armL:[-.06+b*.02,.07,0],armR:[-.02-b*.02,-.07,0],foreL:[-.16],foreR:[-.22],handL:[-.12+b*.05],handR:[-.12-b*.05],legL:[-.05],legR:[.05],shinL:[.08],shinR:[.08]}},
 walk(t,p){const s=Math.sin(p),c=Math.cos(p);return{dz:-.05-.035*Math.abs(s),root:[.08,c*.045,-s*.10],chest:[.30,-c*.05,s*.20],head:[-.26,.10*Math.sin(p*.5),0],jaw:[.08],armL:[.42*s-.10,.08,0],armR:[-.42*s-.10,-.08,0],foreL:[-.30-.14*s],foreR:[-.30+.14*s],handL:[-.2],handR:[-.2],legL:[-.48*s],legR:[.48*s],shinL:[.12+.72*Math.max(0,c)],shinR:[.12+.72*Math.max(0,-c)]}},
 run(t,p){const s=Math.sin(p),c=Math.cos(p);return{dz:-.12+.05*Math.cos(2*p),root:[.30,c*.06,-s*.16],chest:[.44,-c*.07,s*.26],head:[-.62,.06*s,0],jaw:[.24],armL:[-.95+.62*s,.16,0],armR:[-.95-.62*s,-.16,0],foreL:[-.72+.35*s],foreR:[-.72-.35*s],handL:[-.35],handR:[-.35],legL:[-.86*s-.22],legR:[.86*s-.22],shinL:[.30+1.25*Math.max(0,c)],shinR:[.30+1.25*Math.max(0,-c)]}},
 lunge(t,p){const s=Math.sin(p),c=Math.cos(p),w=Math.sin(t*5)*.10;return{dz:-.16,root:[.34,0,-s*.1],chest:[.40,0,s*.14],head:[-.66,0,0],jaw:[.62],armL:[-2.42+w,.20,0],armR:[-2.28-w,-.20,0],foreL:[-.28,-.22,0],foreR:[-.34,.22,0],handL:[.42],handR:[.42],legL:[-.8*s-.25],legR:[.8*s-.25],shinL:[.35+1.1*Math.max(0,c)],shinR:[.35+1.1*Math.max(0,-c)]}},
 recoil(t){const w=Math.sin(t*4.4)*.035;return{dz:-.17,root:[-.16,w,.12],chest:[-.10+w,.12,.32],head:[.34,.25,.45],jaw:[.5],armL:[-1.15+w,.12,-.35],armR:[-.98-w,-.12,.35],foreL:[-1.25,-.25,0],foreR:[-1.3,.25,0],handL:[-.35],handR:[-.35],legL:[-.42],legR:[.36],shinL:[.52],shinR:[.38]}},
 flee(t){const w=Math.sin(t*2.6)*.05;return{dz:-.42,root:[.34,w,0],chest:[.72,-w,.1],head:[.42,.2,.2],jaw:[.3],armL:[-1.25,-.3,.4],armR:[-1.2,.3,-.4],foreL:[-1.5],foreR:[-1.55],handL:[-.5],handR:[-.5],legL:[-1.0],legR:[-.35],shinL:[1.35],shinR:[1.2]}},
 rise(t,p,k){const q=1-k;return{dz:-1.55*q-.05,root:[.12+.35*q,0,0],chest:[.24+.85*q,0,.1*q],head:[-.2+.55*q,.25*q,0],jaw:[.1],armL:[-.1-1.5*q,.1+.3*q,0],armR:[-.1-1.3*q,-.1-.3*q,0],foreL:[-.2-1.1*q],foreR:[-.25-1.2*q],handL:[-.12],handR:[-.12],legL:[-.05-.8*q],legR:[.05-.6*q],shinL:[.08+1.3*q],shinR:[.08+1.2*q]}},
 grab(t){const w=Math.sin(t*3.2)*.05;return{dz:-.12,root:[.18,w*.5,0],chest:[.34,w,0],head:[-.36,w*2.4,0],jaw:[.85],armL:[-1.0+w,.42,0],armR:[-.94-w,-.42,0],foreL:[-1.18,-.2,0],foreR:[-1.22,.2,0],handL:[.5,-.3,0],handR:[.5,.3,0],legL:[-.45],legR:[.3],shinL:[.4],shinR:[.3]}}};
const mul4=(a,b,o,n)=>{for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[n+c*4+r]=s}};
class Rig{
 constructor(){this.M=new Float32Array(16*NB);this.w={};this.t=Math.random()*20;this.ph=0;this.h=0;this.hy=0;this.x=this.y=this.z=0;this.a=0;this.k=0;this.on=false;this.pose={}}
 place(x,y,z,h){Object.assign(this,{x,y,z,h,on:true});this.w={}}
 /* clip: the one to blend towards; sp: ground speed; look: the point the head follows */
 update(dt,clip,sp,look,k=0){this.t+=dt;this.k=k;const e=1-Math.exp(-dt*(clip=='lunge'||clip=='grab'?9:6.5));if(!Object.keys(this.w).length)this.w[clip]=1;for(const c in CLIPS){const v=this.w[c]||0,n=v+((c==clip?1:0)-v)*e;if(n>.004)this.w[c]=n;else delete this.w[c]}
  const stride=1.9+1.5*clamp((sp-2)/3,0,1);this.ph+=sp*dt/stride*TAU;const P={dz:0};for(const b of BN)P[b]=[0,0,0];let W=0;for(const c in this.w)W+=this.w[c];for(const c in this.w){const q=CLIPS[c](this.t,this.ph,k),w=this.w[c]/W;P.dz+=q.dz*w;for(const b in q)if(b!='dz')for(let i=0;i<q[b].length;i++)P[b][i]+=q[b][i]*w}
  if(look){let d=Math.atan2(look.x-this.x,look.y-this.y)-this.h;d=((d+Math.PI*5)%TAU)-Math.PI;this.hy+=(clamp(d,-1.1,1.1)-this.hy)*(1-Math.exp(-dt*5))}P.head[2]+=this.hy*(1-(this.w.recoil||0)-(this.w.flee||0));
  P.tailF[0]=Math.min(P.legL[0],P.legR[0])*.72-.03;P.tailB[0]=Math.max(P.legL[0]+P.shinL[0]*.35,P.legR[0]+P.shinR[0]*.35)*.75+.05;this.pose=P;this.solve()}
 solve(){const P=this.pose,T=new Float32Array(16),L=new Float32Array(16),s=Math.sin(this.h),c=Math.cos(this.h),base=[c,-s,0,0,s,c,0,0,0,0,1,0,this.x,this.y,this.z,1];
  BN.forEach((b,i)=>{const[p,ox,oy,oz]=BONE[b],[pt,rl,yw]=P[b],cp=Math.cos(pt),sp=-Math.sin(pt),cr=Math.cos(rl),sr=Math.sin(rl),cy=Math.cos(yw),sy=-Math.sin(yw);
   /* yaw, then pitch, then roll */
   L.set([cy*cr-sy*sp*sr,sy*cr+cy*sp*sr,-cp*sr,0,-sy*cp,cy*cp,sp,0,cy*sr+sy*sp*cr,sy*sr-cy*sp*cr,cp*cr,0,ox,oy,oz+(i?0:P.dz),1]);if(p<0)mul4(base,L,this.M,0);else{T.set(this.M.subarray(p*16,p*16+16));mul4(T,L,this.M,i*16)}})}
 at(b,p=[0,0,0]){const m=this.M,o=BN.indexOf(b)*16;return[0,1,2].map(r=>m[o+r]*p[0]+m[o+4+r]*p[1]+m[o+8+r]*p[2]+m[o+12+r])}
}
let RIGN=0;
function monsterMesh(){const P=[],N=[],C=[],I=[],R=rng(41),coat=[.115,.125,.13],coat2=[.085,.092,.10],skin=[.52,.53,.49],bone=[.40,.40,.37],dark=[.03,.032,.035],boot=[.06,.055,.05],strap=[.16,.12,.08];
 /* tapered box: bottom centre a, top centre b, half sizes at each end */
 const box=(bn,a,b,wa,da,wb,db,col,e=0)=>{const i=BN.indexOf(bn),q=[[-1,-1],[1,-1],[1,1],[-1,1]],B=q.map(([u,v])=>[a[0]+u*wa,a[1]+v*da,a[2]]),T=q.map(([u,v])=>[b[0]+u*wb,b[1]+v*db,b[2]]),f=(...p)=>{const u=p[1].map((v,k)=>v-p[0][k]),w=p[3].map((v,k)=>v-p[0][k]);let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n)||1,k0=P.length/3,j=.9+R()*.2;n=n.map(v=>v/l);for(const v of p){P.push(...v);N.push(...n,i);C.push(...col.map(c=>e?c:c*j),e)}I.push(k0,k0+1,k0+2,k0,k0+2,k0+3)};
  for(let k=0;k<4;k++){const m=(k+1)%4;f(B[k],B[m],T[m],T[k])}f(T[0],T[1],T[2],T[3]);f(B[3],B[2],B[1],B[0])};
 box('root',[0,0,-.06],[0,0,.18],.19,.13,.17,.12,coat2);
 box('chest',[0,0,-.02],[0,.01,.32],.17,.12,.23,.15,coat);box('chest',[0,.01,.30],[0,0,.60],.23,.15,.15,.11,coat);box('chest',[0,-.10,.28],[0,-.09,.62],.17,.10,.13,.08,coat2);      /* hunched back */
 box('chest',[-.10,.135,.02],[.02,.13,.54],.022,.02,.022,.02,strap);box('chest',[0,.13,-.01],[0,.13,.05],.18,.012,.18,.012,strap);for(let k=0;k<4;k++)box('chest',[.05,.152,.12+k*.10],[.05,.152,.145+k*.10],.012,.008,.012,.008,bone);
 box('head',[0,-.02,-.10],[0,0,.05],.06,.06,.075,.075,skin);box('head',[0,.02,.04],[0,.01,.24],.085,.085,.10,.10,skin);box('head',[0,.01,.24],[0,-.01,.32],.10,.10,.065,.075,skin);
 box('head',[0,-.055,-.04],[0,-.05,.30],.135,.085,.135,.10,coat2);box('head',[0,-.02,.29],[0,-.05,.39],.14,.135,.07,.08,coat2);for(const s of[-1,1])box('head',[s*.118,.03,-.02],[s*.118,.03,.30],.022,.085,.026,.10,coat2);          /* hood */
 for(const s of[-1,1]){box('head',[s*.042,.100,.150],[s*.042,.106,.205],.027,.010,.027,.010,dark);box('head',[s*.042,.113,.168],[s*.042,.116,.186],.009,.004,.009,.004,[.86,.93,.80],1);box('head',[s*.066,.098,.06],[s*.074,.098,.13],.012,.008,.012,.008,bone)}box('head',[0,.105,.10],[0,.107,.142],.010,.006,.006,.006,dark);
 box('jaw',[0,.03,-.085],[0,.035,-.005],.052,.052,.068,.062,skin);box('jaw',[0,.088,-.022],[0,.09,-.002],.045,.008,.05,.008,dark);box('head',[0,.10,.038],[0,.103,.056],.05,.008,.05,.008,dark);for(let k=-2;k<3;k++)box('head',[k*.019,.106,.030],[k*.019,.106,.052],.004,.004,.007,.005,bone);
 for(const S of['L','R']){const s=S=='L'?-1:1;box('arm'+S,[0,0,-.54],[0,0,.05],.062,.062,.09,.085,coat);box('fore'+S,[0,0,-.42],[0,0,.03],.072,.072,.062,.062,coat);box('fore'+S,[0,0,-.58],[0,0,-.40],.032,.032,.04,.04,skin);box('hand'+S,[0,.005,-.12],[0,0,.02],.05,.022,.034,.026,skin);
  for(let k=-1;k<3;k++){const x=(k-.5)*.030;box('hand'+S,[x*1.15,.03,-.23],[x,.008,-.11],.009,.010,.013,.012,skin);box('hand'+S,[x*1.2,.075,-.33],[x*1.15,.032,-.22],.003,.004,.010,.010,bone)}box('hand'+S,[-s*.085,.03,-.15],[-s*.045,.01,-.04],.006,.007,.013,.012,skin);
  box('leg'+S,[0,0,-.58],[0,0,.04],.062,.066,.085,.09,coat2);box('shin'+S,[0,0,-.44],[0,0,.03],.052,.056,.062,.066,coat2);box('shin'+S,[0,.0,-.54],[0,0,-.36],.066,.076,.066,.07,boot);box('shin'+S,[0,.06,-.56],[0,.05,-.47],.064,.15,.055,.11,boot)}
 for(const[b,s]of[['tailF',1],['tailB',-1]]){for(let k=-2;k<3;k++){const x=k*.082,o=Math.abs(k)==2?.02:.13;const l=.74+R()*.14;box(b,[x*1.42,s*(o+.07),-l],[x,s*o,.04],.055,.012,.044,.02,k%2?coat:coat2)}}
 const v=gl.createVertexArray();gl.bindVertexArray(v);const at=(l,n,d)=>{buf(gl.ARRAY_BUFFER,new Float32Array(d));gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)};at(0,3,P);at(1,4,N);at(2,4,C);buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I));gl.bindVertexArray(null);VA.mon=v;RIGN=I.length}
/* ---- which clip plays when ---- */
const RIG=new Rig(),RIG2=new Rig();let monClip='',monSp=0,monStep=0;
function figure(dt){const g=S&&S.g;RIG2.on=false;
 if(LV){const q=LV.items.find(i=>i.l==19);if(q){if(RIG2.q!=q){RIG2.place(q.x,q.y,0,Math.atan2(me.x-q.x,me.y-q.y));RIG2.q=q}RIG2.on=true;RIG2.a=1;RIG2.update(dt,'idle',0,me)}else RIG2.q=null}
 if(!g){RIG.on=false;return}
 if(S.grab){const G=S.grab;RIG.on=true;RIG.a=1;G.t+=dt;const k=Math.min(1,G.t/.32),e=k*k*(3-2*k);RIG.x=G.x0+(G.x-G.x0)*e;RIG.y=G.y0+(G.y-G.y0)*e;RIG.z=LV?0:Math.max(0,me.z);RIG.h=Math.atan2(me.x-RIG.x,me.y-RIG.y);RIG.update(dt,'grab',0,me);monClip='grab';return}
 if(g.a<=0){RIG.on=false;monClip='';return}
 const z=LV?0:Math.max(0,floorAt(g.x,g.y,1));if(!RIG.on||Math.hypot(g.x-RIG.x,g.y-RIG.y)>4){RIG.place(g.x,g.y,z,Math.atan2(me.x-g.x,me.y-g.y));RIG.lx=g.x;RIG.ly=g.y;monSp=0}
 const e=1-Math.exp(-dt*18),ox=RIG.x,oy=RIG.y;RIG.x+=(g.x-ox)*e;RIG.y+=(g.y-oy)*e;RIG.z+=(z-RIG.z)*(1-Math.exp(-dt*10));const v=Math.hypot(RIG.x-ox,RIG.y-oy)/Math.max(dt,.001);monSp+=(v-monSp)*(1-Math.exp(-dt*9));
 const d=Math.hypot(g.x-me.x,g.y-me.y),rising=g.st=='hunt'&&g.born<RISE,c=g.st=='flee'?'flee':rising?'rise':g.burn>.06?'recoil':d<3.4?'lunge':monSp>3.1?'run':monSp>.35?'walk':'idle';monClip=c;
 let D=(c=='run'||c=='walk'?Math.atan2(RIG.x-ox,RIG.y-oy):Math.atan2(me.x-RIG.x,me.y-RIG.y))-RIG.h;if((c=='run'||c=='walk')&&v<.2)D=0;D=((D+Math.PI*5)%TAU)-Math.PI;RIG.h+=D*(1-Math.exp(-dt*7));RIG.a=clamp(g.st=='flee'?g.a:Math.max(g.a,Math.min(1,g.born*2)),0,1);
 const p0=Math.floor(RIG.ph/Math.PI+.5);RIG.update(dt,c,monSp,me,clamp(g.born/RISE,0,1));if(Math.floor(RIG.ph/Math.PI+.5)!=p0&&d<26&&monSp>1){const q=1-d/26;fx('tread',q*q*(monSp>3?1:.6),Math.sin(Math.atan2(g.x-me.x,g.y-me.y)-me.h)*.8)}
 if(c=='lunge'&&monStep!='lunge')fx('growl',Math.sin(Math.atan2(g.x-me.x,g.y-me.y)-me.h)*.6);monStep=c}
const RISE=1.35;
function drawFigure(use,set,lightIn){for(const r of[RIG,RIG2]){if(!r.on||r.a<=0)continue;const U=use('mon');if(set)set(U);gl.uniformMatrix4fv(U.uB,false,r.M);gl.uniform1f(U.uA,r.a);gl.uniform1f(U.uIn,lightIn);gl.uniform1f(U.uBurn,r==RIG&&S?clamp(S.g.burn/1.3,0,1):0);gl.drawElements(gl.TRIANGLES,RIGN,gl.UNSIGNED_SHORT,0)}}
