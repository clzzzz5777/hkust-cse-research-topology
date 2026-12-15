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
  // Count each catalogue record once. Secondary topics and the angular spacing
  // reserved for labels have no bearing on the distribution.
  function distributionFor(name,unit,rule,items){
    const counts=new Map(catalog.groups.map(g=>[g.id,0]));
    for(const item of items){
      const direction=item.kind==='direction'?item.id:item.primaryDirectionId||item.directionIds[0];
      const group=catalog.byDirection.get(direction)?.group;
      if(group)counts.set(group.id,counts.get(group.id)+1);
    }
    const total=items.length;
    const shares=new Map();
    for(const [id,count] of counts){
      const percentage=total?count*100/total:0;
      shares.set(id,{count,percentage,text:parseFloat(percentage.toFixed(1))+'%'});
    }
    return {name,unit,rule,shares,total,local:items.some(n=>n.local)};
  }
  const distributions=new Map([
    ['direction',distributionFor('方向','个','每个方向计一次',directions)],
    ['person',distributionFor('教师','位','按首个收录方向统计',people)],
    ['project',distributionFor('课题与成果','组','按成果主方向统计',projects)]
  ]);
  let distribution='project';
  function setDistribution(kind){
    if(!distributions.has(kind)||kind===distribution)return;
    manual();
    distribution=kind;
    writeTags();
    requestFrame();
    signal();
  }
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
  const snap=(view='map')=>({view,state:{...state},camera:{...camera},browse:window.AtlasBrowse?.snapshot?.()});
  const apiState=()=>({...state,distribution,spin:spinning,canBack:previous.length>0,renderer:engine.mode});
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
    if(state.selectedId && state.selectedId!==n.id){
      const role=related(state.selectedId,'person-project').find(r=>r.to===n.id||r.from===n.id);
      if(role)return [role.label];
    }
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
  const shortDirections = {
    '01':'计算机视觉','02':'网络系统','03':'安全与隐私','04':'自然语言处理','05':'软件工程',
    '06':'数据库','07':'人机交互','08':'移动感知','09':'计算几何','10':'编码与信息论',
    '11':'机器学习','12':'知识表示','13':'图形学','14':'多模态生成','15':'体系结构',
    '16':'语言与编译','17':'自主机器人','18':'水文气象','19':'资产定价','20':'钙钛矿器件'
  };
  function writeTags(){
    labels.replaceChildren(); overlay.replaceChildren(); leaderGroup=document.createElementNS(svgNS,'g');overlay.append(leaderGroup);
    tagList=[];
    const overview=!state.disciplineId&&!state.domainId&&!state.all&&state.browseMode==='discipline';
    const metric=distributions.get(distribution);
    if(layout.orbitalGuide){
      const el=document.createElement('button');
      el.type='button';el.className='orbit-title';el.setAttribute('aria-label','HKUST-CSE · 返回星盘全景');
      const titleEl=document.createElement('span');titleEl.className='hub-name';titleEl.textContent='HKUST-CSE';
      el.append(titleEl);labels.append(el);
      if(overview){
        const total=document.createElement('span');
        total.className='tag-line distribution-total';
        total.textContent=metric.name+' · '+metric.total+' '+metric.unit;
        el.append(total);
      }
      el.classList.toggle('compact',box.width<560||box.height<365);
      allowLabelDrag(el);el.onclick=()=>{manual();home()};
      tagList.push({id:'__hub__',style:'hub',align:'below',anchor:layout.orbitalGuide.center,element:el,priority:200});
    }
    for(const t of layout.tags){
      const el=document.createElement('button');el.type='button';el.className='node-tag tag-'+t.style+(state.selectedId===t.id?' is-selected':'');
      el.dataset.id=t.id;el.dataset.kind=t.n.kind;el.style.setProperty('--accent',appearance(t.n.kind,t.id));
      if(t.preview||[state.directionId,state.sectionId,state.disciplineId].includes(t.id))el.classList.add('is-featured');
      if(t.id===(state.selectedId||state.directionId||state.sectionId||state.disciplineId))el.classList.add('current-step');
      if(t.n.kind==='project'&&t.n.category==='学生团队项目')el.classList.add('student-output');
      const maxLabel=t.style==='lod'?Math.max(105,t.maxW||0):t.maxW||160;
      el.style.maxWidth=Math.min(box.width-10,Math.max(t.n.kind==='direction'?132:105,maxLabel))+'px';el.setAttribute('aria-label',t.n.title);
      const head=document.createElement('span');head.className='tag-title';head.textContent=t.style==='overview-direction' ? shortDirections[t.id]||title(t.n) : title(t.n);
      if(t.n.local){
        head.textContent='本机 · '+head.textContent;
        el.setAttribute('aria-label',head.textContent);
      }
      el.append(head);
      const lines=(state.directionId||state.domainId||state.sectionId||state.disciplineId)?describe(t.n,t.style):[];
      if(overview&&t.style==='discipline'){
        const share=metric.shares.get(t.id);
        const quantity=share.count+' '+metric.unit;
        el.setAttribute('aria-label',t.n.title+'，'+metric.name+quantity+'，占 '+share.text);
        if(box.width<640||box.height<480){
          el.classList.add('compact-share');
          head.textContent+=' '+share.text;
        }
        else lines.push(quantity+' · '+share.text);
      }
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
      if(t.style!=='note'&&t.style!=='hub'){const line=document.createElementNS(svgNS,'line');line.setAttribute('class','label-leader');leaderGroup.append(line);t.line=line}
    }
    tagList.sort((a,b)=>b.priority-a.priority);
    const key=document.querySelector('#map-key'), keyBox=key?.getBoundingClientRect(), origin=viewport.getBoundingClientRect();
    keyRect=keyBox?.width?{x:keyBox.left-origin.left-3,y:keyBox.top-origin.top-3,w:keyBox.width+6,h:keyBox.height+6}:null;
  }
  function labelFrame(current){
    const world=new Map(current.map(n=>[n.id,n])),used=keyRect?[keyRect]:[];
    if(!bottomInset&&!detailWidth)used.push({x:box.width-68,y:box.height-(box.width<675?253:222),w:68,h:154});
    const left=box.left+6,top=box.top+(box.height<410?44:64),right=box.left+box.width-6;
    const reserveBottom=bottomInset>0?8:box.height<410?40:viewport.clientWidth<=675?110:65;
    const bottom=box.top+box.height-reserveBottom;
    const starRects=[];
    for(const star of current){
      if(star.muted || (!star.active && !star.navigation && star.kind!=='direction'))continue;
      const p=engine.project(star.x,star.y,star.z);
      const radius=clamp(star.size*box.width*camera.zoom/100,3,16);
      starRects.push({x:p.x-radius,y:p.y-radius,w:radius*2,h:radius*2});
    }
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
        const radius=engine.hub?.r||8;
        starRects.push({x:p.x-radius-2,y:p.y-radius-2,w:radius*2+4,h:radius*2+4});
        x-=t.w/2;y+=radius+5;
      }
      else if(t.style==='note'){y-=t.h/2}
      else if(t.align==='above'){x-=t.w/2;y-=t.h+8}
      else if(t.align==='below'){x-=t.w/2;y+=9}
      else{
        const radius=(n?.size||0)*box.width/100*camera.zoom;
        const offset=5+clamp(radius,3,18);
        x+=t.align==='left'?-offset-t.w:offset;y-=t.style==='domain'?t.h*.47:t.style==='direction'?t.h*.40:t.h*.45;
      }
      const hidden=(t.style==='lod'&&!reveal&&!state.all&&(t.hoverOnly||camera.zoom<1.18))||p.x<left-18||p.x>right+15||p.y<top-17||p.y>bottom+17;
      x=clamp(x,left,Math.max(left,right-t.w));y=clamp(y,top,Math.max(top,bottom-t.h));
      let chosen=null;
      const gap=5+clamp((n?.size||0)*box.width/100*camera.zoom,3,18);
      const tryAt=(px,py,ignoreStars=false)=>{
        const b={x:clamp(px,left,Math.max(left,right-t.w)),y:clamp(py,top,Math.max(top,bottom-t.h)),w:t.w,h:t.h};
        if(used.some(k=>overlaps(k,b)))return;
        if(!ignoreStars && starRects.some(k=>overlaps(k,b)))return;
        chosen=b;
      };
      if(!hidden){
        tryAt(x,y);
        if(!chosen && (t.style!=='lod' || reveal)){
          const above=p.y-gap-t.h,below=p.y+gap;
          const side=t.align==='left'?-1:1;
          for(const sign of [side,-side]){
            const edge=p.x+(sign===1?gap:-gap-t.w);
            tryAt(edge,p.y-t.h*.5);
            if(chosen)break;
            for(const dy of [above,below]){
              tryAt(p.x-t.w/2,dy);
              if(chosen)break;
              tryAt(p.x-t.w*(sign===1 ? .18 : .82),dy);
              if(chosen)break;
            }
            if(chosen)break;
          }
        }
        if(!chosen && (t.priority>=60||reveal)){
          // A spiral of alternatives keeps leader lines as short as possible.
          const step=Math.max(9,Math.min(t.h*.65,18));
          for(let d=step;d<Math.min(134,box.height*.34)&&!chosen;d+=step){
            for(const [dx,dy] of [[0,-d],[0,d],[d,0],[-d,0],[d,-d],[-d,d],[d,d],[-d,-d]]){
              tryAt(x+dx,y+dy);
              if(chosen)break;
            }
          }
          if(!chosen)tryAt(x,y,true);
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
        const reach=chosen?Math.hypot(p.x-clamp(p.x,chosen.x,chosen.x+t.w),p.y-clamp(p.y,chosen.y,chosen.y+t.h)):0;
        if(chosen && reach>gap+4){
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
    const isBranch = route.directionId || route.sectionId;
    const limit = isBranch ? 1.42 : 1.08;
    const width = box.width, height = box.height;
    const marginX = Math.min(115,width*.18);
    const marginY = Math.min(bottomInset>0?54:108,height*.22);
    next.zoom = clamp(Math.min((width-2*marginX)/Math.max(1,x1-x0),(height-2*marginY)/Math.max(1,y1-y0)),.87,limit);
    next.panX=clamp((box.left+box.width/2-(x0+x1)/2)*next.zoom,-box.width*.265,box.width*.265);
    next.panY=clamp((box.top+box.height/2-(y0+y1)/2)*next.zoom,-box.height*.31,box.height*.31);
    if(viewport.clientWidth<=675 && !bottomInset)next.panY-=25;
    if(bottomInset)next.panY+=20;
    engine.setView(camera,box);return next;
  }
  function apply(next,{remember=true,cam=null,animate=true,browse=null,originView}={}){
    if(remember)previous.push(snap(originView));if(previous.length>80)previous.shift();
    spinning=false;beforeTop=null;setHoverDirection(null);
    state={...next}; if(!state.selectedId){detailWidth=0;bottomInset=0;}
    signal();
    if(browse)window.AtlasBrowse?.restore?.(browse);
    rebuild(animate);camTo(cam||(state.top?topCamera():branchCam(state)),animate);
  }
  function selectDiscipline(id){return selectGroup(id,'discipline');}
  function selectSection(id){return selectGroup(id,'section');}
  function selectGroup(id,kind,originView='map'){
    const group=nodes.get(id);if(!group||group.kind!==kind)return false;
    const next={...blank(),browseMode:'discipline',cross:state.cross,
      disciplineId:kind==='discipline'?id:group.disciplineId,sectionId:kind==='section'?id:null};
    if(JSON.stringify(next)!==JSON.stringify(state)||originView!=='map')apply(next,{originView});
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
  function go(id,originView='map',contextId=null){
    const n=nodes.get(id);if(!n)return false;
    if(n.kind==='discipline')return selectGroup(id,'discipline',originView);
    if(n.kind==='section')return selectGroup(id,'section',originView);
    const next={...state,all:false,top:false,browseMode:n.kind==='person'?'people':n.kind==='project'?'projects':'discipline'};
    if(n.kind==='domain')Object.assign(next,{domainId:id,disciplineId:null,sectionId:null,directionId:null,selectedId:null});
    else if(n.kind==='direction')Object.assign(next,{domainId:domainOf(id)?.id,directionId:id,selectedId:null});
    else{
      const preferred=originView==='topology'?contextId:state.directionId;
      const dir=preferred&&n.directionIds?.includes(preferred)?nodes.get(preferred):directionOf(id);
      if(n.secondaryDirectionIds?.includes(dir?.id))next.cross=true;
      if(!dir)return false;
      Object.assign(next,{domainId:domainOf(dir.id)?.id,directionId:dir.id,selectedId:id});
    }
    if(next.directionId){
      const path=catalog.byDirection.get(next.directionId);
      next.disciplineId=path.group.id;next.sectionId=path.section.id;
    }
    if(originView==='map'&&JSON.stringify(next)===JSON.stringify(state)){camTo(branchCam(state));return true}
    apply(next,{originView});
    return true;
  }
  function back(){
    if(!previous.length){home();return;}
    const last=previous.pop();
    apply(last.state,{remember:false,cam:last.camera,browse:last.browse});
    if(last.view!=='map')window.AtlasUI.switchView(last.view);
  }
  function home(){previous=[];visibleResultIds=null;window.AtlasBrowse?.reset?.();apply({...blank(),cross:state.cross},{remember:false});}
  function closeDetail(){
    if(!state.selectedId)return;
    const idx=previous.map(item=>!item.state.selectedId||item.view!=='map').lastIndexOf(true);
    if(idx>=0){previous.length=idx+1;back();}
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
    event('atlashover',{id:next,directionId:directionId||null});requestFrame();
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
      counts:catalog.groups.length+' 个学科大类 · '+directions.length+' 个原方向 · '+people.length+' 位教师 · '+projects.length+' 组课题与成果'+(data.nodes.some(n=>n.local)?' · 含本机补录':''),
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
        camera.zoom=clamp(gesture.cam.zoom*gap()/Math.max(1,gesture.dist),.55,3.4);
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
    if(e.target.closest('.zoom-tools,.pathbar,.map-foot')){setHoverDirection(null);return;}
    const tag=e.target.closest?.('.node-tag,.orbit-title');
    const rect=canvas.getBoundingClientRect();
    const id=tag?(tag.dataset.id||'__hub__'):engine.pick(e.clientX-rect.left,e.clientY-rect.top);
    setHoverDirection(id);
  });
  viewport.addEventListener('pointerleave',()=>setHoverDirection(null));
  function zoomBy(factor,px=box.width/2,py=box.height/2){
    manual();
    movingCamera=null;
    const zoom=clamp(camera.zoom*factor,.55,3.4);
    const dx=px-box.width/2,dy=py-box.height/2;
    pan(dx-(dx-camera.panX)*zoom/camera.zoom,dy-(dy-camera.panY)*zoom/camera.zoom);
    camera.zoom=zoom;
    requestFrame();
  }
  viewport.addEventListener('wheel',e=>{
    e.preventDefault();
    const rect=canvas.getBoundingClientRect();
    zoomBy(Math.exp(-e.deltaY*.0012),e.clientX-rect.left,e.clientY-rect.top);
  },{passive:false});
  const api={go,back,home,zoomBy,closeDetail,resetCamera,setAll,setCross,setTop,setSpin,setDetailWidth,selectDiscipline,selectSection,setBrowseMode,setVisibleResults,exportPNG,getState:apiState,
    distributions,setDistribution,
    getCamera:()=>({...camera}),getRenderer:()=>engine.mode,getDomainColor:id=>appearance('domain',id),
    getDirectionColor:id=>appearance('direction',id),setHoverDirection};
  window.AtlasScene=api;
  const resized=new ResizeObserver(()=>{if(layout){rebuild(false);if(state.top)camTo(topCamera(),false);else if(state.disciplineId)camTo(branchCam(state),false)}});resized.observe(viewport);
  if(document.fonts?.ready)document.fonts.ready.then(()=>{if(layout)rebuild(false)});
  canvas.addEventListener('webglcontextrestored',()=>rebuild(false));
  rebuild(false);signal();
})();
