(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const iconPaths = {
    search:'<circle cx="10.5" cy="10.5" r="6.3"/><path d="m15.4 15.4 4.8 4.8"/>',
    fullscreen:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    unfullscreen:'<path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/>',
    back:'<path d="m14.5 5-7 7 7 7"/>', info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5m0-9v.1"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',play:'<path d="m7.5 4.5 12 7.5-12 7.5z" fill="currentColor" stroke="none"/>',
    pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',restart:'<path d="M4 9a8 8 0 1 1 .5 7M4 4v5h5"/>',
    network:'<path d="m6.3 7.6 9 2.6-4.2 7.3-4.8-9.9m4.8 9.9 8.2 1.2"/><circle cx="5" cy="7" r="2"/><circle cx="17" cy="10" r="2"/><circle cx="10" cy="18" r="2"/>',
    collapse:'<path d="M3 4h18v16H3zM9 4v16m8-11-3 3 3 3"/>',
    lookup:'<circle cx="9.5" cy="9.5" r="6"/><path d="m14 14 6 6m-13-9c1.5-2.3 3.5-2.3 5 0"/><circle cx="9.5" cy="7" r="1.3"/>',
    forward:'<path d="m9 5 7 7-7 7"/>',
    fields:'<circle cx="5" cy="6" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="18" r="1"/><path d="M10 6h10M10 12h8M10 18h9"/>',
    zenith:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m10 7h-3M12 22v-3M2 12h3"/>' ,
    target:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/><circle cx="12" cy="12" r="3"/>',
    legend:'<circle cx="5" cy="7" r="2"/><path d="M11 7h10M11 17h10m-16-3 3 3-3 3-3-3z"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    orbit:'<ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-28 12 12)"/><circle cx="12" cy="12" r="3.4"/>'
  };
  function icon(el, type) {
    el.dataset.icon = type;
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">'+(iconPaths[type]||'')+'</svg>';
  }
  document.querySelectorAll('[data-icon]').forEach(el => icon(el,el.dataset.icon));
  const node = (tag, text, className) => {
    const el = document.createElement(tag);
    if(text !== undefined && text !== null) el.textContent = String(text);
    if(className) el.className = className;
    return el;
  };
  const scene = () => window.AtlasScene;
  const data = window.LAYER_ATLAS;
  $('retry').onclick = () => location.reload();
  function fail(message) { $('error-message').textContent=message; $('scene-error').hidden=false; }
  if(!data || !Array.isArray(data.nodes) || !data.nodes.length) {
    fail('研究数据未能加载，请检查 atlas-data.js 后重新打开。'); return;
  }
  const kinds={domain:'技术领域',direction:'研究方向',person:'研究人员',application:'应用场景',project:'课题与成果'};
  const shortKind={domain:'领域',direction:'方向',person:'人员',application:'应用',project:'成果'};
  const entries=[...data.nodes,...(window.ATLAS_APPLICATIONS||[])];
  const records=new Map(entries.map(n=>[n.id,n]));
  const directions=data.nodes.filter(n=>n.kind==='direction');
  const neighbours = new Map();
  for (const rel of data.relations || []) {
    for(const id of [rel.from,rel.to]) { if(!neighbours.has(id)) neighbours.set(id,[]); neighbours.get(id).push(rel); }
  }
  const counts=Object.fromEntries(Object.keys(kinds).map(kind=>[kind,entries.filter(n=>n.kind===kind).length]));
  $('scope-stats').textContent=counts.direction+' 个研究方向 · '+counts.person+' 位研究人员 · '+counts.project+' 组课题与成果';
  const statsSentence=counts.direction+' 个原始研究方向，'+counts.person+' 个人员条目，'+counts.application+' 个应用场景，'+counts.project+' 组研究课题与成果。';
  let state={domainId:null,directionId:null,selectedId:null,all:false,cross:false,top:false,spin:false,canBack:false};
  let toastId = 0;
  function toast(text){ $('toast').textContent=text; $('toast').hidden=false; clearTimeout(toastId); toastId=setTimeout(()=>$('toast').hidden=true,2800); }
  function present(v){ if(v==null||v==='')return ''; if(Array.isArray(v))return v.map(present).filter(Boolean).join('、'); if(typeof v==='object')return v.title||v.label||''; return String(v); }
  function href(raw){ try{const u=new URL(raw);return /^(http|https):$/.test(u.protocol)?u.href:null;}catch{return null;} }
  function link(title, url){ const a=node('a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a; }
  function addSection(host,title){const s=node('section',null,'record-section');s.append(node('h3',title));host.append(s);return s;}
  const statusNames={verified:'已核实',stated_in_source:'原材料记载',pending:'待核验'};
  function sourcesTo(host, list){
    const seen=new Set();
    (list||[]).forEach(src=>{
      if(!src) return;
      const s=typeof src==='string' ? {title:src,url:href(src)} : src;
      const url=s.url && href(s.url);
      const page = s.page===undefined || s.page===null || s.page==='' ? '' : ' · 第 '+present(s.page)+' 页';
      const heading=s.title||s.fileName||s.file||(url?new URL(url).hostname:'来源记录');
      const name=heading+(page&&heading.includes('第')&&heading.includes('页')?'':page);
      const key=name+'|'+(url||'');if(seen.has(key))return;seen.add(key);
      const line=node('div',null,'source-item');
      if(url) line.append(link(name+' ↗',url)); else line.textContent=name;
      host.append(line);
    });
    if(!seen.size)host.append(node('p','来源待补充','muted'));
  }
  function openObject(id) { manual(); scene()?.go(id); }
  function jump(id,text){const b=node('button',text,'link-button');b.onclick=()=>openObject(id);return b;}
  function relationCard(n,rel){
    const other=records.get(rel.from===n.id?rel.to:rel.from);
    if(!other)return null;
    const d=node('details',null,'relation');
    d.append(node('summary',other.title+' · '+rel.label));
    if(rel.evidence)d.append(node('p',rel.evidence));
    if(rel.status)d.append(node('p',statusNames[rel.status]||rel.status,'muted'));
    if(rel.sources?.length)sourcesTo(d,rel.sources);
    d.append(jump(other.id,'定位到'+shortKind[other.kind]+' ↗'));return d;
  }
  function pairList(host,pairs){
    const dl=node('dl',null,'detail-key');
    pairs.forEach(([k,v])=>{dl.append(node('dt',k),node('dd',present(v)||'待核验'));});
    host.append(dl);
  }
  function getTitle(id){ return records.get(id)?.shortTitle || records.get(id)?.title || ''; }
  function drawDetail(n){
    const out=$('detail-content');out.replaceChildren();
    $('detail-kind').textContent=kinds[n.kind]+'资料';
    out.append(node('h2',n.title));
    const eng=n.englishName||n.nameEn||n.english||n.name_en || (n.kind==='person' && (n.aliases||[]).find(a=>typeof a==='string'&&/[a-z]{2}/i.test(a)));
    if(eng&&eng!==n.title)out.append(node('p',eng));
    const tags=node('div',null,'tagline');
    const category=present(n.category)||kinds[n.kind];
    tags.append(node('span',category));
    const dom=records.get(n.domainId); if(dom)tags.append(node('span',dom.shortTitle||dom.title));
    out.append(tags);
    if(n.kind==='project' && n.subtitle && n.subtitle!==n.title)out.append(node('p',n.subtitle));
    if(n.summary && n.summary!==n.subtitle)out.append(node('p',n.summary));
    if(n.kind==='application'){
      if(n.subtitle&&n.subtitle!==n.title)out.append(node('p',n.subtitle));
      const directionsSection=addSection(out,'关联研究方向');
      for(const id of n.directionIds||[]){const dir=records.get(id);if(dir)directionsSection.append(jump(id,dir.title));}
      const applicationsSection=addSection(out,'场景依据');
      for(const evidence of n.evidence||[]){
        const project=records.get(evidence.projectId);
        const item=node('div',null,'evidence-item');
        if(project)item.append(jump(project.id,project.title+' ↗'));
        if(evidence.text)item.append(node('p',evidence.text));
        const refs=(evidence.sourceIndices||[]).map(index=>n.sources?.[index]).filter(Boolean);
        if(refs.length){
          const cite=node('details',null,'relation');
          cite.append(node('summary','查看本条来源（'+refs.length+'）'));
          sourcesTo(cite,refs);item.append(cite);
        }
        applicationsSection.append(item);
      }
      if(!applicationsSection.querySelector('.evidence-item')){
        for(const id of n.projectIds||[]){const project=records.get(id);if(project)applicationsSection.append(jump(id,project.title));}
      }
      sourcesTo(addSection(out,'资料来源'),n.sources);
      $('detail').querySelector('.detail-scroll').scrollTop=0;
      return;
    }
    const linked=neighbours.get(n.id)||[];
    if(n.kind==='project'){
      const descr = addSection(out,'成果资料');
      if(n.team)descr.append(node('p',n.team));
      if(n.roleNote)descr.append(node('p',n.roleNote));
      pairList(descr,[['成果阶段',n.stage],['核验状态',statusNames[n.status]],['原始人员记录',n.relatedPeopleText||n.related_people_text||n.peopleText||'待补充'],['核验日期',n.checkedAt||n.updatedAt||n.lastVerified]]);
    }else if(n.kind==='person'){
      pairList(addSection(out,'人员资料'),[['身份 / 职称',n.identity||n.role||n.position||n.affiliationTitle||'待核验'],['所属机构',n.institution||n.affiliation||'待核验'],['身份依据',n.identityStatus||statusNames[n.status]],['核验日期',n.checkedAt||n.updatedAt||n.lastVerified]]);
    }
    const grouping=n.kind==='person' ? [['研究方向',['indexed-person']],['有关成果与角色',['person-project']]] : [['相关人员与角色',['person-project']],['技术归类与交叉方向',['primary','secondary']]];
    for(const [name,types] of grouping){
      const section=addSection(out,name);
      const rels=linked.filter(r=>types.includes(r.type));
      if(!rels.length) section.append(node('p',n.kind==='project'&&types.includes('person-project')?'当前材料尚无可连接到已收录人员的明确角色记录。':'本期资料尚未收录。','muted'));
      for(const r of rels){const c=relationCard(n,r);if(c)section.append(c);}
    }
    if(n.sourceText){const raw=addSection(out,'材料原文');raw.append(node('p',n.sourceText));}
    const note=n.mappingNote||n.mapping_note;if(note) addSection(out,'归类依据').append(node('p',note));
    sourcesTo(addSection(out,'资料来源'),n.sources);
    $('detail').querySelector('.detail-scroll').scrollTop=0;
  }
  function reserve(){
    const d=$('detail'),mobile=matchMedia('(max-width:700px)').matches;
    const rect=d.getBoundingClientRect(), canvas=$('viewport').getBoundingClientRect();
    const right=Math.max(0,Math.min(canvas.width,canvas.right-rect.left));
    const bottom=Math.max(0,Math.min(canvas.height,canvas.bottom-rect.top));
    scene()?.setDetailWidth?.(!d.hidden&&!mobile?Math.ceil(right):0,!d.hidden&&mobile?Math.ceil(bottom):0);
  }
  function crumbs(){
    const host=$('crumbs');host.replaceChildren();
    const steps=new Set([state.domainId,state.directionId,state.selectedId].filter(id=>records.has(id)));
    const trail=[['','星图全景'],...[...steps].map(id=>[id,getTitle(id)])];
    trail.forEach(([id,title],idx)=>{
      if(idx)host.append(node('span','›','slash'));
      const b=node('button',title);
      if(id)b.dataset.id=id;else b.dataset.home='';
      if(idx===trail.length-1)b.setAttribute('aria-current','page');
      b.addEventListener('click',()=>{manual(); if(id){if(id!==state.selectedId)scene()?.go(id);}else scene()?.home();});
      host.append(b);
    });
  }
  let shownId=null;
  function rendererStatus(mode){
    const fallback=mode==='fallback';$('renderer-info').hidden=!fallback;
    const help=$('renderer-help');if(help)help.hidden=!fallback;
  }
  $('stage')?.addEventListener('layerenginechange',e=>rendererStatus(e.detail));
  function refresh(newState={}){
    state={...state,...newState};rendererStatus(scene()?.getRenderer?.()||state.renderer); crumbs();$('back').disabled=!state.canBack;
    $('all').setAttribute('aria-pressed',String(!!state.all));
    $('all').setAttribute('aria-label',state.all?'收起全图':'展开全图');
    $('top').setAttribute('aria-pressed',String(!!state.top));
    $('spin').setAttribute('aria-pressed',String(!!state.spin));
    for(const option of $('field-list').children){
      if(option.dataset.id===state.domainId)option.setAttribute('aria-current','true');
      else option.removeAttribute('aria-current');
    }
    const overviewPreview=!state.domainId&&!state.directionId&&!state.selectedId&&!state.all;
    for(const option of $('direction-list').querySelectorAll('.direction-choice')){
      option.classList.toggle('direction-preview',overviewPreview&&option.dataset.id===records.get('gem')?.directionIds?.[0]);
      if(option.dataset.id===state.directionId)option.setAttribute('aria-current','true');
      else option.removeAttribute('aria-current');
    }
    $('all').querySelector('span:last-child').textContent=state.all?'收起全图':'展开全图';$('cross').checked=!!state.cross;
    const n=records.get(state.selectedId);
    const id=n && ['person','project','application'].includes(n.kind)?n.id:null;
    if(shownId!==id){
      shownId=id;$('detail').hidden=!id;
      if(id)drawDetail(n);
      requestAnimationFrame(reserve);
    }
  }
  window.addEventListener('atlaschange',e=>refresh(e.detail||{}));
  window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(reserve);});
  let resizeFrame=0;
  const about=$('about-content');
  const help=node('section');help.id='renderer-help';help.hidden=true;
  help.append(node('h3','WebGL 暂不可用'),node('p','当前使用软件投影绘制，仍可展开图谱并查看资料。开启浏览器图形加速后重新加载，即可恢复 WebGL 渲染。'));
  const retryRenderer=node('button','重新加载图谱','link-button');retryRenderer.onclick=()=>location.reload();help.append(retryRenderer);about.append(help);
  about.append(node('p',statsSentence));
  const scope=typeof data.scope==='string'?data.scope:data.scope?.note;
  if(scope)about.append(node('p',scope));
  about.append(node('h3','资料口径'),node('p','《HKUST-CSE 研究脉络》提供方向与人员索引，课题及成果详情保留交接材料的原文和逐条来源。同心环区分方向、人员、应用与成果。每个方向的人数按原材料中收录的不同人员去重统计。'));
  about.append(node('p','点选成果可查看类别、阶段与原始来源。学生项目以材料中明确记载的身份和参与角色为准。'));
  const aboutSource=link('打开《HKUST-CSE 研究脉络》在线资料 ↗','https://yehongxu1.github.io/hkust-cse-research-atlas/');about.append(aboutSource);
  // Search, legend and dataset coverage remain keyboard-accessible without moving the camera.
  let activeModal=null, oldFocus=null, searchHits=[], cursor=-1, peopleAndWorks=false;
  for(const field of data.nodes.filter(n=>n.kind==='domain')){
    const option=node('button',null,'field-choice');
    option.type='button';option.dataset.id=field.id;
    const mark=node('i',null,'field-dot');
    mark.style.setProperty('--field',scene()?.getDomainColor?.(field.id)||field.color||'#93c5d2');
    const directions=field.counts?.directions??data.nodes.filter(n=>n.kind==='direction'&&n.domainId===field.id).length;
    const meta=node('small',directions+' 方向');
    option.append(mark,node('span',field.title),meta);
    option.onclick=()=>{closePopup(false);openObject(field.id);$('fields-open').focus({preventScroll:true});};
    $('field-list').append(option);
  }
  function closePopup(restore=true){
    if(!activeModal)return;
    $(activeModal==='search'?'search-dialog':activeModal).hidden=true;
    $('modal-shade').hidden=true;$('fields-open').setAttribute('aria-expanded','false');$('legend-open').setAttribute('aria-expanded','false');activeModal=null;
    if(restore&&oldFocus?.isConnected)oldFocus.focus({preventScroll:true});
    oldFocus=null;
  }
  function popup(id,limitedSearch=false){
    if(activeModal===id){closePopup();return;}closePopup(false);manual();
    oldFocus=document.activeElement;activeModal=id;
    $(id==='search'?'search-dialog':id).hidden=false;
    $('modal-shade').hidden=['legend','fields'].includes(id);
    if(id==='fields'){
      $('fields-open').setAttribute('aria-expanded','true');
      const list=$('field-list');
      (list.querySelector('[aria-current]')||list.firstElementChild)?.focus({preventScroll:true});
    }
    if(id==='search'){
      peopleAndWorks=limitedSearch;
      $('search-input').value='';
      $('search-input').placeholder=peopleAndWorks?'搜索人员姓名或成果名称':'搜索方向、人员、应用或成果';
      results();$('search-input').focus();
    }
    if(id==='legend'){$('legend-open').setAttribute('aria-expanded','true');}
    if(id==='about')$('about').querySelector('button').focus();
  }
  const fold=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s-]+/g,'');
  const searchRows=entries.map(n=>({n,title:fold(n.title),aliases:fold([n.shortTitle,...(n.aliases||[]),n.nameEn,n.name_en,n.english,n.subtitle].filter(Boolean).join(' '))}));
  function results(){
    const q=fold($('search-input').value);
    const candidates=peopleAndWorks?searchRows.filter(r=>r.n.kind==='person'||r.n.kind==='project'):searchRows;
    const matched=q?candidates.map(r=>({r,weight:r.title===q?0:r.title.startsWith(q)?1:r.title.includes(q)?2:r.aliases.includes(q)?3:9})).filter(e=>e.weight<9).sort((a,b)=>a.weight-b.weight).map(e=>e.r.n):(peopleAndWorks?candidates.map(r=>r.n):directions);
    searchHits=matched;cursor=-1;$('results').replaceChildren();$('search-meta').textContent=q?('找到 '+matched.length+' 条记录'):peopleAndWorks?'人员与成果 · '+matched.length+' 项':'按研究方向探索';
    if(!matched.length){$('results').append(node('p','没有匹配记录，请尝试姓名、英文名称或更短的关键词。','empty-search'));return;}
    matched.forEach((n,i)=>{
      const b=node('button',null,'search-result');b.dataset.id=n.id;
      b.append(node('span',shortKind[n.kind],'kind-pill'));
      const t=node('span',null,'search-text');t.append(node('strong',n.title));
      const dir=n.primaryDirectionId||n.directionIds?.[0];
      const ctx=[n.kind!=='domain'&&getTitle(n.domainId),['project','person','application'].includes(n.kind)&&getTitle(dir),n.kind==='domain'&&n.english].filter(Boolean).join(' › ');
      if(ctx)t.append(node('small',ctx));b.append(t);b.onclick=()=>choose(i);$('results').append(b);
    });
  }
  function choose(i){ const n=searchHits[i];if(!n)return;closePopup(false);openObject(n.id); }
  function selectResult(delta){
    if(!searchHits.length)return;cursor=Math.max(0,Math.min(searchHits.length-1,cursor<0?(delta>0?0:searchHits.length-1):cursor+delta));
    [...$('results').children].forEach((r,i)=>r.classList.toggle('active',i===cursor));$('results').children[cursor]?.scrollIntoView({block:'nearest'});
  }
  const mobileIndex=matchMedia('(max-width:820px)');
  let desktopIndexOpen=true, mobileIndexOpen=false;
  function setIndex(open,focus=false){
    if(mobileIndex.matches)mobileIndexOpen=open;else desktopIndexOpen=open;
    $('atlas-main').classList.toggle('index-visible',open);
    $('index-open').setAttribute('aria-expanded',String(open));
    $('direction-index').hidden=!open;
    $('index-scrim').hidden=!mobileIndex.matches||!open;
    if(focus)(open?$('direction-filter'):$('index-open')).focus({preventScroll:true});
    requestAnimationFrame(reserve);
  }
  function syncIndex(){setIndex(mobileIndex.matches?mobileIndexOpen:desktopIndexOpen);}
  $('index-open').onclick=()=>{closePopup(false);setIndex(true,true);};
  $('index-close').onclick=$('index-scrim').onclick=()=>setIndex(false,true);
  mobileIndex.addEventListener('change',syncIndex);
  let rowHover=null;
  function highlightRow(id){
    if(rowHover===id)return;
    rowHover=id;
    for(const row of $('direction-list').querySelectorAll('button'))row.classList.toggle('direction-hot',row.dataset.id===id);
  }
  window.addEventListener('atlashover',e=>highlightRow(e.detail?.directionId||null));
  const rowEntries=directions.map(dir=>{
    const ids=new Set((neighbours.get(dir.id)||[]).filter(rel=>rel.type==='indexed-person').map(rel=>rel.from===dir.id?rel.to:rel.from).filter(id=>records.get(id)?.kind==='person'));
    const row=node('button',null,'direction-choice');row.type='button';row.dataset.id=dir.id;
    row.style.setProperty('--direction-color',scene()?.getDirectionColor?.(dir.id)||records.get(dir.domainId)?.color||'#83bfc8');
    row.setAttribute('aria-label',dir.title+'，'+ids.size+' 位研究人员');
    row.title=dir.title+' · '+ids.size+' 位研究人员';
    row.append(node('i',null,'direction-dot'),node('span',dir.title,'direction-name'),node('span',String(ids.size),'direction-size'));
    const hover=()=>{highlightRow(dir.id);scene()?.setHoverDirection?.(dir.id);};
    const leave=()=>{highlightRow(null);scene()?.setHoverDirection?.(null);};
    row.addEventListener('pointerenter',hover);row.addEventListener('pointerleave',leave);
    row.addEventListener('focus',hover);row.addEventListener('blur',leave);
    row.onclick=()=>{
      leave();openObject(dir.id);
      if(mobileIndex.matches)setIndex(false,true);
    };
    $('direction-list').append(row);
    return {row,keywords:fold([dir.title,dir.shortTitle,...(dir.aliases||[]),records.get(dir.domainId)?.title].filter(Boolean).join(' '))};
  });
  const noDirections=node('p','没有匹配的研究方向。','index-empty');$('direction-list').append(noDirections);
  function filterDirections(){
    const q=fold($('direction-filter').value);let shown=0;
    for(const {row,keywords} of rowEntries){row.hidden=!!q&&!keywords.includes(q);if(!row.hidden)shown++;}
    noDirections.hidden=shown>0;
    $('direction-count').textContent=(q?'匹配方向':'全部方向')+' · '+shown;
  }
  $('direction-filter').addEventListener('input',filterDirections);
  $('direction-filter').addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='Enter'){
    const first=$('direction-list').querySelector('button:not([hidden])');if(first){e.preventDefault();if(e.key==='Enter')first.click();else first.focus();}
  }});
  $('direction-list').addEventListener('keydown',e=>{
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    const visible=[...$('direction-list').querySelectorAll('button:not([hidden])')];
    const i=visible.indexOf(document.activeElement);if(i<0)return;
    const at=e.key==='Home'?0:e.key==='End'?visible.length-1:Math.min(visible.length-1,Math.max(0,i+(e.key==='ArrowDown'?1:-1)));
    e.preventDefault();visible[at].focus();
  });
  $('index-search').onclick=()=>{if(mobileIndex.matches)setIndex(false);popup('search',true);};
  filterDirections();syncIndex();
  $('fields-open').onclick=()=>popup('fields');
  $('renderer-info').onclick=()=>popup('about');
  $('search-open').onclick=()=>popup('search');$('about-open').onclick=()=>popup('about');$('legend-open').onclick=()=>popup('legend');
  document.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=()=>closePopup());
  $('modal-shade').onclick=()=>closePopup();
  document.addEventListener('pointerdown',e=>{
    if(!['legend','fields'].includes(activeModal))return;
    if(!$(activeModal).contains(e.target)&&!$(activeModal+'-open').contains(e.target))closePopup(false);
  });
  $('search-input').addEventListener('input',results);
  document.addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(activeModal!=='search')popup('search');else $('search-input').focus();return;}
    if(e.key==='Escape'&&!activeModal&&mobileIndex.matches&&mobileIndexOpen){setIndex(false,true);e.preventDefault();return;}
    if(e.key==='Escape'&&activeModal){closePopup();e.preventDefault();return;}
    if(activeModal==='search'&&['ArrowDown','ArrowUp','Enter'].includes(e.key)&&e.target===$('search-input')){
      e.preventDefault();if(e.key==='Enter')choose(cursor<0?0:cursor);else selectResult(e.key==='ArrowDown'?1:-1);
    }
    if(e.key==='Tab'&&['about','search'].includes(activeModal)){
      const dialog=$(activeModal==='search'?'search-dialog':'about');
      const list=[...dialog.querySelectorAll('button:not([disabled]),input,a[href]')].filter(x=>x.offsetWidth);
      if(!list.length)return;
      if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list.at(-1).focus();}
      else if(!e.shiftKey&&document.activeElement===list.at(-1)){e.preventDefault();list[0].focus();}
    }
    if(e.key==='Escape'&&!activeModal&&!$('detail').hidden){manual();if(scene()?.closeDetail)scene().closeDetail();else scene()?.back();}
  });
  $('detail-close').onclick=()=>{manual();if(scene()?.closeDetail)scene().closeDetail();else scene()?.back();};
  $('back').onclick=()=>{manual();scene()?.back();};
  $('reset').onclick=()=>{manual();scene()?.resetCamera();};
  $('all').onclick=()=>{manual();scene()?.setAll(!state.all);};
  $('top').onclick=()=>{manual();scene()?.setTop(!state.top);};
  $('spin').onclick=()=>{manual();scene()?.setSpin(!state.spin);};
  $('cross').onchange=()=>{manual();scene()?.setCross($('cross').checked);};
  $('export').onclick=async()=>{manual();try{if(!scene()?.exportPNG)throw Error();const out=await scene().exportPNG();toast('已导出 '+out.width+' × '+out.height+' 的 PNG 图片');}catch{toast('图片生成失败，请重新导出。');}};
  let pageFocus=false;
  function togglePageFocus(active){
    pageFocus=active;
    $('atlas-shell').classList.toggle('page-focus',active);
    fullUI();
  }
  $('fullscreen').onclick=async()=>{
    manual();
    if(pageFocus){togglePageFocus(false);return;}
    try{
      if(document.fullscreenElement || document.webkitFullscreenElement){
        const exit=document.exitFullscreen||document.webkitExitFullscreen;await exit.call(document);
      }else{
        const enter=document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen;
        if(!enter)throw Error();await enter.call(document.documentElement);
      }
    }catch{togglePageFocus(true);toast('已进入页内专注视图');}
  };
  function fullUI(){
    const immersive=!!(document.fullscreenElement||document.webkitFullscreenElement||pageFocus);
    const label=pageFocus?'退出专注视图':immersive?'退出全屏':'全屏';
    icon($('fullscreen').firstElementChild,immersive?'unfullscreen':'fullscreen');$('fullscreen').setAttribute('aria-label',label);$('fullscreen').title=label;
  }
  document.addEventListener('fullscreenchange',fullUI);document.addEventListener('webkitfullscreenchange',fullUI);
  let demoMode='idle',elapsed=0,startAt=0,timer=0,nextStep=0;
  const demo=data.demo||{};
  function demoFrames(){
    let project=records.get(demo.projectId),direction=records.get(demo.directionId),domain=records.get(demo.domainId);
    if(!project||!direction||!domain){
      project=data.nodes.find(n=>n.kind==='project'&&n.directionIds?.some(id=>records.has(id)));
      direction=records.get(project?.primaryDirectionId||project?.directionIds?.[0]);domain=records.get(direction?.domainId);
    }
    if(!project||!direction||!domain)return [];
    return [[0,()=>scene().home()],[4300,()=>scene().go(domain.id)],[8600,()=>scene().go(direction.id)],[13400,()=>scene().go(project.id)],[19500,()=>scene().home()],[22900,()=>{demoMode='ended';demoUI();}]];
  }
  const frames=demoFrames();
  function demoUI(){
    const label={idle:'播放演示',playing:'暂停演示',paused:'继续演示',ended:'重新演示'}[demoMode];
    $('demo-label').textContent=label;icon($('demo-icon'),demoMode==='playing'?'pause':'play');$('demo').setAttribute('aria-label',label);$('replay').hidden=!['playing','paused'].includes(demoMode);
  }
  function schedule(){
    clearTimeout(timer);if(demoMode!=='playing')return;
    const now=performance.now()-startAt;
    while(nextStep<frames.length&&frames[nextStep][0]<=now+5){
      const op=frames[nextStep++][1];op();
      if(demoMode!=='playing')return;
    }
    if(nextStep<frames.length)timer=setTimeout(schedule,Math.max(8,frames[nextStep][0]-(performance.now()-startAt)));
  }
  function play(restart=false){
    if(!frames.length){toast('本期资料中未找到可完整演示的路径。');return;}
    if(restart||demoMode==='idle'||demoMode==='ended'){nextStep=0;elapsed=0;}
    demoMode='playing';startAt=performance.now()-elapsed;demoUI();schedule();
  }
  function manual(){
    if(!['playing','paused'].includes(demoMode))return;
    clearTimeout(timer);demoMode='idle';elapsed=0;nextStep=0;demoUI();
  }
  window.addEventListener('atlasmanual',manual);
  $('demo').onclick=()=>{
    closePopup(false);
    if(demoMode==='playing'){elapsed=performance.now()-startAt;clearTimeout(timer);demoMode='paused';demoUI();}
    else play();
  };
  $('replay').onclick=()=>play(true);
  refresh(scene()?.getState?.()||{});demoUI();
  window.addEventListener('load',()=>{if(!scene())fail('三维程序未能启动。请检查本地文件是否完整，或刷新页面重试。');else refresh(scene()?.getState?.()||{});});
})();
