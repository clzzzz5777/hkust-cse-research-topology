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
  const track={discipline:.326,section:.438,direction:.55,person:.745,application:.845,project:.94,student:1.005};
  const domainsOf = new Map(directions.map(d=>[d.id,d.domainId || parents(d.id,'contains')[0]?.id]));
  const cells=new Map(),branches=new Map(),slots={person:new Map(),project:new Map()};
  for(const d of directions){
    const person=children(d.id,'indexed-person').filter(n=>!n.local || n.directionIds[0]===d.id);
    const project=children(d.id,'primary');
    branches.set(d.id,{direction:[d],person,project});
    cells.set(d.id,{weight:Math.max(2,person.length,1.2*project.length)});
  }

  // Every discipline owns one contiguous sector on *all* tracks. Reserve room for
  // small discipline labels, then allocate the rest by the more crowded child ring.
  const fields=[...groups,...directions.filter(d=>!grouped.has(d.id)).map(d=>({directionIds:[d.id],sections:[]}))];
  const totalWeight=directions.reduce((sum,d)=>sum+cells.get(d.id).weight,0);
  let cursor=0;
  for(const [i,field] of fields.entries()){
    const weight=field.directionIds.reduce((sum,id)=>sum+cells.get(id).weight,0);
    const width=TAU*(.4/fields.length+.6*weight/totalWeight);
    if(i===0)cursor=.08-width/2;
    field.angle=cursor+width/2;
    for(const id of field.directionIds){
      const cell=cells.get(id);
      cell.span=width*cell.weight/weight;
      cell.start=cursor;
      cell.angle=cursor+cell.span/2;
      cursor+=cell.span;
      if(field.id)cell.group=field;
      // Stagger the two rings so that a direction's project link does not look
      // like a continuation of its faculty link for a one-person branch.
      for(const kind of ['person','project']){
        const members=branches.get(id)[kind];
        const phase=kind==='person' ? .4 : .6;
        members.forEach((n,j)=>slots[kind].set(n.id,cell.start+cell.span*(j+phase)/members.length));
      }
    }
    for(const sub of field.sections){
      const first=cells.get(sub.directionIds[0]),last=cells.get(sub.directionIds.at(-1));
      sub.angle=(first.start+last.start+last.span)/2;
      for(const id of sub.directionIds)cells.get(id).section=sub;
    }
  }

  // Open an arc in place. Neighbours shift only when they would collide with
  // that arc, preserving circular order without exchanging unrelated records.
  function placedOnTrack(kind,directionId){
    const cell=cells.get(directionId);
    if(!cell)return slots[kind];
    const members=branches.get(directionId)[kind];
    if(!members.length)return slots[kind];
    const local=new Map(),person=kind==='person';
    const span=Math.min(1.45,(members.length-1)*(person ? .237 : .35));
    const step=span/Math.max(1,members.length-1);
    const centre=cell.angle+(person?-1:1)*(.23-.09*span);
    members.forEach((n,i)=>local.set(n.id,centre-span/2+i*step));
    const neighbours=[];
    for(const [id,angle] of slots[kind]){
      if(local.has(id))continue;
      const delta=Math.atan2(Math.sin(angle-cell.angle),Math.cos(angle-cell.angle));
      neighbours.push({id,angle,delta});
    }
    neighbours.sort((a,b)=>Math.abs(a.delta)-Math.abs(b.delta));
    const gap=person ? .065 : .085;
    let left=centre-span/2,right=centre+span/2;
    for(const {id,angle,delta} of neighbours){
      const base=cell.angle+delta;
      if(delta<0)left=Math.min(base,left-gap);
      else right=Math.max(base,right+gap);
      local.set(id,angle+((delta<0?left:right)-base));
    }
    return local;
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
    const radius=Math.min(w*(narrow ? .458 : .467),h*.675);
    const vertical=Math.max(.64,Math.min(.965,.912*h/w));
    const cx=left+w*.5,cy=top+h*.5-(w<675&&h>w*1.35?14:0);
    const position=new Map(),tags=[],edges=[];
    const modeKind=route.browseMode==='people'?'person':route.browseMode==='projects'?'project':null;
    // The directory has already applied its complete filter. An older navigation path
    // is kept for Back, but must not reduce the directory's results a second time.
    const state=modeKind&&!route.selectedId?{...route,domainId:null,disciplineId:null,sectionId:null,directionId:null}:route;
    const {scope,direct,selected,group,section,focused}=focusFor(state);
    const modeMatches=n=>modeKind===n.kind && (!state.visibleResultIds || state.visibleResultIds.has(n.id));
    const focusCell=cells.get(state.directionId);
    const ringScale=(narrow||short) ? .82 : 1;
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
    // Two orthogonal world axes of equal length form a real circular disk. The
    // north edge recedes into the scene, the south edge approaches the camera.
    const roll=narrow ? -.045 : -.11, cos=Math.cos(roll),sin=Math.sin(roll);
    const center=at(cx,cy,0);
    const right=at(cx+radius*cos,cy+radius*sin,0);
    const north=at(cx+radius*vertical*sin,cy-radius*vertical*cos,0);
    const depth=at(cx,cy,-radius/w*100*Math.sqrt(1-vertical*vertical));
    for(const axis of ['x','y','z'])north[axis]+=depth[axis]-center[axis];
    // Balance the foreshortened upper and lower arcs inside the viewport.
    const topPoint=polar(0,track.project),bottomPoint=polar(Math.PI,track.project);
    const offset=cy-(engine.project(topPoint.x,topPoint.y,topPoint.z).y+engine.project(bottomPoint.x,bottomPoint.y,bottomPoint.z).y)/2;
    const shifted=at(cx,cy+offset,0);
    for(const axis of ['x','y','z']){
      const delta=shifted[axis]-center[axis];
      right[axis]+=delta;north[axis]+=delta;center[axis]+=delta;
    }
    function polar(angle,r){
      const u=Math.sin(angle)*r,v=Math.cos(angle)*r;
      return {x:center.x+u*(right.x-center.x)+v*(north.x-center.x),
        y:center.y+u*(right.y-center.y)+v*(north.y-center.y),
        z:center.z+u*(right.z-center.z)+v*(north.z-center.z)};
    }
    const ring=r=>Array.from({length:180},(_,i)=>polar(TAU*i/180,r));
    const orbitalGuide={center,axes:{east:right,north},rings:[track.discipline,track.direction,track.person,track.project].map(ring),
      sectionRing:[],applicationRing:[],satellites:[],classification:[],focus:focused};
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
      const picked=n.id===selected?.id;
      if(n.kind==='direction'){
        if(picked||n.id===state.directionId)return {style:'orbit',priority:115};
        if(scope.has(n.id))return {style:'orbit',priority:direct.has(n.id)?100:84};
        if(state.all||!groups.length)return {style:'orbit',priority:focused?30:56};
        if(!focused && !modeKind && w>=920 && h>=625)return {style:'overview-direction',priority:55};
        return {style:'lod',priority:27,hoverOnly:focused};
      }
      if(picked)return {style:n.kind,priority:125};
      if(direct.has(n.id))return {style:n.kind,priority:94};
      if(selected)return {style:'lod',priority:24,hoverOnly:true};
      if(modeKind&&!selected){
        if(modeLabels.has(n.id))return {style:'cluster',priority:92};
        return modeMatches(n)?{style:'lod',priority:33}:null;
      }
      if(state.directionId && scope.has(n.id))return {style:n.kind,priority:degree===1?87:77};
      if(n.category==='学生团队项目' && (scope.has(n.id)||(!focused&&!narrow&&!short)))return {style:'cluster',priority:63};
      return {style:'lod',priority:n.kind==='project'?25:n.kind==='application'?20:15,hoverOnly:!state.all};
    }
    const currentGroup=group||focusCell?.group;
    const expandedSections=new Set();
    const showApplications=state.all || selected?.kind==='project' || selected?.kind==='application';
    function categoryMarker(definition,kind,angle,ratio,color,active,muted,style,priority){
      const n=nodes.get(definition.id);
      if(!n)return;
      const radiusPx=kind==='discipline' ? (narrow?5.9:9.2) : (narrow?4.5:5.9);
      position.set(n.id,{id:n.id,kind,parentId:kind==='discipline'?'__hub__':definition.group.id,orbitAngle:angle,orbitRadius:ratio,...polar(angle,ratio),
        size:(radiusPx+(active?1:0))*100/w,color,active,muted,navigation:true});
      if(style)tags.push({id:n.id,n,style,priority,hoverOnly:style==='lod'&&focused,align:nameAlignment('direction',angle),maxW:narrow?Math.min(w*.36,136):182});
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
        const leaf=kind!=='direction';
        members.forEach(n=>{
          const angle=leaf ? leafAngles[kind].get(n.id) : cell.angle;
          const isStudent=kind==='project'&&n.category==='学生团队项目';
          const ratio=isStudent?track.student:track[kind];
          const point=polar(angle,ratio);
          const modeTarget=modeMatches(n)&&(!focused||inBranch);
          const active=selected ? direct.has(n.id)||n.id===state.directionId : modeKind ? modeTarget : scope.has(n.id)&&(!leaf||Boolean(state.directionId));
          const rosterContext=selected&&modeKind&&modeMatches(n)&&!active;
          const muted=selected?!active&&!rosterContext&&(!scope.has(n.id)||!!modeKind):modeKind?!modeTarget : focused&&!scope.has(n.id);
          if(isStudent)orbitalGuide.satellites.push({id:n.id,from:polar(angle,track.project),to:point,color:appearance(kind,n.id),active,muted});
          const r=(kind==='direction'?6.2:kind==='person'?4.85:isStudent?7.1:5.1)*ringScale+(modeTarget&&!selected?.id?1:0);
          const color=kind==='direction'&&cell.group?cell.group.color:appearance(kind,n.id);
          position.set(n.id,{id:n.id,kind,parentId:leaf?d.id:parent,orbitAngle:angle,orbitRadius:ratio,...point,size:(r+(active?(kind==='direction'?1.3:1):0))*100/w,color,muted,active,
            opacity:rosterContext ? .60 : 1,studentProject:isStudent});
          const label=labelFor(n,members.length);
          if(label)tags.push({id:n.id,n,...label,align:nameAlignment(kind,angle),maxW:narrow?110:kind==='project'?192:162,
            note:narrow?'compact':null});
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
      const spread = selected && !state.all ? .23 : .1;
      const shift = siblings.length===1 && selected && !state.all ? .14 : .049;
      const atAngle=angle+(i-(siblings.length-1)/2)*spread+shift;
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
      // Only the chosen node's own relations are foregrounded. In particular,
      // never join its neighbours simply because both happen to be visible.
      const active=selected ? e.from===selected.id||e.to===selected.id : e.from===state.directionId;
      const radial=e.type==='indexed-person'||e.type==='primary';
      const guide=radial&&(!focused||(!selected&&scope.has(e.from)));
      const cross=e.type==='secondary'&&(!focused||(!selected&&scope.has(e.from)));
      if(!state.all&&!active&&!guide&&!cross)continue;
      const opacity=active||cross ? 1 : state.all ? .76 : focused ? .68 : e.type==='primary' ? .39 : .50;
      const color=e.type==='secondary'?'#b0a9cf':e.type==='application-of'?'#7fb49b':e.type==='person-project'?'#aa9b78':
        position.get(e.from).color;
      edges.push({id:e.id,from:e.from,to:e.to,kind:e.type,color,active,opacity,dashed:e.type==='secondary',evidence:e.evidence});
    }
    return {plates:[],solids:[...position.values()],position,tags,notes:[],edges,orbitalGuide,pointOnOrbit:polar};
  };
};
