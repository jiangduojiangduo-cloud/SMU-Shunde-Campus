/* ================= first-person 3D held items (organic anatomical FPS hand rig + smooth low-poly viewmodels), MC-style 5-slot hotbar & use animations ================= */
const HAND={
 slot:1,visSlot:1,sw:0,swDir:0,anim:'',at:0,adur:0,nameT:0,
 vao:[],cnt:[],M:new Float32Array(16*16),
 initGL(){
  this.vao=[];this.cnt=[];
  for(let i=0;i<16;i++){this.M[i*16]=this.M[i*16+5]=this.M[i*16+10]=this.M[i*16+15]=1}
  /* warm organic skin palette with anatomical subsurface warmth & crease shadow */
  const skin=[.87,.72,.60],skinK=[.84,.63,.52],skinT=[.86,.67,.56],skinS=[.73,.56,.45],nail=[.94,.84,.79],sleeve=[.85,.87,.84],cuff=[.22,.46,.76];
  const shade=(c,k)=>[clamp(c[0]*k,0,1),clamp(c[1]*k,0,1),clamp(c[2]*k,0,1)];
  const makeMesh=fn=>{
   const P=[],N=[],C=[],I=[];
   const addV=(p,n,col,e=0)=>{const k=P.length/3;P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2],0);C.push(col[0],col[1],col[2],e);return k};
   const norm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]};
   const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
   const basis=d=>{const w=norm(d),ref=Math.abs(w[2])<.9?[0,0,1]:[1,0,0],u=norm(cross(ref,w)),v=cross(w,u);return[u,v,w]};
   /* smooth tapered cylinder between 3D points a -> b with smooth radial normals */
   const cyl=(a,b,ra,rb,seg,col,e=0,capA=true,capB=true)=>{
    const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d)||1,[u,v,w]=basis(d),sl=(ra-rb)/L;
    const base=P.length/3;
    for(let i=0;i<=seg;i++){
     const ang=i/seg*TAU,ca=Math.cos(ang),sa=Math.sin(ang);
     const rx=u[0]*ca+v[0]*sa,ry=u[1]*ca+v[1]*sa,rz=u[2]*ca+v[2]*sa;
     const nn=norm([rx+w[0]*sl,ry+w[1]*sl,rz+w[2]*sl]);
     addV([a[0]+rx*ra,a[1]+ry*ra,a[2]+rz*ra],nn,col,e);
     addV([b[0]+rx*rb,b[1]+ry*rb,b[2]+rz*rb],nn,col,e);
    }
    for(let i=0;i<seg;i++){const k=base+i*2;I.push(k,k+2,k+3,k,k+3,k+1)}
    if(capA&&ra>1e-4){
     const c=addV(a,[-w[0],-w[1],-w[2]],col,e),r0=P.length/3;
     for(let i=0;i<=seg;i++){const ang=i/seg*TAU,ca=Math.cos(ang),sa=Math.sin(ang);addV([a[0]+(u[0]*ca+v[0]*sa)*ra,a[1]+(u[1]*ca+v[1]*sa)*ra,a[2]+(u[2]*ca+v[2]*sa)*ra],[-w[0],-w[1],-w[2]],col,e)}
     for(let i=0;i<seg;i++)I.push(c,r0+i+1,r0+i);
    }
    if(capB&&rb>1e-4){
     const c=addV(b,w,col,e),r0=P.length/3;
     for(let i=0;i<=seg;i++){const ang=i/seg*TAU,ca=Math.cos(ang),sa=Math.sin(ang);addV([b[0]+(u[0]*ca+v[0]*sa)*rb,b[1]+(u[1]*ca+v[1]*sa)*rb,b[2]+(u[2]*ca+v[2]*sa)*rb],w,col,e)}
     for(let i=0;i<seg;i++)I.push(c,r0+i,r0+i+1);
    }
   };
   /* smooth lathe along axis (origin + dir * t) */
   const lathe=(o,dir,parts,seg=16)=>{
    const[u,v,w]=basis(dir);
    for(const[t0,r0,t1,r1,col,e=0,cA=false,cB=false]of parts){
     const a=[o[0]+w[0]*t0,o[1]+w[1]*t0,o[2]+w[2]*t0],b=[o[0]+w[0]*t1,o[1]+w[1]*t1,o[2]+w[2]*t1];
     cyl(a,b,r0,r1,seg,col,e,cA,cB);
    }
   };
   /* smooth ellipsoid / sphere */
   const sphere=(c,rx,ry,rz,seg,rings,col,e=0)=>{
    const base=P.length/3;
    for(let j=0;j<=rings;j++){
     const phi=j/rings*Math.PI,sp=Math.sin(phi),cp=Math.cos(phi);
     for(let i=0;i<=seg;i++){
      const th=i/seg*TAU,ct=Math.cos(th),st=Math.sin(th);
      const nx=sp*ct,ny=sp*st,nz=cp;
      addV([c[0]+nx*rx,c[1]+ny*ry,c[2]+nz*rz],norm([nx/rx,ny/ry,nz/rz]),col,e);
     }
    }
    const stride=seg+1;
    for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){
     const a=base+j*stride+i,b=a+stride;
     I.push(a,b,b+1,a,b+1,a+1);
    }
   };
   /* smooth curved tube arc / ring */
   const arc=(c,u,v,R,r,a0,a1,segU,segV,col,e=0)=>{
    const w=norm(cross(u,v)),base=P.length/3,stride=segV+1;
    for(let i=0;i<=segU;i++){
     const a=a0+(a1-a0)*i/segU,ca=Math.cos(a),sa=Math.sin(a);
     const rx=u[0]*ca+v[0]*sa,ry=u[1]*ca+v[1]*sa,rz=u[2]*ca+v[2]*sa;
     const cx=c[0]+rx*R,cy=c[1]+ry*R,cz=c[2]+rz*R;
     for(let j=0;j<=segV;j++){
      const b=j/segV*TAU,cb=Math.cos(b),sb=Math.sin(b);
      const nx=rx*cb+w[0]*sb,ny=ry*cb+w[1]*sb,nz=rz*cb+w[2]*sb;
      addV([cx+nx*r,cy+ny*r,cz+nz*r],norm([nx,ny,nz]),col,e);
     }
    }
    for(let i=0;i<segU;i++)for(let j=0;j<segV;j++){
     const k=base+i*stride+j,m=k+stride;
     I.push(k,m,m+1,k,m+1,k+1);
    }
   };
   /* smooth loft with per-ring OR per-vertex (j, i) anatomical AO/shading callback */
   const loft=(rings,cols,capA=false,capB=false,aoFn=null)=>{
    const M=rings.length,S=rings[0].length,base=P.length/3,stride=S+1;
    const colAt=j=>Array.isArray(cols[0])?cols[Math.min(j,cols.length-1)]:cols;
    const cen=rings.map(r=>{const c=[0,0,0];for(const p of r){c[0]+=p[0];c[1]+=p[1];c[2]+=p[2]}return[c[0]/S,c[1]/S,c[2]/S]});
    for(let j=0;j<M;j++){
     const r=rings[j],rp=rings[Math.max(0,j-1)],rn=rings[Math.min(M-1,j+1)],c=cen[j],bcol=colAt(j);
     for(let i=0;i<=S;i++){
      const k=i%S,p=r[k],pL=r[(k-1+S)%S],pR=r[(k+1)%S];
      const tU=[pR[0]-pL[0],pR[1]-pL[1],pR[2]-pL[2]],tV=[rn[k][0]-rp[k][0],rn[k][1]-rp[k][1],rn[k][2]-rp[k][2]];
      let nn=cross(tU,tV);
      if(nn[0]*(p[0]-c[0])+nn[1]*(p[1]-c[1])+nn[2]*(p[2]-c[2])<0)nn=[-nn[0],-nn[1],-nn[2]];
      const col=aoFn?shade(bcol,aoFn(j,k,S)):bcol;
      addV(p,norm(nn),col,0);
     }
    }
    for(let j=0;j<M-1;j++)for(let i=0;i<S;i++){const a=base+j*stride+i,b=a+stride;I.push(a,b,b+1,a,b+1,a+1)}
    if(capA){
     const col=colAt(0),d=norm([cen[0][0]-cen[1][0],cen[0][1]-cen[1][1],cen[0][2]-cen[1][2]]),c0=addV(cen[0],d,col,0),r0=P.length/3;
     for(let i=0;i<=S;i++)addV(rings[0][i%S],d,col,0);
     for(let i=0;i<S;i++)I.push(c0,r0+i,r0+i+1);
    }
    if(capB){
     const col=colAt(M-1),d=norm([cen[M-1][0]-cen[M-2][0],cen[M-1][1]-cen[M-2][1],cen[M-1][2]-cen[M-2][2]]),c0=addV(cen[M-1],d,col,0),r0=P.length/3;
     for(let i=0;i<=S;i++)addV(rings[M-1][i%S],d,col,0);
     for(let i=0;i<S;i++)I.push(c0,r0+i+1,r0+i);
    }
   };
   const oval=(c,u,v,ru,rv,seg=12)=>Array.from({length:seg},(_,i)=>{const a=i/seg*TAU,ca=Math.cos(a),sa=Math.sin(a);return[c[0]+u[0]*ca*ru+v[0]*sa*rv,c[1]+u[1]*ca*ru+v[1]*sa*rv,c[2]+u[2]*ca*ru+v[2]*sa*rv]});
   /* organic cupped palm cross-section: gently arched dorsal back (+v) with soft fleshy sides and concave palmar cradle (-v) */
   const palmRing=(c,u,v,rw,rt,cup=0,bulge=0,seg=16)=>Array.from({length:seg},(_,i)=>{
    const a=i/seg*TAU,ca=Math.cos(a),sa=Math.sin(a);
    const xu=ca*rw;
    let yv=sa*rt;
    if(sa>0)yv*=0.95+0.10*(1-ca*ca)+bulge*Math.sin(ca*3.14)*.08; /* soft dorsal tendon contour */
    else yv+=cup*(1-ca*ca)*rt;                                    /* cupped palmar hollow */
    return[c[0]+u[0]*xu+v[0]*yv,c[1]+u[1]*xu+v[1]*yv,c[2]+u[2]*xu+v[2]*yv];
   });
   /* continuous 12-ring fleshy anatomical finger loft: 3-loop PIP & DIP joints, plump pads, baked side-valley AO so touching fingers read clearly, & flush curved nail */
   const fingerLoft=(pts,rads,dorsList,seg=10)=>{
    const nodes=[],nR=[],nD=[],nCol=[],nFlat=[],nPad=[],nCrease=[];
    const pushNode=(p,r,d,col,flat=0,pad=0,cr=0)=>{nodes.push(p);nR.push(r);nD.push(norm(d));nCol.push(col);nFlat.push(flat);nPad.push(pad);nCrease.push(cr)};
    /* proximal phalanx */
    pushNode(pts[0],rads[0]*1.06,dorsList[0],skinK,0,.04,.04);
    pushNode(lerp3(pts[0],pts[1],.48),(rads[0]+rads[1])*.49,lerp3(dorsList[0],dorsList[1],.48),skin,0,.08,0);
    /* 3-loop PIP knuckle cluster */
    pushNode(lerp3(pts[0],pts[1],.82),rads[1]*1.02,lerp3(dorsList[0],dorsList[1],.82),skin,0,.02,.04);
    pushNode(pts[1],rads[1]*1.10,dorsList[1],skinK,-.08,-.05,.08);
    pushNode(lerp3(pts[1],pts[2],.18),rads[1]*1.01,lerp3(dorsList[1],dorsList[2],.18),skin,0,.06,.04);
    /* middle phalanx (plump palmar cushion) */
    pushNode(lerp3(pts[1],pts[2],.54),(rads[1]+rads[2])*.49,lerp3(dorsList[1],dorsList[2],.54),skin,0,.10,0);
    /* 3-loop DIP knuckle cluster */
    pushNode(lerp3(pts[1],pts[2],.84),rads[2]*1.02,lerp3(dorsList[1],dorsList[2],.84),skin,0,.02,.03);
    pushNode(pts[2],rads[2]*1.07,dorsList[2],skinK,-.06,-.04,.06);
    pushNode(lerp3(pts[2],pts[3],.22),rads[2]*.99,lerp3(dorsList[2],dorsList[3],.22),skinT,.06,.10,0);
    /* fleshy fingertip pad & blunt rounded human tip */
    pushNode(lerp3(pts[2],pts[3],.62),rads[3]*1.06,lerp3(dorsList[2],dorsList[3],.62),skinT,.12,.18,0);
    pushNode(lerp3(pts[2],pts[3],.88),rads[3]*.86,dorsList[3],skinT,.08,.08,0);
    pushNode(pts[3],rads[3]*.54,dorsList[3],skinT,.04,0,0);
    const rings=[];
    for(let j=0;j<nodes.length;j++){
     const p=nodes[j],pp=nodes[Math.max(0,j-1)],pn=nodes[Math.min(nodes.length-1,j+1)];
     const fwd=norm([pn[0]-pp[0],pn[1]-pp[1],pn[2]-pp[2]]);
     const side=norm(cross(nD[j],fwd)),dors=norm(cross(fwd,side));
     const rw=nR[j]*1.07,rd=nR[j]*.92,fl=nFlat[j],pd=nPad[j];
     rings.push(Array.from({length:seg},(_,i)=>{
      const a=i/seg*TAU,ca=Math.cos(a),sa=Math.sin(a);
      let dy=sa*rd;
      if(sa>0)dy*=(1-fl*sa);
      else dy*=(1+pd*(-sa));
      return[p[0]+side[0]*ca*rw+dors[0]*dy,p[1]+side[1]*ca*rw+dors[1]*dy,p[2]+side[2]*ca*rw+dors[2]*dy];
     }));
    }
    /* baked anatomical AO: darker warm shadow on sides (inter-finger crevices) & palmar inner crease, bright warm highlight on dorsal ridge */
    loft(rings,nCol,true,true,(j,i,S)=>{
     const a=i/S*TAU,ca=Math.cos(a),sa=Math.sin(a);
     const sideAO=1-.15*ca*ca;
     const palmAO=sa<0?1+sa*(.12+nCrease[j]*1.4):1+.05*sa;
     return sideAO*palmAO;
    });
    /* flush curved fingernail plate hugging the dorsal distal phalanx */
    const pA=lerp3(pts[2],pts[3],.24),pB=lerp3(pts[2],pts[3],.88),nFwd=norm([pts[3][0]-pts[2][0],pts[3][1]-pts[2][1],pts[3][2]-pts[2][2]]);
    const nSide=norm(cross(dorsList[3],nFwd)),nDors=norm(cross(nFwd,nSide));
    const nU=4,nV=3,nb=P.length/3;
    for(let iv=0;iv<=nV;iv++){
     const tv=iv/nV,pc=lerp3(pA,pB,tv),rr=(rads[2]*(1-tv)+rads[3]*tv)*(.95-.14*tv*tv);
     for(let iu=0;iu<=nU;iu++){
      const ang=(iu/nU-.5)*1.12,sa=Math.sin(ang),ca=Math.cos(ang);
      const lift=rr*.86+.0006;
      const vx=pc[0]+nSide[0]*sa*rr*.84+nDors[0]*ca*lift;
      const vy=pc[1]+nSide[1]*sa*rr*.84+nDors[1]*ca*lift;
      const vz=pc[2]+nSide[2]*sa*rr*.84+nDors[2]*ca*lift;
      addV([vx,vy,vz],norm([nSide[0]*sa*.5+nDors[0]*ca,nSide[1]*sa*.5+nDors[1]*ca,nSide[2]*sa*.5+nDors[2]*ca]),nail,0);
     }
    }
    for(let iv=0;iv<nV;iv++)for(let iu=0;iu<nU;iu++){
     const a=nb+iv*(nU+1)+iu,b=a+nU+1;
     I.push(a,b,b+1,a,b+1,a+1);
    }
   };
   /* organic anatomical right hand rig: steep forearm -> flexed slim wrist -> broad fleshy palm + knuckle domes -> arched thumb -> touching plump fingers */
   const hand=(gripR=.028,mode='upright')=>{
    if(mode=='torch'){
     /* Natural, non-stick FPS flashlight hand:
        - Forearm rises STEEPLY from bottom-right -> distinct ~35° wrist flexion into a BROAD, fleshy cupped hand (breaks the straight-stick look!)
        - Arched, dynamically bent thumb rising from a plump thenar bulge and flexing downward onto the top switch
        - 4 full-thickness adult fingers packed snugly shoulder-to-shoulder underneath & on the left-lower flank, cleanly separated from thumb */
     const R=gripR;
     /* 1. Steep white lab-coat forearm + tailored blue cuff (angled strongly upward from lower-right edge) */
     const sDir=norm([-.30,.52,.80]),[su,sv]=basis(sDir);
     loft([
      oval([.108,-.158,-.196],su,sv,.050,.043,14),
      oval([.082,-.112,-.134],su,sv,.044,.037,14),
      oval([.060,-.076,-.088],su,sv,.038,.032,14)
     ],sleeve,false,true,(j,i,S)=>1-.08*Math.cos(i/S*TAU));
     loft([
      oval([.063,-.080,-.093],su,sv,.040,.034,14),
      oval([.051,-.062,-.070],su,sv,.035,.029,14)
     ],cuff,true,true,(j,i,S)=>1-.10*Math.cos(i/S*TAU));
     /* 2. Distinct slim flexed wrist -> BROAD fleshy palm heel (hypothenar bulge) -> wide dorsal hand-back -> arched MCP knuckle ridge */
     const hU=norm([.08,.24,.96]),hV=norm([.94,-.28,.18]); /* hU = across palm width, hV = dorsal outward normal (faces right & slightly up) */
     loft([
      palmRing([.050,-.060,-.068],hU,hV,.022,.017,0,0,16),    /* slim flexed wrist inside blue cuff */
      palmRing([.044,-.044,-.048],hU,hV,.025,.018,.08,0,16),  /* wrist flexion neck */
      palmRing([.039,-.024,-.030],hU,hV,.036,.022,.22,1,16),  /* broad fleshy palm heel + hypothenar muscle flare */
      palmRing([.034,.002,-.020],hU,hV,.041,.023,.30,1,16),   /* wide muscular back-of-hand wrapping right side of barrel */
      palmRing([.031,.025,-.014],hU,hV,.036,.019,.24,1,16),   /* broad MCP knuckle ridge */
      palmRing([.027,.041,-.008],hU,hV,.020,.014,.10,0,16)    /* index MCP taper */
     ],[skinS,skinS,skin,skin,skinK,skinK],false,true,(j,i,S)=>{
      const sa=Math.sin(i/S*TAU);
      return sa<0?1+.16*sa:1+.05*sa; /* warm shadow in cupped palm, lit dorsal back */
     });
     /* fleshy hypothenar pad (soft outer palm heel below pinky) */
     sphere([.038,-.028,-.042],.017,.020,.016,10,7,skin);
     /* 3. Plump, sculpted thenar eminence (thumb muscle pad) bulging warmly from wrist/palm toward the upper-right */
     const tDir=norm([-.36,.64,.68]),[tu,tv]=basis(tDir);
     loft([
      oval([.038,-.044,-.034],tu,tv,.020,.017,12),
      oval([.030,-.022,-.010],tu,tv,.019,.0165,12),
      oval([.023,-.002,.012],tu,tv,.016,.014,12),
      oval([.018,.012,.023],tu,tv,.013,.0118,12)
     ],[skinS,skin,skin,skinK],false,false,(j,i,S)=>1-.10*Math.sin(i/S*TAU));
     /* 4. Natural fleshy thumb-index web (purlicue) curving gently down from thumb base to index knuckle */
     const wDir=norm([.34,.68,-.65]),[wu,wv]=basis(wDir);
     loft([
      oval([.019,.014,.021],wu,wv,.0095,.0065,10),
      oval([.024,.027,.008],wu,wv,.0090,.0060,10),
      oval([.027,.038,-.004],wu,wv,.0095,.0065,10)
     ],[skin,skinS,skin],false,false);
     /* 5. Four FULL-THICKNESS adult fingers packed snugly flesh-to-flesh (zero rake-like gaps, cleanly separated below thumb!) */
     const F=[
      {y:.041,r:[.0102,.0095,.0087,.0078],a0:.05,a1:.86,dy:.0015},  /* index: stops at 155° (wide separation from top thumb) */
      {y:.023,r:[.0106,.0099,.0090,.0081],a0:.09,a1:.90,dy:.0010},  /* middle: stops at 162° */
      {y:.005,r:[.0099,.0092,.0084,.0075],a0:.14,a1:.85,dy:.0005},  /* ring: stops at 153° */
      {y:-.012,r:[.0089,.0082,.0075,.0066],a0:.19,a1:.77,dy:0}      /* pinky: stops at 139° */
     ];
     for(const f of F){
      const o=R+f.r[0]*.54;
      const pt=(t,dr=0)=>{const a=(f.a0+(f.a1-f.a0)*t)*Math.PI;return[Math.cos(a)*(o+dr),f.y+t*f.dy,-Math.sin(a)*(o+dr)]};
      const dr=t=>{const a=(f.a0+(f.a1-f.a0)*t)*Math.PI;return[Math.cos(a),0,-Math.sin(a)]};
      /* raised anatomical MCP knuckle dome on dorsal hand edge */
      const kn=pt(0,.003);sphere(kn,f.r[0]*1.08,f.r[0]*1.05,f.r[0]*1.05,8,6,skinK);
      fingerLoft([pt(0,.002),pt(.35,0),pt(.70,-.001),pt(1,-.001)],f.r,[dr(0),dr(.35),dr(.70),dr(1)],10);
     }
     /* 6. Dynamically ARCHED, BENT opposable thumb: abducts out/up from thenar -> arches over IP joint -> presses down onto switch! */
     fingerLoft([
      [.018,.012,.023],
      [.010,.030,.035],   /* distinct upward IP knuckle arch (breaks straight-stick line!) */
      [.002,.046,.0325],  /* flexes downward toward barrel top */
      [-.001,.058,.0265]  /* cushioned thumb pad pressing right behind the green LED */
     ],[.0128,.0112,.0100,.0088],[[.38,-.05,.92],[.18,.06,.98],[.04,.18,.98],[0,.34,.94]],10);
     return;
    }
    /* ================= upright grip hand (flare, drink can, flashbang, lantern) ================= */
    const R=gripR;
    /* 1. Steep white-coat sleeve + blue cuff with natural wrist flexion */
    const sDir=norm([-.26,.54,.80]),[su,sv]=basis(sDir);
    loft([
     oval([.076,-.162,-.198],su,sv,.049,.042,14),
     oval([.054,-.112,-.134],su,sv,.043,.036,14),
     oval([.037,-.076,-.088],su,sv,.036,.030,14)
    ],sleeve,false,true,(j,i,S)=>1-.08*Math.cos(i/S*TAU));
    loft([
     oval([.039,-.080,-.093],su,sv,.038,.032,14),
     oval([.031,-.062,-.070],su,sv,.034,.028,14)
    ],cuff,true,true,(j,i,S)=>1-.10*Math.cos(i/S*TAU));
    /* 2. Flexed slim wrist -> broad fleshy cupped palm hugging right-near (+X, -Y) side of upright cylinder */
    const pU=[0,0,1],pV=norm([.82,-.57,0]);
    loft([
     palmRing([.031,-.060,-.068],pU,pV,.022,.017,0,0,16),
     palmRing([.028,-.044,-.048],pU,pV,.026,.019,.08,0,16),
     palmRing([R*.84,-R*.72,-.030],pU,pV,.036,.022,.24,1,16),
     palmRing([R*1.02,-R*.24,-.016],pU,pV,.040,.021,.30,1,16),
     palmRing([R*1.02,R*.08,-.010],pU,pV,.033,.017,.20,1,16)
    ],[skinS,skinS,skin,skin,skinK],false,true,(j,i,S)=>{
     const sa=Math.sin(i/S*TAU);
     return sa<0?1+.16*sa:1+.05*sa;
    });
    sphere([R*.72,-R*.82,-.044],.016,.017,.017,10,7,skin); /* fleshy palm heel */
    /* 3. Plump thenar muscle pad sweeping smoothly across lower-front (-Y) to thumb base */
    const tDir=norm([-.74,-.24,.62]),[tu,tv]=basis(tDir);
    loft([
     oval([R*.68,-R*.88,-.038],tu,tv,.020,.017,12),
     oval([R*.40,-(R+.011),-.032],tu,tv,.0185,.0155,12),
     oval([R*.14,-(R+.011),-.025],tu,tv,.015,.013,12)
    ],[skinS,skin,skin],false,false);
    /* 4. Fleshy thumb-to-index web bridge */
    const wDir=norm([.65,.42,.63]),[wu,wv]=basis(wDir);
    loft([
     oval([R*.18,-(R+.008),-.019],wu,wv,.0095,.0065,10),
     oval([R*.64,-R*.72,-.004],wu,wv,.0095,.0060,10),
     oval([R*.96,-R*.16,.011],wu,wv,.0095,.0065,10)
    ],[skin,skinS,skin],false,false);
    /* 5. Four plump flesh-to-flesh fingers hugging cylinder right -> far (+Y) -> far-left (-X) */
    const wrap=clamp((.030-R)*7,-.10,.14);
    const F=[
     {z:.017,r:[.0098,.0091,.0082,.0073],span:.95+wrap,tilt:.004}, /* index */
     {z:-.001,r:[.0102,.0095,.0086,.0076],span:.99+wrap,tilt:.003},/* middle */
     {z:-.019,r:[.0095,.0088,.0079,.0070],span:.93+wrap,tilt:.002},/* ring */
     {z:-.036,r:[.0085,.0078,.0070,.0061],span:.85+wrap,tilt:.001} /* pinky */
    ];
    for(const f of F){
     const o=R+f.r[0]*.55;
     const pt=(t,dr=0)=>{const a=-.16+t*f.span*Math.PI;return[Math.cos(a)*(o+dr),Math.sin(a)*(o+dr),f.z+t*f.tilt]};
     const dr=t=>{const a=-.16+t*f.span*Math.PI;return[Math.cos(a),Math.sin(a),0]};
     const kn=pt(0,.003);sphere(kn,f.r[0]*1.06,f.r[0]*1.06,f.r[0]*1.04,8,6,skinK);
     fingerLoft([pt(0,.002),pt(.35,0),pt(.70,-.001),pt(1,-.001)],f.r,[dr(0),dr(.35),dr(.70),dr(1)],10);
    }
    /* 6. Arched opposable right thumb curving smoothly across lower-front (-Y) to near-left (-X) */
    const rt=R+.0065;
    const tpt=(ang,z,dr=0)=>[Math.cos(ang)*(rt+dr),Math.sin(ang)*(rt+dr),z];
    const tdr=ang=>[Math.cos(ang),Math.sin(ang),.24];
    const tEnd=-Math.PI*(.82+wrap*.35);
    fingerLoft([
     [R*.14,-(R+.011),-.025],
     tpt(-Math.PI*.55,-.013,.003),  /* arched outward knuckle bend */
     tpt(-Math.PI*.70,-.002,.001),
     tpt(tEnd,.008,-.001)
    ],[.0128,.0110,.0096,.0084],[tdr(-Math.PI*.48),tdr(-Math.PI*.55),tdr(-Math.PI*.70),tdr(tEnd)],10);
   };
   fn({cyl,lathe,sphere,arc,loft,oval,hand});
   const v=gl.createVertexArray();gl.bindVertexArray(v);
   const at=(l,n,d)=>{buf(gl.ARRAY_BUFFER,new Float32Array(d));gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)};
   at(0,3,P);at(1,4,N);at(2,4,C);buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I));gl.bindVertexArray(null);
   return{v,n:I.length};
  };
  /* 0 & 1: Detailed Tactical Aluminum Flashlight aligned on local +Y axis (OFF / ON) */
  const torchMesh=lit=>makeMesh(({lathe,sphere,arc,hand})=>{
   hand(.022,'torch');
   const body=[.16,.18,.21],bodyL=[.24,.27,.30],grip=[.11,.12,.14],gripH=[.20,.22,.25],ring=[.82,.65,.24],bezel=[.13,.15,.18],lens=lit?[1,.97,.82]:[.40,.46,.50];
   lathe([0,0,0],[0,1,0],[
    [-.062,.019,-.056,.0225,bezel,0,true,false],
    [-.056,.0225,-.044,.0225,bodyL,0],
    [-.044,.0215,-.038,.0215,grip,0],
    [-.038,.0225,-.022,.0225,grip,0],
    [-.022,.0232,-.017,.0232,gripH,0],
    [-.017,.0225,.006,.0225,grip,0],
    [.006,.0232,.011,.0232,gripH,0],
    [.011,.0225,.034,.0225,grip,0],
    [.034,.0232,.039,.0232,gripH,0],
    [.039,.0225,.050,.0225,grip,0],
    [.050,.0235,.082,.0235,body,0],
    [.082,.0252,.092,.0252,ring,0],
    [.092,.0238,.102,.0250,bodyL,0],
    [.102,.0250,.110,.029,body,0],
    [.110,.029,.150,.041,body,0],
    [.150,.041,.170,.042,bezel,0,false,false],
    [.170,.042,.174,.037,bezel,0,false,false],
    [.174,.037,.160,.032,lit?[.96,.90,.66]:[.26,.30,.34],lit?1:0,false,false]
   ],18);
   sphere([0,.158,0],.032,.010,.032,14,7,lens,lit?1:0);
   arc([0,-.064,0],[1,0,0],[0,1,0],.0085,.0022,Math.PI,TAU,10,6,[.48,.50,.54]);
   sphere([0,.069,.0255],.009,.012,.0055,10,6,[.12,.13,.15]);
   sphere([0,.071,.0295],.0052,.0062,.0038,10,6,lit?[.24,1,.46]:[.86,.22,.16],lit?1:0);
  });
  /* 2: Smooth cylindrical Decoy Flare with tapered brass collar & flame tip */
  const flareMesh=makeMesh(({lathe,sphere,hand})=>{
   hand(.022,'upright');
   const red=[.82,.19,.14],redD=[.66,.14,.11],blk=[.15,.16,.18],gold=[.88,.72,.28],brass=[.78,.58,.22];
   lathe([0,0,0],[0,.07,1],[
    [-.068,.018,-.060,.022,blk,0,true,false],
    [-.060,.022,.015,.022,red,0],
    [.015,.0228,.042,.0228,blk,0],
    [.042,.022,.082,.022,red,0],
    [.082,.023,.100,.023,gold,0],
    [.100,.022,.132,.021,redD,0],
    [.132,.023,.148,.022,brass,0],
    [.148,.022,.160,.017,brass,0,false,true]
   ],16);
   sphere([0,.012,.166],.014,.014,.014,12,7,[1,.46,.14],1);
   sphere([0,.013,.176],.0085,.0085,.013,10,6,[1,.82,.32],1);
  });
  /* 3: Smooth realistic Glucose Energy Drink Can */
  const drinkMesh=makeMesh(({cyl,lathe,arc,hand})=>{
   hand(.031,'upright');
   const grn=[.14,.60,.38],grnL=[.20,.70,.46],gold=[.86,.68,.24],alu=[.80,.82,.84],aluD=[.62,.65,.68];
   lathe([0,0,0],[0,0,1],[
    [-.062,.024,-.054,.031,aluD,0,true,false],
    [-.054,.031,-.008,.031,grn,0],
    [-.008,.0314,.054,.0314,gold,0],
    [.054,.031,.086,.031,grnL,0],
    [.086,.031,.102,.0265,alu,0],
    [.102,.0265,.107,.0275,alu,0],
    [.107,.0275,.105,.024,aluD,0,false,true]
   ],18);
   cyl([0,-.0316,.007],[0,-.0316,.039],.0042,.0042,8,[.96,.97,.94]);
   cyl([-.015,-.0292,.023],[.015,-.0292,.023],.0042,.0042,8,[.96,.97,.94]);
   arc([0,.003,.107],[1,0,0],[0,1,0],.007,.0018,0,TAU,12,6,[.90,.92,.94]);
   cyl([0,-.004,.107],[0,-.012,.108],.0028,.0022,8,[.74,.76,.78]);
  });
  /* 4: Smooth cylindrical UV Flashbang */
  const flashMesh=makeMesh(({cyl,lathe,sphere,arc,hand})=>{
   hand(.027,'upright');
   const gun=[.24,.26,.32],gunD=[.16,.18,.22],cap=[.48,.50,.56],uv=[.68,.46,1],uvB=[.84,.72,1];
   lathe([0,0,0],[0,0,1],[
    [-.062,.020,-.054,.027,gunD,0,true,false],
    [-.054,.027,-.004,.027,gun,0],
    [-.004,.024,.001,.025,gunD,0],
    [.001,.0285,.022,.0285,uv,1],
    [.022,.025,.027,.027,gunD,0],
    [.027,.027,.068,.027,gun,0],
    [.068,.024,.073,.025,gunD,0],
    [.073,.0285,.094,.0285,uvB,1],
    [.094,.025,.104,.027,gun,0],
    [.104,.027,.116,.022,cap,0],
    [.116,.022,.138,.015,cap,0,false,true]
   ],16);
   cyl([.026,.004,.012],[.028,.004,.118],.005,.0045,8,cap);
   sphere([0,0,.140],.013,.013,.007,10,5,gunD);
   arc([-.024,.004,.130],[1,0,0],[0,0,1],.015,.0026,0,TAU,14,6,[.90,.74,.28]);
  });
  /* 5: Smooth domed Portable Safe Lantern */
  const lanternMesh=makeMesh(({cyl,lathe,sphere,arc,hand})=>{
   hand(.040,'upright');
   const iron=[.18,.20,.23],ironL=[.28,.31,.34],glass=[1,.80,.36],core=[1,.96,.76],wire=[.66,.68,.72];
   lathe([0,0,0],[0,0,1],[
    [-.056,.036,-.046,.043,iron,0,true,false],
    [-.046,.043,-.010,.041,ironL,0],
    [-.010,.041,-.004,.032,iron,0,false,true],
    [-.004,.031,.028,.039,glass,1],
    [.028,.039,.072,.040,glass,1],
    [.072,.040,.100,.032,glass,1],
    [.100,.032,.108,.047,iron,0],
    [.108,.047,.128,.036,ironL,0],
    [.128,.036,.142,.019,iron,0],
    [.142,.019,.150,.011,ironL,0,false,true]
   ],16);
   sphere([0,0,.048],.017,.017,.025,10,6,core,1);
   for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4,cx=Math.cos(a)*.042,cy=Math.sin(a)*.042;
    cyl([cx,cy,-.008],[cx,cy,.106],.0026,.0026,6,iron);
   }
   arc([0,0,.130],[1,0,0],[0,0,1],.040,.0030,0,Math.PI,14,6,wire);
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
  let lx=(s==1?.225:.24)+Math.cos(bob)*.018*sp,ly=(s==1?.475:.49)-Math.abs(Math.sin(bob))*.012*sp,lz=(s==1?-.17:-.20)+Math.sin(bob*2)*.016*sp+Math.sin(t*1.9)*.004;
  let rx=s==1?.08:.04,ry=s==1?-.16:-.08,rz=s==1?.27:.16;
  /* crouch tilt */
  if(me.crouch){lx-=.03;lz-=.02;ry-=.12}
  /* equip dip (MC swap motion) */
  if(this.sw>0){const dip=Math.sin(this.sw*Math.PI);lz-=dip*.22;rx-=dip*.35}
  /* item-specific use animation */
  if(this.anim&&this.adur>0){
   const u=clamp(this.at/this.adur,0,1);
   if(this.anim=='torch'){
    const k=Math.sin(u*Math.PI);ly+=k*.025;lz-=k*.018;rx-=k*.11;ry+=k*.10;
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
 '<svg viewBox="0 0 16 16"><rect x="2" y="6" width="8" height="4" rx="1.5" fill="#525a62"/><rect x="7" y="6" width="2" height="4" fill="#e0b04a"/><path d="M10 5.5 L14 3.5 Q14.8 8 14 12.5 L10 10.5 Z" fill="#3a4046"/><ellipse cx="14" cy="8" rx="1.2" ry="4" fill="#ffe98a"/></svg>',
 '<svg viewBox="0 0 16 16"><rect x="6" y="4" width="4" height="10" rx="1.5" fill="#c83224"/><rect x="6" y="7" width="4" height="2" fill="#222528"/><rect x="6" y="10" width="4" height="1.8" fill="#e0b04a"/><path d="M6.3 4.2 Q8 2 9.7 4.2 Z" fill="#c8943a"/><ellipse cx="8" cy="2.3" rx="1.4" ry="1.6" fill="#ff9e36"/><circle cx="8" cy="1.8" r=".8" fill="#fff4a8"/></svg>',
 '<svg viewBox="0 0 16 16"><rect x="4.5" y="3.8" width="7" height="10.2" rx="1.8" fill="#2c9c64"/><rect x="4.5" y="6.2" width="7" height="4.8" fill="#d9b038"/><rect x="7.3" y="7.1" width="1.4" height="3" rx=".4" fill="#fff"/><rect x="6.5" y="7.9" width="3" height="1.4" rx=".4" fill="#fff"/><path d="M5.2 3.8 L6 2.5 L10 2.5 L10.8 3.8 Z" fill="#cbd0d4"/><ellipse cx="8" cy="2.5" rx="2" ry=".6" fill="#9ea6ac"/></svg>',
 '<svg viewBox="0 0 16 16"><rect x="5.2" y="4.2" width="5.6" height="9.8" rx="2" fill="#464b58"/><rect x="5.2" y="6.3" width="5.6" height="1.8" rx=".6" fill="#a87cff"/><rect x="5.2" y="10" width="5.6" height="1.8" rx=".6" fill="#a87cff"/><rect x="6.3" y="2.4" width="3.4" height="2" rx=".8" fill="#7c8290"/><circle cx="11.2" cy="3.4" r="1.6" fill="none" stroke="#e0b04a" stroke-width="1.2"/></svg>',
 '<svg viewBox="0 0 16 16"><path d="M4.5 5.8 Q8 3.2 11.5 5.8 Z" fill="#3a4046"/><ellipse cx="8" cy="9" rx="3.4" ry="3.3" fill="#ffcf54"/><ellipse cx="8" cy="9" rx="1.6" ry="2" fill="#fff5be"/><rect x="4.2" y="11.8" width="7.6" height="2.2" rx="1" fill="#3a4046"/><path d="M5.2 5.2 Q8 .8 10.8 5.2" fill="none" stroke="#9aa0a6" stroke-width="1.3"/></svg>'
];
