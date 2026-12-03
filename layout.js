'use strict';
/* Stable world anchors for the three levels. The layout is rebuilt on scope or viewport changes only. */
window.createAtlasLayout = function ({engine,nodes,domains,children,parents,related,links,rep,appearance,clamp,mix}) {
  return function arrange(state,box){
    const w=box.width,h=box.height, small=w<510;
    const plates=[], solids=[], position=new Map(), notes=[], tags=[];
    const at=(u,v,y)=>engine.unprojectPlane(box.left+u*w,box.top+v*h,y);
    // The world-space unit scale preserves a legible model size at smaller widths.
    const mul=clamp(1340/w,.83,2.65);const cube=(size)=>size*mul;
    const pin=(n,u,v,y,size,style,options={})=>{
      if(!n||position.has(n.id))return;
      const xyz=at(u,v,y), m={id:n.id,...xyz,kind:n.kind,color:appearance(n.kind,n.id),size:cube(size),active:false,muted:false,...options};
      delete m.label;position.set(n.id,m);solids.push(m);
      if(style)tags.push({id:n.id,style,n,priority:options.priority||0, maxW:options.maxW, align:options.align||'side',note:options.note});
    };
    function plate(id,u,v,y,width,depth,color){
      const middle=at(u,v,y), left=at(u-width/2,v,y), right=at(u+width/2,v,y);
      const far=at(u,v-depth/2,y),near=at(u,v+depth/2,y);
      plates.push({id,...middle,w:Math.abs(right.x-left.x),d:Math.abs(near.z-far.z),h:cube(.52),color});
    }
    function note(text,u,v,y){notes.push({text,anchor:at(u,v,y)});}
    const d=nodes.get(state.domainId), r=nodes.get(state.directionId), selected=nodes.get(state.selectedId);
    const path=new Set([state.domainId,state.directionId,state.selectedId].filter(Boolean)), direct=new Set(path);
    if(selected)for(const rel of related(selected.id)){direct.add(rel.from);direct.add(rel.to)}
    const upper=13,mid=1,lower=-12;
    const overview=!d;
    const anchorColor='#1f3047', middleColor='#1b2d42', lowColor='#202d43';
    if(overview){
      let cols=small?2:4, rows=Math.ceil(domains.length/cols);
      const topStart=small ? 0.065:.135, topEnd=small ? 0.445:.322;
      plate('upper',.50,(topStart+topEnd)/2+.015,upper,.86,topEnd-topStart+(small ? 0.085:.115),anchorColor);
      domains.forEach((n,i)=>{
        let col=i%cols,row=Math.floor(i/cols);
        // Labels sit beside each three-dimensional module. Each module occupies a fixed cell.
        const u=(small ? 0.092:.101)+col*(small ? 0.467:.224),v=mix(topStart,topEnd,row/(rows-1)||0);
        pin(n,u,v,upper,small ? 0.48:.86,'domain',{maxW:Math.min(214,w*(small ? 0.348:.170)),priority:70});
      });
      const my=small ? 0.62:.565, ly=small ? 0.855:.823;
      plate('mid',.51,my,mid,.85,small ? 0.060:.083,middleColor);
      plate('lower',.52,ly,lower,.86,small ? 0.07:.09,lowColor);
      note('L2  /  研究方向',.105,my-(small ? 0.061:.088),mid);
      note('L3  /  研究人员与成果',.115,ly-(small ? 0.064:.092),lower);
      if(!small)note('L1  /  技术领域',.099,.018,upper);
      domains.forEach((domain,i)=>{
        const span=.84/domains.length, center=.094+(i+.5)*span;
        const sub=children(domain.id,'contains');
        const wk=sub.flatMap(x=>children(x.id,'primary'));
        const pp=sub.flatMap(x=>children(x.id,'indexed-person'));
        const leaves=state.all?[...pp,...wk]:[...rep(domain,'person'),...wk];
        const offset=(j,num,maxCols)=>{let c=Math.min(maxCols,num),row=(j/c)|0,cn=Math.min(c,num-row*c);return {x:((j%c)-(cn-1)/2)*Math.min(span/(c+.6),.024),v:(row-(Math.ceil(num/c)-1)/2)*.021}};
        const directionRep=sub.find(s=>(s.representativeProjectIds||[]).some(id=>(domain.representativeProjectIds||[]).includes(id)))||sub[0];
        sub.forEach((n,j)=>{const off=offset(j,sub.length,3);pin(n,center+off.x,my+off.v,mid,small ? 0.19:.49,(n===directionRep&&(!small||i%2===0))?'cluster':state.all?'lod':null,{maxW:w*span*(small?1.87:1.18),align:'below',priority:16,note:sub.length>1?'等 '+sub.length+' 个方向':''})});
        const representatives=domain.representativeProjectIds||[];
        leaves.forEach((n,j)=>{const off=offset(j,leaves.length,state.all?5:4);pin(n,center+off.x,ly+off.v,lower,state.all?(small ? 0.13:.26):(small ? 0.18:.44),n.id===representatives[0]&&(!small||i%2===0)?'cluster':state.all?'lod':null,{align:'below',maxW:w*span*(small?1.86:1.25),priority:11,note:!small?(state.all?pp.length+' 人 · ':'')+wk.length+' 项成果':''})});
      });
    }else{
      const sub=children(d.id,'contains');
      plate('upper',.51,.12,upper,.76,.095,anchorColor);
      // Other fields remain selectable as physical landmarks.
      const others=domains.filter(n=>n.id!==d.id);
      const otherPositions=[.16,.23,.30,.66,.73,.80,.87];
      others.forEach((n,i)=>pin(n,otherPositions[i],.117,upper,small ? 0.22:.41,null,{muted:true}));
      pin(d,small ? 0.34:.41,.117,upper,small ? 0.56:.84,'path',{priority:85,maxW:w*.37,active:true});
      note('L1  /  技术领域',.10,.025,upper);
      if(!r){
        const cols=small?2:Math.min(sub.length,3),rows=Math.ceil(sub.length/cols);
        const a=rows>1?(small ? 0.285:.36):.46,b=rows>1?(small ? 0.594:.590):a;
        plate('mid',.5,(a+b)/2+.02,mid,.84,b-a+(small ? 0.105:.14),middleColor);
        note('L2  /  研究方向',.092,a-(small ? 0.085:.102),mid);
        sub.forEach((n,i)=>{
          const row=Math.floor(i/cols),len=Math.min(cols,sub.length-row*cols),cw=Math.min(.75/len,small ? 0.45:.30);
          const u=.5-len*cw/2+(i%cols)*cw+cw*.16;
          pin(n,u,rows===1?a:mix(a,b,row/(rows-1)),mid,small ? 0.57:.87,'direction',{priority:66,active:true,maxW:Math.min(small?150:235,w*cw*.77)});
        });
        const works=sub.flatMap(s=>children(s.id,'primary'));
        const personList=sub.flatMap(s=>children(s.id,'indexed-person'));
        const leaves=[...personList,...works],colLimit=small?12:19;
        plate('lower',.51,.85,lower,.83,.082,lowColor);
        note('L3  /  '+personList.length+' 个人员条目  ·  '+works.length+' 组课题与成果',.11,.765,lower);
        leaves.forEach((n,j)=>{const cols=Math.min(colLimit,leaves.length),row=Math.floor(j/cols),num=Math.min(cols,leaves.length-row*cols);
          pin(n,.50+(j%cols-(num-1)/2)*Math.min(.74/(cols+.5),.067),.857+(row-(Math.ceil(leaves.length/cols)-1)/2)*.028,lower,small ? 0.19:.37,null,{muted:false});});
      }else{
        const dirY=.32;
        plate('mid',.50,dirY,mid,.70,.077,middleColor);
        note('L2  /  研究方向',.13,.222,mid);
        const siblings=sub.filter(n=>n.id!==r.id);
        siblings.forEach((n,i)=>{const slots=[.19,.26,.71,.78,.85];pin(n,slots[i],dirY,mid,small ? 0.23:.42,null,{muted:true})});
        pin(r,small ? 0.32:.395,dirY,mid,small ? 0.58:.85,'path',{priority:88,maxW:w*.42,active:true});
        let members=children(r.id,'indexed-person'), results=children(r.id,...(state.cross?['primary','secondary']:['primary']));
        if(selected?.kind==='project'&&!results.some(n=>n.id===selected.id))results.push(selected);
        if(selected){
          // If selected via a sourced cross-direction edge, include its counterpart.
          const p=parents(selected.id,'person-project');
          for (const n of p)if(!members.some(m=>m.id===n.id))members.push(n);
          if(selected.kind==='person')for(const n of children(selected.id,'person-project'))if(!results.some(m=>m.id===n.id))results.push(n);
        }
        const split=small ? 0.48:.51, first=.075,last=.94, groupGap=small ? 0.055:.052;
        const top=.56,bottom=.895;
        const cluster=(list,a,b,kind,heading)=>{
          const grpWidth=b-a;
          const cols=Math.max(1,Math.min(kind==='person'?3:2,Math.floor(grpWidth*w/(small?92:153)),list.length||1));
          const rows=Math.max(1,Math.ceil(list.length/cols)),step=rows<=1?0:Math.min((bottom-top)/(rows-1),.16);
          const crowded=(rows>=5&&h<730)||(w<540&&list.length>=5);
          const end=top+(rows-1)*step;
          plate('leaf-'+kind,(a+b)/2, (top+end)/2+.018,lower,grpWidth+.018,Math.max(.101,end-top+.104),lowColor);
          note('L3  /  '+heading+'  '+String(list.length).padStart(2,'0'),a,.438,lower);
          if(!list.length){note(kind==='person'?'相关人员待补充':'成果待补充',a,top,lower);return}
          list.forEach((n,i)=>{
            const row=Math.floor(i/cols), col=i%cols;
            const spread=grpWidth/cols;const size=small ? 0.41:(kind==='person'?.63:.72);
            pin(n,a+spread*(col+.09),top+row*step,lower,size,kind,{
              priority:n.id===selected?.id?100:60,active:!!selected&&direct.has(n.id),muted:!!selected&&!direct.has(n.id),
              maxW:Math.min(kind==='person'?160:232,spread*w-(small?12:21)),note:crowded?'compact':null});
          });
        };
        cluster(members,first,split-groupGap/2,'person','研究人员');cluster(results,split+groupGap/2,last,'project','课题与成果');
      }
    }
    const edges=links.filter(e=>position.has(e.from)&&position.has(e.to)).filter(e=>{
      if(e.type==='secondary'&&!state.cross)return false;
      if(e.type==='person-project')return Boolean(r) && (!selected||e.from===selected.id||e.to===selected.id);
      if(!d)return e.type==='contains'||e.type==='indexed-person'||e.type==='primary'||state.all;
      return e.type==='contains'?e.from===d.id:e.type==='indexed-person'||e.type==='primary'||e.type==='secondary';
    }).map(e=>{
      let active=selected?(e.from===selected.id||e.to===selected.id||path.has(e.from)&&path.has(e.to)):r?(e.from===r.id||e.to===r.id):d?e.from===d.id:false;
      return {id:e.id,from:e.from,to:e.to,kind:e.type,color:e.type==='person-project'?'#bba4e5':e.type==='secondary'?'#ab90d4':active?'#83c5e6':'#68849f',active,dashed:e.type==='secondary',evidence:e.evidence};
    });
    return {plates,solids,tags,notes,edges,position};
  };
};
