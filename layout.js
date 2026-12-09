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
  // Equal space for the innermost discipline labels, with additional room for larger branches.
  const fieldAllowance=groups.length ? directions.length/groups.length*1.8 : 0;
  const unit=TAU/Math.max(1,directions.length+fieldAllowance*groups.length);
  let cursor=groups.length?-(groups[0].directionIds.length+fieldAllowance)*unit/2:-unit/2;
  const cells=new Map();
  for(const group of groups){
    const width=(group.directionIds.length+fieldAllowance)*unit/group.directionIds.length;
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
    const radius=Math.min(w*.45,h*.55*(wide?1.16:1)), vertical=Math.min(h*.435,w*(narrow ? .59 : .45))/radius;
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
    const leafPositions=[];
    function spaceLeaf(angle,fraction){
      const gap=narrow||short?6.2:8.9,depthStep=gap/radius,angleStep=depthStep/fraction;
      let choice;
      for(const scale of [0,1,1.6,2.3,3.1]){
        for(const [da,dr] of [[0,1],[1,0],[-1,0],[0,-1],[.76,.76],[-.76,.76],[.76,-.76],[-.76,-.76]]){
          const a=angle+scale*da*angleStep,r=Math.max(.77,Math.min(1.005,fraction+scale*dr*depthStep));
          const x=Math.sin(a)*r*radius,y=Math.cos(a)*r*radius*vertical;
          const distance=leafPositions.reduce((nearest,p)=>Math.min(nearest,Math.hypot(p.x-x,p.y-y)),Infinity);
          if(!choice||distance>choice.distance)choice={angle:a,ratio:r,x,y,distance};
          if(distance>=gap){leafPositions.push({x,y});return {angle:a,ratio:r};}
          if(scale===0)break;
        }
      }
      leafPositions.push(choice);return choice;
    }
    const orbitalGuide={center:at(cx,cy,0),rings:[],classification:[],focus:focused};
    function classify(from,to,color,emphasis=false,muted=false){
      orbitalGuide.classification.push({from,to,color,emphasis,muted});
    }
    // A selected branch can borrow the dimmed neighbouring space. Only its leaves move;
    // all other records retain their original, collision-resolved coordinates.
    function focusedLeaf(kind,index,count,directionAngle){
      const people=focusBranch.person.length,works=focusBranch.project.length,total=people+works;
      const radians=Math.min(1.78,Math.max(.92,.69+total*.102));
      const seam=people&&works ? .12 : 0;
      const peopleShare=people&&works ? .18+.64*people/total : people ? 1 : 0;
      const a=-radians/2,split=a+(radians-seam)*peopleShare;
      const start=kind==='person'?a:split+seam,end=kind==='person'?split:radians/2;
      const t=count===1 ? .5 : index/(count-1);
      const angle=directionAngle+start+(end-start)*t;
      const ratio=(kind==='person' ? .865 : .906)+.036*Math.sin(t*Math.PI)+.043*(index%2);
      return {angle,ratio};
    }
    function nameAlignment(kind,angle) {
      const x=Math.sin(angle),y=-Math.cos(angle);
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
    const currentGroup=group||focusCell?.group;
    const expandedSections=new Set();
    const showApplications=state.all || Boolean(selected);
    function categoryMarker(definition,kind,angle,ratio,color,active,muted,style,priority){
      const n=nodes.get(definition.id);
      if(!n)return;
      const radiusPx=kind==='discipline' ? (narrow?5.9:8.1) : (narrow?4.5:5.9);
      position.set(n.id,{id:n.id,kind,parentId:kind==='discipline'?'__hub__':definition.group.id,...polar(angle,ratio,kind==='discipline' ? .6 : 1.2),
        size:(radiusPx+(active?1:0))*100/w,color,active,muted,navigation:true});
      if(style)tags.push({id:n.id,n,style,priority,align:nameAlignment('direction',angle),maxW:narrow?Math.min(w*.36,136):182});
    }
    for(let i=0;i<groups.length;i++){
      const field=groups[i],chosen=field===currentGroup;
      const limited=modeKind&&!selected&&state.visibleResultIds!=null;
      const marked=chosen||(limited&&matchedFields.has(field.id));
      const muted=(focused||limited)&&!marked;
      const middle=(field.start+field.end)/2;
      const inner=(narrow ? .378 : .327)+.022*Math.sin(i*2.4);
      categoryMarker(field,'discipline',middle,inner,field.color,marked,muted,
        chosen||(!focused&&!modeKind)||(!focused&&!narrow)?'discipline':'lod',chosen?105:modeKind?50:110);
      classify('__hub__',field.id,field.color,marked,muted);
      if(chosen||state.all){
        for(let j=0;j<field.sections.length;j++){
          const sub=field.sections[j],active=sub===section||sub===focusCell?.section;
          const visible=chosen&&(!state.directionId&&!selected||active);
          const angle=(sub.start+sub.end)/2+.027*Math.sin(j*2.3+i);
          categoryMarker(sub,'section',angle,.492+.035*Math.cos(j*2+i),field.color,active,chosen&&!visible,
            visible?'section':'lod',active?102:90);
          expandedSections.add(sub.id);
          classify(field.id,sub.id,field.color,active||chosen,chosen&&!visible);
        }
      }
    }
    const applicationAnchors=new Map();
    for(const d of directions){
      const branch=branches.get(d.id),cell=cells.get(d.id),directionIndex=sectors.get(d.id);
      const inBranch=scope.has(d.id),bend=Math.sin(directionIndex*2.67)*.052;
      const directionAngle=cell.angle+bend;
      const parent=expandedSections.has(cell.section?.id)?cell.section.id:cell.group?.id;
      if(parent)classify(parent,d.id,cell.group.color,inBranch,focused&&!inBranch);
      for(const [kind,members] of Object.entries(branch)){
        if(kind==='application')continue;
        const center=cell.angle,span=cell.width*(members.length<=2 ? .49 : members.length<=4 ? .63 : .77);
        const leaf=kind==='person'||kind==='project';
        const counterpart=(kind==='person'?branch.project:branch.person).length>0;
        members.forEach((n,i)=>{
          const fraction=members.length<=1?0:(i/(members.length-1)-.5);
          const side=kind==='person'?-1:1;
          const breadth=counterpart ? .74 : .98;
          let angle=leaf ? center+bend+span*(fraction*breadth+(counterpart?side*.275:0)) : directionAngle;
          // People and works are siblings in the same outer fan. Radial staggering separates
          // dense neighbours without suggesting that a work must be reached via a professor.
          let ratio=.637+.044*Math.sin(directionIndex*1.68);
          if(leaf){
            const lane=members.length>4 ? (i%3)*.068 : (i%2)*.054;
            ratio=.824+lane+(kind==='project' ? .068 : 0)+.025*Math.sin(directionIndex*2.04+i*.84);
            if(n.id==='gem')ratio+=.035;
            ({angle,ratio}=spaceLeaf(angle,ratio));
            if(cell===focusCell)({angle,ratio}=focusedLeaf(kind,i,members.length,directionAngle));
          }
          const lift=leaf ? Math.sin(directionIndex*1.53+i*2.17)*2.2+(kind==='project' ? .9 : 0) : .7;
          const point=polar(angle,ratio,lift);
          const previewItem=exampleId(n.id);
          const modeTarget=modeMatches(n)&&(!focused||inBranch);
          const active=previewItem || (selected?direct.has(n.id)||n.id===state.directionId : modeKind?modeTarget : focused&&scope.has(n.id));
          const rosterContext=selected&&modeKind&&modeMatches(n)&&!active;
          const muted=selected?!active&&!rosterContext&&(!scope.has(n.id)||!!modeKind):modeKind?!modeTarget : focused&&!scope.has(n.id);
          const isStudent=kind==='project'&&n.category==='学生团队项目';
          const r=(kind==='direction'?4.7:kind==='person'?2.75:isStudent?4.9:3.55)*ringScale+(modeTarget&&!selected?.id?1:0);
          const color=kind==='direction'&&cell.group?cell.group.color:appearance(kind,n.id);
          position.set(n.id,{id:n.id,kind,parentId:leaf?d.id:parent,...point,size:(r+(active?(kind==='direction'?1.3:1):0))*100/w,color,muted,active,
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
    for(const siblings of appSiblings.values())siblings.forEach(({app,angle,ratio,workId},i)=>{
      const radius=Math.min(1.045,ratio+.085+.018*(i%2));
      const atAngle=angle+(i-(siblings.length-1)/2)*.10+.049;
      const active=app.id===selected?.id||direct.has(app.id), muted=!!selected&&!active;
      position.set(app.id,{id:app.id,kind:'application',parentId:workId,...polar(atAngle,radius,1.65),size:(active?4.8:3.5)*ringScale*100/w,
        color:appearance('application',app.id),active,muted});
      const label=labelFor(app,siblings.length);
      if(label)tags.push({id:app.id,n:app,...label,align:nameAlignment('application',atAngle),maxW:narrow?112:175});
    });
    for(const e of links){
      if(!position.has(e.from)||!position.has(e.to))continue;
      if(e.type==='secondary'&&!state.cross)continue;
      const a=position.get(e.from),b=position.get(e.to);
      const sampleEdge=(exampleId(e.from)&&exampleId(e.to))||(wide&&exampleId(e.to)&&desktopExamples.has(e.to)&&e.type==='primary');
      const active=sampleEdge||(focused && (selected ? e.from===selected.id||e.to===selected.id || direct.has(e.from)&&direct.has(e.to) : scope.has(e.from)&&scope.has(e.to)));
      const localGuide=e.type==='indexed-person'||e.type==='primary',toggledCross=state.cross && e.type==='secondary';
      const inScope=focused && scope.has(e.from)&&scope.has(e.to);
      if(!state.all && !active && !toggledCross && !localGuide && !inScope)continue;
      const opacity=active||state.all||toggledCross ? 1 : inScope ? .48 : focused ? .10 : guideEdges.has(e.from+'/'+e.to) ? .84 : .61;
      const color=e.type==='secondary'?'#b0a9cf':sampleEdge?'#d2b377':e.type==='application-of'?'#7fb49b':e.type==='person-project'?'#aa9b78':
        a.kind==='direction'?a.color:b.color;
      edges.push({id:e.id,from:e.from,to:e.to,kind:e.type,color,active,opacity,dashed:e.type==='secondary',evidence:e.evidence});
    }
    return {plates:[],solids:[...position.values()],position,tags,notes:[],edges,orbitalGuide};
  };
};
