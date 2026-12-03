/* HKUST research atlas. World positions are computed once per topology change.
   Camera movement only reprojects the same solids and their labels. */
(() => {
  'use strict';
  const data = window.LAYER_ATLAS, viewport = document.querySelector('#viewport');
  if (!data || !viewport || !window.LayerEngine) {
    window.atlasStartupIssue = '图谱数据或三维引擎加载失败。请刷新页面，或使用完整的本地源码包重新打开。';
    if (viewport) viewport.textContent = window.atlasStartupIssue;
    return;
  }
  const canvas = document.querySelector('#stage'), labels = document.querySelector('#labels');
  const engine = new window.LayerEngine(canvas);
  const nodes = new Map(data.nodes.map(n => [n.id, n]));
  const byKind = k => data.nodes.filter(n => n.kind === k);
  const domains = byKind('domain'), directions = byKind('direction'), people = byKind('person'), projects = byKind('project');
  const links = data.relations, related = (id, ...types) => links.filter(e => (e.from === id || e.to === id) && (!types.length || types.includes(e.type)));
  const children = (id, ...types) => links.filter(e => e.from === id && types.includes(e.type)).map(e => nodes.get(e.to)).filter(Boolean);
  const parents = (id, ...types) => links.filter(e => e.to === id && types.includes(e.type)).map(e => nodes.get(e.from)).filter(Boolean);
  const domainOf = dir => parents(dir, 'contains')[0];
  const directionOf = id => parents(id, 'primary','indexed-person')[0] || parents(id,'secondary')[0];
  const nodeDomains = new Map(domains.map((n,i) => [n.id,i]));
  const palette = ['#a99bdb','#7dace5','#83a4d4','#75c2c1','#b39fd1','#80b8ce','#ac9ac9','#91a9d9'];
  const baseCam = () => ({yaw:-.075,pitch:.52,zoom:1,panX:0,panY:0});
  const blank = () => ({domainId:null,directionId:null,selectedId:null,all:false,cross:false});
  let state = blank(), camera = baseCam(), detailWidth = 0;
  let firstPaint=true;
  let frameId = 0, activeTransition = null, movingCamera = null, layout = null, liveSolids = [], livePlates=[];
  let box, tagList=[], leaderGroup, previous = [];
  const svgNS='http://www.w3.org/2000/svg';
  const overlay=document.createElementNS(svgNS,'svg'); overlay.id='leaders'; overlay.setAttribute('aria-hidden','true');
  labels.before(overlay);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v)), ease=t=>1-Math.pow(1-t,3);
  const mix=(a,b,t)=>a+(b-a)*t, lerpPos=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t)});
  const title=n=>n?.shortTitle||n?.title||'';
  const snap=()=>({state:{...state},camera:{...camera}});
  const apiState=()=>({...state,canBack:previous.length>0,renderer:engine.mode});
  function event(name,detail){window.dispatchEvent(new CustomEvent(name,{detail}));}
  function manual(){event('atlasmanual',{});}
  function currentBox(){
    const w=viewport.clientWidth,h=viewport.clientHeight;
    let reserved=w>700?Math.min(detailWidth,w*.42):0;
    // On a phone the docked sheet occupies the bottom portion of the scene.
    const sheet=document.querySelector('[data-atlas-detail], #detail, #detail-panel, #detailPanel');
    let bottom=bottomInset||0;
    if(!bottom&&w<=700&&detailWidth&&sheet&&sheet.getBoundingClientRect().height>0){
      bottom=clamp(viewport.getBoundingClientRect().bottom-sheet.getBoundingClientRect().top,0,h*.52);
    }
    return {left:0,top:0,width:Math.max(240,w-reserved),height:Math.max(180,h-bottom)};
  }
  function appearance(kind,id){
    let n=nodes.get(id), dir=directionOf(id), dom=n?.domainId||domainOf(id)?.id||domainOf(dir?.id)?.id;
    return kind==='project'?'#a997df':kind==='person'?'#71c1bd':palette[nodeDomains.get(dom||id)??0];
  }
  function rep(n,kind){
    const ids=kind==='person'?n.representativePersonIds:n.representativeProjectIds;
    return (ids||[]).map(id=>nodes.get(id)).filter(Boolean);
  }
  function compact(s,max){s=String(s||'');return [...s].length>max?[...s].slice(0,max-1).join('')+'…':s}
  function describe(n,style) {
    const directionList=children(n.id,'contains'), work=rep(n,'project'), pers=rep(n,'person');
    const names=pers.map(title).join('、');
    if(style==='domain'){
      const count=new Set(directionList.flatMap(d=>children(d.id,'primary').map(p=>p.id))).size;
      return [names||'相关人员待补充',work.map(title).slice(0,1).join('')||'成果待补充',directionList.length+' 方向 · '+count+' 成果'];
    }
    if(style==='direction')return [n.subtitle||n.description||'研究方向',names||'相关人员待补充',work.map(title).slice(0,1).join('')||'成果待补充',children(n.id,'indexed-person').length+' 人员 · '+children(n.id,...(state.cross?['primary','secondary']:['primary'])).length+' 成果'];
    if(style==='person'){
      const recorded=children(n.id,'person-project'), representative=rep(n,'project')[0];return [n.role||n.identity||n.category||'研究人员（身份待核）',representative?title(representative)+' · '+recorded.length+' 项关联':'成果关联待补充'];
    }
    if(style==='project') {
      const p=parents(n.id,'person-project');
      return [compact(n.subtitle||n.category,30),[n.category,p.map(title).slice(0,2).join('、')||n.team||'人员待核验'].filter(Boolean).join(' · ')];
    }
    return [];
  }
  const makeLayout=window.createAtlasLayout({engine,nodes,domains,children,parents,related,links,rep,appearance,clamp,mix});
  function arrange(){box=currentBox();engine.setView(baseCam(),box);layout=makeLayout(state,box);}
  function writeTags(){
    labels.replaceChildren(); overlay.replaceChildren(); leaderGroup=document.createElementNS(svgNS,'g');overlay.append(leaderGroup);
    tagList=[];
    for(const t of layout.tags){
      const el=document.createElement('button');el.type='button';el.className='node-tag tag-'+t.style+(state.selectedId===t.id?' is-selected':'');
      el.dataset.id=t.id;el.dataset.kind=t.n.kind;el.style.setProperty('--accent',appearance(t.n.kind,t.id));
      el.style.maxWidth=Math.max(62,t.style==='lod'?Math.max(105,t.maxW||0):t.maxW||160)+'px';el.setAttribute('aria-label',t.n.title);
      const head=document.createElement('span');head.className='tag-title'; head.textContent=t.style==='domain'&&box.width>=1000?t.n.title:title(t.n);
      el.append(head);
      const lines=describe(t.n,t.style);
      if(t.style==='cluster'&&t.note)lines.push(t.note);
      for(let i=0;i<lines.length;i++){
        const s=document.createElement('span');s.className='tag-line tag-line-'+i+(i===lines.length-1&&['domain','direction'].includes(t.style)?' tag-count':'');
        s.textContent=lines[i];el.append(s);
      }
      if(t.note==='compact')el.classList.add('tight');
      el.title=[t.n.title,...lines].join('\n');
      el.addEventListener('click',e=>{e.stopPropagation();manual();go(t.id)});
      // Dragging a label rotates just like dragging its underlying solid.
      el.addEventListener('pointerdown',e=>{if(e.button===0){labelDrag={id:e.pointerId,x:e.clientX,y:e.clientY,target:el}}});
      el.addEventListener('click',e=>{if(performance.now()<suppressClickUntil){e.stopImmediatePropagation();e.preventDefault()}},true);
      labels.append(el);tagList.push({...t,element:el});
    }
    for(const n of layout.notes){const el=document.createElement('span');el.className='layer-note';el.textContent=n.text;labels.append(el);tagList.push({...n,style:'note',element:el,priority:14})}
    for(const t of tagList){
      t.w=t.element.offsetWidth;t.h=t.element.offsetHeight;
      if(t.style!=='note'){const line=document.createElementNS(svgNS,'line');line.setAttribute('class','label-leader');leaderGroup.append(line);t.line=line}
    }
    tagList.sort((a,b)=>b.priority-a.priority);
  }
  function labelFrame(current){
    const world=new Map(current.map(n=>[n.id,n])),used=[];
    const left=box.left+5,top=box.top+3,right=box.left+box.width-5,bottom=box.top+box.height-4;
    const overlaps=(a,b)=>a.x<b.x+b.w+2&&a.x+a.w+2>b.x&&a.y<b.y+b.h+2&&a.y+a.h+2>b.y;
    for(const t of tagList){
      const n=world.get(t.id),pos=t.anchor||n;if(!pos)continue;
      const p=t.anchor?engine.project(pos.x,pos.y,pos.z):engine.project(n.x,n.y+n.size*.75,n.z);
      let x=p.x,y=p.y;
      if(t.style==='note'){y-=t.h/2}
      else if(t.align==='below'){x-=t.w/2;y+=9}
      else{
        const offset=t.style==='domain'||t.style==='path'?Math.min(23,box.width*.019):t.style==='direction'?15:9;
        x+=offset;y-=t.style==='domain'?t.h*.47:t.style==='direction'?t.h*.40:t.h*.45;
      }
      const hidden=(t.style==='lod'&&camera.zoom<1.18)||p.x<left-18||p.x>right+15||p.y<top-17||p.y>bottom+17;
      x=clamp(x,left,Math.max(left,right-t.w));y=clamp(y,top,Math.max(top,bottom-t.h));
      let chosen=null;
      const offsets=t.style==='cluster'||t.style==='lod'||t.style==='note'?[[0,0],[0,10],[0,-12]]:
        [[0,0],[0,-10],[0,10],[-5,-20],[-5,20],[0,-31],[0,32],[-t.w-24,0],[0,-45],[0,45],[0,-60],[0,60]];
      if(!hidden)for(const [dx,dy] of offsets){
        const b={x:clamp(x+dx,left,Math.max(left,right-t.w)),y:clamp(y+dy,top,Math.max(top,bottom-t.h)),w:t.w,h:t.h};
        if(!used.some(k=>overlaps(k,b))){chosen=b;break}
      }
      if(!chosen&&!hidden&&t.priority>=70)chosen={x,y,w:t.w,h:t.h};
      t.element.style.visibility=chosen?'visible':'hidden';
      if(chosen){
        t.element.style.transform='translate('+chosen.x.toFixed(1)+'px,'+chosen.y.toFixed(1)+'px)';
        used.push(chosen);
      }
      if(t.line){
        if(chosen&&t.style!=='cluster'&&(Math.abs(chosen.y-y)>9||Math.abs(chosen.x-x)>9)){
          const tip=clamp(p.y,chosen.y+3,chosen.y+chosen.h-3);const tipX=clamp(p.x,chosen.x,chosen.x+chosen.w);
          t.line.setAttribute('x1',p.x);t.line.setAttribute('y1',p.y);t.line.setAttribute('x2',tipX);t.line.setAttribute('y2',tip);t.line.style.display='';
        }else t.line.style.display='none';
      }
    }
  }
  function requestFrame(){if(!frameId)frameId=requestAnimationFrame(draw);}
  function draw(now){
    frameId=0; if(!layout)return;
    if(movingCamera){const {from,to,time,duration}=movingCamera,t=clamp((now-time)/duration,0,1);
      for(const k of Object.keys(to))camera[k]=mix(from[k],to[k],ease(t));if(t>=1)movingCamera=null;
    }
    let solids=layout.solids,plates=layout.plates;
    if(activeTransition){
      const tr=activeTransition,t=clamp((now-tr.time)/tr.duration,0,1);
      if(t<1){
        const pos=(item,old,i,isPlate)=>{
          const previousValue=old.get(item.id);const origin=previousValue||{...item,y:item.y+(isPlate?2.2:2.4),z:item.z-2.4};
          const g=ease(clamp((t-Math.min(i*.011,.15))/(1-Math.min(i*.011,.15)),0,1));
          const xyz=lerpPos(origin,item,g);
          if(isPlate)return {...item,...xyz,w:mix(origin.w,item.w,g),d:mix(origin.d,item.d,g)};
          return {...item,...xyz,size:mix(previousValue?.size??item.size*.12,item.size,g)};
        };
        solids=solids.map((n,i)=>pos(n,tr.solids,i,false));plates=plates.map((n,i)=>pos(n,tr.plates,i,true));
        if(t<.42){
          const close=ease(t/.42);
          for(const old of tr.solids.values())if(!layout.position.has(old.id)){
            solids.push({...old,y:old.y-close*1.3,z:old.z-close*.8,size:Math.max(.025,old.size*(1-close)),muted:true,active:false});
          }
        }
      }else activeTransition=null;
    }
    liveSolids=solids;livePlates=plates;
    engine.render({plates,nodes:solids,edges:layout.edges,camera,viewport:box});
    labelFrame(solids);canvas.dataset.renderer=engine.mode;
    if(firstPaint){firstPaint=false;performance.mark?.('atlas:first-scene');}
    if(activeTransition||movingCamera)requestFrame();
  }
  function rebuild(animate=true){
    const lastN=new Map(liveSolids.map(n=>[n.id,n])),lastP=new Map(livePlates.map(n=>[n.id,n]));
    arrange();writeTags();
    activeTransition=animate&&!reduced.matches?{solids:lastN,plates:lastP,time:performance.now(),duration:570}:null;
    requestFrame();
  }
  function camTo(target,animate=true){
    if(animate&&!reduced.matches)movingCamera={from:{...camera},to:{...target},time:performance.now(),duration:500};
    else {camera={...target};movingCamera=null}requestFrame();
  }
  function signal(){event('atlaschange',apiState());}
  const branchCam=s=>({...baseCam(),pitch:s.directionId ? .50 : s.domainId ? .51 : .52, yaw:s.directionId?-.045:s.domainId?-.055:-.075,zoom:s.directionId?1.012:1});
  function apply(next,{remember=true,cam=null,animate=true}={}){
    if(remember)previous.push(snap());if(previous.length>80)previous.shift();
    state={...next}; if(!state.selectedId){detailWidth=0;bottomInset=0;}
    signal();rebuild(animate);camTo(cam||branchCam(state),animate);
  }
  function go(id){
    const n=nodes.get(id);if(!n)return false;
    const next={...state,all:false};
    if(n.kind==='domain')Object.assign(next,{domainId:id,directionId:null,selectedId:null});
    else if(n.kind==='direction')Object.assign(next,{domainId:domainOf(id)?.id,directionId:id,selectedId:null});
    else{
      const sameDir=state.directionId&&links.some(e=>e.from===state.directionId&&e.to===id);
      const dir=sameDir?nodes.get(state.directionId):directionOf(id);
      if(!dir)return false;
      Object.assign(next,{domainId:domainOf(dir.id)?.id,directionId:dir.id,selectedId:id});
    }
    if(JSON.stringify(next)===JSON.stringify(state)){camTo(branchCam(state));return true}
    // A search jump acquires its true ancestors so Back always has a meaningful target.
    if(!state.domainId&&next.directionId){
      previous.push(snap());previous.push({state:{...blank(),domainId:next.domainId,cross:state.cross},camera:branchCam({domainId:next.domainId})});
      if(next.selectedId)previous.push({state:{...next,selectedId:null},camera:branchCam(next)});
      apply(next,{remember:false});
    }else if(next.selectedId&&next.directionId!==state.directionId){
      previous.push(snap());previous.push({state:{...next,selectedId:null},camera:branchCam(next)});apply(next,{remember:false});
    }else apply(next);
    return true;
  }
  function back(){if(!previous.length){home();return}const last=previous.pop();apply(last.state,{remember:false,cam:last.camera});}
  function home(){previous=[];apply({...blank(),cross:state.cross},{remember:false});}
  function closeDetail(){
    if(!state.selectedId)return;
    const idx=previous.findLastIndex?previous.findLastIndex(item=>item.state.directionId===state.directionId&&!item.state.selectedId):previous.map(item=>item.state.directionId===state.directionId&&!item.state.selectedId).lastIndexOf(true);
    if(idx>=0){const prior=previous[idx];previous.length=idx;apply(prior.state,{remember:false,cam:prior.camera});}
    else apply({...state,selectedId:null},{remember:false});
  }
  let bottomInset=0, changeSizePending=false;
  function setDetailWidth(right=0,bottom=0){
    if(right===detailWidth&&bottom===bottomInset)return;
    detailWidth=right;bottomInset=bottom;
    if(changeSizePending)return;changeSizePending=true;
    queueMicrotask(()=>{changeSizePending=false;if(layout)rebuild(false)});
  }
  function setAll(flag){if(flag)apply({...blank(),all:true,cross:state.cross});else if(state.all)back();}
  function setCross(flag){state.cross=Boolean(flag);rebuild(false);signal();}
  function resetCamera(){camTo(branchCam(state));}
  async function exportPNG(){
    const path=[state.domainId,state.directionId,state.selectedId].map(id=>nodes.get(id)?.title).filter(Boolean).join('  ›  ');
    if(frameId)cancelAnimationFrame(frameId);frameId=0;draw(performance.now());
    return window.saveAtlasView({canvas,viewport,labels,title:'香港科技大学 CSE 研究脉络拓扑图',path:path||'全景总览',
      counts:domains.length+' 个领域 · '+directions.length+' 个方向 · '+people.length+' 个人员条目 · '+projects.length+' 组课题与成果',
      detail:state.selectedId?nodes.get(state.selectedId):null,renderCanvas:engine.capture?(w,h)=>engine.capture(w,h):undefined});
  }
  let gesture=null,labelDrag=null,suppressClickUntil=0;
  const held=new Map();
  const gap=()=>{const p=[...held.values()];return p.length>=2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0};
  function down(e){
    if(e.button===2)e.preventDefault();
    manual();movingCamera=null;const x=e.clientX,y=e.clientY;
    held.set(e.pointerId,{x,y});
    if(held.size>1){gesture={pinch:true,dist:gap(),zoom:camera.zoom};return;}
    gesture={x,y,cam:{...camera},pan:e.shiftKey||e.button===2||e.button===1||e.altKey,moved:false,id:e.pointerId};
    try{canvas.setPointerCapture(e.pointerId)}catch(_){}
  }
  function move(e){
    if(labelDrag?.id===e.pointerId&&!gesture&&Math.hypot(e.clientX-labelDrag.x,e.clientY-labelDrag.y)>5){
      manual();movingCamera=null;gesture={x:labelDrag.x,y:labelDrag.y,cam:{...camera},moved:true,pan:e.shiftKey,id:e.pointerId};
      held.set(e.pointerId,{x:e.clientX,y:e.clientY});
    }
    if(!gesture||!held.has(e.pointerId))return;
    held.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(gesture.pinch){if(held.size>=2)camera.zoom=clamp(gesture.zoom*gap()/Math.max(1,gesture.dist),.70,2.20);requestFrame();return}
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>5)gesture.moved=true;if(!gesture.moved)return;
    if(gesture.pan){camera.panX=clamp(gesture.cam.panX+dx,-box.width*.34,box.width*.34);camera.panY=clamp(gesture.cam.panY+dy,-box.height*.32,box.height*.32)}
    else{camera.yaw=clamp(gesture.cam.yaw+dx*.0033,-.78,.72);camera.pitch=clamp(gesture.cam.pitch+dy*.0024,.31,.83)}
    requestFrame();
  }
  function up(e){
    labelDrag=null;if(!held.has(e.pointerId))return;held.delete(e.pointerId);
    const g=gesture;if(!g)return;
    if(g.moved||g.pinch){suppressClickUntil=performance.now()+210;gesture=null;held.clear();return}
    gesture=null;if(e.type==='pointercancel'||e.button!==0)return;
    const bounds=canvas.getBoundingClientRect(), id=engine.pick(e.clientX-bounds.left,e.clientY-bounds.top);
    if(id&&layout.position.has(id))go(id);else if(!id&&state.selectedId)closeDetail();
  }
  canvas.addEventListener('pointerdown',down);window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  viewport.addEventListener('wheel',e=>{e.preventDefault();manual();movingCamera=null;camera.zoom=clamp(camera.zoom*Math.exp(-e.deltaY*.0012),.70,2.20);requestFrame()},{passive:false});
  const api={go,back,home,closeDetail,resetCamera,setAll,setCross,setDetailWidth,exportPNG,getState:apiState,
    getCamera:()=>({...camera}), getRenderer:()=>engine.mode};
  window.AtlasScene=api;
  const resized=new ResizeObserver(()=>{if(layout)rebuild(false)});resized.observe(viewport);
  if(document.fonts?.ready)document.fonts.ready.then(()=>{if(layout)rebuild(false)});
  canvas.addEventListener('webglcontextrestored',()=>rebuild(false));
  rebuild(false);signal();
})();
