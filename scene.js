/* HKUST research atlas. World positions are computed once per topology change.
   Camera movement reprojects one research wheel and its screen-facing labels. */
(() => {
  'use strict';
  const data = window.LAYER_ATLAS, viewport = document.querySelector('#viewport');
  if (!data || !window.AtlasIndex || !Array.isArray(window.ATLAS_APPLICATIONS) || !viewport || !window.LayerEngine || !window.createAtlasLayout) {
    window.atlasStartupIssue = '图谱数据或三维引擎加载失败。请刷新页面，或使用完整的本地源码包重新打开。';
    if (viewport) viewport.textContent = window.atlasStartupIssue;
    return;
  }
  const canvas = document.querySelector('#stage'), labels = document.querySelector('#labels');
  const engine = new window.LayerEngine(canvas);
  const applications = window.ATLAS_APPLICATIONS;
  const catalog=window.AtlasIndex, nodes=catalog.records;
  const byKind = k => data.nodes.filter(n => n.kind === k);
  const domains = byKind('domain'), directions = byKind('direction'), people = byKind('person'), projects = byKind('project');
  const applicationLinks=applications.flatMap(app=>app.evidence.map(e=>({
    id:'application-of:'+e.projectId+':'+app.id,from:e.projectId,to:app.id,type:'application-of',
    label:'材料涉及的应用场景',evidence:e.text,sources:e.sourceIndices.map(i=>app.sources[i]),status:'stated_in_source'
  })));
  const links = [...data.relations,...applicationLinks];
  const related = (id, ...types) => links.filter(e => (e.from === id || e.to === id) && (!types.length || types.includes(e.type)));
  const children = (id, ...types) => links.filter(e => e.from === id && types.includes(e.type)).map(e => nodes.get(e.to)).filter(Boolean);
  const parents = (id, ...types) => links.filter(e => e.to === id && types.includes(e.type)).map(e => nodes.get(e.from)).filter(Boolean);
  const domainOf = dir => parents(dir, 'contains')[0];
  const directionOf = id => parents(id, 'primary','indexed-person')[0] || parents(id,'secondary')[0] || nodes.get(nodes.get(id)?.directionIds?.[0]);
  const directionColors=new Map(directions.map(n=>[n.id,catalog.byDirection.get(n.id).group.color]));
  const baseCam = () => ({yaw:0,pitch:1.10,zoom:1,panX:0,panY:0});
  const blank = () => ({browseMode:'discipline',disciplineId:null,sectionId:null,domainId:null,directionId:null,selectedId:null,all:false,cross:false,top:false});
  let visibleResultIds=null,arrangedResultIds=null,filterFrame=0;
  let state = blank(), camera = baseCam(), detailWidth = 0;
  let firstPaint=true, spinning=false, lastTick=0, beforeTop=null;
  let frameId = 0, activeTransition = null, movingCamera = null, layout = null, liveSolids = [];
  let box, keyRect=null, tagList=[], leaderGroup, previous = [], hoverId=null;
  const svgNS='http://www.w3.org/2000/svg';
  const overlay=document.createElementNS(svgNS,'svg'); overlay.id='leaders'; overlay.setAttribute('aria-hidden','true');
  labels.before(overlay);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v)), ease=t=>1-Math.pow(1-t,3);
  const mix=(a,b,t)=>a+(b-a)*t, lerpPos=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t)});
  const title=n=>n?.shortTitle||n?.title||'';
  const snap=()=>({state:{...state},camera:{...camera},browse:window.AtlasBrowse?.snapshot?.()});
  const apiState=()=>({...state,spin:spinning,canBack:previous.length>0,renderer:engine.mode});
  function event(name,detail){window.dispatchEvent(new CustomEvent(name,{detail}));}
  function manual(){if(spinning)setSpin(false);event('atlasmanual',{});}
  function currentBox(){
    const w=viewport.clientWidth,h=viewport.clientHeight;
    return {left:0,top:0,width:Math.max(170,w-detailWidth),height:Math.max(130,h-bottomInset)};
  }
  function appearance(kind,id){
    if(kind==='discipline'||kind==='section')return nodes.get(id)?.color||'#c3b98c';
    if(kind==='person')return '#82b8e9';
    if(kind==='application')return '#a3d8cb';
    if(kind==='project')return nodes.get(id)?.category==='学生团队项目'?'#f2c77c':'#65d2cb';
    const lookup=kind==='domain'?children(id,'contains')[0]?.id:id;
    return directionColors.get(lookup)||'#92b9d0';
  }
  function rep(n,kind){
    const ids=kind==='person'?n.representativePersonIds:n.representativeProjectIds;
    return (ids||[]).map(id=>nodes.get(id)).filter(Boolean);
  }
  function compact(s,max){s=String(s||'');return [...s].length>max?[...s].slice(0,max-1).join('')+'…':s}
  function describe(n,style) {
    const work=rep(n,'project'), pers=rep(n,'person');
    const example=work.length ? title(work[0]) : '成果待补充';
    const name=pers.length ? title(pers[0]) : '人员待补充';
    if(style==='domain')return [name+' · '+example];
    if(style==='direction'&&state.domainId&&!state.directionId)return [name+' · '+example];
    if(style==='person'){
      return [n.role||n.identity||n.category||'研究人员'];
    }
    if(style==='project') {
      return [compact(n.subtitle||n.category,24)];
    }
    return [];
  }
  const makeLayout=window.createAtlasLayout({engine,nodes,domains,directions,applications,children,parents,related,links,rep,appearance,clamp,mix});
  function arrange(){box=currentBox();engine.setView(baseCam(),box);layout=makeLayout({...state,visibleResultIds},box);arrangedResultIds=visibleResultIds;}
  function allowLabelDrag(el){
    el.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      labelDrag={id:e.pointerId,x:e.clientX,y:e.clientY,target:el};
      try{el.setPointerCapture(e.pointerId);}catch(_){}
    });
    el.addEventListener('click',e=>{
      if(performance.now()<suppressClickUntil){e.stopImmediatePropagation();e.preventDefault();}
    },true);
  }
  function writeTags(){
    labels.replaceChildren(); overlay.replaceChildren(); leaderGroup=document.createElementNS(svgNS,'g');overlay.append(leaderGroup);
    tagList=[];
    if(layout.orbitalGuide){
      const el=document.createElement('button');
      el.type='button';el.className='orbit-title';el.setAttribute('aria-label','HKUST-CSE · 返回星盘全景');
      const titleEl=document.createElement('span');titleEl.className='hub-name';titleEl.textContent='HKUST-CSE';
      const caption=document.createElement('span');
      caption.className='hub-subtitle';caption.textContent='种子基金 · 研究线索';
      el.append(titleEl,caption);labels.append(el);
      el.classList.toggle('compact',box.width<560||box.height<365);
      allowLabelDrag(el);el.onclick=()=>{manual();home()};
      tagList.push({id:'__hub__',style:'hub',align:'above',anchor:layout.orbitalGuide.center,element:el,priority:200});
    }
    for(const t of layout.tags){
      const el=document.createElement('button');el.type='button';el.className='node-tag tag-'+t.style+(state.selectedId===t.id?' is-selected':'');
      el.dataset.id=t.id;el.dataset.kind=t.n.kind;el.style.setProperty('--accent',appearance(t.n.kind,t.id));
      if(t.preview||[state.directionId,state.sectionId,state.disciplineId].includes(t.id))el.classList.add('is-featured');
      if(t.id===(state.selectedId||state.directionId||state.sectionId||state.disciplineId))el.classList.add('current-step');
      if(t.n.kind==='project'&&t.n.category==='学生团队项目')el.classList.add('student-output');
      el.style.maxWidth=Math.max(62,t.style==='lod'?Math.max(105,t.maxW||0):t.maxW||160)+'px';el.setAttribute('aria-label',t.n.title);
      const head=document.createElement('span');head.className='tag-title';head.textContent=box.width>=700&&t.n.wideLabel?t.n.wideLabel:title(t.n);
      el.append(head);
      const lines=(state.directionId||state.domainId||state.sectionId||state.disciplineId)?describe(t.n,t.style):[];
      if(t.style==='cluster'&&t.note&&t.note!=='compact')lines.push(t.note);
      for(let i=0;i<lines.length;i++){
        const s=document.createElement('span');s.className='tag-line tag-line-'+i;
        s.textContent=lines[i];el.append(s);
      }
      if(t.align==='left')el.classList.add('tag-left');
      if(t.note==='compact')el.classList.add('tight');
      el.title=[t.n.title,...lines].join('\n');
      el.addEventListener('click',e=>{e.stopPropagation();manual();go(t.id)});
      allowLabelDrag(el);
      labels.append(el);tagList.push({...t,element:el});
    }
    for(const n of layout.notes){const el=document.createElement('span');el.className='layer-note';el.textContent=n.text;labels.append(el);tagList.push({...n,style:'note',element:el,priority:14})}
    for(const t of tagList){
      t.w=t.element.offsetWidth;t.h=t.element.offsetHeight;
      if(t.style==='hub'){
        t.headingHeight=t.element.querySelector('.hub-name').offsetHeight;
        t.captionHeight=t.element.querySelector('.hub-subtitle').offsetHeight;
      }
      if(t.style!=='note'&&t.style!=='hub'){const line=document.createElementNS(svgNS,'line');line.setAttribute('class','label-leader');leaderGroup.append(line);t.line=line}
    }
    tagList.sort((a,b)=>b.priority-a.priority);
    const key=document.querySelector('#map-key'), keyBox=key?.getBoundingClientRect(), origin=viewport.getBoundingClientRect();
    keyRect=keyBox?.width?{x:keyBox.left-origin.left-3,y:keyBox.top-origin.top-3,w:keyBox.width+6,h:keyBox.height+6}:null;
  }
  function labelFrame(current){
    const world=new Map(current.map(n=>[n.id,n])),used=keyRect?[keyRect]:[];
    const left=box.left+5,top=box.top+3,right=box.left+box.width-5,bottom=box.top+box.height-4;
    const overlaps=(a,b)=>a.x<b.x+b.w+2&&a.x+a.w+2>b.x&&a.y<b.y+b.h+2&&a.y+a.h+2>b.y;
    const hoverTag=hoverId&&tagList.find(t=>t.id===hoverId);
    // Hover can reveal a hidden star's name in unused space. It must never replace
    // the existing label under the pointer just before a click.
    const passes=tagList.length+(hoverTag?1:0);
    for(let i=0;i<passes;i++){
      const reveal=i===tagList.length,t=reveal?hoverTag:tagList[i];
      if(reveal&&t.element.style.visibility==='visible')continue;
      const n=world.get(t.id),pos=t.anchor||n;if(!pos)continue;
      const p=engine.project(pos.x,pos.y,pos.z);
      let x=p.x,y=p.y;
      if(t.style==='hub'){
        // Anchor the two pieces of type to the projected photosphere, including at high zoom.
        const gap=Math.round((engine.hub?.r||14)*2.82+8);
        if(gap!==t.gap){t.element.style.setProperty('--core-gap',gap+'px');t.gap=gap;}
        t.h=t.headingHeight+t.captionHeight+gap;
        x-=t.w/2;y-=t.headingHeight+gap/2;
      }
      else if(t.style==='note'){y-=t.h/2}
      else if(t.align==='above'){x-=t.w/2;y-=t.h+8}
      else if(t.align==='below'){x-=t.w/2;y+=9}
      else{
        const radius=(n?.size||0)*box.width/100*camera.zoom;
        const offset=5+clamp(radius,3,18);
        x+=t.align==='left'?-offset-t.w:offset;y-=t.style==='domain'?t.h*.47:t.style==='direction'?t.h*.40:t.h*.45;
      }
      const hidden=(t.style==='lod'&&!reveal&&!state.all&&camera.zoom<1.18)||p.x<left-18||p.x>right+15||p.y<top-17||p.y>bottom+17;
      x=clamp(x,left,Math.max(left,right-t.w));y=clamp(y,top,Math.max(top,bottom-t.h));
      let chosen=null;
      const offsets=t.style==='cluster'||t.style==='lod'||t.style==='note'?[[0,0],[0,10],[0,-12]]:
        [[0,0],[0,-10],[0,10],[-5,-20],[-5,20],[0,-31],[0,32],[-t.w-24,0],[0,-45],[0,45],[0,-60],[0,60]];
      if(!hidden)for(const [dx,dy] of offsets){
        const b={x:clamp(x+dx,left,Math.max(left,right-t.w)),y:clamp(y+dy,top,Math.max(top,bottom-t.h)),w:t.w,h:t.h};
        if(!used.some(k=>overlaps(k,b))){chosen=b;break}
      }
      if(!chosen&&!hidden&&(t.priority>=60||reveal)){
        // Two nearby projects at the edge of an orbit can need labels on opposite sides.
        for(const shift of [0,-.7,.7,-1.08,1.08]){
          for(let dy=0;dy<=Math.min(120,box.height*.24)&&!chosen;dy+=Math.max(8,t.h*.48)){
            for(const side of [-1,1]){
              const b={x:clamp(x+shift*(t.w+8),left,Math.max(left,right-t.w)),y:clamp(y+side*dy,top,Math.max(top,bottom-t.h)),w:t.w,h:t.h};
              if(!used.some(k=>overlaps(k,b))){chosen=b;break}
            }
          }
          if(chosen)break;
        }
      }
      t.element.style.visibility=chosen?'visible':'hidden';
      if(chosen){
        // Glyph strokes stay aligned to physical pixels on high-density screens.
        const density=Math.max(1,window.devicePixelRatio||1);
        const px=Math.round(chosen.x*density)/density,py=Math.round(chosen.y*density)/density;
        t.element.style.transform='translate('+px+'px,'+py+'px)';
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
    if(spinning&&!movingCamera&&!document.hidden){
      const dt=lastTick?Math.min(64,Math.max(0,now-lastTick)):0;
      camera.yaw+=dt*.000058;
    }
    lastTick=now;
    if(movingCamera){const {from,to,time,duration}=movingCamera,t=clamp((now-time)/duration,0,1);
      for(const k of Object.keys(to))camera[k]=mix(from[k],to[k],ease(t));if(t>=1)movingCamera=null;
    }
    let solids=layout.solids;
    if(activeTransition){
      const tr=activeTransition,t=clamp((now-tr.time)/tr.duration,0,1);
      if(t<1){
        const pos=(item,old,i)=>{
          const previousValue=old.get(item.id);
          const origin=previousValue||old.get(item.parentId)||layout.position.get(item.parentId)||layout.orbitalGuide.center;
          const g=ease(clamp((t-Math.min(i*.011,.15))/(1-Math.min(i*.011,.15)),0,1));
          const size=mix(previousValue?.size??item.size*.12,item.size,g);
          if(!previousValue||!Number.isFinite(origin.orbitAngle)||origin.orbitRadius!==item.orbitRadius){
            return {...item,...lerpPos(origin,item,g),size};
          }
          // Stay on the rail as the active records move to a readable arc.
          const delta=item.orbitAngle-origin.orbitAngle;
          const orbitAngle=origin.orbitAngle+Math.atan2(Math.sin(delta),Math.cos(delta))*g;
          const point=layout.pointOnOrbit(orbitAngle,item.orbitRadius);
          const start=layout.pointOnOrbit(origin.orbitAngle,item.orbitRadius);
          // The inspector may have changed the available canvas since the last frame.
          const x=point.x+(origin.x-start.x)*(1-g),y=point.y+(origin.y-start.y)*(1-g),z=point.z+(origin.z-start.z)*(1-g);
          return {...item,x,y,z,orbitAngle,size};
        };
        solids=solids.map((n,i)=>pos(n,tr.solids,i));
        if(t<.42){
          const close=ease(t/.42);
          for(const old of tr.solids.values())if(!layout.position.has(old.id)){
            const parent=layout.position.get(old.parentId)||tr.solids.get(old.parentId)||layout.orbitalGuide.center;
            solids.push({...old,...lerpPos(old,parent,close),size:Math.max(.025,old.size*(1-close)),muted:true,active:false});
          }
        }
      }else activeTransition=null;
    }
    liveSolids=solids;
    engine.render({nodes:solids,edges:layout.edges,orbitalGuide:layout.orbitalGuide,hoverId,orbits:state.domainId||state.disciplineId?'focus':'overview',camera,viewport:box});
    labelFrame(solids);canvas.dataset.renderer=engine.mode;
    if(firstPaint){firstPaint=false;performance.mark?.('atlas:first-scene');}
    if(activeTransition||movingCamera||(spinning&&!document.hidden))requestFrame();
  }
  function rebuild(animate=true){
    const lastN=new Map(liveSolids.map(n=>[n.id,n]));
    arrange();writeTags();
    activeTransition=animate&&!reduced.matches?{solids:lastN,time:performance.now(),duration:570}:null;
    requestFrame();
  }
  function camTo(target,animate=true){
    // Interpolate over the short arc even after multiple manual revolutions.
    const arc=Math.atan2(Math.sin(target.yaw-camera.yaw),Math.cos(target.yaw-camera.yaw));
    if(animate&&!reduced.matches)movingCamera={from:{...camera,yaw:target.yaw-arc},to:{...target},time:performance.now(),duration:500};
    else {camera={...target};movingCamera=null}requestFrame();
  }
  function signal(){event('atlaschange',apiState());}
  function branchCam(route){
    const next=baseCam();
    if(!layout || route.all || (!route.selectedId && route.browseMode!=='discipline'))return next;
    const branchId=route.selectedId||route.directionId||route.sectionId||route.disciplineId;
    if(!branchId || !layout.position.has(branchId))return next;
    // Ease towards the selected arc inside the available canvas while keeping the sun in view.
    engine.setView(next,box);
    const points=layout.solids.filter(n=>n.active||n.id===branchId).map(n=>engine.project(n.x,n.y,n.z));
    const origin=layout.orbitalGuide.center;points.push(engine.project(origin.x,origin.y,origin.z));
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    next.zoom=clamp(Math.min(box.width*.76/Math.max(1,x1-x0),box.height*.74/Math.max(1,y1-y0)),.94,1.06);
    next.panX=clamp((box.left+box.width/2-(x0+x1)/2)*next.zoom,-box.width*.075,box.width*.075);
    next.panY=clamp((box.top+box.height/2-(y0+y1)/2)*next.zoom,-box.height*.075,box.height*.075);
    engine.setView(camera,box);return next;
  }
  function apply(next,{remember=true,cam=null,animate=true,browse=null}={}){
    if(remember)previous.push(snap());if(previous.length>80)previous.shift();
    spinning=false;beforeTop=null;setHoverDirection(null);
    state={...next}; if(!state.selectedId){detailWidth=0;bottomInset=0;}
    signal();
    if(browse)window.AtlasBrowse?.restore?.(browse);
    rebuild(animate);camTo(cam||(state.top?topCamera():branchCam(state)),animate);
  }
  function selectDiscipline(id){return selectGroup(id,'discipline');}
  function selectSection(id){return selectGroup(id,'section');}
  function selectGroup(id,kind){
    const group=nodes.get(id);if(!group||group.kind!==kind)return false;
    const next={...blank(),browseMode:'discipline',cross:state.cross,
      disciplineId:kind==='discipline'?id:group.disciplineId,sectionId:kind==='section'?id:null};
    if(JSON.stringify(next)!==JSON.stringify(state))apply(next);
    return true;
  }
  function setBrowseMode(mode){
    if(!['discipline','people','projects'].includes(mode)||state.browseMode===mode)return;
    manual();apply({...state,browseMode:mode,all:false,selectedId:null,top:false});
  }
  function setVisibleResults(ids){
    const next=ids==null?null:new Set(ids);
    if(next===null&&visibleResultIds===null)return;
    if(next&&visibleResultIds&&next.size===visibleResultIds.size&&[...next].every(id=>visibleResultIds.has(id)))return;
    visibleResultIds=next;
    if(!filterFrame)filterFrame=requestAnimationFrame(()=>{filterFrame=0;if(layout&&arrangedResultIds!==visibleResultIds)rebuild(false);});
  }
  function go(id){
    const n=nodes.get(id);if(!n)return false;
    if(n.kind==='discipline')return selectDiscipline(id);
    if(n.kind==='section')return selectSection(id);
    const next={...state,all:false,top:false,browseMode:n.kind==='person'?'people':n.kind==='project'?'projects':'discipline'};
    if(n.kind==='domain')Object.assign(next,{domainId:id,disciplineId:null,sectionId:null,directionId:null,selectedId:null});
    else if(n.kind==='direction')Object.assign(next,{domainId:domainOf(id)?.id,directionId:id,selectedId:null});
    else{
      const sameDir=state.directionId&&(links.some(e=>e.from===state.directionId&&e.to===id)||n.directionIds?.includes(state.directionId));
      const dir=sameDir?nodes.get(state.directionId):directionOf(id);
      if(!dir)return false;
      Object.assign(next,{domainId:domainOf(dir.id)?.id,directionId:dir.id,selectedId:id});
    }
    if(next.directionId){
      const path=catalog.byDirection.get(next.directionId);
      next.disciplineId=path.group.id;next.sectionId=path.section.id;
    }
    if(JSON.stringify(next)===JSON.stringify(state)){camTo(branchCam(state));return true}
    apply(next);
    return true;
  }
  function back(){if(!previous.length){home();return}const last=previous.pop();apply(last.state,{remember:false,cam:last.camera,browse:last.browse});}
  function home(){previous=[];visibleResultIds=null;window.AtlasBrowse?.reset?.();apply({...blank(),cross:state.cross},{remember:false});}
  function closeDetail(){
    if(!state.selectedId)return;
    const idx=previous.map(item=>!item.state.selectedId).lastIndexOf(true);
    if(idx>=0){const prior=previous[idx];previous.length=idx;apply(prior.state,{remember:false,cam:prior.camera,browse:prior.browse});}
    else apply({...state,selectedId:null},{remember:false});
  }
  let bottomInset=0, changeSizePending=false;
  function setDetailWidth(right=0,bottom=0){
    if(right===detailWidth&&bottom===bottomInset)return;
    detailWidth=right;bottomInset=bottom;
    if(changeSizePending)return;changeSizePending=true;
    queueMicrotask(()=>{
      changeSizePending=false;
      const next=currentBox();
      if(layout&&(next.width!==box.width||next.height!==box.height))rebuild(false);
    });
  }
  function setAll(flag){if(flag)apply({...blank(),all:true,cross:state.cross});else if(state.all)back();}
  function setCross(flag){state.cross=Boolean(flag);rebuild(false);signal();}
  function setHoverDirection(id){
    const next=id==='__hub__'||nodes.has(id)?id:null;
    if(hoverId===next)return;
    hoverId=next;
    canvas.classList.toggle('can-select',Boolean(next));
    for(const t of tagList)t.element.classList.toggle('orbit-hover',t.id===hoverId);
    const directionId=directionColors.has(next)?next:directionOf(next)?.id;
    event('atlashover',{directionId:directionId||null});requestFrame();
  }
  function topCamera(){
    const top={...baseCam(),pitch:Math.PI/2,yaw:0,zoom:1};
    engine.setView(top,box);
    const bounds=layout.solids;
    const projected=bounds.map(n=>engine.project(n.x,n.y,n.z));
    if(!projected.length)return top;
    const xs=projected.map(p=>p.x),ys=projected.map(p=>p.y);
    const x1=Math.min(...xs),x2=Math.max(...xs),y1=Math.min(...ys),y2=Math.max(...ys);
    top.zoom=clamp(Math.min(box.width*.83/Math.max(1,x2-x1),box.height*.79/Math.max(1,y2-y1)),.27,1.35);
    top.panX=(box.left+box.width/2-(x1+x2)/2)*top.zoom;
    top.panY=(box.top+box.height/2-(y1+y2)/2)*top.zoom;
    engine.setView(camera,box);
    return top;
  }
  function setTop(flag){
    flag=Boolean(flag);if(state.top===flag)return;
    spinning=false;if(flag)beforeTop={...camera};
    state.top=flag;camTo(flag?topCamera():beforeTop||branchCam(state));
    if(!flag)beforeTop=null;signal();
  }
  function setSpin(flag){
    spinning=Boolean(flag);lastTick=0;signal();requestFrame();
  }
  function resetCamera(){spinning=false;beforeTop=null;state.top=false;signal();camTo(branchCam(state));}
  document.addEventListener('visibilitychange',()=>{lastTick=0;if(!document.hidden)requestFrame()});
  async function exportPNG(){
    const path=[state.disciplineId||state.domainId,state.sectionId,state.directionId,state.selectedId].map(id=>nodes.get(id)?.title).filter(Boolean).join('  ›  ');
    if(frameId)cancelAnimationFrame(frameId);frameId=0;draw(performance.now());
    return window.saveAtlasView({canvas,viewport,labels,title:'香港科技大学 CSE 研究脉络拓扑图',path:path||'全景总览',
      counts:catalog.groups.length+' 个学科大类 · '+directions.length+' 个原方向 · '+people.length+' 位教师 · '+projects.length+' 组课题与成果',
      detail:state.selectedId?nodes.get(state.selectedId):null,renderCanvas:engine.capture?(w,h)=>engine.capture(w,h):undefined});
  }
  let gesture=null,labelDrag=null,suppressClickUntil=0;
  const held=new Map();
  const gap=()=>{const p=[...held.values()];return p.length>=2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0};
  function midpoint(){const [a,b]=held.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
  function pan(x,y){camera.panX=clamp(x,-box.width*.34,box.width*.34);camera.panY=clamp(y,-box.height*.32,box.height*.32);}
  function down(e){
    if(e.button===2)e.preventDefault();
    manual();movingCamera=null;const x=e.clientX,y=e.clientY;
    held.set(e.pointerId,{x,y});
    try{canvas.setPointerCapture(e.pointerId)}catch(_){}
    if(held.size>1){gesture={pinch:true,dist:gap(),center:midpoint(),cam:{...camera}};return;}
    gesture={x,y,cam:{...camera},pan:e.shiftKey||e.button===2||e.button===1||e.altKey,moved:false,id:e.pointerId};
  }
  function move(e){
    if(labelDrag?.id===e.pointerId&&!gesture&&Math.hypot(e.clientX-labelDrag.x,e.clientY-labelDrag.y)>5){
      manual();movingCamera=null;gesture={x:labelDrag.x,y:labelDrag.y,cam:{...camera},moved:true,pan:e.shiftKey,id:e.pointerId};
      held.set(e.pointerId,{x:e.clientX,y:e.clientY});
    }
    if(!gesture||!held.has(e.pointerId))return;
    held.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(gesture.pinch){
      if(held.size>=2){
        const center=midpoint();
        camera.zoom=clamp(gesture.cam.zoom*gap()/Math.max(1,gesture.dist),.27,3.4);
        pan(gesture.cam.panX+center.x-gesture.center.x,gesture.cam.panY+center.y-gesture.center.y);
      }
      requestFrame();return;
    }
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>5)gesture.moved=true;if(!gesture.moved)return;
    if(gesture.pan)pan(gesture.cam.panX+dx,gesture.cam.panY+dy);
    else{
      camera.yaw=gesture.cam.yaw+dx*.0042;
      camera.pitch=clamp(gesture.cam.pitch+dy*.0028,.13,Math.PI/2);
      if(state.top&&Math.abs(dy)>5){state.top=false;beforeTop=null;signal();}
    }
    requestFrame();
  }
  function up(e){
    labelDrag=null;if(!held.has(e.pointerId))return;held.delete(e.pointerId);
    const g=gesture;if(!g)return;
    if(g.pinch&&held.size===1){const [id,point]=held.entries().next().value;gesture={id,...point,cam:{...camera},pan:false,moved:true};return}
    if(g.moved||g.pinch){suppressClickUntil=performance.now()+210;gesture=null;held.clear();return}
    gesture=null;if(e.type==='pointercancel'||e.button!==0)return;
    const bounds=canvas.getBoundingClientRect(), id=engine.pick(e.clientX-bounds.left,e.clientY-bounds.top);
    if(id==='__hub__')home();else if(id&&nodes.has(id))go(id);else if(!id&&state.selectedId)closeDetail();
  }
  canvas.addEventListener('pointerdown',down);window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  viewport.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||held.size||gesture||labelDrag)return;
    const tag=e.target.closest?.('.node-tag,.orbit-title');
    const rect=canvas.getBoundingClientRect();
    const id=tag?(tag.dataset.id||'__hub__'):engine.pick(e.clientX-rect.left,e.clientY-rect.top);
    setHoverDirection(id);
  });
  viewport.addEventListener('pointerleave',()=>setHoverDirection(null));
  viewport.addEventListener('wheel',e=>{e.preventDefault();manual();movingCamera=null;camera.zoom=clamp(camera.zoom*Math.exp(-e.deltaY*.0012),.27,3.4);requestFrame()},{passive:false});
  const api={go,back,home,closeDetail,resetCamera,setAll,setCross,setTop,setSpin,setDetailWidth,selectDiscipline,selectSection,setBrowseMode,setVisibleResults,exportPNG,getState:apiState,
    getCamera:()=>({...camera}),getRenderer:()=>engine.mode,getDomainColor:id=>appearance('domain',id),
    getDirectionColor:id=>appearance('direction',id),setHoverDirection};
  window.AtlasScene=api;
  const resized=new ResizeObserver(()=>{if(layout){rebuild(false);if(state.top)camTo(topCamera(),false)}});resized.observe(viewport);
  if(document.fonts?.ready)document.fonts.ready.then(()=>{if(layout)rebuild(false)});
  canvas.addEventListener('webglcontextrestored',()=>rebuild(false));
  rebuild(false);signal();
})();
