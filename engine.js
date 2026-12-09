(function(){
  'use strict';
  const FAR=250, TAU=2*Math.PI, TILE=128, COLS=8, EXTENT=3.2;
  const NODE_TONES={person:'#80b9ee',application:'#9cd9c9',project:'#65d2cb'};
  const BASE_CAMERA={yaw:0,pitch:1.10,zoom:1,panX:0,panY:0};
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
    c.fillStyle='#031322';c.fillRect(0,0,width,height);
    function cloud(x,y,rx,ry,angle,color,alpha){
      c.save();c.translate(x*width,y*height);c.rotate(angle);c.scale(rx*width,ry*height);
      const gradient=c.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0,css(color,alpha));gradient.addColorStop(.48,css(color,alpha*.46));gradient.addColorStop(1,css(color,0));
      c.fillStyle=gradient;c.fillRect(-1,-1,2,2);c.restore();
    }
    cloud(.54,.49,.59,.54,-.20,[19,57,79],.46);
    cloud(.53,.48,.38,.30,-.21,[23,71,91],.31);
    cloud(.51,.51,.22,.21,.16,[24,61,78],.17);
    cloud(.43,.52,.46,.22,-.41,[24,58,81],.24);
    cloud(.30,.61,.24,.12,-.5,[47,58,88],.14);
    cloud(.72,.34,.34,.15,-.35,[27,72,92],.24);
    for(let i=0;i<24;i++){
      const x=.05+rng()*.9;
      cloud(x,.79-.58*x+(rng()-.5)*.22,.045+rng()*.15,.015+rng()*.08,-.4,
        i%3?[37,70,105]:[64,57,107],.035+rng()*.05);
    }
    for(let i=0;i<730;i++){
      const x=rng()*width,y=rng()*height,bright=Math.pow(rng(),2);
      const radius=.32+bright*.60, alpha=.11+bright*.30;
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
  function tiltedRing(c,r,tone,alpha,front=false){
    c.beginPath();c.ellipse(0,0,r*1.52,r*.49,-.46,front?0:Math.PI,front?Math.PI:TAU);
    c.lineWidth=1.65;c.strokeStyle=css(tone,alpha);c.stroke();
  }
  const BODY_RADIUS={hub:.9,discipline:.88,section:.74,domain:.87,direction:.86,person:.85,project:.92,student:.95,application:.58};
  // A texture contains the halo, the lit hemisphere and the marker's thin limb.
  // GPU rendering also evaluates the sphere normal per fragment; the bitmap
  // carries the same material when a WebGL context is unavailable.
  function glyph(c,kind,tone,active,x,y){
    const r=TILE/(2*EXTENT);
    c.save();c.translate(x+TILE/2,y+TILE/2);
    if(kind==='dust'){
      const haze=c.createRadialGradient(0,0,0,0,0,r*1.65);
      haze.addColorStop(0,css(tone,.95));haze.addColorStop(.37,css(tone,.69));haze.addColorStop(1,css(tone,0));
      circle(c,0,0,r*1.65,haze);c.restore();return;
    }
    const sun=kind==='hub',satellite=kind==='application'||kind==='student';
    const body=r*(BODY_RADIUS[kind]||.85);
    const light=tint(tone,pale,.52),dark=tint(tone,[4,17,32],.76);
    const corona=c.createRadialGradient(0,0,body*.76,0,0,r*(sun?3.15:2.55));
    corona.addColorStop(0,sun?'rgba(255,195,73,.52)':css(tone,active ? .34 : .26));
    corona.addColorStop(.22,sun?'rgba(239,173,54,.25)':css(tone,active ? .19 : .10));
    corona.addColorStop(.52,sun?'rgba(226,155,44,.095)':css(tone,.036));
    corona.addColorStop(1,css(tone,0));
    circle(c,0,0,r*(sun?3.15:2.55),corona);
    if(satellite)tiltedRing(c,r,light,.49);
    const surface=c.createRadialGradient(-body*.34,-body*.34,body*.025,body*.04,body*.06,body*1.11);
    surface.addColorStop(0,sun?'#fff2ba':css(tint(tone,pale,.81)));
    surface.addColorStop(.24,sun?'#ffe29a':css(tint(tone,pale,.39)));
    surface.addColorStop(.49,sun?'#f2bf69':css(tone));
    surface.addColorStop(.77,sun?'#c78b39':css(tint(tone,dark,.42)));
    surface.addColorStop(.94,sun?'#9a642c':css(dark));
    surface.addColorStop(1,sun?'#d6a254':css(tint(dark,tone,.24)));
    circle(c,0,0,body,surface,sun?'rgba(255,221,151,.85)':css(light,.59),sun?1.05:.85);
    if(sun){
      // Fine, deterministic photospheric texture, clipped to the solar disc.
      const rand=seeded(188026);
      c.save();c.beginPath();c.arc(0,0,body*.98,0,TAU);c.clip();
      for(let i=0;i<110;i++){
        const a=rand()*TAU,rho=body*Math.sqrt(rand());
        circle(c,Math.cos(a)*rho,Math.sin(a)*rho,rand()*.72+.15,i%4?'rgba(255,239,179,.22)':'rgba(144,91,32,.17)');
      }
      c.restore();
      circle(c,0,0,body*1.13,null,'rgba(254,219,145,.63)',.93);
      circle(c,0,0,body*1.40,null,'rgba(234,192,107,.24)',.93,-1.35,3.55);
    }else if(kind==='discipline'||kind==='domain'){
      circle(c,0,0,r*1.18,null,css(tone,active ? .88 : .67),1.45);
    }else if(kind==='section'){
      circle(c,0,0,r*1.02,null,css(tone,.52),1.2);
    }
    if(satellite)tiltedRing(c,r,light,kind==='student' ? .94 : .79,true);
    if(active&&!sun)circle(c,0,0,r*(satellite?1.78:1.43),null,css(light,.49),1.15);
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
    attribute float aBodyRadius;
    uniform mat4 uView;
    uniform vec2 uScreen;
    varying vec2 vUV;
    varying float vAlpha;
    varying float vBodyRadius;
    void main() {
      vec4 p=uView*vec4(aWorld,1.0);
      p.xy+=vec2(2.0,-2.0)*aPixels/uScreen*p.w;
      gl_Position=p; vUV=aUV; vAlpha=aAlpha; vBodyRadius=aBodyRadius;
    }`;
  const SPRITE_FS=`
    precision mediump float;
    uniform sampler2D uImage;
    uniform mat3 uWorldBasis;
    varying vec2 vUV;
    varying float vAlpha;
    varying float vBodyRadius;
    void main() {
      vec4 c=texture2D(uImage,vUV);
      if(abs(vBodyRadius)>.01){
        // The projected unit disc intersects the visible hemisphere at +Z.
        // Transform its normals back into world space so surface texture and
        // directional lighting respond to the real camera, including export.
        vec2 disc=(fract(vUV*${COLS}.0)-.5)*${(EXTENT*2).toFixed(1)}/abs(vBodyRadius);
        disc.y=-disc.y;
        float rr=dot(disc,disc);
        if(rr<1.0){
          vec3 normal=uWorldBasis*vec3(disc,sqrt(1.0-rr));
          float lit=max(0.0,dot(normal,normalize(vec3(-.47,.86,-.18))));
          float grain=sin(31.0*normal.x+7.0*normal.y)*sin(25.0*normal.y-11.0*normal.z);
          float rim=pow(rr,4.0);
          c.rgb*=.88+.20*lit+(vBodyRadius<0.0 ? .04 : .012)*grain;
          c.rgb+=.023*rim*c.rgb;
        }
      }
      gl_FragColor=vec4(c.rgb,c.a*vAlpha);
    }`;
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
      this.sky={canvas:makeSky(this.doc),revision:1};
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
      this.sprites=program(gl,SPRITE_VS,SPRITE_FS,['aWorld','aPixels','aUV','aAlpha','aBodyRadius'],['uView','uScreen','uImage','uWorldBasis']);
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
        const hover=scene.hoverId===n.id;
        const r=this.scale*n.size*(hover?1.26:1)/(1-p.depth/FAR);
        const student=n.kind==='project'&&n.studentProject;
        const material=student?'student':n.kind;
        const color=student?'#edc277':NODE_TONES[n.kind]||n.color||'#9dc4ee';
        const tone=hover?tint(parseColor(color),pale,.24):color;
        const opacity=hover?1:(n.opacity??1)*(n.muted ? .49 : 1)*clamp(.97+p.depth/500,.74,1);
        const sprite=this.atlas.get(material,tone,Boolean(n.active||hover));
        const obj={...n,p,r,opacity,sprite,material};
        seen.set(obj.id,obj);this.bodies.push(obj);
      }
      this.hub=null;
      if(scene.orbitalGuide)this.orbitalFrame(scene.orbitalGuide,seen);
      this.bodies.sort((a,b)=>a.p.depth-b.p.depth);
      for(const e of scene.edges||[]){
        const a=seen.get(e.from),b=seen.get(e.to);if(!a||!b)continue;
        const hover=e.from===scene.hoverId||e.to===scene.hoverId;
        const active=Boolean(e.active||hover), cross=Boolean(e.dashed), muted=a.muted||b.muted;
        const strength=hover?1:clamp(e.opacity??1,0,1);
        const alpha=(active ? .91 : muted ? .32 : cross ? .46 : .56)*Math.max(hover ? .54:0,Math.min(a.opacity,b.opacity))*strength;
        const sourceColor=parseColor(e.color||(active?'#a0d2f3':cross?'#baa0d5':'#718ba2'));
        const lineColor=hover?tint(sourceColor,pale,.25):sourceColor;
        const distance=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
        const curveFraction=cross ? .105 : scene.orbitalGuide ? .027 : .055;
        const curve=Math.min(4,distance*curveFraction)*((hashId(e.id??e.from)%2)?1:-1);
        const steps=12, points=[];
        for(let i=0;i<=steps;i++){
          const t=i/steps,v=between(a,b,t),bend=4*t*(1-t)*curve;
          v.y+=bend;v.z-=bend*.38;points.push(v);
        }
        this.strokes.push({points,color:lineColor,width:active?1.3:.85,alpha,dashed:cross});
      }
    }
    orbitalFrame(guide,seen){
      const center=guide.center;
      if(!center)return;
      const p=this.project(center.x,center.y,center.z),unit=this.exportScale,v=this.viewport;
      const r=clamp(Math.min(v.width,v.height)/unit*.025,9,19)*unit*this.camera.zoom/(1-p.depth/FAR);
      this.hub={id:'__hub__',kind:'hub',material:'hub',...center,p,r,opacity:1,sprite:this.atlas.get('hub','#efbc65',false)};
      this.bodies.push(this.hub);seen.set(this.hub.id,this.hub);
      const orbitTones=['#91a9bc','#879fc0','#79a5be','#83b8bb'];
      for(const [i,points] of (guide.rings||[]).entries()){
        this.track(points,orbitTones[i]||orbitTones[0],.92,i===0 ? .57 : .48,guide.focus);
      }
      this.track(guide.sectionRing,'#95afc0',.74,.34,guide.focus);
      this.track(guide.applicationRing,'#8dc5b7',.71,.32,guide.focus);
      if(guide.haloRing?.length){
        this.track(guide.haloRing,'#5897aa',6.5,.035,guide.focus);
        this.track(guide.haloRing,'#6fa8b5',3,.075,guide.focus);
        this.track(guide.haloRing,'#88b7c0',.98,.15,guide.focus);
      }
      for(const s of guide.satellites||[]){
        if(s.from&&s.to)this.strokes.push({points:[s.from,s.to],color:parseColor(s.color||'#e1bd80'),width:1,
          alpha:s.active ? .72 : s.muted ? .18 : .41,dashed:true,dashPattern:[1.1,3.3]});
      }
      // Classification is navigation, not research evidence. Short dashes and field colours
      // distinguish its outward branches in both real-time renderers and high-res export.
      for(const relation of guide.classification||[]){
        const a=seen.get(relation.from),b=seen.get(relation.to);if(!a||!b)continue;
        const fromHub=a.kind==='hub',hover=this.scene.hoverId===a.id||this.scene.hoverId===b.id;
        const active=relation.emphasis||hover;
        const length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
        const radial=Math.hypot(a.x-center.x,a.y-center.y,a.z-center.z);
        const ctrl=between(a,b,.35);
        if(!fromHub && radial>.0001){
          const drift=length*.29/radial;
          ctrl.x=a.x+(a.x-center.x)*drift+(b.x-a.x)*.16;
          ctrl.y=a.y+(a.y-center.y)*drift+(b.y-a.y)*.16;
          ctrl.z=a.z+(a.z-center.z)*drift+(b.z-a.z)*.16;
        }
        const points=[];
        for(let i=0;i<=10;i++){const t=i/10;points.push(between(between(a,ctrl,t),between(ctrl,b,t),t));}
        const alpha=active ? .77 : relation.muted ? .12 : fromHub ? .24 : .26;
        this.strokes.push({points,color:parseColor(relation.color),width:active?1.45:.86,
          alpha,dashed:true,dashPattern:[2.0,3.1],classification:true});
      }
    }
    track(points,color,width,opacity,focused){
      if(!Array.isArray(points)||points.length<3)return;
      // Each strip is made from the actual 3D orbit. The front arc catches
      // slightly more light than the far arc as the observer changes angle.
      const depths=points.map(p=>dot(p.x,p.y,p.z,this.eye));
      const lo=Math.min(...depths),span=Math.max(...depths)-lo;
      const tone=parseColor(color),count=points.length,stride=Math.max(1,Math.ceil(count/16));
      for(let i=0;i<count;i+=stride){
        const end=Math.min(i+stride,count),part=points.slice(i,end);
        part.push(points[end%count]);
        const front=span>.01?(depths[(i+((end-i)>>1))%count]-lo)/span:.55;
        this.strokes.push({points:part,color:tone,width,alpha:opacity*(.56+front*.44)*(focused ? .82 : 1)});
      }
    }
    skyCrop(){
      const w=this.sky.canvas.width,h=this.sky.canvas.height, aspect=this.cssWidth/this.cssHeight;
      let sw=w*.90,sh=h*.90;
      if(sw/sh>aspect)sw=sh*aspect;else sh=sw/aspect;
      const sx=(w-sw)*(.5+.16*Math.sin(this.camera.yaw))+clamp(-this.camera.panX/this.cssWidth,-.4,.4)*(w-sw)*.12;
      const sy=(h-sh)*(.5+.12*Math.sin(this.camera.pitch-BASE_CAMERA.pitch))+clamp(-this.camera.panY/this.cssHeight,-.4,.4)*(h-sh)*.12;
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
            const [ink,gap]=stroke.dashPattern||[4.2,3.8];
            const visible=ink*unit,interval=(ink+gap)*unit;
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
        c.setLineDash(stroke.dashed?(stroke.dashPattern||[4.2,3.8]).map(k=>k*this.exportScale):[]);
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
      if(g.uWorldBasis!=null)gl.uniformMatrix3fv(g.uWorldBasis,false,new Float32Array([...this.right,...this.up,...this.eye]));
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
      const spriteFormat=[['aWorld',3],['aPixels',2],['aUV',2],['aAlpha',1],['aBodyRadius',1]];
      const quad=(arr,x,y,z,xl,yt,xr,yb,u0,v0,u1,v1,alpha,body=0)=>{
        arr.push(x,y,z,xl,yt,u0,v0,alpha,body, x,y,z,xl,yb,u0,v1,alpha,body, x,y,z,xr,yb,u1,v1,alpha,body,
                 x,y,z,xl,yt,u0,v0,alpha,body, x,y,z,xr,yb,u1,v1,alpha,body, x,y,z,xr,yt,u1,v0,alpha,body);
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
        const radius=BODY_RADIUS[n.material]||.85;
        quad(vertices,n.x,n.y,n.z,-s,-s,s,s,t.u0,t.v0,t.u1,t.v1,n.opacity,n.kind==='hub'?-radius:radius);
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
        const d=Math.hypot(dx,dy),radius=n.r*(n.material==='student'||n.kind==='application'?1.44:n.kind==='discipline'?1.18:1.03);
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
