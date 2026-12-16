/* Public brief is built entirely from published, non-local records.
   Local fund information is loaded on demand in the internal view only. */
(() => {
  'use strict';
  const root = document.getElementById('investment');
  const {patents, results, checkedAt} = window.TransferData;
  const {records, entries} = window.AtlasIndex;
  const ui = () => window.AtlasUI;
  const research = entries.filter(n => !n.local && n.kind === 'project');
  const people = entries.filter(n => !n.local && n.kind === 'person');
  const links = window.LAYER_ATLAS.relations.filter(r => !r.local && r.type === 'person-project');
  const linked = new Set(links.map(r => r.from));
  const market = window.MarketAtlas;
  const caseLines = [
    ['应急物资配送','入选香港首批低空经济监管沙盒试点','联合救援机构，比较偏远地点的送达时间与单次配送成本。'],
    ['智能体评测','32 款软件，108 项可验证任务','由企业提供脱敏流程，测试智能体的任务完成率和单次调用成本。'],
    ['多模态数字病理','覆盖 32 种癌症，校方手册标注 TRL 6','由医疗伙伴设计跨院验证，先明确数据使用范围及评测标准。'],
    ['隐私计算','2024 年在香港注册，2025 年获奖','与数据使用方确认合规边界，比较加密计算与原系统的处理成本。']
  ];
  const glyphs = [
    '<g transform="rotate(-25 16 16)"><path d="M11 11l10 10M21 11 11 21"/><rect x="13" y="12" width="6" height="8" rx="2" fill="currentColor"/><circle cx="8" cy="8" r="5"/><circle cx="24" cy="8" r="5"/><circle cx="24" cy="24" r="5"/><circle cx="8" cy="24" r="5"/></g>',
    '<rect x="4" y="5" width="24" height="22" rx="5"/><path d="M4 11h24M9 16l4 4-4 3m8-1 4 0M9 8h.2m3 0h.2"/>',
    '<path d="m4 10 12-6 12 6-12 6zM4 16l12 6 12-6M4 22l12 6 12-6"/><circle cx="16" cy="10" r="1" fill="currentColor"/>',
    '<path d="M13 22H8a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3v12l-2 2M10 10h12m-12 5h4m4 8v6l3-2 3 2v-6"/><circle cx="21" cy="20" r="4"/>'
  ];
  let snapshot = null;
  let brief = false;
  let returnToInvest = false;
  const el = (tag, name, text) => {
    const result = document.createElement(tag);
    if (name) result.className = name;
    if (text != null) result.textContent = text;
    return result;
  };
  function button(text, action, name='', icon=''){
    const b=el('button',name,text);
    if(icon){
      const span=el('span');
      ui().icon(span,icon);
      b.prepend(span);
    }
    b.onclick=action;
    return b;
  }
  function source(label, url){
    const a=el('a','iv-source',label);
    a.href=url;
    a.target='_blank';
    a.rel='noopener noreferrer';
    const arrow=el('span');
    ui().icon(arrow,'external');
    a.append(arrow);
    return a;
  }
  function symbol(i){
    const span=el('span','iv-symbol iv-color-'+i);
    span.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true">'+glyphs[i]+'</svg>';
    return span;
  }
  function dialog(title,kicker){
    const d=el('dialog','iv-dialog');
    d.setAttribute('aria-label',title);
    const close=button('',()=>d.close(),'iv-dismiss','close');
    close.setAttribute('aria-label','关闭');
    d.append(close,el('small','iv-kicker',kicker),el('h2','',title));
    d.onclose=()=>d.remove();
    d.onclick=e=>{
      const r=d.getBoundingClientRect();
      if(e.target===d && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
    };
    document.getElementById('atlas-shell').append(d);
    return d;
  }
  function paragraph(d,title,content){
    d.append(el('h3','',title),el('p','',content));
  }
  function inspect(item){
    const isPatent=!!item.stage;
    const d=dialog(item.title,item.stage||item.type);
    const researcher=records.get(item.personId);
    d.append(el('p','',item.summary));
    if(isPatent){
      paragraph(d,'发明人及登记机构',item.inventors+' · '+item.institution);
      paragraph(d,'公告记录',item.id+' · '+item.date+(item.sameFamily?' · 美国同族 '+item.sameFamily:''));
    }else paragraph(d,'团队与角色',item.team);
    paragraph(d,'已有证据',item.proof);
    if(!isPatent){
      const facts=el('dl','iv-checks');
      ['团队构成','政府资助','公司注册','论文发表'].forEach((name,i)=>{
        facts.append(el('dt','',name),el('dd','',item.checks[i]));
      });
      d.append(facts);
      paragraph(d,'建议验证场景',caseLines[results.indexOf(item)][2]);
    }
    paragraph(d,'下次访谈建议',item.next);
    if(isPatent)d.append(el('p','iv-note','当前权属、许可可得性及项目采用情况待核验。'));
    d.append(el('h3','','公开来源 · '+checkedAt));
    for(const pair of item.sources)d.append(source(...pair));
    const actions=el('div','iv-actions');
    actions.append(button('查看'+researcher.title,()=>showPerson(researcher.id),'iv-soft','person'));
    if(!brief){
      if(!isPatent)actions.append(button(window.AtlasDeals.linkedDeal(window.DealStore.list(),records.get(item.id))?'查看跟进记录':'登记新线索',()=>{d.close();ui().track(item.id);},'iv-primary','deals'));
      else actions.append(button('从专利建立线索',()=>{
        d.close();
        ui().switchView('deals');
        window.AtlasDeals.addFromPatent(item);
      },'iv-primary','deals'));
    }
    d.append(actions);
    d.showModal();
  }
  function row(d,title,description,action){
    const b=button('',action,'iv-row');
    const text=el('span');
    text.append(el('strong','',title),el('small','',description));
    const arrow=el('span');
    ui().icon(arrow,'forward');
    b.append(text,arrow);
    d.append(b);
  }
  function cite(d,n){
    const refs=(n.sources||[]).filter(s=>/^https?:/.test(s.url));
    if(refs.length)d.append(el('h3','','资料来源'));
    for(const s of refs)d.append(source(s.title||s.url,s.url));
  }
  function showWork(id){
    const n=records.get(id);
    const info=market.forProject(id);
    const d=dialog(n.title,n.category+' · '+info.scene);
    d.classList.add('mk-popup');
    d.append(el('p','',n.summary||n.subtitle||'待补充'));
    const actions=el('div','iv-actions');
    const example=results.find(x=>x.id===id);
    if(!brief){
      const tracked=window.AtlasDeals.linkedDeal(window.DealStore.list(),n);
      actions.append(button(tracked?'查看跟进记录':'登记新线索',()=>ui().track(id),'iv-primary','deals'));
    }
    if(example){
      actions.append(button('转化案例与资料',()=>inspect(example),'iv-soft','box'));
      paragraph(d,'公开进展',example.proof);
    }
    if(actions.childElementCount)d.append(actions);
    paragraph(d,'市场匹配 · 建议访谈',info.fit);
    if(n.personIds.length)d.append(el('h3','','相关教师与角色'));
    else if(n.team)paragraph(d,'论文作者',n.team+'。'+(n.roleNote||''));
    for(const r of links.filter(r=>r.to===id)){
      row(d,records.get(r.from).title+' · '+r.label,r.evidence,()=>showPerson(r.from));
    }
    const evidence=market.evidence(id);
    if(evidence)d.append(evidence);
    cite(d,n);
    d.showModal();
  }
  function showPerson(id){
    const n=records.get(id);
    const d=dialog(n.title,[n.nameEn,n.category].filter(Boolean).join(' · '));
    d.classList.add('mk-popup');
    d.append(el('p','',n.summary||n.subtitle||''));
    const items=links.filter(r=>r.from===id);
    const actions=el('div','iv-actions');
    if(items.length)actions.append(button('关联成果 '+items.length,()=>listResearch(n.title,items.map(r=>records.get(r.to))),'iv-soft','box'));
    if(!brief)actions.append(button('从该教师登记线索',()=>ui().track(id),'iv-primary','deals'));
    if(actions.childElementCount)d.append(actions);
    const evidence=market.evidence(id);
    if(evidence)d.append(evidence);
    for(const item of patents.filter(p=>p.personId===id))row(d,item.title,item.stage,()=>inspect(item));
    cite(d,n);
    d.showModal();
  }
  function listResearch(title='课题与成果',items=research){
    const d=dialog(title,'图谱公开资料 · '+items.length+' 条');
    for(const n of items){
      const names=n.personIds.map(id=>records.get(id).title);
      row(d,n.title,[market.forProject(n.id).scene,n.category,...names].join(' · '),()=>showWork(n.id));
    }
    d.showModal();
  }
  function listPeople(items=people,title='收录教师'){
    const d=dialog(title,'公开收录 · '+items.length+' 位');
    for(const n of items){
      const pi=market.piFor(n.id);
      const caption=[...n.directionIds.map(id=>records.get(id)?.title),
        '收录课题 '+pi.length,'企业合作 '+pi.filter(f=>f.enterprise).length].join(' · ');
      row(d,n.title,caption,()=>showPerson(n.id));
    }
    d.showModal();
  }
  async function copy(text,message){
    try { await navigator.clipboard.writeText(text); ui().toast(message); }
    catch { window.prompt('复制内容',text); }
  }
  function pageActions(){
    const actions=el('div','iv-actions');
    if(!brief){
      actions.append(button('投资人简报',()=>{
        returnToInvest=true;
        ui().switchView('brief');
      },'iv-primary','present'));
    }else{
      actions.append(button('打印 / 存为 PDF',()=>window.print(),'iv-primary','present'),
        button('复制公开链接',()=>copy('https://clzzzz5777.github.io/hkust-cse-research-topology/#brief','已复制公开简报链接'),'iv-soft','copy'));
    }
    return actions;
  }
  function cases(part){
    const grid=el('div','iv-grid');
    for(const [i,item] of results.entries()){
      const b=button('',()=>inspect(item),'iv-card');
      const meta=el('div','iv-meta');
      const arrow=el('span');
      ui().icon(arrow,'forward');
      meta.append(symbol(i),el('span','',item.type),arrow);
      const person=records.get(item.personId);
      b.append(meta,el('h3','',item.title),el('small','',person.title+' · '+caseLines[i][0]),
        el('p','',item.summary),el('strong','',caseLines[i][1]));
      grid.append(b);
    }
    part.append(grid,el('p','iv-note','选列有试点记录、开放工具、技术转移材料或公司登记的案例。点击查看团队角色、证明文件和待核验事项。'));
  }
  function band(title,note){
    const bar=el('div','iv-band');
    const copy=el('div');
    copy.append(el('h3','',title),el('p','iv-note',note));
    bar.append(copy);
    return bar;
  }
  function readSnapshot(){
    const store=window.DealStore;
    if(store.error)return null;
    const rows=store.list();
    const now=new Date();
    const start=new Date(now);
    start.setDate(now.getDate()-(now.getDay()+6)%7);
    start.setHours(0,0,0,0);
    const recent=stamp=>new Date(stamp)>=start && new Date(stamp)<=now;
    return {
      stages:Object.fromEntries(store.stages.map(stage=>[stage,rows.filter(d=>d.stage===stage).length])),
      weekNew:rows.filter(d=>recent(d.createdAt)).length,
      weekUpdated:rows.filter(d=>!recent(d.createdAt)&&recent(d.updatedAt)).length,
      summary:store.summary(),
      date:now.toLocaleDateString('sv-SE')
    };
  }
  function toStage(stage){
    ui().switchView('deals');
    window.AtlasDeals.showStage(stage);
  }
  function metrics(part,entries,interactive=false){
    const stats=el('div','iv-stats iv-progress');
    for(const [name,value] of entries){
      const b=interactive?button('',()=>toStage(name)):el('div');
      b.append(el('strong','',value),el('span','',name));
      stats.append(b);
    }
    part.append(stats);
  }
  function listReserves(){
    const d=dialog('已确认入储的项目','内部资料 · 仅本机');
    for(const deal of window.DealStore.list()){
      if(deal.stage==='已归档'||!deal.reserveEvidence||deal.reserveStatus==='未确认')continue;
      const fields=[deal.team||'团队待补充',deal.teamStage||'技术阶段待核验','BP '+deal.bpStatus,deal.reserveStatus];
      row(d,deal.title,fields.join(' · '),()=>{
        d.close();
        ui().switchView('deals');
        window.AtlasDeals.openRecord(deal.id);
      });
    }
    d.showModal();
  }
  function researchProgress(part){
    if(snapshot){
      const hasData=Object.values(snapshot.stages).some(n=>n>0);
      const weekly='本周新增 '+snapshot.weekNew+' 项，另有 '+snapshot.weekUpdated+' 项更新。';
      const bar=band('投研跟进 · '+(brief?'匿名汇总':'本机记录'),hasData?weekly:'本机暂无项目记录。登记线索后，各阶段会显示实际项目数。');
      if(!brief)bar.append(button('进入项目管理',()=>toStage('新线索'),'iv-primary','deals'));
      part.append(bar);
      metrics(part,Object.entries(snapshot.stages),!brief);
    }else if(!brief)part.append(el('p','iv-note',window.DealStore.error));
    const lead=band('从科研成果发现项目','从团队与课题出发，访谈学生对创业的投入、成果使用权和第一批潜在客户。');
    lead.append(button('浏览 '+research.length+' 条课题与成果',()=>listResearch(),'iv-soft','box'));
    part.append(lead);
    if(!brief&&snapshot){
      const scores=window.DealStore.list().map(d=>window.AtlasScoring.read(d.reviewCard).result.total).filter(Number.isFinite);
      const summary=band('评分排行','已评完 '+scores.length+' 项，其中 '+scores.filter(n=>n>=75).length+' 项达到 75 分。可按总分、科研技术、产业或团队转化查看。');
      summary.append(button('查看 75 分及以上',()=>window.AtlasDeals.showRanking(75),'iv-soft','invest'));
      part.append(summary);
    }
  }
  function decisions(part){
    if(!snapshot){
      if(!brief){part.append(el('p','iv-note',window.DealStore.error));return;}
      part.append(band('目前暂无公开披露的投资记录','企业创办、获奖和试点可以说明科研转化进度。基金投资需要独立的决策记录和出资凭证。'));
      const events=el('div','iv-events');
      row(events,'研究基础','核对研究人员、论文、技术原型和知识产权。',()=>listPeople(people.filter(p=>linked.has(p.id)),'有成果关联的教师'));
      row(events,'团队与试点','核对团队角色、试点目标与执行情况。',()=>listResearch('试点探索',research.filter(n=>n.id==='aero')));
      row(events,'企业主体','核对注册主体、人员关系及成果使用权。',()=>listResearch('企业创办',research.filter(n=>n.category?.includes('企业'))));
      part.append(events);
      return;
    }
    const {professors,partners,reviewedStudents,validated,reserved,incubating,proposed,paused,rejected,invested}=snapshot.summary;
    const bar=band('投资决策 · '+(brief?'匿名汇总':'本机记录'),'按项目最新决策统计，包含已归档项目。已投资单独统计，须有日期及出资依据。');
    if(!brief)bar.append(button('查看决策阶段',()=>toStage('投资决策'),'iv-primary','deals'));
    part.append(bar);
    metrics(part,[['暂缓',paused],['不投',rejected],['拟投',proposed],['已投资',invested]]);
    const checks=band('项目团队与技术进展','已联系教授按人去重，其余按在跟项目统计。各项分别统计，已归档项目除外。');
    if(!brief){
      const actions=el('div','iv-actions');
      if(reserved)actions.append(button('查看入储项目',listReserves,'iv-soft','box'));
      actions.append(button('预览匿名进展',()=>{
        const d=dialog('匿名进展','仅含汇总数字');
        const text='学生种子基金 · '+snapshot.date+'\n本周新增 '+snapshot.weekNew+' 项，更新 '+snapshot.weekUpdated+' 项。\n联系教授 '+professors+' 位，其中确认合作 '+partners+' 位。\n已核实学生身份 '+reviewedStudents+' 项，技术已验证 '+validated+' 项，已入储 '+reserved+' 项。\n投资决策（含归档） · 暂缓 '+paused+' 项，不投 '+rejected+' 项，拟投 '+proposed+' 项，已投资 '+invested+' 项。';
        d.append(el('p','iv-summary',text),button('复制摘要',async()=>{await copy(text,'已复制摘要');d.close();},'iv-primary','copy'));
        d.showModal();
      },'iv-soft','copy'));
      checks.append(actions);
    }
    part.append(checks);
    metrics(part,[['已联系教授',professors],['其中确认合作',partners],['已核实学生身份',reviewedStudents],['技术已验证',validated],['已入储项目',reserved],['其中确认孵化',incubating]]);
  }
  function open(mode){
    brief=mode==='brief';
    root.hidden=false;
    root.scrollTop=0;
    snapshot=brief?null:readSnapshot();
    const page=el('div','iv-page');
    if(brief){
      const bar=el('div','iv-bar');
      if(returnToInvest)bar.append(button('返回总览',()=>ui().switchView('invest'),'iv-return','back'));
      bar.append(el('strong','','HKUST CSE　/　投资人简报'));
      if(returnToInvest && !window.DealStore.error){
        const label=el('label','iv-consent');
        const include=el('input');
        include.type='checkbox';
        include.onchange=()=>{
          snapshot=include.checked?readSnapshot():null;
          renderSections();
        };
        label.append(include,'仅本次预览及打印附本机匿名统计');
        bar.append(label);
      }else bar.append(el('span','','公开资料 · 2026-12-17'));
      page.append(bar);
    }
    const home=window.MarketOverview.build({brief,dialog,showWork,showPerson,
      showTeachers:listPeople,showWorks:listResearch,actions:pageActions()});
    page.append(...home.overview());
    const panel=el('section','iv-panel');
    const tabs=el('div','iv-tabs');
    const body=el('div','iv-section');
    const views=[['产业应用',home.applications],['研究方向',home.byDirection],['转化案例',cases],['投研进展',researchProgress],['投资进展',decisions]];
    let selected=0;
    function select(i){
      selected=i;
      Array.from(tabs.children).forEach((tab,j)=>tab.setAttribute('aria-pressed',String(i===j)));
      body.replaceChildren();
      views[i][1](body);
    }
    views.forEach(([name],i)=>tabs.append(button(name,()=>select(i))));
    panel.append(tabs,body);
    const footer=el('footer','iv-campus');
    footer.append(el('strong','','公开数据 · 2026-12-17'),
      el('span','','应用场景与访谈问题为投研归纳。教师经历、科研课题与基金跟进项目分别统计。'));
    if(!brief)footer.append(button('使用说明',()=>window.AtlasGuide.open(),'iv-link','book'));
    page.append(panel,footer);
    root.replaceChildren(page);
    function renderSections(){
      select(selected);
      if(brief){
        root.querySelector('.ar-report')?.remove();
        root.append(window.AtlasReport.build({snapshot}));
      }
    }
    renderSections();
  }
  function close(){
    for(const d of document.querySelectorAll('dialog.iv-dialog[open]'))d.close();
    root.hidden=true;
    root.replaceChildren();
    snapshot=null;
    if(brief)returnToInvest=false;
    brief=false;
  }
  window.AtlasInvestment={open,close,inspect};
})();
