(function(){
  'use strict';
  const FAR=250, TAU=2*Math.PI, TILE=128, COLS=8, EXTENT=3.2;
  const BASE_CAMERA={yaw:-.075,pitch:.52,zoom:1,panX:0,panY:0};
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const tint=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
  const pale=[244,249,255];
  const css=(c,a=1)=>'rgba('+c.map(Math.round).join(',')+','+a+')';
  const colors=new Map();
  function parseColor(value){
    if(colors.has(value))return colors.get(value);
    let c;
    if(Array.isArray(value))c=value.map(v=>Math.round(v<=1?v*255:v));
    else if(/^#[a-f\d]{6}$/i.test(value))c=[1,3,5].map(i=>parseInt(value.slice(i,i+2),16));
    else if(/^#[a-f\d]{3}$/i.test(value))c=[1,2,3].map(i=>parseInt(value[i]+value[i],16));
    else c=[134,181,227];
    colors.set(value,c);return c;
  }
  function brushSurface(doc,width,height){
    const el=doc.createElement('canvas');el.width=width;el.height=height;return el;
  }
  function seeded(seed){
    return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  }
  // Fixed astrophotographic dust is contextual texture. None of these pixels
  // enters the dataset, ray hit list or semantic relationship graph.
  function makeSky(doc){
    const width=1536,height=1024, canvas=brushSurface(doc,width,height);
    const c=canvas.getContext('2d'), rng=seeded(8391553);
    c.fillStyle='#060d19';c.fillRect(0,0,width,height);
    function cloud(x,y,rx,ry,angle,color,alpha){
      c.save();c.translate(x*width,y*height);c.rotate(angle);c.scale(rx*width,ry*height);
      const gradient=c.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0,css(color,alpha));gradient.addColorStop(.48,css(color,alpha*.46));gradient.addColorStop(1,css(color,0));
      c.fillStyle=gradient;c.fillRect(-1,-1,2,2);c.restore();
    }
    cloud(.62,.46,.62,.44,-.15,[22,56,91],.50);
    cloud(.37,.56,.52,.22,-.40,[26,53,99],.30);
    cloud(.27,.62,.24,.12,-.5,[64,53,103],.17);
    cloud(.76,.33,.29,.15,-.35,[26,80,88],.19);
    for(let i=0;i<24;i++){
      const x=.05+rng()*.9;
      cloud(x,.79-.58*x+(rng()-.5)*.22,.045+rng()*.15,.015+rng()*.08,-.4,
        i%3?[37,70,105]:[64,57,107],.035+rng()*.05);
    }
    for(let i=0;i<990;i++){
      const x=rng()*width,y=rng()*height,bright=Math.pow(rng(),2);
      const radius=.31+bright*.66, alpha=.13+bright*.41;
      c.fillStyle=css(i%7===0?[162,149,181]:[146,172,199],alpha);
      c.beginPath();c.arc(x,y,radius,0,TAU);c.fill();
      if(i%151===0){
        c.strokeStyle=css([165,182,210],.13);c.lineWidth=.64;c.beginPath();
        c.moveTo(x-2.3,y);c.lineTo(x+2.3,y);c.moveTo(x,y-2.3);c.lineTo(x,y+2.3);c.stroke();
      }
    }
    return canvas;
  }
  function makeDust(){
    const random=seeded(935133),dust=[];
    for(let i=0;i<170;i++){
      const light=random();
      dust.push({x:(random()-.5)*180, y:(random()-.5)*145, z:(random()-.5)*140,
        radius:.48+light*.48, opacity:.15+light*.21});
    }
    return dust;
  }
  function circle(ctx,x,y,r,fill,stroke,width=1,start=0,end=TAU){
    ctx.beginPath();ctx.arc(x,y,r,start,end);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function facet(ctx,points,fill){
    ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
    ctx.closePath();ctx.fill();
  }
  // Procedural glyphs have a lit spherical surface or a four-facet crystal.
  // Each billboard has a world position and world radius. The same optical
  // image is used by both paths, including supersampled print export.
  function glyph(c,kind,tone,active,x,y){
    const r=TILE/(2*EXTENT), dark=tint(tone,[8,24,40],.70),light=tint(tone,pale,.66);
    c.save();c.translate(x+TILE/2,y+TILE/2);
    if(kind==='dust'){
      const dust=c.createRadialGradient(0,0,0,0,0,r*1.65);
      dust.addColorStop(0,css(tone,.95));dust.addColorStop(.37,css(tone,.69));dust.addColorStop(1,css(tone,0));
      circle(c,0,0,r*1.65,dust);c.restore();return;
    }
    let g=c.createRadialGradient(0,0,0,0,0,r*EXTENT);
    g.addColorStop(0,css(tone,.54));g.addColorStop(.18,css(tone,.33));g.addColorStop(.36,css(tone,active ? 0.19:.13));g.addColorStop(.66,css(tone,.045));g.addColorStop(1,css(tone,0));
    circle(c,0,0,r*EXTENT,g);
    if(kind==='project'){
      facet(c,[[0,-r],[r,0],[0,r],[-r,0]],css(tone));
      facet(c,[[0,-r],[-r,0],[-r*.13,-r*.12]],css(light));
      facet(c,[[0,-r],[r,0],[-r*.13,-r*.12]],css(tint(tone,pale,.24)));
      facet(c,[[-r*.13,-r*.12],[r,0],[0,r]],css(tint(tone,dark,.44)));
      facet(c,[[-r,0],[0,r],[-r*.13,-r*.12]],css(tint(tone,dark,.65)));
      c.strokeStyle=css(light,.92);c.lineWidth=1.6;c.beginPath();c.moveTo(-r*.86,-r*.10);c.lineTo(0,-r);c.lineTo(r*.8,-r*.19);c.stroke();
    }else{
      const body=kind==='domain'?r*.73:kind==='direction'?r*.74:r*.86;
      const surface=c.createRadialGradient(-body*.32,-body*.38,.4,body*.05,body*.09,body*1.05);
      surface.addColorStop(0,css(tint(light,pale,.68)));surface.addColorStop(.28,css(light));surface.addColorStop(.61,css(tone));
      surface.addColorStop(.91,css(tint(tone,dark,.72)));surface.addColorStop(1,css(tint(tone,dark,.38)));
      circle(c,0,0,body,surface,css(light,.43),1.0);
      if(kind==='domain'){
        circle(c,0,0,r*.96,null,css(tone,.8),1.4);
        for(let i=0;i<3;i++)circle(c,0,0,r*1.20,null,css(light,active ? 0.8:.55),1.6,i*TAU/3+.20,i*TAU/3+1.35);
        for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.strokeStyle=css(light,.65);c.lineWidth=1.4;c.beginPath();c.moveTo(r*1.28,0);c.lineTo(r*1.46,0);c.stroke();}
      }else if(kind==='direction'){
        circle(c,0,0,r*1.06,null,css(tone,.85),1.8);
      }
    }
    if(active)circle(c,0,0,r*(kind==='domain'?1.60:1.46),null,css(light,.64),1.4);
    c.restore();
  }
  class GlyphAtlas{
    constructor(doc){this.doc=doc;this.pages=[];this.entries=new Map();}
    get(kind,value,active){
      const key=kind+':'+value+':'+Number(active);
      if(this.entries.has(key))return this.entries.get(key);
      const index=this.entries.size, slot=index%(COLS*COLS), pageIndex=Math.floor(index/(COLS*COLS));
      if(!this.pages[pageIndex])this.pages.push({canvas:brushSurface(this.doc,TILE*COLS,TILE*COLS),revision:0});
      const page=this.pages[pageIndex],x=slot%COLS*TILE,y=Math.floor(slot/COLS)*TILE;
      glyph(page.canvas.getContext('2d'),kind,parseColor(value),active,x,y);page.revision++;
      const e={page,x,y,u0:x/page.canvas.width,v0:y/page.canvas.height,u1:(x+TILE)/page.canvas.width,v1:(y+TILE)/page.canvas.height};
      this.entries.set(key,e);return e;
    }
  }
  const SPRITE_VS=`
    attribute vec3 aWorld;
    attribute vec2 aPixels;
    attribute vec2 aUV;
    attribute float aAlpha;
    uniform mat4 uView;
    uniform vec2 uScreen;
    varying vec2 vUV;
    varying float vAlpha;
    void main() {
      vec4 p=uView*vec4(aWorld,1.0);
      p.xy+=vec2(2.0,-2.0)*aPixels/uScreen*p.w;
      gl_Position=p; vUV=aUV; vAlpha=aAlpha;
    }`;
  const SPRITE_FS=`
    precision mediump float;
    uniform sampler2D uImage;
    varying vec2 vUV;
    varying float vAlpha;
    void main() { vec4 c=texture2D(uImage,vUV); gl_FragColor=vec4(c.rgb,c.a*vAlpha); }`;
  const LINK_VS=`
    attribute vec3 aWorld;
    attribute vec2 aPixels;
    attribute vec4 aColor;
    attribute float aSide;
    uniform mat4 uView;
    uniform vec2 uScreen;
    varying vec4 vColor;
    varying float vSide;
    void main(){
      vec4 p=uView*vec4(aWorld,1.0);
      p.xy+=vec2(2.0,-2.0)*aPixels/uScreen*p.w;
      gl_Position=p; vColor=aColor; vSide=aSide;
    }`;
  const LINK_FS=`
    precision mediump float;
    varying vec4 vColor;
    varying float vSide;
    void main(){gl_FragColor=vec4(vColor.rgb,vColor.a*(1.0-smoothstep(0.36,1.0,abs(vSide))));}`;
  function program(gl,vs,fs,attributes,uniforms){
    const out=gl.createProgram();
    const shaders=[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].map(([type,source])=>{
      const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(error);}
      gl.attachShader(out,s);return s;
    });
    gl.linkProgram(out);shaders.forEach(s=>gl.deleteShader(s));
    if(!gl.getProgramParameter(out,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(out));
    const info={program:out};
    for(const a of attributes)info[a]=gl.getAttribLocation(out,a);
    for(const u of uniforms)info[u]=gl.getUniformLocation(out,u);
    return info;
  }
  function basis(yaw,pitch){
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
    return {right:[cy,0,-sy],up:[-sy*sp,cp,-cy*sp],eye:[sy*cp,sp,cy*cp]};
  }
  const dot=(x,y,z,a)=>x*a[0]+y*a[1]+z*a[2];
  function between(a,b,t){return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};}
  function hashId(id){
    let h=2166136261;for(const c of String(id)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;
  }
  class LayerEngine{
    constructor(canvas,options={}){
      this.canvas=canvas;this.surface=canvas;this.doc=canvas.ownerDocument;
      this.ratio=options.pixelRatio;this.exportScale=1;this.mode='fallback';
      this.atlas=new GlyphAtlas(this.doc);
      this.sky={canvas:makeSky(this.doc),revision:1};this.defaultView={...BASE_CAMERA};
      this.dust=makeDust();this.dustGlyph=this.atlas.get('dust','#b0c3db',false);
      this.bodies=[];this.textures=new Map();
      if(!options.software){
        try{this.gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(this.gl)this.setupGL();}
        catch(err){console.warn('Star atlas WebGL initialization',err);}
      }
      if(this.mode!=='webgl')this.softwareSurface();
      if(this.gl){
        canvas.addEventListener('webglcontextlost',e=>{
          e.preventDefault();this.mode='fallback';this.softwareSurface();
          if(this.scene)this.render(this.scene);this.changed();
        });
        canvas.addEventListener('webglcontextrestored',()=>{
          try{
            this.setupGL();this.backup?.remove();this.backup=null;this.surface=canvas;
            if(this.scene)this.render(this.scene);this.changed();
          }catch(err){this.mode='fallback';this.softwareSurface();this.changed();}
        });
      }
      this.setView(BASE_CAMERA);
    }
    changed(){this.canvas.dispatchEvent(new CustomEvent('layerenginechange',{detail:this.mode}));}
    softwareSurface(){
      if(!this.gl){this.ctx=this.canvas.getContext('2d');if(this.ctx)return;}
      if(!this.backup){
        this.backup=this.doc.createElement('canvas');
        this.backup.style.cssText='position:absolute;pointer-events:none;inset:0;width:100%;height:100%;';
        this.backup.setAttribute('aria-hidden','true');this.canvas.after(this.backup);
      }
      this.surface=this.backup;this.ctx=this.surface.getContext('2d');
    }
    setupGL(){
      const gl=this.gl;
      this.sprites=program(gl,SPRITE_VS,SPRITE_FS,['aWorld','aPixels','aUV','aAlpha'],['uView','uScreen','uImage']);
      this.ink=program(gl,LINK_VS,LINK_FS,['aWorld','aPixels','aColor','aSide'],['uView','uScreen']);
      this.buffer=gl.createBuffer();this.textures.clear();gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      this.mode='webgl';
    }
    setView(camera={},viewport){
      this.camera={...BASE_CAMERA,...camera};
      const rect=this.canvas.getBoundingClientRect();
      this.cssWidth=this.forcedWidth||rect.width||this.canvas.clientWidth||1;
      this.cssHeight=this.forcedHeight||rect.height||this.canvas.clientHeight||1;
      this.viewport={left:0,top:0,width:this.cssWidth,height:this.cssHeight,...viewport};
      Object.assign(this,basis(this.camera.yaw,this.camera.pitch));
      const v=this.viewport,c=this.camera;
      this.cx=v.left+v.width/2+c.panX;this.cy=v.top+v.height/2+c.panY;
      this.scale=Math.max(.01,v.width/100*c.zoom);
      const ox=2*this.cx/this.cssWidth-1,oy=1-2*this.cy/this.cssHeight,values=[];
      for(let i=0;i<3;i++){
        const q=-this.eye[i]/FAR;
        values.push(2*this.scale/this.cssWidth*this.right[i]+ox*q,2*this.scale/this.cssHeight*this.up[i]+oy*q,-this.eye[i]/(FAR*1.7),q);
      }
      this.matrix=new Float32Array([...values,ox,oy,0,1]);return this;
    }
    project(x,y,z){
      const depth=dot(x,y,z,this.eye),scale=this.scale/Math.max(.08,1-depth/FAR);
      return {x:this.cx+dot(x,y,z,this.right)*scale,y:this.cy-dot(x,y,z,this.up)*scale,depth};
    }
    unprojectPlane(px,py,worldY=0){
      const sx=(px-this.cx)/this.scale,sy=(this.cy-py)/this.scale;
      const d=this.eye.map((v,i)=>-v+(this.right[i]*sx+this.up[i]*sy)/FAR);
      const t=(worldY-FAR*this.eye[1])/(Math.abs(d[1])<1e-6?-1e-6:d[1]);
      return {x:FAR*this.eye[0]+d[0]*t,y:worldY,z:FAR*this.eye[2]+d[2]*t};
    }
    build(scene){
      const seen=new Map();this.bodies=[];this.strokes=[];
      this.visibleDust=[];
      for(const star of this.dust){
        const p=this.project(star.x,star.y,star.z);
        if(p.x<0||p.x>this.cssWidth||p.y<0||p.y>this.cssHeight)continue;
        this.visibleDust.push({...star,p,r:star.radius*this.exportScale/(1-p.depth/FAR)});
      }
      for(const n of scene.nodes||[]){
        if(!(n.size>0))continue;
        const p=this.project(n.x,n.y,n.z);if(p.depth>=FAR*.9)continue;
        const r=this.scale*n.size/(1-p.depth/FAR);
        const tone=n.kind==='project'?'#f4c583':n.kind==='person'?'#82d9d2':n.color||'#9dc4ee';
        const opacity=(n.opacity??1)*(n.muted ? 0.34:1)*clamp(.95+p.depth/450,.70,1);
        const sprite=this.atlas.get(n.kind,tone,Boolean(n.active));
        const obj={...n,p,r,opacity,sprite};seen.set(obj.id,obj);this.bodies.push(obj);
      }
      this.bodies.sort((a,b)=>a.p.depth-b.p.depth);
      if(scene.orbits!==false){
        const multipleDomains=this.bodies.filter(n=>n.kind==='domain'&&!n.muted).length>1;
        this.orbits(scene.orbits||(multipleDomains?'overview':'focus'));
      }
      for(const e of scene.edges||[]){
        const a=seen.get(e.from),b=seen.get(e.to);if(!a||!b)continue;
        const active=Boolean(e.active), cross=Boolean(e.dashed), muted=a.muted||b.muted;
        const alpha=(active ? 0.86:muted ? 0.20:cross ? 0.48:.59)*Math.min(a.opacity,b.opacity);
        const lineColor=parseColor(e.color||(active?'#a0d2f3':cross?'#baa0d5':'#718ba2'));
        const distance=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
        const curve=Math.min(4,distance*(cross ? 0.13:.055))*((hashId(e.id??e.from)%2)?1:-1);
        const steps=12, points=[];
        for(let i=0;i<=steps;i++){
          const t=i/steps,v=between(a,b,t),bend=4*t*(1-t)*curve;
          v.y+=bend;v.z-=bend*.38;points.push(v);
        }
        this.strokes.push({points,color:lineColor,width:active?1.3:.85,alpha,dashed:cross});
      }
    }
    orbits(mode){
      const s=this.viewport, base=this.scene.orbitCamera||this.defaultView,b=basis(base.yaw,base.pitch);
      const cx=(.49-.5)*s.width,cy=(.51-.5)*s.height,scale=s.width/100;
      const focus=mode==='focus',narrow=s.width/this.exportScale<650;
      const rx=s.width*(narrow ? 0.40:.423),ry=s.height*(narrow ? 0.434:.372),tilt=narrow?-.038:-.16;
      const co=Math.cos(tilt),si=Math.sin(tilt);
      const at=(a,f)=>{
        const x=rx*Math.cos(a)*f,y=ry*Math.sin(a)*f,depth=(-12*Math.sin(a)+1.75*Math.cos(a))*f;
        const right=(cx+x*co-y*si)*(1-depth/FAR)/scale;
        const up=-(cy+x*si+y*co)*(1-depth/FAR)/scale;
        return {x:right*b.right[0]+up*b.up[0]+depth*b.eye[0],y:right*b.right[1]+up*b.up[1]+depth*b.eye[1],z:right*b.right[2]+up*b.up[2]+depth*b.eye[2]};
      };
      const blue=[92,134,165];
      const arc=(f,first,last,alpha,w)=>{
        const points=[],count=Math.max(3,Math.ceil((last-first)*22));
        for(let i=0;i<=count;i++)points.push(at(first+(last-first)*i/count,f));
        this.strokes.push({points,color:blue,width:w,alpha});
      };
      if(focus){arc(.79,.12,2.12,.18,.7);arc(.79,2.44,5.80,.15,.7);return;}
      for(const [f,lo,hi,a,w] of [[1.055,-.11,2.99,.31,.82],[1.055,3.19,5.94,.28,.82],[1.015,.15,2.94,.14,.58],[1.015,3.31,5.39,.12,.58],[.70,.78,3.39,.16,.65],[.70,3.72,6.76,.16,.65]])arc(f,lo,hi,a,w);
      for(let i=0;i<72;i++){
        if(i%18===0)continue;
        const t=i*TAU/72, major=i%3===0;
        this.strokes.push({points:[at(t,1.056),at(t,major?1.076:1.064)],color:blue,width:major ? 0.85:.65,alpha:major ? 0.40:.23});
      }
    }
    skyCrop(){
      const w=this.sky.canvas.width,h=this.sky.canvas.height, aspect=this.cssWidth/this.cssHeight;
      let sw=w*.90,sh=h*.90;
      if(sw/sh>aspect)sw=sh*aspect;else sh=sw/aspect;
      const sx=(w-sw)*(.5+.16*Math.sin(this.camera.yaw))+clamp(-this.camera.panX/this.cssWidth,-.4,.4)*(w-sw)*.12;
      const sy=(h-sh)*(.5+.12*Math.sin(this.camera.pitch-.5))+clamp(-this.camera.panY/this.cssHeight,-.4,.4)*(h-sh)*.12;
      return {x:sx,y:sy,w:sw,h:sh};
    }
    segments(stroke,callback){
      const points=stroke.points,unit=this.exportScale;
      let previous=points[0],p=this.project(previous.x,previous.y,previous.z),distance=0;
      for(let i=1;i<points.length;i++){
        const next=points[i],q=this.project(next.x,next.y,next.z),len=Math.hypot(q.x-p.x,q.y-p.y);
        if(len>.001){
          if(!stroke.dashed)callback(previous,next,p,q);
          else{
            const interval=8*unit,visible=4.2*unit;
            for(let t=0;t<len;){
              const phase=(distance+t)%interval,draw=phase<visible;
              const advance=Math.min(len-t,Math.max(.02,draw?visible-phase:interval-phase));
              if(draw){
                const a=between(previous,next,t/len),b=between(previous,next,(t+advance)/len);
                callback(a,b,this.project(a.x,a.y,a.z),this.project(b.x,b.y,b.z));
              }
              t+=advance;
            }
          }
        }
        previous=next;p=q;distance+=len;
      }
    }
    software(ratio){
      const c=this.ctx;if(!c)return;
      c.setTransform(ratio,0,0,ratio,0,0);c.globalAlpha=1;
      const crop=this.skyCrop();
      c.drawImage(this.sky.canvas,crop.x,crop.y,crop.w,crop.h,0,0,this.cssWidth,this.cssHeight);
      const dust=this.dustGlyph;
      for(const star of this.visibleDust){
        const side=star.r*EXTENT;
        c.globalAlpha=star.opacity;c.drawImage(dust.page.canvas,dust.x,dust.y,TILE,TILE,star.p.x-side,star.p.y-side,2*side,2*side);
      }
      c.globalAlpha=1;
      c.lineCap='round';c.lineJoin='round';
      for(const stroke of this.strokes){
        c.strokeStyle=css(stroke.color,stroke.alpha);c.lineWidth=stroke.width*this.exportScale;
        c.setLineDash(stroke.dashed?[4.2*this.exportScale,3.8*this.exportScale]:[]);
        c.beginPath();stroke.points.forEach((v,i)=>{const p=this.project(v.x,v.y,v.z);if(i===0)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);});c.stroke();
      }
      c.setLineDash([]);
      for(const n of this.bodies){
        const t=n.sprite,side=EXTENT*n.r;
        if(side<.12)continue;
        c.globalAlpha=n.opacity;c.drawImage(t.page.canvas,t.x,t.y,TILE,TILE,n.p.x-side,n.p.y-side,2*side,2*side);
      }
      c.globalAlpha=1;
    }
    texture(page){
      const gl=this.gl;let record=this.textures.get(page);
      if(!record){record={tex:gl.createTexture(),revision:-1};this.textures.set(page,record);}
      gl.bindTexture(gl.TEXTURE_2D,record.tex);
      if(record.revision===page.revision)return;
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,page.canvas);record.revision=page.revision;
    }
    draw(vertices,g,format){
      if(!vertices.length)return;
      const gl=this.gl;gl.useProgram(g.program);gl.uniformMatrix4fv(g.uView,false,this.matrix);gl.uniform2f(g.uScreen,this.cssWidth,this.cssHeight);
      if(g.uImage!=null)gl.uniform1i(g.uImage,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);
      const stride=format.reduce((sum,item)=>sum+item[1],0);
      let offset=0;
      for(const [name,n] of format){const loc=g[name];gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride*4,offset*4);offset+=n;}
      gl.drawArrays(gl.TRIANGLES,0,vertices.length/stride);
      for(const [name] of format)gl.disableVertexAttribArray(g[name]);
    }
    gpu(){
      const gl=this.gl, w=this.cssWidth,h=this.cssHeight;
      gl.viewport(0,0,this.surface.width,this.surface.height);gl.clearColor(.024,.05,.10,1);gl.clear(gl.COLOR_BUFFER_BIT);
      const spriteFormat=[['aWorld',3],['aPixels',2],['aUV',2],['aAlpha',1]];
      const quad=(arr,x,y,z,xl,yt,xr,yb,u0,v0,u1,v1,alpha)=>{
        arr.push(x,y,z,xl,yt,u0,v0,alpha, x,y,z,xl,yb,u0,v1,alpha, x,y,z,xr,yb,u1,v1,alpha,
                 x,y,z,xl,yt,u0,v0,alpha, x,y,z,xr,yb,u1,v1,alpha, x,y,z,xr,yt,u1,v0,alpha);
      };
      gl.activeTexture(gl.TEXTURE0);
      const crop=this.skyCrop(),sky=this.sky.canvas,bg=[];
      this.texture(this.sky);
      quad(bg,0,0,0,-this.cx,-this.cy,w-this.cx,h-this.cy,crop.x/sky.width,crop.y/sky.height,(crop.x+crop.w)/sky.width,(crop.y+crop.h)/sky.height,1);
      this.draw(bg,this.sprites,spriteFormat);
      const dust=this.dustGlyph,dustVertices=[];
      this.texture(dust.page);
      for(const star of this.visibleDust){
        const side=star.r*EXTENT;
        quad(dustVertices,star.x,star.y,star.z,-side,-side,side,side,dust.u0,dust.v0,dust.u1,dust.v1,star.opacity);
      }
      this.draw(dustVertices,this.sprites,spriteFormat);
      const lines=[];
      for(const stroke of this.strokes){
        const k=(stroke.width*.5+.36)*this.exportScale, r=stroke.color[0]/255,g=stroke.color[1]/255,b=stroke.color[2]/255,alpha=stroke.alpha;
        this.segments(stroke,(u,v,p,q)=>{
          const dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy)||1,nx=-dy*k/L,ny=dx*k/L;
          const push=(a,side)=>lines.push(a.x,a.y,a.z,nx*side,ny*side,r,g,b,alpha,side);
          push(u,-1);push(u,1);push(v,1);push(u,-1);push(v,1);push(v,-1);
        });
      }
      this.draw(lines,this.ink,[['aWorld',3],['aPixels',2],['aColor',4],['aSide',1]]);
      let page=null,vertices=[];
      const flush=()=>{if(vertices.length){this.texture(page);this.draw(vertices,this.sprites,spriteFormat);vertices=[];}};
      for(const n of this.bodies){
        const t=n.sprite,s=n.r*EXTENT;
        if(page!==t.page){flush();page=t.page;}
        quad(vertices,n.x,n.y,n.z,-s,-s,s,s,t.u0,t.v0,t.u1,t.v1,n.opacity);
      }
      flush();
    }
    render(scene){
      this.scene=scene;this.setView(scene.camera,scene.viewport);
      const ratio=this.ratio??Math.min(window.devicePixelRatio||1,2);
      const width=Math.max(1,Math.round(this.cssWidth*ratio)),height=Math.max(1,Math.round(this.cssHeight*ratio));
      if(this.surface.width!==width||this.surface.height!==height){this.surface.width=width;this.surface.height=height;}
      this.build(scene);if(this.mode==='webgl')this.gpu();else this.software(ratio);return this;
    }
    pick(x,y){
      // The projected glyph uses the same camera transform as its optical silhouette.
      // First test the visible sphere/crystal; only then consider narrow touch slop.
      let best=null,bestScore=-Infinity;
      const touch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
      for(const n of this.bodies){
        if(n.opacity<.08||n.r<.36)continue;
        const dx=Math.abs(n.p.x-x),dy=Math.abs(n.p.y-y);
        const d=n.kind==='project'?dx+dy:Math.hypot(dx,dy),radius=n.r*(n.kind==='domain'?1.28:1.03);
        if(d>Math.max(radius+(touch?7:2.6),touch?11:4.7))continue;
        const score=d<=radius?1e5+n.p.depth+(1-d/radius)*.001:-(d-radius);
        if(score>bestScore){bestScore=score;best=n.id;}
      }
      return best;
    }
    capture(width,height){
      const copy=brushSurface(this.doc,width,height);if(!this.scene)return copy;
      const ow=this.cssWidth,oh=this.cssHeight,f=Math.min(width/ow,height/oh),v=this.viewport,c=this.camera;
      const original={scene:this.scene,ratio:this.ratio,w:this.forcedWidth,h:this.forcedHeight,unit:this.exportScale};
      try{
        this.ratio=1;this.exportScale=f;this.forcedWidth=width;this.forcedHeight=height;
        this.render({...original.scene,viewport:{left:(width-ow*f)/2+v.left*f,top:(height-oh*f)/2+v.top*f,width:v.width*f,height:v.height*f},camera:{...c,panX:c.panX*f,panY:c.panY*f}});
        copy.getContext('2d').drawImage(this.surface,0,0);
      }finally{this.ratio=original.ratio;this.exportScale=original.unit;this.forcedWidth=original.w;this.forcedHeight=original.h;this.render(original.scene);}
      return copy;
    }
  }
  window.LayerEngine=LayerEngine;
})();
