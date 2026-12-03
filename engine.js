/* Three-dimensional, evidence-driven layered atlas. World Y is up, +Z faces the viewer. */
(function () {
  'use strict';

  const FAR = 250;
  const BASE_CAMERA = {yaw: -.1, pitch: .48, zoom: 1, panX: 0, panY: 0};
  const TAU = Math.PI * 2;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
  const rgb = (a) => 'rgb(' + a.map(v => Math.round(clamp(v, 0, 1) * 255)).join(',') + ')';
  const COLORS = new Map();
  function color(value, fallback = '#7895c9') {
    if (Array.isArray(value)) return value.map(v => v > 1 ? v / 255 : v).slice(0, 3);
    const str = String(value || fallback);
    if (COLORS.has(str)) return COLORS.get(str);
    let c;
    if (/^#[a-f\d]{3}$/i.test(str)) c = str.slice(1).split('').map(v => parseInt(v + v, 16) / 255);
    else if (/^#[a-f\d]{6,8}$/i.test(str)) c = [1,3,5].map(i => parseInt(str.slice(i, i+2), 16) / 255);
    else if (/^rgba?\(/.test(str)) c = (str.match(/[\d.]+/g)||[]).slice(0,3).map(Number).map(v=>v/255);
    else c = [.46,.58,.78];
    COLORS.set(str,c);
    return c;
  }
  const ivory = color('#e1edf9');
  const dark = color('#101c2c');
  function lit(c, n) {
    const f = .61 + .39 * Math.max(0, n[0] * -.48 + n[1] * .88 + n[2] * .33)
      + .10 * Math.max(0, -n[2] * .76 - n[0] * .15);
    return c.map((v, i) => Math.min(1, v * f + (i + 1) * .005));
  }
  function length3(x,y,z) { return Math.sqrt(x*x+y*y+z*z) || 1; }

  // Polygon faces retain their individual identities for ray picking and software rasterization.
  class Mesh {
    constructor() { this.faces=[]; this.lines=[]; this.fill=[]; this.stroke=[]; this.bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]; }
    vertex(dst, p, c) { dst.push(p[0],p[1],p[2],c[0],c[1],c[2]); }
    face(points, c, n=[0,1,0]) {
      const fill=lit(c,n);
      this.faces.push({p:points,n,c:fill,css:rgb(fill)});
      for (let i=1;i<points.length-1;i++) {
        this.vertex(this.fill,points[0],fill); this.vertex(this.fill,points[i],fill); this.vertex(this.fill,points[i+1],fill);
      }
      for(const p of points) for(let i=0;i<3;i++) { this.bounds[i]=Math.min(this.bounds[i],p[i]);this.bounds[i+3]=Math.max(this.bounds[i+3],p[i]); }
    }
    line(a,b,c) {
      this.lines.push({p:[a,b],c,css:rgb(c)});
      this.vertex(this.stroke,a,c);this.vertex(this.stroke,b,c);
    }
  }
  function rectangle(w,d,corner) {
    const x=w/2,z=d/2,b=Math.min(corner,x*.84,z*.84);
    return [[-x+b,-z],[x-b,-z],[x,-z+b],[x,z-b],[x-b,z],[-x+b,z],[-x,z-b],[-x,-z+b]];
  }
  function radial(rx,rz,n,phase=Math.PI/4) {
    return Array.from({length:n},(_,i)=>[Math.sin(phase+i*TAU/n)*rx,-Math.cos(phase+i*TAU/n)*rz]);
  }
  function ring(mesh,x,y,z,shape,c) {
    shape.forEach((v,i)=>{
      const u=shape[(i+1)%shape.length];
      mesh.line([x+v[0],y,z+v[1]],[x+u[0],y,z+u[1]],c);
    });
  }
  function prism(mesh,x,y,z,shape,h,c,bevel=.045) {
    const w=Math.max(...shape.map(v=>Math.abs(v[0]))),d=Math.max(...shape.map(v=>Math.abs(v[1])));
    const b=Math.min(bevel,h*.28,w*.25,d*.25);
    const start=shape.map(v=>[x+v[0],y,z+v[1]]);
    const shoulder=shape.map(v=>[x+v[0],y+h-b,z+v[1]]);
    const crown=shape.map(v=>[x+v[0]*(1-b/w),y+h,z+v[1]*(1-b/d)]);
    mesh.face(crown,c);
    for(let i=0;i<shape.length;i++){
      const j=(i+1)%shape.length,dx=shape[j][0]-shape[i][0],dz=shape[j][1]-shape[i][1];
      const len=length3(dx,0,dz), nx=dz/len,nz=-dx/len;
      mesh.face([start[i],start[j],shoulder[j],shoulder[i]],c,[nx,0,nz]);
      if (b>0) mesh.face([shoulder[i],shoulder[j],crown[j],crown[i]],mix(c,ivory,.08),[nx*.707,.707,nz*.707]);
    }
    mesh.face(start.slice().reverse(),mix(c,dark,.4),[0,-1,0]);
  }
  const box=(m,x,y,z,w,h,d,c,b=.045,corner=.11)=>prism(m,x,y,z,rectangle(w,d,corner),h,c,b);
  const cylinder=(m,x,y,z,r,h,c,n=12)=>prism(m,x,y,z,radial(r,r,n),h,c,.045);
  function ellipsoid(m,cx,cy,cz,rx,ry,rz,c) {
    const points=(i,j)=>{const a=i*TAU/12,b=j*Math.PI/6-Math.PI/2;return [cx+rx*Math.cos(b)*Math.sin(a),cy+ry*Math.sin(b),cz+rz*Math.cos(b)*Math.cos(a)]};
    for(let j=0;j<6;j++)for(let i=0;i<12;i++){
      const a=(i+.5)*TAU/12,b=(j+.5)*Math.PI/6-Math.PI/2;
      m.face([points(i,j),points(i+1,j),points(i+1,j+1),points(i,j+1)],c,[Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a)]);
    }
  }
  function nodeKind(k) {
    if (['domain','field','area','domainGroup'].includes(k)) return 'domain';
    if (['direction','topic','branch','directionGroup'].includes(k)) return 'direction';
    if (['person','people','researcher','professor'].includes(k)) return 'person';
    return 'project';
  }
  function body(kind,colorValue,active,muted) {
    const m=new Mesh();
    let tone=color(colorValue), metal=mix(tone,ivory,.73);
    if(muted){tone=mix(tone,color('#44536b'),.56);metal=mix(metal,color('#778698'),.46);}
    if(active){tone=mix(tone,color('#b4ccff'),.24);metal=mix(metal,ivory,.32);}
    const base=mix(tone,dark,.67), baseLight=mix(tone,dark,.36), light=mix(tone,ivory,.37);
    const deck=color('#1a283b');
    // A broad, low contact patch and a raised plinth ground every solid on its own level.
    const rw=kind==='domain'?1.54:kind==='person'?.82:1.1;
    m.face(radial(rw*1.13,rw*.73,20).map(p=>[p[0]+.1,.022,p[1]+.12]),mix(deck,dark,.7));
    if(kind==='domain') {
      box(m,0,.035,0,2.77,.16,1.97,base,.04,.3);
      box(m,0,.19,0,2.51,.16,1.72,baseLight,.04,.23);
      box(m,-.06,.35,-.03,1.94,.62,1.28,tone,.075,.18);
      // A separate silver cap and a machined vent turn the module into a readable object at thumbnail size.
      box(m,-.20,.96,-.04,1.37,.67,.97,metal,.09,.18);
      box(m,.78,.38,.1,.49,.75,.72,mix(tone,ivory,.24),.04,.095);
      box(m,.775,1.13,.1,.51,.09,.75,metal,.02,.08);
      for(let i=0;i<3;i++)m.line([-.68+i*.28,1.639,-.22],[-.68+i*.28,1.639,.15],mix(tone,metal,.28));
      m.line([-.82,.72,.624],[.28,.72,.624],light);
      m.line([-.96,.246,.865],[.57,.246,.865],active?ivory:light);
    } else if(kind==='direction') {
      prism(m,0,.035,0,radial(1.12,.91,6,Math.PI/6),.17,base);
      prism(m,0,.205,0,radial(.91,.76,6,Math.PI/6),.42,tone,.06);
      prism(m,0,.625,0,radial(.70,.59,6,Math.PI/6),.42,metal,.07);
      ring(m,0,.595,0,radial(.925,.768,6,Math.PI/6),light);
    } else if(kind==='person') {
      cylinder(m,0,.035,0,.70,.16,base,16);
      cylinder(m,0,.195,0,.52,.14,tone,16);
      // Head and shoulders form a solid research-person marker, independent of identity and role.
      prism(m,0,.32,0,radial(.47,.31,10),.46,mix(tone,metal,.43),.12);
      ellipsoid(m,0,1.10,0,.268,.295,.268,metal);
    } else {
      box(m,0,.035,0,1.91,.16,1.40,base,.04,.16);
      box(m,-.05,.195,0,1.54,.66,1.06,tone,.065,.11);
      box(m,-.04,.855,0,1.58,.16,1.09,metal,.035,.10);
      box(m,-.18,1.015,-.06,.94,.18,.70,mix(tone,ivory,.38),.045,.12);
      m.line([-.59,.498,.539],[.42,.498,.539],light);
      m.line([-.59,.605,.539],[.06,.605,.539],metal);
    }
    if(active)ring(m,0,.048,0,kind==='person'?radial(.91,.71,16):rectangle(rw*2.17,rw*1.63,.27),mix(tone,ivory,.60));
    return m;
  }
  function distantBody(kind,colorValue,active,muted) {
    // A small projected solid needs its silhouette and material planes, not subpixel bevels.
    const m=new Mesh(),t=color(colorValue),base=mix(t,dark,muted ? 0.70:.48),
      top=mix(t,ivory,active ? 0.68:muted ? 0.28:.48);
    if(kind==='person'){
      prism(m,0,.025,0,radial(.51,.38,5),.62,base,0);
      prism(m,0,.64,0,radial(.31,.31,5),.59,top,0);
    }else if(kind==='direction'){
      prism(m,0,.035,0,radial(1.07,.83,6),.49,base,0);
      prism(m,0,.525,0,radial(.70,.57,6),.50,top,0);
    }else if(kind==='domain'){
      prism(m,0,.035,0,[[-1.30,-.90],[1.30,-.90],[1.30,.90],[-1.30,.90]],.29,base,0);
      prism(m,0,.325,0,[[-.93,-.58],[.93,-.58],[.93,.58],[-.93,.58]],.64,t,0);
      prism(m,-.20,.965,0,[[-.61,-.43],[.61,-.43],[.61,.43],[-.61,.43]],.62,top,0);
    }else{
      prism(m,0,.035,0,[[-.86,-.60],[.86,-.60],[.86,.60],[-.86,.60]],.31,base,0);
      prism(m,0,.345,0,[[-.69,-.47],[.69,-.47],[.69,.47],[-.69,.47]],.61,top,0);
    }
    return m;
  }
  function plate(p) {
    const m=new Mesh(),w=Math.max(.01,p.w),d=Math.max(.01,p.d),h=p.h??.44;
    const raw=color(p.color,'#23344a'),ink=color('#122032'),edge=color('#6a829d');
    const c=mix(color('#26384e'),raw,raw.reduce((s,v)=>s+v,0)>1.2 ? 0.12:.32);
    const chamfer=Math.min(w,d)*.065, corners=rectangle(w,d,Math.min(1.7,chamfer));
    // Top lives exactly at y=0, so every related entity and its shadow track the board.
    prism(m,0,-h,0,corners,h,c,Math.min(h*.22,.11));
    ring(m,0,-.055,0,corners,mix(c,edge,.56));
    const inner=rectangle(Math.max(w-.8,w*.90),Math.max(d-.8,d*.9),Math.min(1.36,chamfer));
    ring(m,0,.014,0,inner,mix(c,edge,.25));
    const grid=mix(c,edge,.10),pad=Math.min(.9,d*.12,w*.06);
    for(let x=Math.ceil((-w/2+1)/6)*6;x<w/2-1;x+=6){
      m.line([x,.024,-d/2+pad],[x,.024,d/2-pad],grid);
    }
    for(let z=Math.ceil((-d/2+1)/6)*6;z<d/2-1;z+=6){
      m.line([-w/2+pad,.024,z],[w/2-pad,.024,z],grid);
    }
    const cut=Math.min(1.5,w*.05,d*.14);
    for(const side of [-1,1]){
      const s=side*(w/2-pad*.95),f=d/2-pad*.95;
      m.line([s-side*cut,.032,f],[s,.032,f],mix(c,edge,.6));
      m.line([s,.032,f],[s,.032,f-cut],mix(c,edge,.6));
    }
    if(h>.2) {
      m.line([-w/2+chamfer,-h*.78,d/2+.003],[w/2-chamfer,-h*.78,d/2+.003],mix(ink,edge,.30));
    }
    return m;
  }

  const VERTEX = 'attribute vec3 aPosition;attribute vec3 aColor;uniform mat4 uView;uniform vec4 uModel;uniform float uDepthBias;varying vec3 vColor;void main(){gl_Position=uView*vec4(uModel.xyz+aPosition*uModel.w,1.);gl_Position.z-=uDepthBias*gl_Position.w;vColor=aColor;}';
  const FRAGMENT = 'precision mediump float;varying vec3 vColor;uniform float uOpacity;void main(){gl_FragColor=vec4(vColor,uOpacity);}';
  function initGL(gl) {
    const compile=(type,source)=>{
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const program=gl.createProgram();
    const vs=compile(gl.VERTEX_SHADER,VERTEX),fs=compile(gl.FRAGMENT_SHADER,FRAGMENT);
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    return {program,position:gl.getAttribLocation(program,'aPosition'),color:gl.getAttribLocation(program,'aColor'),
      view:gl.getUniformLocation(program,'uView'),model:gl.getUniformLocation(program,'uModel'),
      bias:gl.getUniformLocation(program,'uDepthBias'),opacity:gl.getUniformLocation(program,'uOpacity')};
  }
  function containsTriangle(p,a,b,c) {
    const d=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
    if(Math.abs(d)<.00001)return null;
    const u=((b.y-c.y)*(p.x-c.x)+(c.x-b.x)*(p.y-c.y))/d;
    const v=((c.y-a.y)*(p.x-c.x)+(a.x-c.x)*(p.y-c.y))/d;
    if(u<-.001||v<-.001||1-u-v<-.001)return null;
    return u*a.depth+v*b.depth+(1-u-v)*c.depth;
  }

  class LayerEngine {
    constructor(canvas, options={}) {
      this.canvas=canvas;this.surface=canvas;this.cache=new Map();this.meshBuffers=new Map();this.models=[];this.nodeModels=[];
      this.camera={...BASE_CAMERA};this.cssWidth=1;this.cssHeight=1;
      this.viewport={left:0,top:0,width:1,height:1};this.backup=null;
      this.ratio=options.pixelRatio;this.background=options.background||null;
      this.gl=null;this.mode='fallback';
      if(!options.software){
        try{
          const gl=canvas.getContext('webgl',{antialias:true,preserveDrawingBuffer:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'});
          if(gl){this.gl=gl;this.graphics=initGL(gl);this.mode='webgl';}
        } catch(error){console.warn('3D renderer unavailable',error);this.gl=null;}
      }
      if(!this.gl){this.ctx=canvas.getContext('2d');if(!this.ctx)this.makeBackup();}
      if(this.gl){
        canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.mode='fallback';this.makeBackup();if(this.scene)this.render(this.scene);canvas.dispatchEvent(new CustomEvent('layerenginechange',{detail:this.mode}));});
        canvas.addEventListener('webglcontextrestored',()=>{
          try{this.graphics=initGL(this.gl);this.meshBuffers.clear();this.lineBuffer=null;this.mode='webgl';if(this.backup){this.backup.remove();this.backup=null}this.surface=canvas;if(this.scene)this.render(this.scene);canvas.dispatchEvent(new CustomEvent('layerenginechange',{detail:this.mode}));}
          catch(error){console.warn('3D renderer recovery failed',error);}
        });
      }
      this.setView(this.camera);
    }
    makeBackup(){
      if(!this.backup){this.backup=this.canvas.ownerDocument.createElement('canvas');this.backup.style.cssText='position:absolute;pointer-events:none;inset:0;width:100%;height:100%;';if(this.canvas.parentNode)this.canvas.after(this.backup);}
      this.surface=this.backup;this.ctx=this.backup.getContext('2d');
    }
    setView(camera={}, viewport) {
      this.camera={...BASE_CAMERA,...camera};
      const rect=this.canvas.getBoundingClientRect();
      this.cssWidth=this.forcedWidth||rect.width||this.canvas.clientWidth||this.canvas.width||1;
      this.cssHeight=this.forcedHeight||rect.height||this.canvas.clientHeight||this.canvas.height||1;
      this.viewport={left:0,top:0,width:this.cssWidth,height:this.cssHeight,...viewport};
      const yaw=this.camera.yaw,pitch=this.camera.pitch,sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
      this.right=[cy,0,-sy];this.up=[-sy*sp,cp,-cy*sp];this.eye=[sy*cp,sp,cy*cp];
      const v=this.viewport,c=this.camera,W=this.cssWidth,H=this.cssHeight;
      this.cx=v.left+v.width*.5+c.panX;this.cy=v.top+v.height*.5+c.panY;
      this.scale=Math.max(.01,v.width/100*c.zoom);
      const ox=2*this.cx/W-1,oy=1-2*this.cy/H;
      const values=[];
      for(let i=0;i<3;i++){
        const q=-this.eye[i]/FAR;
        values.push(2*this.scale/W*this.right[i]+ox*q,2*this.scale/H*this.up[i]+oy*q,-this.eye[i]/(FAR*1.7),q);
      }
      this.matrix=new Float32Array([...values,ox,oy,0,1]);
      return this;
    }
    project(x,y,z){
      const r=this.right,u=this.up,f=this.eye;
      const depth=x*f[0]+y*f[1]+z*f[2];
      const scale=this.scale/Math.max(.08,1-depth/FAR);
      return {x:this.cx+(x*r[0]+z*r[2])*scale,y:this.cy-(x*u[0]+y*u[1]+z*u[2])*scale,depth};
    }
    unprojectPlane(px,py,worldY=0) {
      const sx=(px-this.cx)/this.scale,sy=(this.cy-py)/this.scale;
      const d=this.eye.map((v,i)=>-v+(this.right[i]*sx+this.up[i]*sy)/FAR);
      const t=(worldY-FAR*this.eye[1])/(Math.abs(d[1])<1e-6?-1e-6:d[1]);
      return {x:FAR*this.eye[0]+d[0]*t,y:worldY,z:FAR*this.eye[2]+d[2]*t};
    }
    shape(key,factory) {
      if(!this.cache.has(key))this.cache.set(key,factory());
      return this.cache.get(key);
    }
    build(scene) {
      this.models=[];this.nodeModels=[];this.positions=new Map();
      for(const p of scene.plates||[]){
        if(!(p.w>0&&p.d>0))continue;
        const key=['b',p.w.toFixed(2),p.d.toFixed(2),(p.h??.44).toFixed(2),p.color].join('|');
        const mesh=this.shape(key,()=>plate(p));
        this.models.push({mesh,x:p.x,y:p.y,z:p.z,s:1,opacity:p.opacity??1,plate:p});
      }
      for(const n of scene.nodes||[]){
        const kind=nodeKind(n.kind),s=n.size??1;
        if(!(s>0))continue;
        const small=s*this.scale/(1-this.project(n.x,n.y,n.z).depth/FAR)<7.3;
        const key=['n',kind,n.color,Boolean(n.active),Boolean(n.muted),small].join('|');
        const mesh=this.shape(key,()=>(small?distantBody:body)(kind,n.color,n.active,n.muted));
        const model={mesh,x:n.x,y:n.y,z:n.z,s,opacity:n.opacity??1,id:n.id,kind};
        this.models.push(model);this.nodeModels.push(model);this.positions.set(n.id,model);
      }
      // Animated plate widths are transient. Discard older meshes and corresponding GPU buffers.
      while(this.cache.size>190){
        const first=this.cache.keys().next().value, mesh=this.cache.get(first);
        this.cache.delete(first);this.dropBuffers(mesh);
      }
      this.wireMesh=this.wires(scene.edges||[]);
    }
    wires(edges) {
      const m=new Mesh();
      const get=(point)=>{if(typeof point==='object'&&point)return point;return this.positions.get(point);};
      const topo=(m)=>m.kind==='domain'?1.48:m.kind==='person'?1.13:.91;
      for(const e of edges){
        const a=get(e.from),b=get(e.to);if(!a||!b)continue;
        const p=[a.x,a.y+(a.s?topo(a)*a.s:.12),a.z],q=[b.x,b.y+(b.s?topo(b)*b.s:.12),b.z];
        const cross=!!e.dashed,selected=!!e.active;
        const defaultColor=cross?'#a49bd5':selected?'#9bc4ff':'#5d7a99';
        const c=color(e.color,defaultColor);
        const tone=selected?mix(c,ivory,.18):mix(c,color('#35516d'),cross ? 0.14:.28);
        const samePlane=Math.abs(p[1]-q[1])<2;
        const bend=samePlane?Math.min(2.1,Math.hypot(p[0]-q[0],p[2]-q[2])*.09):0;
        const upper=a.y>=b.y?a:b;
        const from=a.y>=b.y?p:q,to=a.y>=b.y?q:p;
        let route=[from], start=from;
        if(!samePlane){
          const plate=this.models.find(item=>item.plate&&Math.abs(item.y-upper.y)<.30&&
            Math.abs(item.x-upper.x)<item.plate.w*.55&&Math.abs(item.z-upper.z)<item.plate.d*.63);
          if(plate){
            // A wire travels along the upper surface to the front rim before dropping to
            // its destination. The link can be followed without seeing through solid metal.
            const front=plate.z+plate.plate.d*.5;
            const port=[clamp(from[0]+(to[0]-from[0])*.10,plate.x-plate.plate.w*.48,plate.x+plate.plate.w*.48),plate.y+.095,front+.22];
            const above=[from[0],plate.y+.105,from[2]+Math.max(.20,upper.s*.62)];
            for(let j=1;j<=4;j++)route.push(from.map((v,k)=>v+(above[k]-v)*j/4));
            for(let j=1;j<=10;j++){
              const t=j/10;
              route.push([above[0]+(port[0]-above[0])*t,above[1],above[2]+(port[2]-above[2])*t]);
            }
            start=port;
          }
        }
        const steps=cross?28:14;
        for(let i=1;i<=steps;i++){
          const t=i/steps,smooth=t*t*(3-2*t);
          const lateral=samePlane?t:.23*t+.77*smooth;
          route.push([start[0]+(to[0]-start[0])*lateral,start[1]+(to[1]-start[1])*t+Math.sin(t*Math.PI)*bend,start[2]+(to[2]-start[2])*lateral]);
        }
        let prev=route[0];
        for(let i=1;i<route.length;i++){
          const cur=route[i];
          if(!cross||(i%4<3)){
            m.line(prev,cur,tone);
            if(selected) {
              // Ribbon width is specified in CSS pixels and converted back to a camera-facing world offset.
              const v=this.project(...prev),w=this.project(...cur),dx=w.x-v.x,dy=w.y-v.y,L=Math.hypot(dx,dy)||1;
              const a2=-dy/L,b2=-dx/L, k=.74/this.scale*Math.max(.1,1-(v.depth+w.depth)/(2*FAR));
              const off=this.right.map((n,j)=>(n*a2+this.up[j]*b2)*k);
              const bl=prev.map((n,j)=>n+off[j]),br=prev.map((n,j)=>n-off[j]);
              const tl=cur.map((n,j)=>n+off[j]),tr=cur.map((n,j)=>n-off[j]);
              m.face([bl,tl,tr,br],tone);
            }
          }
          prev=cur;
        }
      }
      return m;
    }
    dropBuffers(mesh){
      const buffers=this.meshBuffers.get(mesh);
      if(buffers&&this.gl&&this.mode==='webgl'){for(const b of Object.values(buffers))this.gl.deleteBuffer(b.buffer);}
      this.meshBuffers.delete(mesh);
    }
    drawGL() {
      const gl=this.gl,g=this.graphics;
      gl.viewport(0,0,this.surface.width,this.surface.height);
      const bg=this.background?color(this.background):[0,0,0];gl.clearColor(bg[0],bg[1],bg[2],this.background?1:0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(g.program);gl.uniformMatrix4fv(g.view,false,this.matrix);
      gl.enableVertexAttribArray(g.position);gl.enableVertexAttribArray(g.color);
      const draw=(array,mode,buffer,transient=false)=>{
        if(!array.length)return;
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        if(transient)gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(array),gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(g.position,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(g.color,3,gl.FLOAT,false,24,12);
        gl.drawArrays(mode,0,array.length/6);
      };
      for(const model of this.models) {
        const m=model.mesh, show=model.opacity;
        if(show<.01)continue;
        if(!this.meshBuffers.has(m)){
          const make=(list)=>{const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list),gl.STATIC_DRAW);return {buffer};};
          this.meshBuffers.set(m,{fill:make(m.fill),stroke:make(m.stroke)});
        }
        const buffers=this.meshBuffers.get(m);
        gl.uniform4f(g.model,model.x,model.y,model.z,model.s);gl.uniform1f(g.opacity,show);
        gl.uniform1f(g.bias,0);draw(m.fill,gl.TRIANGLES,buffers.fill.buffer);
        gl.uniform1f(g.bias,.000018);draw(m.stroke,gl.LINES,buffers.stroke.buffer);
      }
      if(!this.lineBuffer)this.lineBuffer=gl.createBuffer();
      gl.uniform4f(g.model,0,0,0,1);gl.uniform1f(g.opacity,1);gl.uniform1f(g.bias,.00012);
      const wire=this.wireMesh;
      draw(wire.fill,gl.TRIANGLES,this.lineBuffer,true);
      draw(wire.stroke,gl.LINES,this.lineBuffer,true);
    }
    drawSoftware(ratio) {
      const ctx=this.ctx;if(!ctx)return;
      const primitives=[];
      const plates=this.models.filter(model=>model.plate).map(model=>{
        const p=model.plate,points=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([x,z])=>this.project(p.x+x*p.w*.5,p.y,p.z+z*p.d*.5));
        return {p,minX:Math.min(...points.map(v=>v.x)),maxX:Math.max(...points.map(v=>v.x)),minY:Math.min(...points.map(v=>v.y)),maxY:Math.max(...points.map(v=>v.y))};
      });
      // The entire shelf top is a wide plane. Its centre depth cannot sort a small solid
      // resting near its back edge. Paint shelves first, then clip later geometry against
      // the actual plate planes along the view ray before compositing wires and solids.
      const occluded=(x,y,z)=>{
        const point=this.project(x,y,z);
        for(const board of plates){
          const p=board.p;
          if(y>=p.y-.025||point.x<board.minX||point.x>board.maxX||point.y<board.minY||point.y>board.maxY)continue;
          const hit=this.unprojectPlane(point.x,point.y,p.y);
          const dx=Math.abs(hit.x-p.x),dz=Math.abs(hit.z-p.z);
          if(dx<p.w*.5&&dz<p.d*.5&&dx+dz<(p.w+p.d)*.5-Math.min(1.7,Math.min(p.w,p.d)*.065))return true;
        }
        return false;
      };
      const add=(mesh,model,layer)=>{
        const project=(p)=>this.project(model.x+p[0]*model.s,model.y+p[1]*model.s,model.z+p[2]*model.s);
        const append=(item,stroke)=>{
          if(item.n){
            const n=item.n,p=item.p[0];
            const vx=this.eye[0]-(model.x+model.s*p[0])/FAR,vy=this.eye[1]-(model.y+model.s*p[1])/FAR,vz=this.eye[2]-(model.z+model.s*p[2])/FAR;
            if(n[0]*vx+n[1]*vy+n[2]*vz<-.025)return;
          }
          if(layer>0){
            const n=item.p.length,center=[0,0,0];
            for(const p of item.p){center[0]+=p[0];center[1]+=p[1];center[2]+=p[2];}
            if(occluded(model.x+model.s*center[0]/n,model.y+model.s*center[1]/n,model.z+model.s*center[2]/n))return;
          }
          const pts=item.p.map(project);
          const depth=pts.reduce((sum,v)=>sum+v.depth,0)/pts.length+(stroke ? 0.018:0);
          primitives.push({depth,layer,pts,css:item.css,alpha:model.opacity,stroke});
        };
        for(const f of mesh.faces)append(f,false);
        for(const l of mesh.lines)append(l,true);
      };
      for(const model of this.models)if(model.opacity>.015)add(model.mesh,model,model.plate?0:2);
      add(this.wireMesh,{x:0,y:0,z:0,s:1,opacity:1},1);
      primitives.sort((a,b)=>a.layer-b.layer||a.depth-b.depth);
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,this.cssWidth,this.cssHeight);
      if(this.background){ctx.fillStyle=this.background;ctx.fillRect(0,0,this.cssWidth,this.cssHeight);}
      ctx.lineJoin='round';ctx.lineWidth=.72;
      for(const f of primitives){
        ctx.globalAlpha=f.alpha;ctx.beginPath();ctx.moveTo(f.pts[0].x,f.pts[0].y);
        for(let i=1;i<f.pts.length;i++)ctx.lineTo(f.pts[i].x,f.pts[i].y);
        if(f.stroke){ctx.strokeStyle=f.css;ctx.stroke();}
        else {ctx.closePath();ctx.fillStyle=f.css;ctx.fill();}
      }
      ctx.globalAlpha=1;
    }
    render(scene) {
      this.scene=scene;this.setView(scene.camera,scene.viewport);
      const ratio=this.ratio??Math.min(window.devicePixelRatio||1,2);
      const w=Math.max(1,Math.round(this.cssWidth*ratio)),h=Math.max(1,Math.round(this.cssHeight*ratio));
      if(this.surface.width!==w||this.surface.height!==h){this.surface.width=w;this.surface.height=h;}
      this.build(scene);
      if(this.mode==='webgl')this.drawGL();else this.drawSoftware(ratio);
      return this;
    }
    pick(x,y) {
      const p={x,y};let result=null,nearest=-Infinity;
      for(const n of this.nodeModels){
        if(n.opacity<.12||n.s<.03)continue;
        const b=n.mesh.bounds;
        const cx=this.project(n.x,n.y+n.s*(b[4]+b[1])*.5,n.z);
        const pad=this.scale*n.s*Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])*.7/Math.max(.08,1-cx.depth/FAR)+2;
        if(Math.abs(p.x-cx.x)>pad||Math.abs(p.y-cx.y)>pad)continue;
        const project=(v)=>this.project(n.x+v[0]*n.s,n.y+v[1]*n.s,n.z+v[2]*n.s);
        for(const face of n.mesh.faces) {
          const points=face.p.map(project);
          for(let i=1;i<points.length-1;i++){
            const hit=containsTriangle(p,points[0],points[i],points[i+1]);
            if(hit!==null&&hit>nearest){nearest=hit;result=n.id;}
          }
        }
      }
      if(result!==null){
        // Match the rendered depth test. A node behind an opaque upper deck is not selectable
        // through the deck, even if its projected silhouette happens to intersect the cursor.
        for(const object of this.models){
          const board=object.plate;
          if(!board||object.opacity<.2)continue;
          const hit=this.unprojectPlane(x,y,board.y),dx=Math.abs(hit.x-board.x),dz=Math.abs(hit.z-board.z);
          if(dx>board.w*.5||dz>board.d*.5||dx+dz>(board.w+board.d)*.5-Math.min(1.7,Math.min(board.w,board.d)*.065))continue;
          if(this.project(hit.x,hit.y,hit.z).depth>nearest+.018)return null;
        }
      }
      return result;
    }
    capture(width,height) {
      const copy=this.canvas.ownerDocument.createElement('canvas');
      if(!this.scene)return copy;
      const originalW=this.cssWidth,originalH=this.cssHeight;
      const factor=Math.min(width/originalW,height/originalH),v=this.viewport,c=this.camera;
      // Reuse the original WebGL context and buffers. A synchronous snapshot avoids exhausting graphics contexts.
      const old={ratio:this.ratio,w:this.forcedWidth,h:this.forcedHeight,scene:this.scene};
      try{
        this.ratio=1;this.forcedWidth=width;this.forcedHeight=height;
        const viewport={left:(width-originalW*factor)/2+v.left*factor,top:(height-originalH*factor)/2+v.top*factor,width:v.width*factor,height:v.height*factor};
        this.render({...old.scene,viewport,camera:{...c,panX:c.panX*factor,panY:c.panY*factor}});
        copy.width=width;copy.height=height;copy.getContext('2d').drawImage(this.surface,0,0);
      }finally {
        this.ratio=old.ratio;this.forcedWidth=old.w;this.forcedHeight=old.h;this.render(old.scene);
      }
      return copy;
    }
  }
  window.LayerEngine=LayerEngine;
})();
