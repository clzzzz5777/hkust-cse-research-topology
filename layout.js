'use strict';
/* Reading order runs outwards from the school to a field, its sections and its evidence. */
window.createAtlasLayout = function ({engine,nodes,children,parents,related,links,appearance}) {
  const TAU = Math.PI * 2;
  const records = [...nodes.values()];
  const originals = records.filter(n => n.kind === 'direction').sort((a,b) => a.id.localeCompare(b.id,'en',{numeric:true}));
  const groups=[], grouped=new Set(), disciplines=new Map(), sections=new Map();
  for(const definition of window.ATLAS_TAXONOMY?.groups||[]){
    const group={...definition,sections:[],directionIds:[]};
    for(const s of definition.sections){
      const directionIds=s.directionIds.filter(id=>nodes.get(id)?.kind==='direction'&&!grouped.has(id));
      if(!directionIds.length)continue;
      for(const id of directionIds)grouped.add(id);
      const section={...s,directionIds,group};
      group.directionIds.push(...directionIds);group.sections.push(section);sections.set(s.id,section);
    }
    if(group.directionIds.length){groups.push(group);disciplines.set(group.id,group);}
  }
  const directions=[...groups.flatMap(g=>g.directionIds.map(id=>nodes.get(id))),...originals.filter(d=>!grouped.has(d.id))];
  const sectors = new Map(directions.map((d,i)=>[d.id,i]));
  const track={discipline:.35,section:.435,direction:.52,person:.73,application:.835,project:.94,student:1.06,halo:1.025};
  const arcDistance=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  const cells=new Map();
  // Each role owns a circular track. Within a track, retain the original order inside
  // each discipline, while distributing records over the entire circumference.
  const directionStep=TAU/Math.max(1,directions.length);
  let index=0;
  const origin=groups.length ? -(groups[0].directionIds.length-1)*directionStep/2 : 0;
  for(const [i,group] of groups.entries()){
    group.angle=TAU*i/groups.length;
    for(const section of group.sections){
      const first=index;
      for(const id of section.directionIds){cells.set(id,{angle:origin+index*directionStep,group,section});index++;}
      section.angle=origin+(first+(index-first-1)/2)*directionStep;
    }
  }
  for(const d of directions)if(!cells.has(d.id))cells.set(d.id,{angle:origin+index++*directionStep});
  const branches = new Map(directions.map(d => [d.id,{direction:[d],person:[],application:[],project:[]}]));

  function sectorOf(n) {
    if(n.kind==='person')return parents(n.id,'indexed-person')[0]?.id;
    if(n.kind==='project')return n.primaryDirectionId || parents(n.id,'primary')[0]?.id;
    if(n.kind==='application') {
      const work=parents(n.id,'application-of')[0];
      return n.directionIds?.find(id => sectors.has(id)) || work?.primaryDirectionId;
    }
  }
  for(const n of records){
    if(['person','application','project'].includes(n.kind))branches.get(sectorOf(n))?.[n.kind].push(n);
  }
  const slots={};
  for(const kind of ['person','project']){
    const ordered=directions.flatMap(d=>branches.get(d.id)[kind]);
    const step=TAU/Math.max(1,ordered.length);
    // Choose the phase closest to the records' source directions. The slots stay equally spaced.
    const phase=ordered.reduce((sum,n,i)=>sum+cells.get(sectorOf(n)).angle-i*step,0)/Math.max(1,ordered.length);
    slots[kind]={ordered,angles:ordered.map((_,i)=>phase+i*step)};
  }
  function placedOnTrack(kind,directionId){
    const {ordered,angles}=slots[kind],result=new Map(ordered.map((n,i)=>[n.id,angles[i]]));
    if(!directionId||!branches.has(directionId))return result;
    const local=branches.get(directionId)[kind];
    if(!local.length)return result;
    // Exchange only the slots needed for the active names. The disk stays full and round
    // while distant, unrelated stars keep their coordinates wherever possible.
    const occupied=new Set(),angle=cells.get(directionId).angle+(kind==='person'?-.15:.14);
    const span=Math.min(1.68,Math.max(.40,(local.length-1)*(kind==='person' ? .25 : .32)));
    const plans=local.map((n,i)=>{
      const aim=angle+(local.length===1?0:i/(local.length-1)-.5)*span;
      let slot=-1,min=Infinity;
      angles.forEach((a,j)=>{const d=arcDistance(aim,a);if(!occupied.has(j)&&d<min){slot=j;min=d;}});
      occupied.add(slot);return {n,slot};
    });
    const localIds=new Set(local.map(n=>n.id));
    const free=ordered.map((n,i)=>localIds.has(n.id)&&!occupied.has(i)?i:-1).filter(i=>i>=0);
    for(const {n,slot} of plans){
      result.set(n.id,angles[slot]);
      const displaced=ordered[slot];if(localIds.has(displaced.id))continue;
      free.sort((i,j)=>arcDistance(angles[slot],angles[i])-arcDistance(angles[slot],angles[j]));
      result.set(displaced.id,angles[free.shift()]);
    }
    return result;
  }
  const preview = new Set(['06','person-xiaofang-zhou','gem','aero'].filter(id=>nodes.has(id)));
  const desktopExamples=new Set(['tool','rain']);
  const domainsOf = new Map(directions.map(d=>[d.id,d.domainId || parents(d.id,'contains')[0]?.id]));
  const overviewLabels = new Set(['01','10','14','17']);
  const guideEdges=new Set();
  for(const d of directions){
    for(const person of children(d.id,'indexed-person').slice(0,1))guideEdges.add(d.id+'/'+person.id);
    for(const work of children(d.id,'primary').slice(0,1))guideEdges.add(d.id+'/'+work.id);
  }

  function focusFor(state) {
    const selected=nodes.get(state.selectedId);
    const scope=new Set(),direct=new Set();
    const section=sections.get(state.sectionId),group=disciplines.get(state.disciplineId)||section?.group;
    const focused=state.directionId ? directions.filter(d=>d.id===state.directionId) : section ? section.directionIds.map(id=>nodes.get(id)) :
      group ? group.directionIds.map(id=>nodes.get(id)) : directions.filter(d=>state.domainId&&domainsOf.get(d.id)===state.domainId);
    for(const d of focused){
      scope.add(d.id);
      for(const entry of children(d.id,'indexed-person','primary',...(state.cross?['secondary']:[]))){
        scope.add(entry.id);
        if(entry.kind==='project')for(const app of children(entry.id,'application-of'))scope.add(app.id);
      }
    }
    if(selected){
      direct.add(selected.id);scope.add(selected.id);
      for(const e of related(selected.id)){
        if(e.type==='secondary'&&!state.cross)continue;
        for(const id of [e.from,e.to]){direct.add(id);scope.add(id);}
      }
      // Applications link to a direction through a documented output, never by matching words.
      if(selected.kind==='application')for(const work of parents(selected.id,'application-of')){
        for(const dir of parents(work.id,'primary',...(state.cross?['secondary']:[]))){direct.add(dir.id);scope.add(dir.id);}
      }
    }
    return {scope,direct,selected,group,section,focused:Boolean(group||section||state.domainId||state.directionId||selected)};
  }

  return function arrange(route,box) {
    const {width:w,height:h,left,top}=box, narrow=w<560, short=h<420;
    const wide=w>=890 && h>=490;
    const landscape=w/h>=1.25 && w>=650;
    const radius=landscape?Math.min(w*.364,h*.59):Math.min(w*.445,h*.465);
    const vertical=landscape ? .72 : .945;
    const cx=left+w*.5,cy=top+h*.5;
    const position=new Map(),tags=[],edges=[];
    const modeKind=route.browseMode==='people'?'person':route.browseMode==='projects'?'project':null;
    // The directory has already applied its complete filter. An older navigation path
    // is kept for Back, but must not reduce the directory's results a second time.
    const state=modeKind&&!route.selectedId?{...route,domainId:null,disciplineId:null,sectionId:null,directionId:null}:route;
    const {scope,direct,selected,group,section,focused}=focusFor(state);
    // One source-backed branch makes the first screen readable as a research map.
    // Small screens keep the eight discipline labels first.
    const showExample=!modeKind&&!focused&&!state.all&&w>=700&&h>=430;
    const exampleId=id=>showExample&&(preview.has(id)||(wide&&desktopExamples.has(id)));
    const modeMatches=n=>modeKind===n.kind && (!state.visibleResultIds || state.visibleResultIds.has(n.id));
    const focusIndex=sectors.get(state.directionId);
    const focusCell=cells.get(state.directionId);
    const ringScale=(narrow||short) ? .82 : 1;
    const primarySector=focusIndex ?? directions.findIndex(d=>scope.has(d.id));
    const contextIds=new Set([7,14].map(n=>directions[(primarySector+n)%directions.length]?.id));
    const modeLabels=new Set(),matchedFields=new Set();
    if(modeKind&&!selected){
      // Choose a few named examples across the visible fields; every matching star can be picked.
      const buckets=new Map();
      for(const d of directions){
        const members=branches.get(d.id)[modeKind].filter(n=>modeMatches(n)&&(!focused||scope.has(n.id)));
        const key=cells.get(d.id).group?.id||d.id;
        if(members.length)matchedFields.add(key);
        if(!buckets.has(key))buckets.set(key,[]);
        const reps=modeKind==='person'?d.representativePersonIds:d.representativeProjectIds;
        const score=n=>Number(n.category==='学生团队项目')*4+Number(reps?.includes(n.id))*2+Number(n.status==='verified');
        buckets.get(key).push(...members.sort((a,b)=>score(b)-score(a)));
      }
      const max=narrow||short?5:9;
      for(let i=0;i<max && modeLabels.size<max;i++)for(const pool of buckets.values()){
        if(pool[i]&&modeLabels.size<max)modeLabels.add(pool[i].id);
      }
    }

    function at(px,py,depth) {
      // Intersect this viewing ray with a view-depth plane. Relative Z remains physical
      // when the observer rotates the chart after its initial front-facing composition.
      const low=engine.unprojectPlane(px,py,0), high=engine.unprojectPlane(px,py,8);
      const da=engine.project(low.x,low.y,low.z).depth,db=engine.project(high.x,high.y,high.z).depth;
      const t=Math.abs(db-da)>1e-7?(depth-da)/(db-da):0;
      return {x:low.x+(high.x-low.x)*t,y:low.y+(high.y-low.y)*t,z:low.z+(high.z-low.z)*t};
    }
    const center=at(cx,cy,0);
    // A shared spatial plane gives every orbit the same center and tilt. The tilted
    // normal and finite camera distance produce actual parallax when the camera rotates.
    // A small roll on the observer’s image plane makes the shared plane legible at rest.
    const roll=landscape ? -.17 : -.055, cos=Math.cos(roll),sin=Math.sin(roll);
    const right=at(cx+radius*cos,cy+radius*sin,radius/w*4);
    const north=at(cx+radius*vertical*sin,cy-radius*vertical*cos,radius/w*28);
    function polar(angle,r){
      const u=Math.sin(angle)*r,v=Math.cos(angle)*r;
      return {x:center.x+u*(right.x-center.x)+v*(north.x-center.x),
        y:center.y+u*(right.y-center.y)+v*(north.y-center.y),
        z:center.z+u*(right.z-center.z)+v*(north.z-center.z)};
    }
    const ring=r=>Array.from({length:180},(_,i)=>polar(TAU*i/180,r));
    const orbitalGuide={center,axes:{east:right,north},rings:[track.discipline,track.direction,track.person,track.project].map(ring),
      sectionRing:[],applicationRing:[],haloRing:ring(track.halo),satellites:[],classification:[],focus:focused};
    const anglesById=new Map();
    const leafAngles={person:placedOnTrack('person',state.directionId),project:placedOnTrack('project',state.directionId)};
    function classify(from,to,color,emphasis=false,muted=false){
      orbitalGuide.classification.push({from,to,color,emphasis,muted});
    }
    function nameAlignment(kind,angle) {
      const x=Math.sin(angle)*cos+Math.cos(angle)*vertical*sin,y=Math.sin(angle)*sin-Math.cos(angle)*vertical*cos;
      if(Math.abs(x)<.28)return y<0?'above':'below';
      if(kind==='project'||kind==='application')return x>0?'left':'side';
      return x<0?'left':'side';
    }
    function labelFor(n,degree) {
      const picked=n.id===selected?.id, previewItem=exampleId(n.id);
      if(n.kind==='direction'){
        if(picked||n.id===state.directionId)return {style:'orbit',priority:115};
        if(previewItem)return {style:'orbit',priority:98};
        if(scope.has(n.id))return {style:'orbit',priority:direct.has(n.id)?100:84};
        if(state.all || (!modeKind&&!focused&&wide&&overviewLabels.has(n.id)) || (!groups.length&&(focused?contextIds:overviewLabels).has(n.id)))return {style:'orbit',priority:focused?30:56};
        return {style:'lod',priority:27};
      }
      if(picked)return {style:n.kind,priority:125};
      if(direct.has(n.id))return {style:n.kind,priority:94};
      if(modeKind&&!selected){
        if(modeLabels.has(n.id))return {style:'cluster',priority:92};
        return modeMatches(n)?{style:'lod',priority:33}:null;
      }
      if(state.directionId && scope.has(n.id))return {style:n.kind,priority:degree===1?87:77};
      if(focused && scope.has(n.id) && n.kind==='project' && n.category==='学生团队项目')return {style:'cluster',priority:63};
      if(previewItem)return {style:'cluster',priority:n.kind==='project'?101:n.kind==='person'?97:96};
      if(state.all)return {style:'lod',priority:n.kind==='project'?25:n.kind==='application'?20:15};
      return null;
    }
    const currentGroup=group||focusCell?.group;
    const expandedSections=new Set();
    const showApplications=state.all || Boolean(selected);
    function categoryMarker(definition,kind,angle,ratio,color,active,muted,style,priority){
      const n=nodes.get(definition.id);
      if(!n)return;
      const radiusPx=kind==='discipline' ? (narrow?5.9:9.2) : (narrow?4.5:5.9);
      position.set(n.id,{id:n.id,kind,parentId:kind==='discipline'?'__hub__':definition.group.id,orbitAngle:angle,orbitRadius:ratio,...polar(angle,ratio),
        size:(radiusPx+(active?1:0))*100/w,color,active,muted,navigation:true});
      if(style)tags.push({id:n.id,n,style,priority,align:nameAlignment('direction',angle),maxW:narrow?Math.min(w*.36,136):182});
    }
    for(let i=0;i<groups.length;i++){
      const field=groups[i],chosen=field===currentGroup;
      const limited=modeKind&&!selected&&state.visibleResultIds!=null;
      const marked=chosen||(limited&&matchedFields.has(field.id));
      const muted=(focused||limited)&&!marked;
      const middle=field.angle;
      categoryMarker(field,'discipline',middle,track.discipline,field.color,marked,muted,
        chosen||(!focused&&!modeKind)||(!focused&&!narrow)?'discipline':'lod',chosen?105:modeKind?50:110);
      classify('__hub__',field.id,field.color,marked,muted);
      if(chosen||state.all){
        for(let j=0;j<field.sections.length;j++){
          const sub=field.sections[j],active=sub===section||sub===focusCell?.section;
          const visible=chosen&&(!state.directionId&&!selected||active);
          const angle=sub.angle;
          categoryMarker(sub,'section',angle,track.section,field.color,active,chosen&&!visible,
            visible?'section':'lod',active?102:90);
          expandedSections.add(sub.id);
          classify(field.id,sub.id,field.color,active||chosen,chosen&&!visible);
        }
      }
    }
    if(expandedSections.size)orbitalGuide.sectionRing=ring(track.section);
    const applicationAnchors=new Map();
    for(const d of directions){
      const branch=branches.get(d.id),cell=cells.get(d.id),inBranch=scope.has(d.id);
      const parent=expandedSections.has(cell.section?.id)?cell.section.id:cell.group?.id;
      if(parent)classify(parent,d.id,cell.group.color,inBranch,focused&&!inBranch);
      for(const [kind,members] of Object.entries(branch)){
        if(kind==='application')continue;
        const leaf=kind!=='direction';
        members.forEach(n=>{
          const angle=leaf ? leafAngles[kind].get(n.id) : cell.angle;
          const isStudent=kind==='project'&&n.category==='学生团队项目';
          const ratio=isStudent?track.student:track[kind];
          const point=polar(angle,ratio);
          anglesById.set(n.id,angle);
          const previewItem=exampleId(n.id);
          const modeTarget=modeMatches(n)&&(!focused||inBranch);
          const active=previewItem || (selected?direct.has(n.id)||n.id===state.directionId : modeKind?modeTarget : focused&&scope.has(n.id));
          const rosterContext=selected&&modeKind&&modeMatches(n)&&!active;
          const muted=selected?!active&&!rosterContext&&(!scope.has(n.id)||!!modeKind):modeKind?!modeTarget : focused&&!scope.has(n.id);
          if(isStudent)orbitalGuide.satellites.push({id:n.id,from:polar(angle,track.project),to:point,color:appearance(kind,n.id),active,muted});
          const r=(kind==='direction'?6.2:kind==='person'?4.35:isStudent?6.3:4.6)*ringScale+(modeTarget&&!selected?.id?1:0);
          const color=kind==='direction'&&cell.group?cell.group.color:appearance(kind,n.id);
          position.set(n.id,{id:n.id,kind,parentId:leaf?d.id:parent,orbitAngle:angle,orbitRadius:ratio,...point,size:(r+(active?(kind==='direction'?1.3:1):0))*100/w,color,muted,active,
            opacity:rosterContext ? .60 : 1,studentProject:isStudent});
          const label=labelFor(n,members.length);
          if(label)tags.push({id:n.id,n,...label,align:nameAlignment(kind,angle),maxW:narrow?110:kind==='project'?192:162,
            note:narrow?'compact':null,preview:previewItem});
          if(showApplications && kind==='project' && (state.all || (selected?direct.has(n.id):scope.has(n.id)))){
            for(const app of children(n.id,'application-of')){
              if(!state.all && selected?.kind==='application' && app.id!==selected.id)continue;
              const previous=applicationAnchors.get(app.id);
              if(!previous || n.id===selected?.id || (d.id===state.directionId && previous.directionId!==d.id)){
                applicationAnchors.set(app.id,{app,angle,ratio,directionId:d.id,workId:n.id});
              }
            }
          }
        });
      }
    }
    const appSiblings=new Map();
    for(const anchor of applicationAnchors.values()){
      const sameWork=appSiblings.get(anchor.workId)||[];sameWork.push(anchor);appSiblings.set(anchor.workId,sameWork);
    }
    for(const siblings of appSiblings.values())siblings.forEach(({app,angle,workId},i)=>{
      const radius=track.application;
      const atAngle=angle+(i-(siblings.length-1)/2)*.10+.049;
      const active=app.id===selected?.id||direct.has(app.id), muted=!!selected&&!active;
      position.set(app.id,{id:app.id,kind:'application',parentId:workId,orbitAngle:atAngle,orbitRadius:radius,...polar(atAngle,radius),size:(active?4.8:3.5)*ringScale*100/w,
        color:appearance('application',app.id),active,muted});
      const label=labelFor(app,siblings.length);
      if(label)tags.push({id:app.id,n:app,...label,align:nameAlignment('application',atAngle),maxW:narrow?112:175});
    });
    if(applicationAnchors.size)orbitalGuide.applicationRing=ring(track.application);
    for(const e of links){
      if(!position.has(e.from)||!position.has(e.to))continue;
      if(e.type==='secondary'&&!state.cross)continue;
      const a=position.get(e.from),b=position.get(e.to);
      const sampleEdge=(exampleId(e.from)&&exampleId(e.to))||(wide&&exampleId(e.to)&&desktopExamples.has(e.to)&&e.type==='primary');
      const active=sampleEdge||(focused && (selected ? e.from===selected.id||e.to===selected.id || direct.has(e.from)&&direct.has(e.to) : scope.has(e.from)&&scope.has(e.to)));
      const localGuide=guideEdges.has(e.from+'/'+e.to)&&arcDistance(anglesById.get(e.from),anglesById.get(e.to))<.55;
      const toggledCross=state.cross && e.type==='secondary';
      const inScope=focused && scope.has(e.from)&&scope.has(e.to);
      if(!state.all && !active && !toggledCross && !localGuide && !inScope)continue;
      const opacity=active||state.all||toggledCross ? 1 : inScope ? .48 : focused ? .10 : .22;
      const color=e.type==='secondary'?'#b0a9cf':sampleEdge?'#d2b377':e.type==='application-of'?'#7fb49b':e.type==='person-project'?'#aa9b78':
        a.kind==='direction'?a.color:b.color;
      edges.push({id:e.id,from:e.from,to:e.to,kind:e.type,color,active,opacity,dashed:e.type==='secondary',evidence:e.evidence});
    }
    return {plates:[],solids:[...position.values()],position,tags,notes:[],edges,orbitalGuide,pointOnOrbit:polar};
  };
};
