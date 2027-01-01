/* ================= first-person 3D held items (smooth low-poly viewmodels), MC-style 5-slot hotbar & use animations ================= */
const HAND={
 slot:1,visSlot:1,sw:0,swDir:0,anim:'',at:0,adur:0,nameT:0,
 vao:[],cnt:[],M:new Float32Array(16*16),
 initGL(){
  this.vao=[];this.cnt=[];
  for(let i=0;i<16;i++){this.M[i*16]=this.M[i*16+5]=this.M[i*16+10]=this.M[i*16+15]=1}
  const skin=[.85,.70,.58],skinK=[.81,.64,.53],skinS=[.77,.61,.50],nail=[.91,.81,.75],sleeve=[.85,.87,.84],cuff=[.22,.46,.76];
  const makeMesh=fn=>{
   const P=[],N=[],C=[],I=[];
   const addV=(p,n,col,e=0)=>{const k=P.length/3;P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2],0);C.push(col[0],col[1],col[2],e);return k};
   const norm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]};
   const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   const basis=d=>{const w=norm(d),ref=Math.abs(w[2])<.9?[0,0,1]:[1,0,0],u=norm(cross(ref,w)),v=cross(w,u);return[u,v,w]};
   /* smooth tapered cylinder / capsule segment between 3D points a -> b with smooth radial normals */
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
   /* smooth lathe along axis (origin + dir * t) from profile segments: [[t0,r0,t1,r1,col,e], ...] */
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
   /* smooth loft through an array of cross-section rings (each ring = S 3D points in consistent CCW order around limb axis) */
   const loft=(rings,col,capA=false,capB=false)=>{
    const M=rings.length,S=rings[0].length,base=P.length/3,stride=S+1;
    const cen=rings.map(r=>{const c=[0,0,0];for(const p of r){c[0]+=p[0];c[1]+=p[1];c[2]+=p[2]}return[c[0]/S,c[1]/S,c[2]/S]});
    for(let j=0;j<M;j++){
     const r=rings[j],rp=rings[Math.max(0,j-1)],rn=rings[Math.min(M-1,j+1)],c=cen[j];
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
     const d=norm([cen[0][0]-cen[1][0],cen[0][1]-cen[1][1],cen[0][2]-cen[1][2]]),c0=addV(cen[0],d,col,0),r0=P.length/3;
     for(let i=0;i<=S;i++)addV(rings[0][i%S],d,col,0);
     for(let i=0;i<S;i++)I.push(c0,r0+i,r0+i+1);
    }
    if(capB){
     const d=norm([cen[M-1][0]-cen[M-2][0],cen[M-1][1]-cen[M-2][1],cen[M-1][2]-cen[M-2][2]]),c0=addV(cen[M-1],d,col,0),r0=P.length/3;
     for(let i=0;i<=S;i++)addV(rings[M-1][i%S],d,col,0);
     for(let i=0;i<S;i++)I.push(c0,r0+i+1,r0+i);
    }
   };
   const oval=(c,u,v,ru,rv,seg=12)=>Array.from({length:seg},(_,i)=>{const a=i/seg*TAU,ca=Math.cos(a),sa=Math.sin(a);return[c[0]+u[0]*ca*ru+v[0]*sa*rv,c[1]+u[1]*ca*ru+v[1]*sa*rv,c[2]+u[2]*ca*ru+v[2]*sa*rv]});
   /* articulated multi-segment human finger with smooth phalanges, knuckle spheres, rounded fingertip & subtle fingernail */
   const finger=(pts,rads,nailDir=null,seg=10)=>{
    for(let i=0;i<pts.length-1;i++){
     const col=i==pts.length-2?skinK:skin;
     cyl(pts[i],pts[i+1],rads[i],rads[i+1],seg,col,0,false,false);
     if(i>0)sphere(pts[i],rads[i]*1.03,rads[i]*1.03,rads[i]*1.03,seg,6,skinK);
    }
    const last=pts[pts.length-1],prev=pts[pts.length-2],rl=rads[rads.length-1];
    sphere(last,rl,rl,rl,seg,6,skinK);
    if(nailDir){
     const d=norm([last[0]-prev[0],last[1]-prev[1],last[2]-prev[2]]),nd=norm(nailDir);
     const nc=[last[0]-d[0]*rl*.32+nd[0]*rl*.78,last[1]-d[1]*rl*.32+nd[1]*rl*.78,last[2]-d[2]*rl*.32+nd[2]*rl*.78];
     sphere(nc,rl*.58,rl*.58,rl*.58,8,5,nail);
    }
   };
   /* smooth anatomical right forearm, slim wrist, sculpted palm + thenar pad, 4 articulated 3-phalanx fingers & opposable thumb */
   const hand=(gripR=.028,mode='upright')=>{
    if(mode=='torch'){
     /* classic FPS survival-horror flashlight grip (Phasmophobia / RE7 / L4D style):
        barrel lies along (0, y, 0); forearm enters diagonally from lower-right, sculpted lofted wrist & palm hug the right-lower grip,
        4 fingers curl underneath & visibly up the LEFT side of the barrel, thumb rides smoothly along the top onto the power switch */
     const R=gripR;
     /* 1. White-coat forearm sleeve + blue cuff (clearly visible in lower-right corner, angled naturally into slim wrist) */
     const sDir=norm([-.36,.84,.40]),[su,sv]=basis(sDir);
     loft([
      oval([.105,-.225,-.102],su,sv,.046,.040,14),
      oval([.076,-.150,-.068],su,sv,.041,.035,14),
      oval([.054,-.094,-.043],su,sv,.036,.030,14)
     ],sleeve,false,true);
     loft([
      oval([.057,-.102,-.047],su,sv,.038,.032,14),
      oval([.046,-.072,-.033],su,sv,.034,.028,14)
     ],cuff,true,true);
     /* 2. Continuous sculpted skin loft: slim oval wrist -> palm heel -> dorsal hand-back hugging right side of barrel -> knuckle ridge */
     const hU=norm([.24,.12,.96]),hV=norm(cross(sDir,hU));
     loft([
      oval([.046,-.074,-.034],hU,hV,.020,.026,14),  /* slim anatomical wrist emerging from cuff */
      oval([.038,-.050,-.022],hU,hV,.022,.028,14),  /* wrist-to-palm transition */
      oval([.032,-.024,-.010],hU,hV,.025,.030,14),  /* full palm heel */
      oval([.027,.002,-.003],hU,hV,.023,.026,14),   /* mid-palm hugging right side of grip */
      oval([.025,.026,.000],hU,hV,.020,.021,14),    /* metacarpal knuckle arch */
      oval([.022,.043,.002],hU,hV,.013,.013,14)     /* index-side knuckle taper */
     ],skin,false,true);
     /* 3. Smooth thenar eminence (meaty thumb muscle) blending from inside the palm up to the top-right shoulder of the barrel */
     const tDir=norm([-.32,.84,.44]),[tu,tv]=basis(tDir);
     loft([
      oval([.024,-.038,-.014],tu,tv,.018,.016,12),
      oval([.016,-.016,.004],tu,tv,.0165,.0145,12),
      oval([.010,.002,.018],tu,tv,.0135,.0125,12),
      oval([.005,.016,.026],tu,tv,.0112,.0105,12)
     ],skin,false,false);
     sphere([.005,.016,.026],.0114,.0114,.0114,10,6,skin);
     /* 4. Four fuller anatomical 3-phalanx fingers (index -> pinky) pressed FLUSH against the barrel and hugging the LEFT (-X) side */
     const F=[
      {y:.041,r:[.0090,.0084,.0075,.0064],a0:-.05,a1:1.12,dy:.002}, /* index */
      {y:.023,r:[.0092,.0086,.0077,.0066],a0:-.03,a1:1.14,dy:.0015},/* middle */
      {y:.005,r:[.0086,.0080,.0071,.0061],a0:.00,a1:1.08,dy:.001},  /* ring */
      {y:-.011,r:[.0076,.0070,.0062,.0053],a0:.04,a1:.98,dy:0}      /* pinky */
     ];
     for(const f of F){
      const o=R+f.r[0]*.54;
      /* angle in XZ plane around barrel (0, y, 0): 0 = right (+X), pi/2 = bottom (-Z), pi = left (-X), >pi = upper-left */
      const pt=(t,dr=0)=>{const a=(f.a0+(f.a1-f.a0)*t)*Math.PI;return[Math.cos(a)*(o+dr),f.y+t*f.dy,-Math.sin(a)*(o+dr)]};
      const p0=pt(0,.002),p1=pt(.34,0),p2=pt(.70,-.001),p3=pt(1,-.0015);
      const aEnd=f.a1*Math.PI;
      sphere(p0,f.r[0]*1.10,f.r[0]*1.04,f.r[0]*1.04,8,6,skinK);
      finger([p0,p1,p2,p3],f.r,[Math.cos(aEnd),0,-Math.sin(aEnd)],10);
     }
     /* 5. Opposable right thumb riding naturally along the top of the barrel, poised right behind the glowing power switch */
     finger([
      [.005,.016,.026],
      [.001,.034,.031],
      [-.001,.049,.0305],
      [-.001,.058,.0275]
     ],[.0115,.0098,.0088,.0076],[0,-.15,.98],10);
     return;
    }
    /* forearm sleeve + blue cuff + slim wrist (upright items) */
    cyl([.060,-.255,-.150],[.032,-.082,-.068],.046,.035,14,sleeve,0,false,true);
    cyl([.033,-.088,-.071],[.025,-.048,-.053],.038,.033,14,cuff,0,true,true);
    cyl([.025,-.052,-.055],[.020,-.022,-.042],.0255,.0245,12,skinS,0,false,true);
    /* palm wrapping flush around the right-near (+X, -Y) curve of the upright cylinder */
     const R=gripR;
     sphere([R*.84,-R*.58,-.032],.023,.024,.032,12,8,skin);
     sphere([R*.96,-R*.16,-.018],.018,.024,.034,12,8,skin);
     /* smooth palm heel & thenar muscle mound curving seamlessly across lower-front toward thumb */
     cyl([.020,-.028,-.044],[R*.68,-R*.86,-.034],.021,.018,10,skinS);
     cyl([R*.68,-R*.86,-.034],[R*.08,-(R+.010),-.026],.018,.015,10,skin);
     sphere([R*.08,-(R+.010),-.026],.0155,.014,.016,10,7,skin);
     /* 4 anatomical fingers (index -> pinky) hugging the cylinder from right (+X) around far (+Y) to far-left (-X) */
     const wrap=clamp((.030-R)*7,-.10,.14);
     const F=[
      {z:.015,r:[.0080,.0074,.0065,.0055],span:.94+wrap,tilt:.004}, /* index */
      {z:-.002,r:[.0083,.0076,.0067,.0057],span:.98+wrap,tilt:.003}, /* middle */
      {z:-.019,r:[.0077,.0070,.0062,.0052],span:.92+wrap,tilt:.002}, /* ring */
      {z:-.034,r:[.0068,.0061,.0054,.0045],span:.84+wrap,tilt:.001}  /* pinky */
     ];
     for(const f of F){
      const o=R+f.r[0]*.78;
      /* angle in XY plane: 0 = right (+X), pi/2 = far (+Y), pi = left (-X) */
      const pt=(t,dr=0)=>{const a=-.16+t*f.span*Math.PI;return[Math.cos(a)*(o+dr),Math.sin(a)*(o+dr),f.z+t*f.tilt]};
      const p0=pt(0,.002),p1=pt(.35,0),p2=pt(.70,-.001),p3=pt(1,-.002);
      const aEnd=-.16+f.span*Math.PI;
      sphere(p0,f.r[0]*1.12,f.r[0]*1.06,f.r[0]*1.06,8,6,skinK);
      finger([p0,p1,p2,p3],f.r,[Math.cos(aEnd),Math.sin(aEnd),0],10);
     }
     /* opposable right thumb curving organically across the near-front (-Y) to near-left (-X) lower grip */
     const rt=R+.0075;
     const tpt=(ang,z,dr=0)=>[Math.cos(ang)*(rt+dr),Math.sin(ang)*(rt+dr),z];
     /* angle in XY plane: -pi/2 = near front (-Y), -0.82*pi = near-left (-X,-Y) opposing the fingertips */
     const tEnd=-Math.PI*(.82+wrap*.35);
     finger([
      [R*.16,-(R+.010),-.028],
      tpt(-Math.PI*.56,-.016,.001),
      tpt(-Math.PI*.70,-.004,0),
      tpt(tEnd,.007,-.001)
     ],[.0120,.0096,.0083,.0070],[Math.cos(tEnd),Math.sin(tEnd),.25],10);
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
    /* knurled rubber grip zone with subtle tactile rings */
    [-.038,.0225,-.022,.0225,grip,0],
    [-.022,.0232,-.017,.0232,gripH,0],
    [-.017,.0225,.006,.0225,grip,0],
    [.006,.0232,.011,.0232,gripH,0],
    [.011,.0225,.034,.0225,grip,0],
    [.034,.0232,.039,.0232,gripH,0],
    [.039,.0225,.050,.0225,grip,0],
    /* switch collar & gold accent ring */
    [.050,.0235,.082,.0235,body,0],
    [.082,.0252,.092,.0252,ring,0],
    /* stepped cooling fins & smooth flared reflector head */
    [.092,.0238,.102,.0250,bodyL,0],
    [.102,.0250,.110,.029,body,0],
    [.110,.029,.150,.041,body,0],
    [.150,.041,.170,.042,bezel,0,false,false],
    [.170,.042,.174,.037,bezel,0,false,false],
    [.174,.037,.160,.032,lit?[.96,.90,.66]:[.26,.30,.34],lit?1:0,false,false]
   ],18);
   /* recessed parabolic lens dome */
   sphere([0,.158,0],.032,.010,.032,14,7,lens,lit?1:0);
   /* rear lanyard loop on tailcap */
   arc([0,-.064,0],[1,0,0],[0,1,0],.0085,.0022,Math.PI,TAU,10,6,[.48,.50,.54]);
   /* raised rubber power switch housing + glowing LED clearly visible right in front of thumb tip */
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
   /* smooth rounded glowing fuse ember / flame tip */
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
   /* subtle medical cross emblem wrapped softly onto front of can */
   cyl([0,-.0316,.007],[0,-.0316,.039],.0042,.0042,8,[.96,.97,.94]);
   cyl([-.015,-.0292,.023],[.015,-.0292,.023],.0042,.0042,8,[.96,.97,.94]);
   /* rounded aluminum pull tab on lid */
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
   /* curved side spoon lever + circular brass pull-ring */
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
    /* smooth slightly barrel-shaped warm glass globe */
    [-.004,.031,.028,.039,glass,1],
    [.028,.039,.072,.040,glass,1],
    [.072,.040,.100,.032,glass,1],
    /* domed roof & vent cap */
    [.100,.032,.108,.047,iron,0],
    [.108,.047,.128,.036,ironL,0],
    [.128,.036,.142,.019,iron,0],
    [.142,.019,.150,.011,ironL,0,false,true]
   ],16);
   /* bright inner filament glow inside glass */
   sphere([0,0,.048],.017,.017,.025,10,6,core,1);
   /* 4 slender cylindrical guard wires */
   for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4,cx=Math.cos(a)*.042,cy=Math.sin(a)*.042;
    cyl([cx,cy,-.008],[cx,cy,.106],.0026,.0026,6,iron);
   }
   /* smooth arched metal carry handle */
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
  let lx=(s==1?.22:.26)+Math.cos(bob)*.018*sp,ly=(s==1?.46:.50)-Math.abs(Math.sin(bob))*.012*sp,lz=(s==1?-.18:-.24)+Math.sin(bob*2)*.016*sp+Math.sin(t*1.9)*.004;
  let rx=s==1?.10:.04,ry=s==1?-.18:-.08,rz=s==1?.30:.16;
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
