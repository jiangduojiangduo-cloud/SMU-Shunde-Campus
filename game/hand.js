/* ================= first-person 3D held items (anatomical FPS hand rig + smooth low-poly viewmodels), MC-style 5-slot hotbar & use animations ================= */
const HAND={
 slot:1,visSlot:1,sw:0,swDir:0,anim:'',at:0,adur:0,nameT:0,
 vao:[],cnt:[],M:new Float32Array(16*16),
 initGL(){
  this.vao=[];this.cnt=[];
  for(let i=0;i<16;i++){this.M[i*16]=this.M[i*16+5]=this.M[i*16+10]=this.M[i*16+15]=1}
  /* natural anatomical skin palette (subsurface warmth on knuckles/tips, warm shadow in wrist/creases, translucent nail plate) */
  const skin=[.86,.71,.59],skinK=[.83,.63,.52],skinT=[.85,.66,.55],skinS=[.75,.59,.48],nail=[.93,.83,.78],sleeve=[.85,.87,.84],cuff=[.22,.46,.76];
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
   /* smooth lathe along axis (origin + dir * t) from profile segments */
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
   /* smooth curved tube arc / ring (for handles & pull rings) */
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
   /* smooth loft through cross-section rings with optional per-ring vertex color array for anatomical shading */
   const loft=(rings,cols,capA=false,capB=false)=>{
    const M=rings.length,S=rings[0].length,base=P.length/3,stride=S+1;
    const colAt=j=>Array.isArray(cols[0])?cols[Math.min(j,cols.length-1)]:cols;
    const cen=rings.map(r=>{const c=[0,0,0];for(const p of r){c[0]+=p[0];c[1]+=p[1];c[2]+=p[2]}return[c[0]/S,c[1]/S,c[2]/S]});
    for(let j=0;j<M;j++){
     const r=rings[j],rp=rings[Math.max(0,j-1)],rn=rings[Math.min(M-1,j+1)],c=cen[j],col=colAt(j);
     for(let i=0;i<=S;i++){
      const k=i%S,p=r[k],pL=r[(k-1+S)%S],pR=r[(k+1)%S];
      const tU=[pR[0]-pL[0],pR[1]-pL[1],pR[2]-pL[2]],tV=[rn[k][0]-rp[k][0],rn[k][1]-rp[k][1],rn[k][2]-rp[k][2]];
      let nn=cross(tU,tV);
      if(nn[0]*(p[0]-c[0])+nn[1]*(p[1]-c[1])+nn[2]*(p[2]-c[2])<0)nn=[-nn[0],-nn[1],-nn[2]];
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
   /* anatomical palm cross-section ring: flatter dorsal back (+v) with subtle tendon contour, gently cupped palmar underside (-v) */
   const palmRing=(c,u,v,rw,rt,cup=0,seg=16)=>Array.from({length:seg},(_,i)=>{
    const a=i/seg*TAU,ca=Math.cos(a),sa=Math.sin(a);
    const xu=ca*rw;
    let yv=sa*rt;
    if(sa>0)yv*=0.94+0.06*(1-ca*ca); /* gentle dorsal arch */
    else yv+=cup*(1-ca*ca)*rt;       /* longitudinal/transverse palmar cupping */
    return[c[0]+u[0]*xu+v[0]*yv,c[1]+u[1]*xu+v[1]*yv,c[2]+u[2]*xu+v[2]*yv];
   });
   /* continuous 11-ring anatomical finger loft: 3-loop PIP & DIP knuckle clusters, oval dorsal-flattened cross-section, cushioned distal pad & flush curved fingernail */
   const fingerLoft=(pts,rads,dorsList,seg=10)=>{
    /* pts: [MCP, PIP, DIP, TIP], rads: [r0, r1, r2, r3], dorsList: outward dorsal vectors per joint */
    const nodes=[],nR=[],nD=[],nCol=[],nFlat=[],nPad=[];
    const pushNode=(p,r,d,col,flat=0,pad=0)=>{nodes.push(p);nR.push(r);nD.push(norm(d));nCol.push(col);nFlat.push(flat);nPad.push(pad)};
    /* proximal phalanx */
    pushNode(pts[0],rads[0]*1.04,dorsList[0],skinK,0,0);
    pushNode(lerp3(pts[0],pts[1],.50),(rads[0]+rads[1])*.48,lerp3(dorsList[0],dorsList[1],.5),skin,0,.04);
    /* 3-edge-loop PIP knuckle cluster */
    pushNode(lerp3(pts[0],pts[1],.84),rads[1]*1.02,lerp3(dorsList[0],dorsList[1],.84),skin,0,0);
    pushNode(pts[1],rads[1]*1.08,dorsList[1],skinK,-.06,-.04);
    pushNode(lerp3(pts[1],pts[2],.18),rads[1]*1.00,lerp3(dorsList[1],dorsList[2],.18),skin,0,.03);
    /* middle phalanx */
    pushNode(lerp3(pts[1],pts[2],.55),(rads[1]+rads[2])*.48,lerp3(dorsList[1],dorsList[2],.55),skin,0,.05);
    /* 3-edge-loop DIP knuckle cluster */
    pushNode(lerp3(pts[1],pts[2],.85),rads[2]*1.01,lerp3(dorsList[1],dorsList[2],.85),skin,0,0);
    pushNode(pts[2],rads[2]*1.06,dorsList[2],skinK,-.05,-.03);
    pushNode(lerp3(pts[2],pts[3],.22),rads[2]*.98,lerp3(dorsList[2],dorsList[3],.22),skinT,.06,.08);
    /* distal fingertip pad & blunt-rounded natural human tip */
    pushNode(lerp3(pts[2],pts[3],.64),rads[3]*1.04,lerp3(dorsList[2],dorsList[3],.64),skinT,.12,.14);
    pushNode(lerp3(pts[2],pts[3],.90),rads[3]*.84,dorsList[3],skinT,.08,.06);
    pushNode(pts[3],rads[3]*.52,dorsList[3],skinT,.04,0);
    const rings=[];
    for(let j=0;j<nodes.length;j++){
     const p=nodes[j],pp=nodes[Math.max(0,j-1)],pn=nodes[Math.min(nodes.length-1,j+1)];
     const fwd=norm([pn[0]-pp[0],pn[1]-pp[1],pn[2]-pp[2]]);
     const side=norm(cross(nD[j],fwd)),dors=norm(cross(fwd,side));
     const rw=nR[j]*1.05,rd=nR[j]*.90,fl=nFlat[j],pd=nPad[j];
     rings.push(Array.from({length:seg},(_,i)=>{
      const a=i/seg*TAU,ca=Math.cos(a),sa=Math.sin(a);
      /* +sa = dorsal side, -sa = palmar pad side */
      let dy=sa*rd;
      if(sa>0)dy*=(1-fl*sa);        /* dorsal flattening on nailbed (or slight knuckle crest when fl<0) */
      else dy*=(1+pd*(-sa));        /* cushioned palmar pad */
      return[p[0]+side[0]*ca*rw+dors[0]*dy,p[1]+side[1]*ca*rw+dors[1]*dy,p[2]+side[2]*ca*rw+dors[2]*dy];
     }));
    }
    loft(rings,nCol,true,true);
    /* flush curved fingernail shield hugging the dorsal distal phalanx */
    const pA=lerp3(pts[2],pts[3],.26),pB=lerp3(pts[2],pts[3],.90),nFwd=norm([pts[3][0]-pts[2][0],pts[3][1]-pts[2][1],pts[3][2]-pts[2][2]]);
    const nSide=norm(cross(dorsList[3],nFwd)),nDors=norm(cross(nFwd,nSide));
    const nU=4,nV=3,nb=P.length/3;
    for(let iv=0;iv<=nV;iv++){
     const tv=iv/nV,pc=lerp3(pA,pB,tv),rr=(rads[2]*(1-tv)+rads[3]*tv)*(.93-.14*tv*tv);
     for(let iu=0;iu<=nU;iu++){
      const ang=(iu/nU-.5)*1.12,sa=Math.sin(ang),ca=Math.cos(ang);
      const lift=rr*.84+.0006;
      const vx=pc[0]+nSide[0]*sa*rr*.82+nDors[0]*ca*lift;
      const vy=pc[1]+nSide[1]*sa*rr*.82+nDors[1]*ca*lift;
      const vz=pc[2]+nSide[2]*sa*rr*.82+nDors[2]*ca*lift;
      addV([vx,vy,vz],norm([nSide[0]*sa*.5+nDors[0]*ca,nSide[1]*sa*.5+nDors[1]*ca,nSide[2]*sa*.5+nDors[2]*ca]),nail,0);
     }
    }
    for(let iv=0;iv<nV;iv++)for(let iu=0;iu<nU;iu++){
     const a=nb+iv*(nU+1)+iu,b=a+nU+1;
     I.push(a,b,b+1,a,b+1,a+1);
    }
   };
   /* continuous anatomical right hand rig: visible sleeve + blue cuff, cupped trapezoidal palm arch, thumb webbing (purlicue) & 3-loop lofted fingers */
   const hand=(gripR=.028,mode='upright')=>{
    if(mode=='torch'){
     /* biomechanically verified FPS barrel grip (Phasmophobia / Resident Evil / Left 4 Dead style):
        - 4 MCP knuckles slope along the RIGHT-LOWER side of the barrel (pinky low-rear -> index mid-front)
        - 4 fingers curl smoothly underneath and stop cleanly on the LEFT-LOWER/MID side (140°-162°), NEVER climbing into the thumb
        - Thumb rises cleanly from the radial/upper-right palm along the TOP spine (+Z) behind the power switch (>4.4 cm separation from index!) */
     const R=gripR;
     /* 1. White-coat sleeve + blue cuff entering cleanly from lower-right */
     const sDir=norm([-.36,.84,.40]),[su,sv]=basis(sDir);
     loft([
      oval([.108,-.218,-.108],su,sv,.048,.041,14),
      oval([.078,-.144,-.074],su,sv,.041,.035,14),
      oval([.054,-.088,-.049],su,sv,.035,.030,14)
     ],sleeve,false,true);
     loft([
      oval([.057,-.095,-.052],su,sv,.037,.032,14),
      oval([.046,-.068,-.039],su,sv,.033,.027,14)
     ],cuff,true,true);
     /* 2. Continuous wrist -> flared cupped palm sitting cleanly on the RIGHT-LOWER (+X, -Z) side of the barrel */
     const hU=norm([.12,.22,.97]),hV=norm(cross(sDir,hU)); /* hU = across palm width, hV = dorsal outward normal */
     loft([
      palmRing([.046,-.070,-.040],hU,hV,.020,.016,0,16),    /* slim oval wrist inside cuff */
      palmRing([.039,-.046,-.030],hU,hV,.022,.017,.08,16),  /* distal wrist */
      palmRing([.033,-.020,-.021],hU,hV,.027,.018,.22,16),  /* palm heel flaring out */
      palmRing([.028,.006,-.016],hU,hV,.027,.017,.30,16),   /* cupped metacarpal palm hugging right-lower barrel */
      palmRing([.026,.025,-.012],hU,hV,.022,.015,.22,16),   /* sloping MCP knuckle ridge (below thumb plane) */
      palmRing([.024,.039,-.008],hU,hV,.013,.011,.10,16)    /* index-side MCP taper */
     ],[skinS,skin,skin,skin,skinK,skinK],false,true);
     /* subtle ulnar styloid bone landmark on lower-outer wrist */
     sphere([.042,-.054,-.041],.008,.010,.0075,8,6,skinK);
     /* 3. Sculpted thenar eminence (radial thumb muscle) rising smoothly from upper-wrist onto upper-right barrel shoulder */
     const tDir=norm([-.34,.84,.42]),[tu,tv]=basis(tDir);
     loft([
      oval([.030,-.042,-.014],tu,tv,.017,.0145,12),
      oval([.022,-.019,.003],tu,tv,.0155,.0135,12),
      oval([.015,.002,.017],tu,tv,.013,.0115,12),
      oval([.011,.014,.023],tu,tv,.0112,.0102,12)
     ],[skinS,skin,skin,skinK],false,false);
     /* 4. Clean concave thumb-index web (purlicue) bridging thumb MCP down-right to index MCP along right side of barrel */
     const wDir=norm([.42,.66,-.62]),[wu,wv]=basis(wDir);
     loft([
      oval([.013,.014,.020],wu,wv,.0075,.0055,10),
      oval([.020,.026,.008],wu,wv,.0070,.0050,10),
      oval([.024,.036,-.003],wu,wv,.0075,.0055,10)
     ],[skin,skinS,skin],false,false);
     /* 5. Four continuous 3-loop fingers (index -> pinky) curving from RIGHT-LOWER knuckles under barrel to LEFT-LOWER/MID side
        (angles stop at 0.78*pi .. 0.90*pi, leaving the entire upper-left barrel completely clear between index tip and thumb!) */
     const F=[
      {y:.040,r:[.0087,.0081,.0074,.0066],a0:.04,a1:.87,dy:.0015},  /* index: stops cleanly at 157° (left-lower, well below thumb) */
      {y:.023,r:[.0090,.0084,.0076,.0068],a0:.08,a1:.91,dy:.0010},  /* middle: stops at 164° */
      {y:.006,r:[.0083,.0077,.0070,.0062],a0:.13,a1:.86,dy:.0005},  /* ring: stops at 155° */
      {y:-.010,r:[.0073,.0067,.0060,.0053],a0:.18,a1:.78,dy:0}      /* pinky: stops at 140° */
     ];
     for(const f of F){
      const o=R+f.r[0]*.56;
      const pt=(t,dr=0)=>{const a=(f.a0+(f.a1-f.a0)*t)*Math.PI;return[Math.cos(a)*(o+dr),f.y+t*f.dy,-Math.sin(a)*(o+dr)]};
      const dr=t=>{const a=(f.a0+(f.a1-f.a0)*t)*Math.PI;return[Math.cos(a),0,-Math.sin(a)]};
      fingerLoft([pt(0,.002),pt(.35,0),pt(.70,-.001),pt(1,-.001)],f.r,[dr(0),dr(.35),dr(.70),dr(1)],10);
     }
     /* 6. Continuous 3-loop opposable thumb resting cleanly along the TOP (+Z) spine behind the glowing switch */
     fingerLoft([
      [.011,.013,.0225],
      [.005,.031,.0292],
      [.001,.046,.0292],
      [-.001,.057,.0266]
     ],[.0112,.0098,.0088,.0078],[[.28,0,.96],[.12,.04,.99],[0,.08,.99],[0,.20,.98]],10);
     return;
    }
    /* ================= upright grip hand (flare, drink can, flashbang, lantern) ================= */
    const R=gripR;
    /* 1. White-coat sleeve + blue cuff entering cleanly from lower-right */
    const sDir=norm([-.30,.78,.54]),[su,sv]=basis(sDir);
    loft([
     oval([.068,-.225,-.145],su,sv,.047,.041,14),
     oval([.046,-.145,-.098],su,sv,.041,.035,14),
     oval([.031,-.088,-.066],su,sv,.035,.029,14)
    ],sleeve,false,true);
    loft([
     oval([.033,-.095,-.070],su,sv,.037,.031,14),
     oval([.026,-.066,-.052],su,sv,.033,.027,14)
    ],cuff,true,true);
    /* 2. Continuous sculpted wrist -> flared cupped palm hugging right-near (+X, -Y) side of upright cylinder */
    const pU=[0,0,1],pV=norm([.82,-.57,0]); /* pU = vertical across palm width, pV = outward dorsal normal */
    loft([
     palmRing([.026,-.068,-.053],pU,pV,.022,.017,0,16),
     palmRing([.024,-.044,-.041],pU,pV,.025,.018,.08,16),
     palmRing([R*.78,-R*.72,-.030],pU,pV,.032,.020,.24,16),
     palmRing([R*.96,-R*.26,-.016],pU,pV,.035,.019,.30,16),
     palmRing([R*.98,R*.08,-.010],pU,pV,.030,.016,.20,16)
    ],[skinS,skin,skin,skin,skinK],false,true);
    /* 3. Sculpted thenar muscle pad flowing seamlessly from palm heel across lower-front (-Y) to thumb base */
    const tDir=norm([-.74,-.24,.62]),[tu,tv]=basis(tDir);
    loft([
     oval([R*.66,-R*.86,-.036],tu,tv,.019,.016,12),
     oval([R*.38,-(R+.009),-.031],tu,tv,.017,.0145,12),
     oval([R*.12,-(R+.009),-.025],tu,tv,.014,.012,12)
    ],[skinS,skin,skin],false,false);
    /* 4. Thumb-to-index web bridge (purlicue) hugging the front-right shoulder of the cylinder */
    const wDir=norm([.65,.42,.63]),[wu,wv]=basis(wDir);
    loft([
     oval([R*.16,-(R+.007),-.020],wu,wv,.009,.0065,10),
     oval([R*.62,-R*.72,-.005],wu,wv,.009,.006,10),
     oval([R*.94,-R*.16,.010],wu,wv,.009,.0065,10)
    ],[skin,skinS,skin],false,false);
    /* 5. Four continuous 3-loop anatomical fingers (index -> pinky) hugging cylinder right -> far (+Y) -> far-left (-X) */
    const wrap=clamp((.030-R)*7,-.10,.14);
    const F=[
     {z:.015,r:[.0084,.0077,.0068,.0058],span:.95+wrap,tilt:.004}, /* index */
     {z:-.002,r:[.0087,.0080,.0071,.0060],span:.99+wrap,tilt:.003}, /* middle */
     {z:-.019,r:[.0081,.0074,.0065,.0055],span:.93+wrap,tilt:.002}, /* ring */
     {z:-.035,r:[.0072,.0065,.0057,.0048],span:.85+wrap,tilt:.001}  /* pinky */
    ];
    for(const f of F){
     const o=R+f.r[0]*.56;
     const pt=(t,dr=0)=>{const a=-.16+t*f.span*Math.PI;return[Math.cos(a)*(o+dr),Math.sin(a)*(o+dr),f.z+t*f.tilt]};
     const dr=t=>{const a=-.16+t*f.span*Math.PI;return[Math.cos(a),Math.sin(a),0]};
     fingerLoft([pt(0,.002),pt(.35,0),pt(.70,-.001),pt(1,-.0015)],f.r,[dr(0),dr(.35),dr(.70),dr(1)],10);
    }
    /* 6. Continuous 3-loop opposable right thumb curving smoothly across lower-front (-Y) to near-left (-X) */
    const rt=R+.0062;
    const tpt=(ang,z,dr=0)=>[Math.cos(ang)*(rt+dr),Math.sin(ang)*(rt+dr),z];
    const tdr=ang=>[Math.cos(ang),Math.sin(ang),.22];
    const tEnd=-Math.PI*(.82+wrap*.35);
    fingerLoft([
     [R*.12,-(R+.009),-.025],
     tpt(-Math.PI*.56,-.014,.001),
     tpt(-Math.PI*.70,-.003,0),
     tpt(tEnd,.008,-.001)
    ],[.0118,.0098,.0085,.0073],[tdr(-Math.PI*.48),tdr(-Math.PI*.56),tdr(-Math.PI*.70),tdr(tEnd)],10);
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
  /* 3: Smooth realistic Glucose Energy Drink Can (tapered aluminum shoulder, rolled rim, pull-tab) */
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
  /* 4: Smooth cylindrical UV Flashbang (contoured tactical body, glowing violet rings, torus safety ring) */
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
  /* 5: Smooth domed Portable Safe Lantern (bulged glowing glass globe, slender cage rods, curved bail handle) */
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
  let lx=(s==1?.235:.245)+Math.cos(bob)*.018*sp,ly=(s==1?.475:.49)-Math.abs(Math.sin(bob))*.012*sp,lz=(s==1?-.185:-.21)+Math.sin(bob*2)*.016*sp+Math.sin(t*1.9)*.004;
  let rx=s==1?.09:.04,ry=s==1?-.14:-.08,rz=s==1?.28:.16;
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
