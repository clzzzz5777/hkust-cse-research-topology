(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) document.querySelector('.search-open kbd').textContent='Ctrl K';
  const iconPaths = {
    tree:'<rect x="8" y="3" width="8" height="6" rx="1.7"/><rect x="2" y="15" width="7" height="6" rx="1.7"/><rect x="15" y="15" width="7" height="6" rx="1.7"/><path d="M12 9v3m-6.5 3v-1.6q0-1.4 1.5-1.4h10q1.5 0 1.5 1.4V15"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.3 1.8c-1 1-1.8 1-1.8 2.7M12 16.7v.1"/>',
    book:'<path d="M4 4h5q3 0 3 3 0-3 3-3h5v15h-5q-3 0-3 2 0-2-3-2H4zM12 7v14"/>',
    history:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2"/>',
    invest:'<path d="M4 19V12m6 7V8m6 11V5M3 21h18"/><path d="m3 8 5-4 4 1 6-3"/>',
    deals:'<rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V5q0-2 2-2h4q2 0 2 2v2M2 12q10 4 20 0M12 13v3"/>',
    manage:'<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 4 16 4 16 0v-13M4 12c0 4 16 4 16 0"/>',
    external:'<path d="M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M10 14 21 3m-8 0h8v8"/>',
    present:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="m8 21 4-4 4 4m-6-8V7l5 3-5 3Z"/>',
    copy:'<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M15 5q0-2-2-2H5Q3 3 3 5v8q0 2 2 2"/>',
    person:'<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 1 1 16 0"/>',
    student:'<path d="m2 9 10-5 10 5-10 5zM6 12v5q6 5 12 0v-5m4-3v8"/>',
    galaxy:'<circle cx="12" cy="12" r="2.3"/><ellipse cx="12" cy="12" rx="11" ry="5.4" transform="rotate(-36 12 12)"/><circle cx="19" cy="5" r="2" fill="currentColor"/>',
    people:'<circle cx="9" cy="8" r="3.6"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.6M17 14a6 6 0 0 1 4.5 6"/>',
    box:'<path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/>',
    share:'<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4.2m-6.8 7 6.8 4.2"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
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
  function fail(message) {
    document.body.removeAttribute('data-intro');
    document.body.dataset.view='map';
    $('error-message').textContent=message;
    $('scene-error').hidden=false;
  }
  const catalog=window.AtlasIndex, taxonomy=window.ATLAS_TAXONOMY;
  if(!data?.nodes?.length || !catalog?.search || !taxonomy?.sourceDirections) {
    fail('研究资料或学科目录未能加载，请刷新页面，或重新打开完整的本地文件包。'); return;
  }
  const kinds={discipline:'学科大类',section:'技术分支',domain:'历史分类',direction:'原站研究方向',person:'教师',application:'应用场景',project:'项目与成果'};
  const shortKind={discipline:'学科',section:'分支',domain:'分类',direction:'方向',person:'教授',application:'应用',project:'成果'};
  const {entries,records,byDirection}=catalog;
  const originalDirections=new Map(taxonomy.sourceDirections.map(dir=>[dir.id,dir]));
  const neighbours = new Map();
  for (const rel of data.relations || []) {
    for(const id of [rel.from,rel.to]) { if(!neighbours.has(id)) neighbours.set(id,[]); neighbours.get(id).push(rel); }
  }
  const counts=Object.fromEntries(Object.keys(kinds).map(kind=>[kind,entries.filter(n=>n.kind===kind).length]));
  const studentProject=entries.find(n=>n.kind==='project'&&n.category==='学生团队项目');
  const studentButton=$('featured-student');
  if(studentProject){
    studentButton.textContent='学生项目 · '+studentProject.shortTitle;
    studentButton.onclick=()=>openObject(studentProject.id);
  }
  const scopeStats=$('scope-stats');
  const scopeMeasures=[['discipline','学科'],['direction','方向'],['person','教授'],['project','项目与成果']];
  scopeStats.setAttribute('aria-label','本期收录，'+scopeMeasures.map(([kind,label])=>counts[kind]+' '+label).join('，'));
  for(const [kind,label] of scopeMeasures){
    const item=document.createElement('span'),value=document.createElement('b'),name=document.createElement('small');
    item.className='scope-stat';value.textContent=counts[kind];name.textContent=label;
    item.append(value,' ',name);scopeStats.append(item);
  }
  const statsSentence='本期收录 '+counts.person+' 位教师、'+counts.project+' 项课题与成果及 '+counts.application+' 个有来源的应用场景。原站的 '+counts.direction+' 个研究方向在星图中归入 '+counts.discipline+' 个学科大类和 '+counts.section+' 个技术分支。';
  let state={browseMode:'discipline',disciplineId:null,sectionId:null,directionId:null,selectedId:null,all:false,cross:false,top:false,spin:false,canBack:false};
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
      if(url) line.append(link(name+'',url)); else line.textContent=name;
      host.append(line);
    });
    if(!seen.size)host.append(node('p','来源待补充','muted'));
  }
  const directory = window.AtlasDirectory;
  const tabs = [...document.querySelectorAll('.mast [data-view]')];
  const topology = window.AtlasTopology;
  const editor = window.AtlasEditor;
  if (!editor || !topology || !directory || !window.AtlasRecords) {
    fail('有页面组件未能加载，请刷新页面重试。也可打开完整的离线单页。');
    return;
  }
  const column = document.querySelector('.chart-column');
  let activeView = 'map';
  let introTimer;
  function endIntro(){
    if ($('intro').hidden) return;
    clearInterval(introTimer);
    $('intro').hidden = true;
    document.body.removeAttribute('data-intro');
    $('atlas-main').inert = false;
    scene()?.setSpin(false);
    scene()?.resetCamera();
  }
  function switchView(view, sync = true) {
    endIntro();
    manual();
    closePopup(false);
    if (state.spin) scene()?.setSpin(false);
    if (mobileIndex.matches) setIndex(false);
    if(activeView==='topology' && view!==activeView){
      topology.close();
      column.append($('detail'));
    }
    if (activeView!==view) {
      if (activeView==='deals') window.AtlasDeals.close();
      if (activeView==='submit') window.AtlasIntake.close();
      if (['invest','brief'].includes(activeView)) window.AtlasInvestment.close();
    }
    activeView = view;
    document.body.dataset.view=view;
    const pageName={brief:'科研转化全景 · 投资人简报',submit:'学生项目自荐',deals:'项目管理',invest:'科研转化全景'}[view];
    document.title=pageName?pageName+' | HKUST CSE':'香港科技大学 CSE 研究脉络拓扑图';
    $('atlas-main').inert = view !== 'map';
    $('atlas-main').setAttribute('aria-hidden',String(view!=='map'));
    document.querySelector('meta[name="theme-color"]').content=view==='map'?'#08111f':'#ffffff';
    if (view==='people' || view==='projects') directory.open(view);
    else directory.close();
    if (view==='deals') window.AtlasDeals.open();
    if (view==='submit') window.AtlasIntake.open();
    if (view==='invest'||view==='brief') window.AtlasInvestment.open(view);
    if (view==='manage') editor.open();
    else editor.close();
    if (view==='topology'){
      $('topology').append($('detail'));
      topology.open();
    }
    if (view==='map'){
      shownId=undefined;
      refresh(scene()?.getState?.()||{});
      requestAnimationFrame(reserve);
    }
    for (const tab of tabs) {
      if (view===tab.dataset.view) tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    if(sync){
      const fragment = {people:'catalog=people', projects:'catalog=projects',map:'atlas'}[view]||view;
      if (location.hash!=='#'+fragment) {
        try { history.replaceState(null,'','#'+fragment); }
        catch { location.hash=fragment; }
      }
    }
  }
  function openObject(id) {
    manual();
    const origin = activeView;
    if(origin==='map') return id?scene()?.go(id):scene()?.home();
    if(origin!=='topology') switchView('topology');
    topology.locate(id,origin);
  }
  function openStar(id,scope){
    switchView('map');
    if(id) scene()?.go(id,'topology',scope);
    else scene()?.home();
  }
  function showRecord(id){
    $('detail').hidden=!id;
    if(id) drawDetail(records.get(id));
  }
  function track(id) {
    const item=records.get(id);
    if(!item || !['person','project'].includes(item.kind))return;
    if (activeView!=='deals') switchView('deals');
    if(item.kind==='person') window.AtlasDeals.addFromPerson(id);
    else window.AtlasDeals.addFromProject(id);
  }
  window.AtlasUI={locate:openObject,switchView,showRecord,openStar,icon,track,toast};
  for (const tab of tabs) tab.onclick = () => switchView(tab.dataset.view);
  $('identity').onclick = () => switchView('invest');
  function startIntro(){
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return switchView('topology');
    document.body.dataset.intro='true';
    $('intro').hidden=false;
    $('atlas-main').inert=true;
    scene().setSpin(true);
    const end=performance.now()+3000;
    introTimer=setInterval(()=>{
      const left=Math.ceil((end-performance.now())/1000);
      if(left<=0) switchView('topology');
      else $('seconds').textContent=left+'s';
    },80);
  }
  $('enter-light').onclick=()=>switchView('topology');
  $('keep-star').onclick=()=>switchView('map');
  function jump(id,text){const b=node('button',text,'link-button');b.onclick=()=>openObject(id);return b;}
  function relationCard(n,rel){
    const other=records.get(rel.from===n.id?rel.to:rel.from);
    if(!other)return null;
    const d=node('details',null,'relation');
    d.append(node('summary',other.title+' · '+rel.label));
    if(rel.evidence)d.append(node('p',rel.evidence));
    if(rel.status)d.append(node('p',(rel.local?'本机补录 · ':'')+(statusNames[rel.status]||rel.status),'muted'));
    if(rel.sources?.length)sourcesTo(d,rel.sources);
    d.append(jump(other.id,'定位到'+shortKind[other.kind]+''));return d;
  }
  function pairList(host,pairs){
    const dl=node('dl',null,'detail-key');
    pairs.forEach(([k,v])=>{dl.append(node('dt',k),node('dd',present(v)||'待核验'));});
    host.append(dl);
  }
  function getTitle(id){ return records.get(id)?.shortTitle || records.get(id)?.title || ''; }
  function directionPaths(host,n){
    const ids=new Set([n.primaryDirectionId,...(n.directionIds||[]),...(n.secondaryDirectionIds||[])].filter(id=>byDirection.has(id)));
    if(!ids.size)return;
    const section=addSection(host,'学科归属与原站方向');
    for(const id of ids){
      const {group,section:branch}=byDirection.get(id),original=originalDirections.get(id);
      const row=node('div',null,'record-path');
      row.append(jump(group.id,group.shortTitle||group.title),node('span',' › '),jump(branch.id,branch.title),node('span',' › '),jump(id,records.get(id).title));
      if(n.secondaryDirectionIds?.includes(id))row.append(node('small','交叉归类'));
      section.append(row);
      if(original?.sourceUrl)section.append(link('查看原站「'+original.title+'」方向表',original.sourceUrl));
    }
  }
  function applicationRecords(out,n){
    const section=addSection(out,'有资料依据的应用');
    let found=false;
    for(const app of window.ATLAS_APPLICATIONS){
      const items=(app.evidence||[]).filter(e=>e.projectId===n.id);
      if(!items.length && !app.projectIds.includes(n.id))continue;
      found=true;
      const item=node('div',null,'evidence-item');item.append(jump(app.id,app.title));
      for(const evidence of items){
        if(evidence.text)item.append(node('p',evidence.text));
        const refs=(evidence.sourceIndices||[]).map(i=>app.sources?.[i]).filter(Boolean);
        if(refs.length){
          const cite=node('details',null,'relation');cite.append(node('summary','查看应用依据（'+refs.length+'）'));
          sourcesTo(cite,refs);item.append(cite);
        }
      }
      section.append(item);
    }
    if(!found)section.append(node('p','本期资料尚未收录具体应用场景。','muted'));
  }
  function recordTabs(out,n) {
    const nav=node('div',null,'record-tabs');
    nav.setAttribute('aria-label','资料栏目');
    const groups=['概览','关联依据','资料来源'].map(label=> {
      const button=node('button',label), panel=node('div',null,'record-body');
      nav.append(button);
      return {button,panel};
    });
    for (const section of out.querySelectorAll(':scope > .record-section')) {
      const name=section.querySelector('h3').textContent;
      const index=['资料来源','材料原文','归类依据'].includes(name)?2:
        ['有关成果与角色','相关人员与角色','技术归类与交叉方向','研究方向','场景依据','学科归属与原站方向'].includes(name)?1:0;
      groups[index].panel.append(section);
    }
    if (n.kind==='application') {
      const work=addSection(groups[0].panel,'涉及成果');
      for(const id of n.projectIds) work.append(jump(id,records.get(id).title));
    } else {
      const assessment=addSection(groups[0].panel,'图谱资料核验');
      const research=n.kind==='person';
      const tracking=window.DealStore.list().some(d=>research?d.personId===n.id:d.projectId===n.id);
      const verification=tracking?'见项目跟进记录':'待核验';
      pairList(assessment,research?
        [['研究依据',n.sources?.length?(n.local?'本机补录来源':'有公开资料'):'待补充'],['联系或引荐',verification]]:
        [['技术对标','待补充'],['团队完备性','待核验'],['联系或引荐',verification],['基金储备',verification],['融资与 BP',tracking?'见项目管理的项目资料':'待补充']]);
    }
    out.append(nav,...groups.map(g=>g.panel));
    function select(tab) {
      for(const g of groups) {
        g.panel.hidden = g!==tab;
        g.button.setAttribute('aria-pressed',String(g===tab));
      }
      $('detail').querySelector('.detail-scroll').scrollTop=0;
    }
    for(const g of groups) g.button.onclick=()=>select(g);
    select(groups[0]);
  }
  function drawDetail(n){
    const out=$('detail-content');out.replaceChildren();
    $('detail-kind').textContent=n.kind==='person'?'教授资料':n.kind==='application'?'应用场景':'项目与成果';
    out.append(node('h2',n.title));
    const eng=n.englishName||n.nameEn||n.english||n.name_en || (n.kind==='person' && (n.aliases||[]).find(a=>typeof a==='string'&&/[a-z]{2}/i.test(a)));
    if(eng&&eng!==n.title)out.append(node('p',eng));
    const tags=node('div',null,'tagline');
    tags.append(node('span',present(n.category)||kinds[n.kind]));
    if(n.local)tags.append(node('span','本机补录 · '+statusNames[n.status]));
    out.append(tags);
    if(n.kind==='person'||n.kind==='project'){
      const existing=n.kind==='project' && window.AtlasDeals.linkedDeal(window.DealStore.list(),n);
      const action=node('button',existing?'查看项目跟进':n.kind==='person'?'从该教授创建线索':'登记新线索','track-record');
      action.onclick=()=>track(n.id);
      out.append(action);
      const proof=window.TransferData.results.find(item=>item.id===n.id);
      const patent=window.TransferData.patents.find(item=>item.personId===n.id);
      const item=proof||patent;
      if(item){
        const entry=addSection(out,proof?'转化证据':'关联专利');
        entry.append(node('p',proof?item.proof:item.title+' · '+item.id+' · '+item.stage));
        const read=node('button','查看原文与核验要点','read-proof');
        read.onclick=()=>window.AtlasInvestment.inspect(item);
        entry.append(read);
      }
    }
    if(n.kind==='project' && n.subtitle && n.subtitle!==n.title)out.append(node('p',n.subtitle));
    const topics=taxonomy.facultyTopics?.[n.id];
    if(n.summary && n.summary!==n.subtitle && !topics?.summary)out.append(node('p',n.summary));
    if(topics){
      const bio=addSection(out,'研究问题');
      if(topics.summary)bio.append(node('p',topics.summary));
      if(topics.keywords?.length)bio.append(node('p',topics.keywords.join(' · '),'muted'));
      if(href(topics.url))bio.append(link('查看原站教师研究条目',topics.url));
    }
    if(n.kind==='application'){
      if(n.subtitle&&n.subtitle!==n.title)out.append(node('p',n.subtitle));
      directionPaths(out,n);
      const applicationsSection=addSection(out,'场景依据');
      for(const evidence of n.evidence||[]){
        const project=records.get(evidence.projectId);
        const item=node('div',null,'evidence-item');
        if(project)item.append(jump(project.id,project.title));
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
      recordTabs(out,n);
      return;
    }
    directionPaths(out,n);
    const linked=neighbours.get(n.id)||[];
    if(n.kind==='project'){
      const descr = addSection(out,'成果资料');
      if(n.team)descr.append(node('p',n.team));
      if(n.roleNote)descr.append(node('p',n.roleNote));
      pairList(descr,[['成果阶段',n.stage],['核验状态',statusNames[n.status]],['核验日期',n.checkedAt||n.updatedAt||n.lastVerified]]);
      applicationRecords(out,n);
    }else if(n.kind==='person'){
      pairList(addSection(out,'人员资料'),[['身份 / 职称',n.identity||n.role||n.position||n.affiliationTitle||'待核验'],['所属机构',n.institution||n.affiliation||'待核验'],['身份依据',n.identityStatus||statusNames[n.status]],['核验日期',n.checkedAt||n.updatedAt||n.lastVerified]]);
    }
    if(n.kind==='person'||n.kind==='project'){
      const key=n.kind==='person'?'相关成果':'相关人员';
      const roles=linked.filter(r=>r.type==='person-project');
      const summary=addSection(out,key);
      for(const role of roles){
        const other=records.get(role.to===n.id?role.from:role.to);
        summary.append(jump(other.id,other.title+' · '+role.label));
      }
      if(!roles.length)summary.append(node('p','本期资料尚未收录。','muted'));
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
    recordTabs(out,n);
  }
  function reserve(){
    if(activeView!=='map')return;
    const d=$('detail'),mobile=matchMedia('(max-width:700px) and (min-height:521px)').matches;
    const rect=d.getBoundingClientRect(), canvas=$('viewport').getBoundingClientRect();
    const right=Math.max(0,Math.min(canvas.width,canvas.right-rect.left));
    const bottom=Math.max(0,Math.min(canvas.height,canvas.bottom-rect.top));
    scene()?.setDetailWidth?.(!d.hidden&&!mobile?Math.ceil(right):0,!d.hidden&&mobile?Math.ceil(bottom):0);
  }
  function crumbs(){
    const host=$('crumbs');host.replaceChildren();
    const steps=[state.disciplineId,state.sectionId,state.directionId,state.selectedId].filter(id=>records.has(id));
    const trail=[['','全景总览'],...steps.map(id=>[id,getTitle(id)])];
    const original=originalDirections.get(state.directionId);
    const source=$('direction-source');
    if(source){
      source.hidden=!original;
      if(original){source.href=original.sourceUrl;source.title='查看原站的「'+original.title+'」方向表';source.setAttribute('aria-label',source.title);source.target='_blank';source.rel='noopener noreferrer';}
      else source.removeAttribute('href');
    }
    trail.forEach(([id,title],idx)=>{
      if(idx)host.append(node('span','›','slash'));
      const b=node('button',title);
      if(id)b.dataset.id=id;else b.dataset.home='';
      if(idx===trail.length-1)b.setAttribute('aria-current','page');
      b.title=id?records.get(id).title:'回到星图全景';
      b.addEventListener('click',()=>{manual();if(id){if(idx<trail.length-1)scene()?.go(id);}else scene()?.home();});
      host.append(b);
    });
  }
  let shownId=null;
  function rendererStatus(mode){
    const fallback=mode==='fallback';$('renderer-info').hidden=!fallback;
    const help=$('renderer-help');if(help)help.hidden=!fallback;
  }
  $('stage')?.addEventListener('layerenginechange',e=>rendererStatus(e.detail));
  function updateReadingKey(){
    const key=$('map-key');
    studentButton.hidden=!studentProject||!!state.disciplineId||!!state.all;
    key.hidden=!!state.selectedId;
    if(key.hidden)return;
    let hint='点选学科深入探索';
    if(state.all){
      hint='点选节点，查看它的归属与资料';
    }else if(state.browseMode==='people' || state.browseMode==='projects'){
      const people=state.browseMode==='people';
      hint=people?'点选姓名，查看研究方向与相关成果':'点选成果，查看研究问题、参与者与来源';
    }else if(state.directionId){
      hint='点选外轨的教授或成果，查看资料';
    }else if(state.sectionId){
      hint='点选方向，查看相关教授与成果';
    }else if(state.disciplineId){
      hint='点选分支或方向，查看相关研究';
    }
    $('map-key-text').textContent=hint;
  }
  window.addEventListener('atlashover',e=>{
    const item=records.get(e.detail.id);
    if(!item || state.selectedId){updateReadingKey();return;}
    const key=$('map-key-text');
    key.textContent=shortKind[item.kind]+' · '+item.title;
  });
  function refresh(newState={}){
    state={...state,...newState};updateReadingKey();rendererStatus(scene()?.getRenderer?.()||state.renderer); crumbs();$('back').disabled=!state.canBack;
    $('all').setAttribute('aria-pressed',String(!!state.all));
    $('all').setAttribute('aria-label',state.all?'收起全图':'展开全图');
    $('top').setAttribute('aria-pressed',String(!!state.top));
    $('spin').setAttribute('aria-pressed',String(!!state.spin));

    $('all').querySelector('span:last-child').textContent=state.all?'收起全图':'展开全图';$('cross').checked=!!state.cross;
    const n=records.get(state.selectedId);
    const id=n && ['person','project','application'].includes(n.kind)?n.id:null;
    if(activeView==='map' && shownId!==id){
      shownId=id;$('detail').hidden=!id;
      if(id)drawDetail(n);
      reserve();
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
  if (window.AtlasRecords?.list().length) about.append(node('p','以上统计含当前浏览器的本机补录。'));
  about.append(node('h3','阅读全景'),node('p','彩色分支表示学科归类。选择研究方向，可以并排查看教授与成果。点选条目后，关联依据给出材料中记载的角色。'));
  about.append(node('h3','探索星图'),node('p','点选节点逐层查看。拖动旋转，滚轮缩放，右键拖动或双指移动可平移。点选中心回到全景。金色连线标出人物与成果之间的具体角色，可在「关联依据」查看原文与出处。'));
  about.append(node('h3','学科与研究方向'),node('p',taxonomy.note));
  about.append(node('h3','项目与成果的收录范围'),node('p','课题、论文、工具、企业案例与学生团队项目按材料中的实际类型分列。基金储备、融资与引荐关系需另有记录支持。点选条目可查看角色、阶段与来源。'));
  const source=taxonomy.source;
  if(source?.url)about.append(link('打开《'+source.title+'》原站',source.url),node('p','目录核对日期 · '+source.checkedAt,'muted'));
  let activeModal=null, oldFocus=null, searchHits=[], cursor=-1, searchKind='all';
  const searchTypes=[
    ['all','全部',null],['discipline','学科',['discipline','section']],['direction','方向',['direction']],
    ['person','教授',['person']],['project','项目 / 成果',['project']],['application','应用',['application']]
  ];
  function closePopup(restore=true){
    if(!activeModal)return;
    $(activeModal==='search'?'search-dialog':activeModal).hidden=true;
    $('modal-shade').hidden=true;$('legend-open').setAttribute('aria-expanded','false');activeModal=null;
    if(restore&&oldFocus?.isConnected)oldFocus.focus({preventScroll:true});
    oldFocus=null;
  }
  function popup(id){
    if(activeModal===id){closePopup();return;}closePopup(false);manual();
    oldFocus=document.activeElement;activeModal=id;
    $(id==='search'?'search-dialog':id).hidden=false;
    $('modal-shade').hidden=id==='legend';
    if(id==='search'){
      searchKind='all';$('search-input').value='';$('search-input').placeholder='搜索学科、教师、项目或技术关键词';
      results();$('search-input').focus();
    }
    if(id==='legend'){
      $('legend').style.setProperty('--legend-x',Math.max(12,$('legend-open').getBoundingClientRect().left)+'px');
      $('legend-open').setAttribute('aria-expanded','true');$('legend').querySelector('button').focus();}
    if(id==='about')$('about').querySelector('button').focus();
  }
  for(const [key,label] of searchTypes){
    const button=node('button',label);button.type='button';button.dataset.kind=key;button.setAttribute('aria-pressed',String(key===searchKind));
    button.onclick=()=>{searchKind=key;results();$('search-input').focus();};$('search-kinds').append(button);
  }
  function primaryPath(n){
    const dir=n.kind==='direction'?n.id:n.primaryDirectionId||n.directionIds?.[0];
    if(n.kind==='discipline')return '';
    if(n.kind==='section')return getTitle(n.disciplineId);
    const path=byDirection.get(dir);
    return [path?.group.shortTitle||path?.group.title,path?.section.title,n.kind!=='direction'&&getTitle(dir)].filter(Boolean).join(' › ');
  }
  function results(){
    const query=$('search-input').value.trim();
    for(const b of $('search-kinds').children)b.setAttribute('aria-pressed',String(b.dataset.kind===searchKind));
    const filter=searchTypes.find(([key])=>key===searchKind)[2];
    searchHits=catalog.search(query,filter?{kinds:filter}:{});
    cursor=-1;
    const list=$('results');list.replaceChildren();list.scrollTop=0;
    $('search-meta').textContent=(query?'匹配记录':'可浏览记录')+' · '+searchHits.length;
    if(!searchHits.length){list.append(node('p','未找到匹配记录。试试英文姓名、技术关键词，或切换到全部类型。','empty-search'));return;}
    const fragment=document.createDocumentFragment();
    searchHits.forEach(({node:n,reason},i)=>{
      const b=node('button',null,'search-result');b.type='button';b.dataset.id=n.id;
      b.append(node('span',shortKind[n.kind],'kind-pill'));
      const t=node('span',null,'search-text');t.append(node('strong',n.title+(n.local?' · 本机补录':'')));
      const ctx=primaryPath(n);
      if(reason)t.append(node('small',reason,'search-reason'));
      if(ctx)t.append(node('small',ctx));
      b.append(t);b.onclick=()=>choose(i);fragment.append(b);
    });
    list.append(fragment);
  }
  function choose(i){
    const hit=searchHits[i];if(!hit)return;
    closePopup(false);
    if(mobileIndex.matches)setIndex(false);
    if(!['map','topology'].includes(activeView) && ['person','project'].includes(hit.node.kind)){
      directory.inspect(hit.node.id);
      return;
    }
    openObject(hit.node.id);
    $('search-open').focus({preventScroll:true});
  }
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
    if(focus){if(open)window.AtlasBrowse?.focusSearch();else $('index-open').focus({preventScroll:true});}
    requestAnimationFrame(reserve);
  }
  function syncIndex(){setIndex(mobileIndex.matches?mobileIndexOpen:desktopIndexOpen);}
  window.AtlasShellIndex={open:()=>setIndex(true),close:()=>setIndex(false,true)};
  $('index-open').onclick=()=>{closePopup(false);setIndex(true,true);};
  $('index-close').onclick=$('index-scrim').onclick=()=>setIndex(false,true);
  mobileIndex.addEventListener('change',syncIndex);syncIndex();
  const toolsButton=$('tools-open'), toolsList=$('tools-list');
  function toolsMenu(visible){
    toolsButton.setAttribute('aria-expanded',String(visible));
    toolsList.hidden=!visible;
  }
  toolsButton.onclick=()=>toolsMenu(toolsList.hidden);
  toolsList.addEventListener('click',()=>toolsMenu(false));
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('.workspace-tools'))toolsMenu(false);
  });
  document.addEventListener('focusin',e=>{
    if(!e.target.closest('.workspace-tools'))toolsMenu(false);
  });
  $('rank-open').onclick=()=>window.AtlasDeals.showRanking();
  $('guide-open').onclick=()=>window.AtlasGuide.open();
  $('history-open').onclick=()=>window.AtlasGuide.open('history');
  $('play-intro').onclick=()=>{switchView('map');startIntro();};
  $('renderer-info').onclick=()=>popup('about');
  $('search-open').onclick=()=>popup('search');$('about-open').onclick=()=>popup('about');$('legend-open').onclick=()=>popup('legend');
  document.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=()=>closePopup());
  $('modal-shade').onclick=()=>closePopup();
  document.addEventListener('pointerdown',e=>{
    if(activeModal!=='legend')return;
    if(!$(activeModal).contains(e.target)&&!$(activeModal+'-open').contains(e.target))closePopup(false);
  });
  $('search-input').addEventListener('input',results);
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]') || ['brief','submit'].includes(activeView))return;
    if(e.key==='Escape' && !toolsList.hidden){toolsMenu(false);toolsButton.focus();return;}
    if(!$('intro').hidden){
      if(e.key==='Escape'||e.key==='Enter')switchView('topology');
      return;
    }
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(activeModal!=='search')popup('search');else $('search-input').focus();return;}
    if(e.key==='Escape'&&!activeModal&&mobileIndex.matches&&mobileIndexOpen){setIndex(false,true);e.preventDefault();return;}
    if(e.key==='Escape'&&activeModal){closePopup();e.preventDefault();return;}
    if(activeModal==='search'&&!e.isComposing&&e.keyCode!==229&&['ArrowDown','ArrowUp','Enter'].includes(e.key)&&e.target===$('search-input')){
      e.preventDefault();if(e.key==='Enter')choose(cursor<0?0:cursor);else selectResult(e.key==='ArrowDown'?1:-1);
    }
    if(e.key==='Tab'&&['about','search'].includes(activeModal)){
      const dialog=$(activeModal==='search'?'search-dialog':'about');
      const list=[...dialog.querySelectorAll('button:not([disabled]),input,a[href]')].filter(x=>x.offsetWidth);
      if(!list.length)return;
      if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list.at(-1).focus();}
      else if(!e.shiftKey&&document.activeElement===list.at(-1)){e.preventDefault();list[0].focus();}
    }
    if(e.key==='Escape'&&!activeModal&&activeView!=='map'){
      if(activeView==='topology')topology.back();
      else switchView('invest');
      return;
    }
    if(e.key==='Escape'&&!activeModal&&!$('detail').hidden){manual();if(scene()?.closeDetail)scene().closeDetail();else scene()?.back();}
  });
  $('detail-close').onclick=()=>{if(activeView==='topology')return topology.dismiss();manual();if(scene()?.closeDetail)scene().closeDetail();else scene()?.back();};
  $('back').onclick=()=>{manual();scene()?.back();};
  $('zoom-in').onclick=()=>scene()?.zoomBy(1.23);
  $('zoom-out').onclick=()=>scene()?.zoomBy(1/1.23);
  function shareUrl() {
    const params=new URLSearchParams();
    const id=state.selectedId||state.directionId||state.sectionId||state.disciplineId;
    if(id)params.set('node',id);
    if(state.cross)params.set('cross','1');
    if(state.all)params.set('all','1');
    if(state.top)params.set('top','1');
    if(state.distribution && state.distribution!=='project')params.set('distribution',state.distribution);
    const url=new URL(location.href);
    url.hash=params.toString()||'atlas';
    return url.href;
  }
  $('share').hidden = location.protocol==='file:';
  $('share').onclick=async()=>{
    if(records.get(state.selectedId)?.local)return toast('本机补录仅在此浏览器可见，请在资料维护中导出备份。');
    const url=shareUrl();
    try { await navigator.clipboard.writeText(url); toast('已复制当前图谱链接'); }
    catch { window.prompt('复制当前图谱链接',url); }
  };
  function openLink() {
    const params=new URLSearchParams(location.hash.slice(1));
    const id=params.get('node');
    const n=records.get(id);
    const view=params.get('catalog');
    if (view==='people' || view==='projects') {
      if (n && !n.local && n.kind === (view==='people'?'person':'project')) return directory.inspect(id);
      return switchView(view);
    }
    if(params.has('ranking')){
      switchView('deals');
      return window.AtlasDeals.showRanking();
    }
    for(const route of ['invest','brief','deals','submit','manage']){
      if(params.has(route)) return switchView(route);
    }
    if(!location.hash) return switchView('invest');
    if(params.has('topology')) return switchView('topology');
    if(params.has('guide')||params.has('history')){
      switchView('invest');
      window.AtlasGuide.open(params.has('history')?'history':undefined);
      return;
    }
    switchView('map',false);
    scene().home();
    scene().setDistribution(params.get('distribution')||'project');
    scene().setCross(params.get('cross')==='1');
    if(n && n.kind!=='domain')scene().go(n.id);
    else if(params.get('all')==='1')scene().setAll(true);
    else if(id)toast('这条记录暂未收录，已显示全景');
    if(params.get('top')==='1')scene().setTop(true);
  }
  window.addEventListener('hashchange',openLink);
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
    icon($('fullscreen').firstElementChild,immersive?'unfullscreen':'fullscreen');$('fullscreen').setAttribute('aria-label',label);$('fullscreen').title=label;$('fullscreen').lastElementChild.textContent=label;
  }
  document.addEventListener('fullscreenchange',fullUI);document.addEventListener('webkitfullscreenchange',fullUI);
  let demoMode='idle',elapsed=0,startAt=0,timer=0,nextStep=0;
  const demo=data.demo||{};
  function demoFrames(){
    const project=records.get(demo.projectId) || entries.find(n=>n.kind==='project'&&byDirection.has(n.primaryDirectionId));
    const dir=records.get(project?.primaryDirectionId||project?.directionIds?.[0]);
    const path=byDirection.get(dir?.id);
    if(!path||!project)return [];
    const role=(neighbours.get(project.id)||[]).find(r=>r.type==='person-project');
    const person=role&&records.get(role.from===project.id?role.to:role.from);
    const stops=[path.group.id,path.section.id,dir.id];
    if(person?.kind==='person')stops.push(person.id);
    stops.push(project.id);
    const frames=[[0,()=>scene()?.home()]];
    let at=3100;
    for(const id of stops){
      frames.push([at,()=>scene()?.go(id)]);
      at+=['person','project'].includes(records.get(id).kind)?5800:3900;
    }
    frames.push([at,()=>scene()?.home()],[at+1800,()=>{demoMode='ended';demoUI();}]);
    return frames;
  }
  const frames=demoFrames();
  function demoUI(){
    const label={idle:'播放演示',playing:'暂停演示',paused:'继续演示',ended:'重新演示'}[demoMode];
    const quick=$('quick-demo');
    quick.setAttribute('aria-label',label);
    quick.title=label;
    icon(quick.firstElementChild,demoMode==='playing'?'pause':'play');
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
    if(mobileIndex.matches) setIndex(false);
    closePopup(false);
    if(demoMode==='playing'){elapsed=performance.now()-startAt;clearTimeout(timer);demoMode='paused';demoUI();}
    else play();
  };
  $('quick-demo').onclick=()=>$('demo').click();
  $('replay').onclick=()=>play(true);
  refresh(scene()?.getState?.()||{});demoUI();
  window.addEventListener('load',()=>{if(!scene())fail('三维程序未能启动。请检查本地文件是否完整，或刷新页面重试。');else {refresh(scene()?.getState?.()||{});openLink();}});
})();
