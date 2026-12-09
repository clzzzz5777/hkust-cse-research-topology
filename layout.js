'use strict';
/* Anchors describe a tilted star atlas in its reading view. Only source records become stars.
   Each anchor receives a world-space position once per layout, independent of camera motion. */
window.createAtlasLayout = function ({engine,nodes,domains,children,parents,related,links,rep,appearance,clamp}) {
  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  // u, v are the anchor coordinates; bearing guides the outward fork of each constellation.
  const anchors = {
    ai:        {u:.470,v:.466,mu:.32,mv:.432,bearing:25},
    data:      {u:.258,v:.250,mu:.25,mv:.198,bearing:218},
    compute:   {u:.196,v:.545,mu:.25,mv:.682,bearing:154},
    robot:     {u:.697,v:.281,mu:.66,mv:.286,bearing:318},
    trust:     {u:.482,v:.166,mu:.57,mv:.103,bearing:279},
    climate:   {u:.791,v:.573,mu:.71,mv:.545,bearing:7},
    materials: {u:.647,v:.794,mu:.69,mv:.800,bearing:46},
    finance:   {u:.368,v:.759,mu:.37,mv:.889,bearing:104}
  };
  function unitHash(text) {
    let value = 2166136261;
    for (const c of text) value = Math.imul(value ^ c.charCodeAt(0), 16777619);
    return (value >>> 0) / 4294967296;
  }
  const unique = list => [...new Map(list.map(n => [n.id,n])).values()];
  const radians = deg => deg * DEG;
  const centered = (i,n) => n <= 1 ? 0 : i/(n-1)-.5;
  function groupAnchor(domain,i,compact) {
    const a = anchors[domain.id];
    if (a) return {u:compact?a.mu:a.u,v:compact?a.mv:a.v,angle:radians(a.bearing)};
    const angle = TAU * (i+.4)/Math.max(1,domains.length);
    return {u:.49+Math.cos(angle)*.34,v:.51+Math.sin(angle)*.35,angle};
  }

  return function arrange(state,box) {
    const w=box.width, h=box.height, portrait=w/h<.92, compact=portrait || w<540;
    const position=new Map(), tags=[], notes=[], packed=new Map();
    const currentDomain=nodes.get(state.domainId), currentDirection=nodes.get(state.directionId);
    const selected=nodes.get(state.selectedId);
    const path=new Set([state.domainId,state.directionId,state.selectedId].filter(Boolean));
    const neighbours=new Set(path);
    if(selected) for(const e of related(selected.id)){neighbours.add(e.from);neighbours.add(e.to);}

    function at(x,y,depth) {
      // Intersect the pixel's projection ray with a plane perpendicular to the camera.
      // Using view-depth instead of a fixed horizontal floor keeps tall-phone constellations
      // well within orbit range and preserves a genuine foreground and background.
      const px=box.left+x,py=box.top+y;
      const low=engine.unprojectPlane(px,py,0), high=engine.unprojectPlane(px,py,8);
      const a=engine.project(low.x,low.y,low.z).depth,b=engine.project(high.x,high.y,high.z).depth;
      const t=Math.abs(b-a)>.000001?(depth-a)/(b-a):0;
      return {x:low.x+(high.x-low.x)*t,y:low.y+(high.y-low.y)*t,z:low.z+(high.z-low.z)*t};
    }
    const marginX=Math.min(36,Math.max(12,w*.035));
    const marginY=Math.min(32,Math.max(12,h*.043));
    function add(n,x,y,depth,rad,tag,options={}) {
      if(!n || packed.has(n.id))return;
      packed.set(n.id,{n,x:clamp(x,marginX,w-marginX),y:clamp(y,marginY,h-marginY),depth,rad,tag,options});
    }
    function note(text,u,v,depth=0){notes.push({text,anchor:at(u*w,v*h,depth)});}
    function appendTag(point) {
      const {n,tag,options}=point;
      if(!tag)return;
      tags.push({id:n.id,n,style:tag,align:options.align||'side',maxW:options.maxW||150,
        note:options.note||null,priority:options.priority||0});
    }
    function materialize() {
      // Only relax almost-coincident stars, locally and deterministically, at layout time.
      // Domain anchors and named branch nodes retain their established locations.
      const points=[...packed.values()];
      for(let pass=0;pass<6;pass++) for(let i=0;i<points.length;i++) {
        const p=points[i];if(p.options.fixed)continue;
        for(let j=0;j<i;j++){
          const q=points[j],dx=p.x-q.x,dy=p.y-q.y;
          const minDist=p.rad+q.rad+(compact?2.2:3.7),dist=Math.hypot(dx,dy);
          if(dist>=minDist)continue;
          const angle=dist>.01?Math.atan2(dy,dx):TAU*unitHash(p.n.id);
          const step=(minDist-dist)*.84;
          p.x=clamp(p.x+step*Math.cos(angle),marginX,w-marginX);
          p.y=clamp(p.y+step*Math.sin(angle),marginY,h-marginY);
        }
      }
      for(const point of points){
        const {n,x,y,depth,rad,options}=point;
        const solid={id:n.id,...at(x,y,depth),kind:n.kind,size:rad*100/w,
          color:appearance(n.kind,n.id),active:Boolean(options.active),muted:Boolean(options.muted)};
        position.set(n.id,solid);appendTag(point);
      }
    }
    function worldDepth(x,y,id){
      return clamp((.51-y/h)*33+(x/w-.49)*5+(unitHash(id)-.5)*6,-20,20);
    }
    function branches(direction){
      return unique([...children(direction.id,'indexed-person'), ...children(direction.id,'primary')]);
    }
    function satellites(direction,x,y,heading,spread,view,domain){
      const leaves=branches(direction), n=leaves.length;
      const reps=new Set([...rep(direction,'project'),...rep(domain,'project')].map(item=>item.id));
      leaves.forEach((leaf,i)=>{
        const seed=unitHash(leaf.id),t=centered(i,n);
        // A curved fork around each direction. A dense fork gets two staggered arcs.
        const lane=n>5?i%2:0, angle=heading+t*(n===2?1.72:2.75)+(seed-.5)*.30;
        const radius=spread*(.62+.28*seed+.21*lane+.115*Math.abs(t)*2);
        const lx=x+Math.cos(angle)*radius,ly=y+Math.sin(angle)*radius*(portrait?1.06:.76);
        const isProject=leaf.kind==='project';
        const representative=isProject && reps.has(leaf.id);
        let style=null, priority=10;
        if(view==='domain'&&representative){style='cluster';priority=40;}
        else if(view==='overview'&&isProject&&domain.representativeProjectIds?.[0]===leaf.id &&
          (!compact||domain.id==='ai'||domain.id==='data')){style='cluster';priority=30;}
        else if(state.all){style='lod';priority=isProject?19:12;}
        const radiusPx=view==='overview'?(isProject?3.5:2.7):(isProject?5.1:3.6);
        add(leaf,lx,ly,worldDepth(lx,ly,leaf.id),compact?radiusPx*.79:radiusPx,style,{
          priority,maxW:compact?104:144,align:lx/w>.79?'left':'below'
        });
      });
    }
    function overview() {
      const galaxyUnit=compact?Math.min(w*.145,h*.090):Math.min(w*.115,h*.205);
      domains.forEach((d,i)=>{
        const group=groupAnchor(d,i,compact), rootX=group.u*w,rootY=group.v*h;
        const dirs=children(d.id,'contains'), people=dirs.flatMap(r=>children(r.id,'indexed-person'));
        const records=dirs.flatMap(r=>children(r.id,'primary'));
        const units=(.66+Math.min(.43,(dirs.length+people.length+records.length)*.016))*galaxyUnit;
        const rootRadius=(compact?6.1:7.5)+Math.min(compact?2.6:3.8,Math.sqrt(dirs.length+records.length)*.82);
        add(d,rootX,rootY,worldDepth(rootX,rootY,d.id),rootRadius,'domain',{
          fixed:true,priority:86,maxW:compact?144:205,align:group.u>.74?'left':'side'
        });
        const fan=dirs.length===1?0:Math.min(5.15,1.32*dirs.length);
        dirs.forEach((direction,j)=>{
          const t=centered(j,dirs.length);
          const angle=group.angle+t*fan+(unitHash(direction.id)-.5)*.24;
          const reach=(.45+.21*unitHash(d.id+direction.id)+Math.min(.20,branches(direction).length*.014))*units;
          const x=rootX+Math.cos(angle)*reach,y=rootY+Math.sin(angle)*reach*(compact?1.04:.78);
          add(direction,x,y,worldDepth(x,y,direction.id),compact?3.45:4.9,state.all?'cluster':null,{
            priority:43,maxW:compact?118:163,align:x/w>.77?'left':'below'
          });
          satellites(direction,x,y,angle,units*(dirs.length===1 ? 0.71:.53),'overview',d);
        });
      });
    }
    function peripheralContext(domain) {
      const rest=domains.filter(d=>d.id!==domain.id);
      const arc=compact?[272,300,334,23,65,112,204]:[261,305,340,32,78,143,198];
      rest.forEach((d,i)=>{
        const angle=radians(arc[i]??i*360/rest.length);
        const x=(.50+.448*Math.cos(angle))*w,y=(.52+.423*Math.sin(angle))*h;
        add(d,x,y,-16+unitHash(d.id)*4,compact?2.9:4.1,null,{muted:true});
      });
    }
    function domainView(domain) {
      const dirs=children(domain.id,'contains'), n=dirs.length;
      const rootX=(n===1 ? 0.345:.475)*w,rootY=(n===1 ? 0.43:.49)*h;
      add(domain,rootX,rootY,4,compact?8.2:11.2,'path',{priority:98,fixed:true,active:true,maxW:compact?140:220});
      const bearings=n<=2?[-8,150]:n===3?[-60,28,159]:n===5?[-135,-56,11,84,172]:[-147,-83,-23,42,110,175];
      dirs.forEach((r,i)=>{
        const angle=radians(bearings[i]??(i*360/n-115)), variance=unitHash(r.id)-.5;
        const dx=(n===1 ? 0.19:n===2 ? 0.245:.275+variance*.065)*w;
        const dy=(n===1 ? 0.12:.267+variance*.077)*h;
        const x=rootX+Math.cos(angle)*dx,y=rootY+Math.sin(angle)*dy;
        add(r,x,y,worldDepth(x,y,r.id),compact?5.1:7.1,'direction',{
          priority:79,fixed:true,active:true,maxW:compact?Math.min(150,w*.35):Math.min(220,w*.22),align:x/w>.72?'left':'side'
        });
        if(n===1) {
          const leaves=branches(r),total=leaves.length;
          leaves.forEach((leaf,j)=>{
            const a=radians(-97+(total<=1?0:j/(total-1)*198));
            const rad=(.216+.086*unitHash(leaf.id));
            const xx=x+w*rad*Math.cos(a),yy=y+h*(.288+.1*unitHash(leaf.id))*Math.sin(a);
            const featured=rep(r,'project').some(p=>p.id===leaf.id);
            add(leaf,xx,yy,worldDepth(xx,yy,leaf.id),leaf.kind==='person'?(compact?3.8:5):(compact?5:6.2),featured?'cluster':null,{
              priority:35,align:xx/w>.76?'left':'below',maxW:137
            });
          });
        } else {
          const extent=Math.min(w*(compact ? 0.17:.092),h*(compact ? 0.105:.165));
          satellites(r,x,y,angle,extent,'domain',domain);
        }
      });
      peripheralContext(domain);
    }
    function directionView(domain,direction) {
      const isNarrow=w<580, tiny=isNarrow && h<425;
      const persons=children(direction.id,'indexed-person');
      const works=children(direction.id,...(state.cross?['primary','secondary']:['primary']));
      if(selected?.kind==='project'){
        works.push(selected);persons.push(...parents(selected.id,'person-project'));
      } else if(selected?.kind==='person'){
        persons.push(selected);works.push(...children(selected.id,'person-project'));
      }
      const members=unique(persons), results=unique(works);
      const root=isNarrow?{x:.26,y:.102}:{x:.43,y:.105};
      const core=isNarrow?{x:.44,y:.252}:{x:.49,y:.468};
      add(domain,root.x*w,root.y*h,6,compact?6.5:9.3,'path',{fixed:true,priority:95,maxW:compact?134:212});
      add(direction,core.x*w,core.y*h,9,compact?7:9.1,'path',{fixed:true,priority:98,active:true,maxW:compact?140:210});
      // Different bearings identify the two parallel entity kinds. A project remains accessible
      // without going through a person; cross-links are added only from evidence records below.
      function fan(list,kind) {
        if(!list.length){note(kind==='person'?'相关人员待补充':'成果待补充',kind==='person'?.18:.67,.61);return;}
        list.forEach((n,i)=>{
          const scale=list.length,t=centered(i,scale),seed=unitHash(n.id);
          let u,v,align='side',width;
          if(isNarrow) {
            if(kind==='person'){
              const cols=scale>3?Math.min(3,Math.max(2,Math.floor(w/123))):scale, rows=Math.ceil(scale/cols);
              const row=Math.floor(i/cols), col=i%cols, inRow=Math.min(cols,scale-row*cols);
              const step=Math.min(.765/Math.max(1,inRow-1),.34);
              u=.48+(col-(inRow-1)/2)*step+(seed-.5)*.027 - (row%2)*.026;
              v=rows===1 ? 0.49:.375+row/(rows-1)*.30;
              v+=Math.abs(col-(inRow-1)/2)*.025+(seed-.5)*.012;
              width=Math.min(134,cols>1?w*.30:w*.56);
            }else{
              const cols=Math.min(2,scale),rows=Math.ceil(scale/cols),row=Math.floor(i/cols),col=i%cols;
              u=cols===1 ? 0.54:col===0 ? 0.25:.70;
              v=(members.length>3 ? 0.825:.67)+(rows>1?row/(rows-1)*.12:0)+(col===0 ? 0.012:-.026);
              width=Math.min(166,w*.41);
            }
            if(u>.7 || (u>.55&&kind==='project'))align='below';
          }else{
            const pupil=kind==='person';
            const span=pupil?Math.min(158,Math.max(70,(scale-1)*29)):Math.min(144,Math.max(57,(scale-1)*32));
            const angle=radians((pupil?180:0)+t*span);
            const wave=scale>=5?(i%2 ? 0.78:1):.94;
            const rx=(pupil ? 0.375:.336)*wave;
            u=core.x+Math.cos(angle)*rx;
            v=core.y+Math.sin(angle)*(.365+(seed-.5)*.065)*(.78+.22*wave);
            width=Math.min(pupil?163:208,w*(pupil ? 0.16:.192));
            if(!pupil&&u>.74)align='left';
          }
          const priority=n.id===selected?.id?120:neighbours.has(n.id)?94:72;
          const size=kind==='person'?(isNarrow?4.6:5.8):(isNarrow?5.8:6.8);
          add(n,u*w,v*h,worldDepth(u*w,v*h,n.id)+(kind==='person'?-1.8:1.8),
            selected?.id===n.id?size+2:size,kind,{priority,align,maxW:width,
              note:isNarrow?'compact':null,muted:!!selected&&!neighbours.has(n.id),active:!!selected&&neighbours.has(n.id)});
        });
      }
      fan(members,'person');fan(results,'project');
      if(!tiny){
        const siblings=children(domain.id,'contains').filter(n=>n.id!==direction.id);
        siblings.forEach((n,i)=>{
          const x=(.58+i*.063)*w,y=(.145+Math.sin(i*1.4)*.026)*h;
          add(n,x,y,-12+i,compact?2.8:4.2,null,{muted:true});
        });
      }
    }
    if(currentDirection && currentDomain) directionView(currentDomain,currentDirection);
    else if(currentDomain)domainView(currentDomain);
    else overview();
    materialize();
    const edges=[];
    for(const e of links){
      if(!position.has(e.from)||!position.has(e.to))continue;
      if(e.type==='secondary'&&!state.cross)continue;
      // Full view exposes all source-backed person–result roles; the overview prioritises
      // the membership skeleton and a few illustrative, same-constellation links.
      if(e.type==='person-project'){
        const person=nodes.get(e.from),work=nodes.get(e.to),owner=nodes.get(work?.domainId);
        if(selected && !path.has(e.from)&&!path.has(e.to))continue;
        if(!currentDomain&&!state.all && (!owner?.representativeProjectIds.includes(work.id) || !work.representativePersonIds.includes(person.id) || person.domainId!==work.domainId))continue;
      }
      const active=selected?e.from===selected.id||e.to===selected.id||path.has(e.from)&&path.has(e.to):
        currentDirection?e.from===currentDirection.id||e.to===currentDirection.id:
        currentDomain?e.from===currentDomain.id:false;
      const color=e.type==='secondary'?'#ab92c3':e.type==='person-project'?'#c7a572':
        active?'#bdd0e4':appearance('domain',nodes.get(e.from)?.domainId||nodes.get(e.to)?.domainId||e.from);
      edges.push({id:e.id,from:e.from,to:e.to,kind:e.type,color,active,dashed:e.type==='secondary',evidence:e.evidence});
    }
    return {plates:[],solids:[...position.values()],position,tags,notes,edges};
  };
};
