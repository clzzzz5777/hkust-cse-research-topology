'use strict';
/* Scientific records live on four shared orbits. Editable browse categories live on the rim. */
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
  const layerRatio = {direction:.40,person:.62,application:.81,project:1};
  // A small allowance per broad field gives single-direction fields a readable arc.
  const unit=TAU/Math.max(1,directions.length+.80*groups.length);
  let cursor=groups.length?-(groups[0].directionIds.length+.80)*unit/2:-unit/2;
  const cells=new Map();
  for(const group of groups){
    const width=(group.directionIds.length+.8)*unit/group.directionIds.length;
    group.start=cursor;
    for(const section of group.sections){
      section.start=cursor;
      for(const id of section.directionIds){cells.set(id,{angle:cursor+width/2,width,group,section});cursor+=width;}
      section.end=cursor;
    }
    group.end=cursor;
  }
  for(const d of directions)if(!cells.has(d.id)){cells.set(d.id,{angle:cursor+unit/2,width:unit});cursor+=unit;}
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
  const preview = new Set(['06','person-xiaofang-zhou','gem',...children('gem','application-of').slice(0,1).map(n=>n.id)].filter(id=>nodes.has(id)));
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
    const radius=Math.min(w*.45,h*.43), vertical=.93;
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
    const modeMatches=n=>modeKind===n.kind && (!state.visibleResultIds || state.visibleResultIds.has(n.id));
    const focusIndex=sectors.get(state.directionId);
    const focusCell=cells.get(state.directionId);
    const focusBranch=branches.get(state.directionId);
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
    function polar(angle,fraction,lift=0) {
      const sx=Math.sin(angle)*fraction,sy=-Math.cos(angle)*fraction;
      const depth=(-sy*radius*.345+sx*radius*.065)*100/w+lift;
      return at(cx+sx*radius,cy+sy*radius*vertical,depth);
    }
    const orbitalGuide={center:at(cx,cy,0),rings:[],directions:[],bands:[],focus:focused};
    for(const ratio of Object.values(layerRatio)){
      orbitalGuide.rings.push(Array.from({length:120},(_,i)=>polar(TAU*i/120,ratio)));
    }
    // Zoom the selected direction's fan inside its own discipline. Other disciplines stay fixed.
    function sectorAngles(kind,cell,count) {
      const {angle:center,width}=cell;
      if(kind==='direction')return {center,span:0};
      const size=focusBranch?.[kind].length || 0;
      const span=width*(count<=2 ? .49 : count<=4 ? .63 : .77);
      if(!focusCell||cell.group!==focusCell.group||size<=1)return {center,span};
      const start=focusCell.angle-focusCell.width/2,end=focusCell.angle+focusCell.width/2;
      const lower=focusCell.group?.start??(cursor-TAU),upper=focusCell.group?.end??cursor;
      const desired=Math.min(1.18,(size-1)*(narrow ? .24 : .21));
      const before=Math.max(0,start-lower),after=Math.max(0,upper-end);
      const spread=Math.min(desired,(before+after)*.67);
      if(spread<1e-6)return {center,span};
      const left=Math.min(before*.67,Math.max(spread*.5,spread-after*.67)),right=spread-left;
      if(cell===focusCell)return {center:(start-left+end+right)/2,span:(focusCell.width+spread)*.89};
      if(center<start){const scale=1-left/before;return {center:lower+(center-lower)*scale,span:span*scale};}
      const scale=1-right/after;return {center:upper-(upper-center)*scale,span:span*scale};
    }
    function nameAlignment(kind,angle) {
      const x=Math.sin(angle),y=-Math.cos(angle);
      if(Math.abs(x)<.28)return y<0?'above':'below';
      if(kind==='project'||kind==='application')return x>0?'left':'side';
      return x<0?'left':'side';
    }
    function labelFor(n,degree) {
      const picked=n.id===selected?.id, previewItem=showExample && preview.has(n.id);
      if(n.kind==='direction'){
        if(picked||n.id===state.directionId)return {style:'orbit',priority:115};
        if(previewItem)return {style:'orbit',priority:98};
        if(scope.has(n.id))return {style:'orbit',priority:direct.has(n.id)?100:84};
        if(state.all || (!groups.length&&(focused?contextIds:overviewLabels).has(n.id)))return {style:'orbit',priority:focused?30:56};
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
    function band(definition,kind,ratio,color,active,muted,style,priority){
      const n=nodes.get(definition.id),middle=(definition.start+definition.end)/2;
      if(!n)return;
      const gap=Math.min(.023,(definition.end-definition.start)*.055);
      const start=definition.start+gap,length=definition.end-start-gap,steps=Math.max(6,Math.ceil(length*27));
      const points=Array.from({length:steps+1},(_,i)=>polar(start+length*i/steps,ratio));
      orbitalGuide.bands.push({id:n.id,kind,points,color,active,muted});
      position.set(n.id,{id:n.id,kind,...polar(middle,ratio),size:(kind==='discipline'?3.8:2.7)*ringScale*100/w,color,active,muted,navigation:true});
      let align=nameAlignment('direction',middle);
      if(narrow&&Math.abs(Math.sin(middle))>.72)align=Math.sin(middle)>0?'left':'side';
      if(kind==='section')align=Math.cos(middle)>0?'above':'below';
      if(style)tags.push({id:n.id,n,style,priority,align,maxW:narrow?Math.min(w*.39,138):190});
    }
    const currentGroup=group||focusCell?.group;
    for(const field of groups){
      const chosen=field===currentGroup;
      const limited=modeKind&&!selected&&state.visibleResultIds!=null;
      const marked=chosen||(limited&&matchedFields.has(field.id));
      const show=chosen || (!focused&&!modeKind) || (!focused&&modeKind&&!narrow);
      band(field,'discipline',1.069,field.color,marked,(focused||limited)&&!marked,
        show?'discipline':'lod',chosen?102:modeKind?51:105);
      if(chosen){
        for(const sub of field.sections){
          const active=sub===section||sub===focusCell?.section;
          const visible=!state.directionId&&!selected||active;
          band(sub,'section',.918,field.color,active,!visible,visible?'section':'lod',active?104:91);
        }
      }
    }
    for(const d of directions){
      const branch=branches.get(d.id),sector=sectors.get(d.id),cell=cells.get(d.id);
      for(const [kind,members] of Object.entries(branch)){
        const {center,span}=sectorAngles(kind,cell,members.length);
        members.forEach((n,i)=>{
          const fraction=members.length<=1?0:(i/(members.length-1)-.5);
          const angle=center+span*fraction;
          // Stagger a very full reading arc by two small radial lanes. Sparse rings remain circular.
          const crowded=kind==='person'&&members.length>4 && sector!==focusIndex;
          const lane=crowded ? (members.length>=7 ? ((i%3)-1)*(narrow||short ? .047 : .028) : ((i%2)-.5)*(narrow||short ? .064 : .036)) : 0;
          const lift=kind==='direction' ? .7 : kind==='person' ? -.40 : kind==='application' ? .45 : 1.05;
          const point=polar(angle,layerRatio[kind]+lane,lift);
          const previewItem=!groups.length&&!modeKind&&!focused&&preview.has(n.id);
          const modeTarget=modeMatches(n)&&(!focused||scope.has(n.id));
          const active=previewItem || (selected?direct.has(n.id)||n.id===state.directionId : modeKind?modeTarget : focused&&scope.has(n.id));
          const rosterContext=selected&&modeKind&&modeMatches(n)&&!active;
          const muted=selected?!active&&!rosterContext&&(!scope.has(n.id)||!!modeKind):modeKind?!modeTarget : focused&&!scope.has(n.id);
          const isStudent=kind==='project'&&n.category==='学生团队项目';
          const r=(kind==='direction'?5.8:kind==='person'?2.95:kind==='application'?3.1:isStudent?5.1:3.85)*ringScale+(modeTarget&&!selected?.id?1:0);
          const color=kind==='direction'&&cell.group?cell.group.color:appearance(kind,n.id);
          position.set(n.id,{id:n.id,kind,...point,size:(r+(active?(kind==='direction'?1.4:.95):0))*100/w,color,muted,active,
            opacity:rosterContext ? .60 : 1,studentProject:isStudent});
          if(kind==='direction')orbitalGuide.directions.push({id:n.id,point,color,active,muted});
          const label=labelFor(n,members.length);
          let align=nameAlignment(kind,angle);
          if(previewItem)align=kind==='direction'?'below':kind==='person'?'below':kind==='application'?'above':'side';
          if(label)tags.push({id:n.id,n,...label,align,maxW:narrow?110:kind==='project'||kind==='application'?192:162,
            note:narrow?'compact':null,preview:previewItem});
        });
      }
    }
    for(const e of links){
      if(!position.has(e.from)||!position.has(e.to))continue;
      if(e.type==='secondary'&&!state.cross)continue;
      const a=position.get(e.from),b=position.get(e.to);
      const sampleEdge=showExample && preview.has(e.from)&&preview.has(e.to);
      const active=sampleEdge||(focused && (selected ? e.from===selected.id||e.to===selected.id || direct.has(e.from)&&direct.has(e.to) : scope.has(e.from)&&scope.has(e.to)));
      const localGuide=guideEdges.has(e.from+'/'+e.to),toggledCross=state.cross && e.type==='secondary';
      const inScope=focused && scope.has(e.from)&&scope.has(e.to);
      if(!state.all && !active && !toggledCross && !localGuide && !inScope)continue;
      const opacity=active||state.all||toggledCross ? 1 : inScope ? .48 : focused ? .10 : .18;
      const color=e.type==='secondary'?'#b0a9cf':sampleEdge?'#d2b377':e.type==='application-of'?'#7fb49b':e.type==='person-project'?'#aa9b78':
        a.kind==='direction'?a.color:b.color;
      edges.push({id:e.id,from:e.from,to:e.to,kind:e.type,color,active,opacity,dashed:e.type==='secondary',evidence:e.evidence});
    }
    return {plates:[],solids:[...position.values()],position,tags,notes:[],edges,orbitalGuide};
  };
};
