'use strict';
/* The central hub is a navigation landmark. Only records with source IDs become stars. */
window.createAtlasLayout = function ({engine,nodes,children,parents,related,links,appearance}) {
  const TAU = Math.PI * 2;
  const records = [...nodes.values()];
  const directions = records.filter(n => n.kind === 'direction').sort((a,b) => a.id.localeCompare(b.id,'en',{numeric:true}));
  const sectors = new Map(directions.map((direction,index) => [direction.id, index]));
  const layerRatio = {direction:.40,person:.62,application:.81,project:1};
  const step = TAU / Math.max(1,directions.length);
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
    const focused=state.directionId ? directions.filter(d=>d.id===state.directionId) : directions.filter(d=>state.domainId&&domainsOf.get(d.id)===state.domainId);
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
    return {scope,direct,selected,focused:Boolean(state.domainId||state.directionId||selected)};
  }

  return function arrange(state,box) {
    const {width:w,height:h,left,top}=box, narrow=w<560, short=h<420;
    const radius=Math.min(w*.45,h*.43), vertical=.93;
    const cx=left+w*.5,cy=top+h*.5;
    const position=new Map(),tags=[],edges=[];
    const {scope,direct,selected,focused}=focusFor(state);
    const focusIndex=sectors.get(state.directionId);
    const focusBranch=branches.get(state.directionId);
    const ringScale=(narrow||short) ? .82 : 1;
    const primarySector=focusIndex ?? directions.findIndex(d=>scope.has(d.id));
    const contextIds=new Set([7,14].map(n=>directions[(primarySector+n)%directions.length]?.id));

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
    const orbitalGuide={center:at(cx,cy,0),rings:[],directions:[],focus:focused};
    for(const ratio of Object.values(layerRatio)){
      orbitalGuide.rings.push(Array.from({length:120},(_,i)=>polar(TAU*i/120,ratio)));
    }
    // Each ring is laid out in original direction order. The focused sector opens to a
    // wider arc on that same ring; neighbouring sectors yield smoothly and retain order.
    function sectorAngles(kind,index,count) {
      if(kind==='direction')return {center:index*step,span:0};
      const size=focusBranch?.[kind].length || 0;
      const expansion=focusIndex!==undefined && size>1 ? Math.min(.57,(size-1)*(narrow ? .135 : .095)) : 0;
      const center=index*step;
      const span=step*(count<=2 ? .49 : count<=4 ? .63 : .77);
      if(!expansion)return {center,span};
      if(index===focusIndex)return {center,span:(step+2*expansion)*.89};
      const delta=Math.atan2(Math.sin(center-focusIndex*step),Math.cos(center-focusIndex*step));
      const falloff=(Math.PI-Math.abs(delta))/(Math.PI-step/2);
      return {center:center+Math.sign(delta)*expansion*falloff,span:span*(1-expansion/(Math.PI-step/2))};
    }
    function nameAlignment(kind,angle) {
      const x=Math.sin(angle),y=-Math.cos(angle);
      if(Math.abs(x)<.28)return y<0?'above':'below';
      if(kind==='project'||kind==='application')return x>0?'left':'side';
      return x<0?'left':'side';
    }
    function labelFor(n,degree) {
      const picked=n.id===selected?.id, previewItem=!focused && preview.has(n.id);
      if(n.kind==='direction'){
        if(picked||n.id===state.directionId)return {style:'orbit',priority:115};
        if(previewItem)return {style:'orbit',priority:98};
        if(scope.has(n.id))return {style:'orbit',priority:80};
        if(state.all || (focused?contextIds:overviewLabels).has(n.id))return {style:'orbit',priority:focused?30:56};
        return {style:'lod',priority:27};
      }
      if(picked)return {style:n.kind,priority:125};
      if(direct.has(n.id))return {style:n.kind,priority:94};
      if(state.directionId && scope.has(n.id))return {style:n.kind,priority:degree===1?87:77};
      if(focused && scope.has(n.id) && n.kind==='project' && n.category==='学生团队项目')return {style:'cluster',priority:63};
      if(previewItem)return {style:'cluster',priority:n.kind==='project'?101:n.kind==='person'?97:96};
      if(state.all)return {style:'lod',priority:n.kind==='project'?25:n.kind==='application'?20:15};
      return null;
    }
    for(const d of directions){
      const branch=branches.get(d.id),sector=sectors.get(d.id);
      for(const [kind,members] of Object.entries(branch)){
        const {center,span}=sectorAngles(kind,sector,members.length);
        members.forEach((n,i)=>{
          const fraction=members.length<=1?0:(i/(members.length-1)-.5);
          const angle=center+span*fraction;
          // Stagger a very full reading arc by two small radial lanes. Sparse rings remain circular.
          const crowded=kind==='person'&&members.length>4 && sector!==focusIndex;
          const lane=crowded ? (members.length>=7 ? ((i%3)-1)*(narrow||short ? .047 : .028) : ((i%2)-.5)*(narrow||short ? .064 : .036)) : 0;
          const lift=kind==='direction' ? .7 : kind==='person' ? -.40 : kind==='application' ? .45 : 1.05;
          const point=polar(angle,layerRatio[kind]+lane,lift);
          const previewItem=!focused&&preview.has(n.id);
          const active=previewItem || (focused && (selected ? direct.has(n.id)||n.id===state.directionId:scope.has(n.id)));
          const muted=focused&&!scope.has(n.id);
          const isStudent=kind==='project'&&n.category==='学生团队项目';
          const r=(kind==='direction'?5.8:kind==='person'?2.95:kind==='application'?3.1:isStudent?5.1:3.85)*ringScale;
          const color=appearance(kind,n.id);
          position.set(n.id,{id:n.id,kind,...point,size:(r+(active?(kind==='direction'?1.4:.95):0))*100/w,color,muted,active,studentProject:isStudent});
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
      const sampleEdge=!focused && preview.has(e.from)&&preview.has(e.to);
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
