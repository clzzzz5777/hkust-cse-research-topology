/* The overview groups records by their primary directions. A role is shown only
   when a person-project edge exists. Layout geometry carries no other meaning. */
(() => {
  'use strict';
  if (!window.AtlasIndex) return;
  const {records, groups, byDirection, entries} = window.AtlasIndex;
  const get = id => records.get(id);
  const $ = id => document.getElementById(id);
  const frame = $('tree-frame');
  const tree = $('tree');
  const space = $('tree-space');
  const modes = $('tree-modes');
  const area = $('tree-area');
  const applications = window.ATLAS_APPLICATIONS;
  const roles = window.LAYER_ATLAS.relations.filter(edge => edge.type==='person-project');
  const order = ['climate','theory','ai','perception','systems','data','materials','finance'];
  const colors = {ai:'#6950c5',perception:'#088a88',systems:'#3566c8',data:'#287c9b',theory:'#9e6725',climate:'#21845f',finance:'#b65977',materials:'#8856ae'};
  const tone = group => colors[group.id.slice(5)] || '#3f61b0';
  const subjects = [...groups].sort((a,b)=>order.indexOf(a.id.slice(5))-order.indexOf(b.id.slice(5)));
  const kindNames = {person:'教授',project:'项目与成果',application:'应用场景'};
  const count = kind => entries.filter(n=>n.kind===kind).length;
  const compact = n => n.shortTitle||n.title;
  const defaultState = () => ({scope:null,selected:null,mode:'all',lane:'person',zoom:1,x:0,y:0});
  let state = defaultState();
  let trail = [];
  let priorWidth = 0;
  let active = false;
  let logicalWidth = 0;
  let logicalHeight = 0;
  let fit = 1;
  const ui = () => window.AtlasUI;

  function make(tag, css, text) {
    const el = document.createElement(tag);
    if (css) el.className=css;
    if (text!=null) el.textContent=text;
    return el;
  }
  function symbol(name) {
    const span=make('span');
    if(window.AtlasSubjectIcons?.[name]){
      span.className='tree-symbol';
      span.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+window.AtlasSubjectIcons[name]+'</svg>';
    } else ui().icon(span,name);
    return span;
  }
  function button(css, text, action, title) {
    const b=make('button',css,text);
    if(title) b.title=title;
    b.onclick=action;
    return b;
  }
  function local(n){
    return n.local ? ' · 本机补录' : '';
  }
  function itemButton(n,css,text){
    const b=button(css,text,()=>locate(n.id),n.title+local(n));
    b.dataset.id=n.id;
    if(n.local) b.append(make('small','local-tag','本机'));
    if(n.id===state.selected)b.setAttribute('aria-current','true');
    return b;
  }
  const student = n => n.category==='学生团队项目';
  const shape = n => student(n)?'student':n.kind==='person'?'person':n.kind==='application'?'target':'box';
  function remember(origin='topology'){
    trail.push({...state,x:frame.scrollLeft,y:frame.scrollTop,origin});
    if(trail.length>100)trail.shift();
  }
  function home() {
    trail=[];
    state=defaultState();
    render();
  }
  function back() {
    const previous=trail.pop();
    if(!previous) return home();
    const {origin,...saved}=previous;
    state=saved;
    render(true);
    if(origin!=='topology')ui().switchView(origin);
  }
  function dismiss(){
    if(trail.at(-1)?.origin!=='topology' && trail.length)return back();
    while(trail.at(-1)?.selected && trail.at(-1)?.scope===state.scope)trail.pop();
    if(trail.at(-1)?.scope===state.scope)return back();
    state.selected=null;
    render();
  }
  function locate(id,origin='topology') {
    const n=get(id);
    if (!n) return home();
    const leaf=Object.hasOwn(kindNames,n.kind);
    const current=get(state.scope);
    let scope=id;
    if(leaf) {
      const fromHere=current?.kind==='direction' && n.directionIds.includes(current.id);
      scope=fromHere?current.id:n.primaryDirectionId||n.directionIds[0];
    }
    if(state.scope===scope && state.selected===(leaf?id:null) && origin==='topology') return;
    remember(origin);
    state={...defaultState(),scope,selected:leaf?id:null,lane:leaf?n.kind:'person'};
    render();
    if (leaf) {
      const item=tree.querySelector('[aria-current="true"]');
      if (!item)return;
      const box=item.getBoundingClientRect();
      const viewport=frame.getBoundingClientRect();
      if(box.bottom>viewport.bottom || box.top<viewport.top)frame.scrollTop+=box.top-viewport.top-40;
      if(box.right>viewport.right || box.left<viewport.left)frame.scrollLeft+=box.left-viewport.left-30;
    }
  }

  function toolbar(focus){
    const host=$('tree-path');
    host.replaceChildren();
    modes.hidden=!!focus;
    $('tree-star').hidden=!focus;
    if(!focus){
      for (const [kind,label] of [['discipline','学科'],['direction','方向'],['person','教授'],['project','项目与成果']]){
        const stat=make('span','tree-stat',label);
        stat.prepend(make('b','',count(kind)));
        host.append(stat);
      }
      for (const b of modes.children) b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode));
      return;
    }
    const prev=button('tree-prev','',back,'返回上一级');
    prev.setAttribute('aria-label','返回上一级');
    prev.append(symbol('back'));
    host.append(prev,button('crumb','全景',home));
    const path=byDirection.get(focus.id);
    const group=path?.group || get(focus.disciplineId);
    const pieces=[group, path?.section,focus].filter((n,i,a)=>n&&a.indexOf(n)===i);
    for(const n of pieces) {
      const current=n===focus;
      host.append(symbol('forward'),current?make('strong','',n.title):button('crumb',compact(n),()=>locate(n.id)));
    }
  }

  function heading(n) {
    const head=itemButton(n,'tree-subject');
    const people=new Set(n.directionIds.flatMap(id=>get(id).personIds));
    head.append(symbol(n.id));
    const name=make('span','');
    name.append(make('strong','',compact(n)),make('small','',n.directionIds.length+' 方向 · '+people.size+' 教授'));
    head.append(name);
    return head;
  }
  function peopleLine(dir, people, max){
    const line=make('div','byline');
    line.append(symbol('person'));
    for(const p of people.slice(0,max))line.append(itemButton(p,'inline-name',p.title));
    if(people.length>max)line.append(button('more-count','+'+(people.length-max),()=>locate(dir.id),'查看全部教授'));
    return line;
  }
  function miniProject(n, detailed) {
    const b=itemButton(n,'mini-output'+(student(n)?' student':''));
    const copy=make('span','');
    copy.append(make('strong','',compact(n)));
    const lead=student(n) && roles.find(r=>r.to===n.id && r.label==='项目牵头人');
    if(lead)copy.append(make('small','project-lead',get(lead.from).title+' · 项目牵头'));
    else if(detailed)copy.append(make('small','',n.subtitle || n.category));
    b.prepend(symbol(shape(n)),copy);
    return b;
  }
  function overviewDirection(d, siblings, mobile, tablet){
    const block=make('article','tree-branch');
    const title=itemButton(d,'branch-title',compact(d));
    title.append(symbol('forward'));
    block.append(title);
    if(mobile)return block;
    const people=d.personIds.map(get);
    const work=d.projectIds.map(get).sort((a,b)=>Number(student(b))-Number(student(a)));
    const showPeople=state.mode!=='project';
    const showWork=state.mode!=='person';
    if(tablet && state.mode==='all'){
      const line=make('div','tablet-sample');
      const lead=student(work[0]||{}) && roles.find(r=>r.to===work[0].id && r.label==='项目牵头人');
      if(lead)line.append(peopleLine(d,[get(lead.from)],1));
      else if(people.length)line.append(peopleLine(d,people.slice(0,1),1));
      if(work.length)line.append(miniProject(work[0],false));
      block.append(line);
      return block;
    }
    if(showPeople){
      const capacity=siblings<=2 ? 6:state.mode==='person'?4:2;
      const visible=people.slice(0,capacity);
      for(let i=0;i<visible.length;){
        const two=people[i].title.length<=4 && (people[i+1]?.title.length||0)<=4;
        const take=two?2:1;
        const last=i+take>=visible.length;
        block.append(peopleLine(d,people.slice(i,last?undefined:i+take),take));
        i+=take;
      }
      if(!people.length)block.append(make('p','tree-empty','教授待梳理'));
    }
    if(showWork) {
      const cap=siblings<=2 || !showPeople ? 4 : siblings>=5 ? 1 : 2;
      const list=make('div','outputs');
      for(const p of work.slice(0,cap))list.append(miniProject(p,siblings===1 || (!showPeople&&siblings<=2)));
      if(work.length>cap){
        const extra=work.length-cap;
        const more=button('more-work','+'+extra,()=>locate(d.id),'另有 '+extra+' 项，点击查看全部');
        more.setAttribute('aria-label','另有 '+extra+' 项，查看'+d.title+'全部成果');
        list.lastElementChild.classList.add('has-more');
        list.append(more);
      }
      if(!work.length)list.append(make('p','tree-empty','项目待梳理'));
      block.append(list);
    }
    return block;
  }
  function bundle(n, mobile, tablet){
    const branch=make('section','tree-column');
    branch.style.setProperty('--tone',tone(n));
    branch.dataset.count=n.directionIds.length;
    branch.append(heading(n));
    const children=make('div','twig');
    for(const id of n.directionIds)children.append(overviewDirection(get(id),n.directionIds.length,mobile,tablet));
    branch.append(children);
    return branch;
  }
  function rootNode(text, glyph) {
    const root=make('div','tree-root');
    root.append(symbol(glyph),make('strong','',text));
    return root;
  }
  function associated(record){
    const other=get(state.selected);
    if(!other || other===record) return '';
    const link=roles.find(r=>(r.from===record.id&&r.to===other.id)||(r.to===record.id&&r.from===other.id));
    if(link)return link.label+(link.local?' · 本机补录':'');
    if((other.kind==='application' && other.projectIds.includes(record.id))||
       (record.kind==='application' && record.projectIds.includes(other.id)))return '对应应用';
    return '';
  }
  function leafCard(n, full, dir){
    const b=itemButton(n,'tree-leaf '+n.kind+(student(n)?' student':''));
    const name=make('span','leaf-title');
    name.append(symbol(shape(n)),make('strong','',full?n.title:compact(n)));
    b.prepend(name);
    const relation=associated(n);
    if(relation) {
      b.classList.add('related');
      b.append(make('span','role-tag',relation));
    }
    if (n.kind==='person') {
      const text=full?(window.ATLAS_TAXONOMY.facultyTopics[n.id]?.keywords||[]).slice(0,3).join(' · '):n.nameEn;
      if(text && text!==n.title)b.append(make('span','leaf-desc',text));
    }
    if (n.kind==='project'){
      const kind=make('span','leaf-kind',(n.primaryDirectionId!==dir.id?'交叉方向 · ':'')+n.category);
      if(full)name.append(kind);
      else b.append(kind);
      const note=full?n.summary:n.subtitle;
      if(note)b.append(make('span','leaf-desc',note));
      if(full){
        const names=n.personIds.map(id=>get(id).title).join('、');
        b.append(make('span','leaf-meta',n.team||names||'团队待补充'),make('span','leaf-meta',n.stage||'阶段待核验'));
      }
    }
    if (n.kind==='application')b.append(make('span','leaf-desc',n.projectIds.filter(id=>dir.projectIds.includes(id)).map(id=>compact(get(id))).join(' · ')));
    return b;
  }
  function subTree(dir) {
    const branch=make('section','tree-column group-column');
    branch.style.setProperty('--tone',tone(byDirection.get(dir.id).group));
    const header=itemButton(dir,'tree-subject direction-title');
    header.append(make('strong','',dir.title),symbol('forward'));
    const listing=make('div','twig');
    for(const ids of [dir.personIds,dir.projectIds]){
      for(const id of ids)listing.append(leafCard(get(id),false,dir));
    }
    if(!dir.projectIds.length)listing.append(make('p','tree-empty','项目待梳理'));
    branch.append(header,listing);
    return branch;
  }
  function lane(kind,items,dir){
    const column=make('section','tree-column lane '+kind);
    const label=make('div','tree-subject');
    label.append(symbol(shape({kind})),make('strong','',kindNames[kind]),make('small','',items.length));
    const listing=make('div','twig');
    for (const n of items)listing.append(leafCard(n,true,dir));
    if(!items.length)listing.append(make('p','tree-empty','本期资料尚未收录'));
    column.append(label,listing);
    return column;
  }

  // Geometry is measured before scaling so the connection ends stay on each
  // node after zoom, panel changes, font substitution or a viewport resize.
  function connect(root, row){
    const columns=[...row.children];
    const visible=columns.filter(c=>c.offsetTop===columns[0].offsetTop);
    const sourceX=root.offsetLeft+root.offsetWidth/2;
    const sourceY=root.offsetTop+root.offsetHeight-1;
    const wires=document.createElementNS('http://www.w3.org/2000/svg','svg');
    wires.setAttribute('width',tree.offsetWidth);
    wires.setAttribute('height',row.offsetTop+5);
    wires.setAttribute('aria-hidden','true');
    wires.classList.add('branches');
    visible.forEach((column,i)=>{
      const targetX=row.offsetLeft+column.offsetLeft+column.offsetWidth/2;
      const targetY=row.offsetTop+column.offsetTop+2;
      const originX=sourceX+((i+.5)/visible.length-.5)*Math.min(115,root.offsetWidth*.76);
      const path=document.createElementNS(wires.namespaceURI,'path');
      const bend=(targetY-sourceY)*.65;
      path.setAttribute('d','M'+originX+' '+sourceY+' C'+originX+' '+(sourceY+bend)+' '+targetX+' '+(targetY-bend)+' '+targetX+' '+targetY);
      path.setAttribute('stroke',getComputedStyle(column).getPropertyValue('--tone'));
      wires.append(path);
    });
    tree.prepend(wires);
  }
  function layout(focus) {
    const phone=frame.clientWidth<630;
    const tablet=!phone && frame.clientWidth<1120;
    const mode=!focus?'overview':focus.kind==='direction'?'direction':'group';
    tree.className='tree-'+mode;
    tree.classList.toggle('phone',phone);
    tree.classList.toggle('tablet',tablet);
    tree.classList.toggle('sparse',state.mode!=='all');
    tree.replaceChildren();
    const row=make('div','tree-row');
    let root;
    let cols;
    if(mode==='overview'){
      root=rootNode('HKUST CSE','tree');
      const ordered=phone||tablet?groups:subjects;
      for(const n of ordered)row.append(bundle(n,phone,tablet));
      cols=phone?2:tablet?4:groups.length;
    }else if(mode==='group'){
      root=rootNode(focus.title,focus.disciplineId||focus.id);
      for(const id of focus.directionIds)row.append(subTree(get(id)));
      cols=Math.min(row.children.length,phone?1:tablet?3:5);
    }else{
      root=rootNode(focus.title,'tree');
      row.append(lane('person',focus.personIds.map(get),focus));
      const outputs=[...focus.projectIds,...(focus.secondaryProjectIds||[])];
      row.append(lane('project',outputs.map(get),focus));
      row.append(lane('application',applications.filter(n=>n.projectIds.some(id=>focus.projectIds.includes(id))),focus));
      if(phone){
        const tabs=make('div','mobile-lanes');
        for(const column of row.children){
          const kind=Object.keys(kindNames).find(key=>column.classList.contains(key));
          const tab=button('','',()=>{
            state.lane=kind;
            frame.scrollTop=0;
            layout(focus);
            scaleTo(fit);
          });
          tab.textContent=kindNames[kind]+' '+column.querySelector('small').textContent;
          tab.setAttribute('aria-pressed',String(state.lane===kind));
          tabs.append(tab);
          column.hidden=state.lane!==kind;
        }
        root=tabs;
      }
      cols=phone?1:3;
    }
    row.style.setProperty('--cols',cols);
    const min=phone||tablet?0:mode==='overview'?1340:mode==='direction'?880:cols*218;
    const max=mode==='overview'?1750:mode==='direction'?1370:cols*390;
    tree.style.width=Math.min(max,Math.max(min,frame.clientWidth))+'px';
    tree.append(root,row);
    if(!phone || mode==='overview')connect(root,row);
    logicalWidth=tree.offsetWidth;
    logicalHeight=tree.offsetHeight;
    fit=Math.min(1,frame.clientWidth/logicalWidth);
    if(!focus)fit=Math.max(phone ? .92 : .72,Math.min(fit,frame.clientHeight/logicalHeight));

  }
  function scaleTo(scale){
    state.zoom=scale;
    tree.style.transform='scale('+scale+')';
    space.style.width=Math.round(logicalWidth*scale)+'px';
    space.style.height=Math.round(logicalHeight*scale)+'px';
    $('tree-scale').textContent=Math.round(scale*100)+'%';
    $('tree-out').disabled=scale<=.4;
    $('tree-in').disabled=scale>=2;
  }
  function zoom(scale, cx=frame.clientWidth/2,cy=frame.clientHeight/2){
    const x=(frame.scrollLeft+cx-space.offsetLeft)/state.zoom;
    const y=(frame.scrollTop+cy)/state.zoom;
    scaleTo(Math.min(2,Math.max(.4,scale)));
    frame.scrollLeft=x*state.zoom+space.offsetLeft-cx;
    frame.scrollTop=y*state.zoom-cy;
  }
  function render(restore=false){
    if(!active)return;
    const focus=get(state.scope);
    ui().showRecord(state.selected);
    toolbar(focus);
    priorWidth=area.clientWidth;
    lastHeight=frame.offsetHeight;
    layout(focus);
    scaleTo(restore||state.zoom!==1?state.zoom:fit);
    frame.scrollTo(state.x,state.y);
  }
  function refreshSize(){
    if(!active || !area.clientWidth)return;
    if(priorWidth===area.clientWidth && frame.offsetHeight===lastHeight)return;
    lastHeight=frame.offsetHeight;
    priorWidth=area.clientWidth;
    layout(get(state.scope));
    scaleTo(fit);
  }
  let lastHeight=0;
  new ResizeObserver(refreshSize).observe(frame);
  for(const b of modes.children)b.onclick=()=>{
    if(state.mode===b.dataset.mode)return;
    remember();
    state.mode=b.dataset.mode;
    state.zoom=1;
    state.x=state.y=0;
    render();
  };
  $('tree-star').onclick=()=>ui().openStar(state.selected||state.scope,state.scope);
  $('tree-out').onclick=()=>zoom(state.zoom/1.18);
  $('tree-in').onclick=()=>zoom(state.zoom*1.18);
  $('tree-scale').onclick=()=>zoom(Math.abs(state.zoom-1)<.01?fit:1);
  $('tree-fit').onclick=()=>{scaleTo(fit);frame.scrollTo(0,0);};
  frame.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey){
      event.preventDefault();
      const rect=frame.getBoundingClientRect();
      zoom(state.zoom*Math.exp(-event.deltaY*.009),event.clientX-rect.left,event.clientY-rect.top);
    }
  },{passive:false});
  let drag=null;
  frame.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch'||event.button!==0)return;
    drag={x:event.clientX,y:event.clientY,left:frame.scrollLeft,top:frame.scrollTop};
  });
  frame.addEventListener('pointermove',event=>{
    if(!drag || !event.buttons)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)>5){
      drag.moved=true;
      frame.setPointerCapture(event.pointerId);
      frame.classList.add('panning');
    }
    if(drag.moved){
      frame.scrollTop=drag.top-dy;
      frame.scrollLeft=drag.left-dx;
    }
  });
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>{
    drag=null;
    frame.classList.remove('panning');
  });
  window.AtlasTopology={
    open(){active=true;$('topology').hidden=false;render();},
    close(){
      state.x=frame.scrollLeft;
      state.y=frame.scrollTop;
      active=false;
      $('topology').hidden=true;
      ui().showRecord(null);
    },
    locate,back,dismiss,home
  };
})();
