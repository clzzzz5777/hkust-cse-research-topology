/* Public brief is built entirely from published, non-local records.
   Local fund information is loaded on demand in the internal view only. */
(() => {
  'use strict';
  const root = document.getElementById('investment');
  const {patents, results, phases, checkedAt} = window.TransferData;
  const {records, entries, byDirection, groups} = window.AtlasIndex;
  const ui = () => window.AtlasUI;
  const research = entries.filter(n => !n.local && n.kind === 'project');
  const people = entries.filter(n => !n.local && n.kind === 'person');
  const links = window.LAYER_ATLAS.relations.filter(r => !r.local && r.type === 'person-project');
  const linked = new Set(links.map(r => r.from));
  const phaseOf=id=>phases.find(p=>p.ids.includes(id));
  const candidates=research.filter(n=>phaseOf(n.id)&&phaseOf(n.id)!==phases[0]);
  const colors = ['#6359ec','#3d84ed','#38abd7','#1cb3ae','#686ad2','#53b89c','#c68a51','#ae79d5'];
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
  const directions = new Set(groups.flatMap(g=>g.directionIds));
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
    paragraph(d,'下一步核验',item.next);
    if(isPatent)d.append(el('p','iv-note','当前权属、许可可得性及项目采用情况待核验。'));
    d.append(el('h3','','公开来源 · '+checkedAt));
    for(const pair of item.sources)d.append(source(...pair));
    if(!brief){
      const actions=el('div','iv-actions');
      const jump=id=>{d.close();window.AtlasDirectory.inspect(id);};
      actions.append(button('查看'+researcher.title,()=>jump(researcher.id),'iv-soft','person'));
      if(!isPatent)actions.append(button(window.AtlasDeals.linkedDeal(window.DealStore.list(),records.get(item.id))?'查看跟进记录':'登记新线索',()=>{d.close();ui().track(item.id);},'iv-primary','deals'));
      else actions.append(button('从专利建立线索',()=>{
        d.close();
        ui().switchView('deals');
        window.AtlasDeals.addFromPatent(item);
      },'iv-primary','deals'));
      d.append(actions);
    }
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
  function listResearch(title,items,definition=''){
    const d=dialog(title,'图谱公开资料 · '+items.length+' 条');
    if(definition)d.append(el('p','iv-definition',definition));
    for(const n of items){
      const names=links.filter(r=>r.to===n.id).map(r=>records.get(r.from).title);
      row(d,n.title,[phaseOf(n.id)?.name,...names,n.stage==='待核验'?'':n.stage].filter(Boolean).join(' · '),()=>{
        if(!brief){d.close();window.AtlasDirectory.inspect(n.id);return;}
        const evidence=results.find(r=>r.id===n.id);
        if(evidence)return inspect(evidence);
        const card=dialog(n.title,n.category);
        card.append(el('p','',n.summary||n.subtitle||'研究内容待补充'));
        for(const r of links.filter(r=>r.to===n.id)){
          paragraph(card,records.get(r.from).title+' · '+r.label,r.evidence);
        }
        card.append(el('h3','','资料来源'));
        for(const s of n.sources||[]){
          if(/^https?:/.test(s.url))card.append(source(s.title||s.url,s.url));
          else card.append(el('p','iv-note',s.title||s.file||s));
        }
        card.showModal();
      });
    }
    d.showModal();
  }
  function listPeople(items,title){
    const d=dialog(title,'公开收录 · '+items.length+' 位');
    for(const n of items){
      const ids=links.filter(r=>r.from===n.id).map(r=>r.to);
      const caption=[...n.directionIds.map(id=>records.get(id)?.title),ids.length+' 条成果关联'].join(' · ');
      row(d,n.title,caption,()=>{
        if(!brief){d.close();window.AtlasDirectory.inspect(n.id);return;}
        const person=dialog(n.title,n.nameEn||'教师资料');
        person.append(el('p','',caption));
        if(ids.length)person.append(button('查看关联课题与成果',()=>listResearch(n.title,research.filter(x=>ids.includes(x.id))),'iv-soft','box'));
        for(const p of patents.filter(p=>p.personId===n.id))row(person,p.title,p.stage,()=>inspect(p));
        person.append(el('h3','','资料来源'));
        for(const s of n.sources||[])if(/^https?:/.test(s.url))person.append(source(s.title||s.url,s.url));
        person.showModal();
      });
    }
    d.showModal();
  }
  // Each published record has exactly one primary discipline and one display bucket.
  function flow(){
    const box=el('div','iv-flow');
    const left=groups.map((g,i)=>({name:g.shortTitle,color:colors[i],items:[]}));
    const right=phases.map(({name,definition})=>({name,definition,items:[]}));
    const cells=left.map(()=>right.map(()=>[]));
    for(const n of research){
      const i=groups.indexOf(byDirection.get(n.primaryDirectionId).group);
      const j=phases.indexOf(phaseOf(n.id));
      if(i<0||j<0)continue;
      cells[i][j].push(n);
      left[i].items.push(n);
      right[j].items.push(n);
    }
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 400 300');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    const unit=156/research.length;
    function side(data,name){
      const wrap=el('div','iv-side '+name);
      const extra=(300-research.length*unit)/(data.length-1);
      let y=0;
      for(const [index,item] of data.entries()){
        item.pos=y;
        const size=item.items.length*unit;
        const mark=button('',()=>listResearch(item.name,item.items,item.definition),'iv-mark');
        mark.style.top=(y+size/2)/3+'%';
        mark.style.setProperty('--ink',item.color||'#718aa9');
        mark.style.setProperty('--weight',size/300);
        mark.append(el('span','',item.name),el('b','',item.items.length));
        const focus=()=>{
          for(const p of svg.children)p.style.opacity=p.dataset[name]===String(index)?'.92':'.10';
        };
        const blur=()=>{for(const p of svg.children)p.style.removeProperty('opacity');};
        mark.onmouseenter=mark.onfocus=focus;
        mark.onmouseleave=mark.onblur=blur;
        wrap.append(mark);
        y+=size+extra;
      }
      return wrap;
    }
    box.append(side(left,'from'),svg,side(right,'to'));
    cells.forEach((cols,i)=>cols.forEach((items,j)=>{
      if(!items.length)return;
      const a=left[i], b=right[j], h=items.length*unit, y=a.pos, z=b.pos;
      const p=document.createElementNS(svg.namespaceURI,'path');
      p.setAttribute('d','M0 '+y+' C180 '+y+' 225 '+z+' 400 '+z+' v'+h+' C225 '+(z+h)+' 180 '+(y+h)+' 0 '+(y+h)+'Z');
      p.setAttribute('fill',a.color);
      p.dataset.from=i;p.dataset.to=j;
      p.onclick=()=>listResearch(a.name+' · '+b.name,items,b.definition);
      const hint=document.createElementNS(svg.namespaceURI,'title');
      hint.textContent=a.name+' · '+b.name+' · '+items.length+' 条';
      p.append(hint);
      svg.append(p);
      a.pos+=h;b.pos+=h;
    }));
    return box;
  }
  async function copy(text,message){
    try { await navigator.clipboard.writeText(text); ui().toast(message); }
    catch { window.prompt('复制内容',text); }
  }
  function definitions(){
    const d=dialog('成果阶段如何划分','统计口径 · '+research.length+' 条公开资料');
    d.append(el('p','','每个条目按主方向归入一个学科。若有多种成果，按已有资料中最具体的进展归类一次。点击下列阶段可看明细。'));
    for(const phase of phases){
      const items=research.filter(n=>phase.ids.includes(n.id));
      row(d,phase.name+' · '+items.length,phase.definition,()=>{
        d.close();
        listResearch(phase.name,items,phase.definition);
      });
    }
    d.append(el('p','iv-note','阶段反映公开资料的覆盖情况。公司注册、技术验证、投资决策均需单独核对。'));
    d.showModal();
  }
  function hero(){
    const head=el('div','iv-hero');
    const lead=el('div','iv-lead');
    lead.append(el('span','iv-kicker','香港科技大学 · 学生种子基金'),
      el('h2','','科研转化总览'),
      el('p','','本期覆盖 CSE 及关联院系的 '+groups.length+' 个学科、'+directions.size+' 个研究方向。'+linked.size+' 位教师有可追溯的成果关联。'));
    const stats=el('div','iv-stats');
    for(const [value,name,action] of [
      [people.length,'收录教师',()=>listPeople(people,'收录教师')],
      [research.length,'课题与成果',()=>listResearch('课题与成果',research)],
      [candidates.length,'候选线索',()=>candidateList()]
    ]){
      const b=button('',action);
      b.append(el('strong','',value),el('span','',name));
      stats.append(b);
    }
    const actions=el('div','iv-actions');
    if(!brief){
      actions.append(button('投资人简报',()=>{
        returnToInvest=true;
        ui().switchView('brief');
      },'iv-primary','present'),button('查看关联教师',()=>listPeople(people.filter(p=>linked.has(p.id)),'有成果关联的教师'),'iv-soft','people'));
    }else{
      actions.append(button('打印 / 存为 PDF',()=>window.print(),'iv-primary','present'),
        button('复制公开链接',()=>copy('https://clzzzz5777.github.io/hkust-cse-research-topology/#brief','已复制公开简报链接'),'iv-soft','copy'));
    }
    lead.append(stats,actions);
    const plot=el('div','iv-plot');
    const title=el('div','iv-plot-title');
    title.append(el('h3','','学科与成果阶段'),button('统计口径',definitions,'iv-link','info'));
    plot.append(title,flow(),el('p','iv-note','左侧为学科，右侧为成果阶段。线越宽，收录条目越多。点击可查明细。'));
    head.append(lead,plot);
    return head;
  }
  function candidateList(){
    listResearch('候选线索',candidates,'公开资料已有论文、工具、试点或创办企业的记录。经团队登记后才计入新线索。');
  }
  function cases(part){
    const grid=el('div','iv-grid');
    for(const [i,item] of results.entries()){
      const b=button('',()=>inspect(item),'iv-card');
      const meta=el('div','iv-meta');
      const arrow=el('span');
      ui().icon(arrow,'forward');
      meta.append(symbol(i),el('span','',phaseOf(item.id).name),arrow);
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
    const lead=band('从公开成果筛选线索','已收录 '+research.length+' 条课题与成果，其中 '+candidates.length+' 条有具体产出。登记前先核对团队身份、政府资助、公司注册和论文发表情况。');
    lead.append(button('查看 '+candidates.length+' 条候选',candidateList,'iv-soft','box'));
    part.append(lead);
    if(!snapshot){
      const events=el('div','iv-events');
      for(const phase of phases.slice(1)){
        row(events,phase.name+' · '+phase.ids.length,phase.definition,()=>listResearch(phase.name,phase.ids.map(id=>records.get(id)),phase.definition));
      }
      part.append(events,el('p','iv-note','公开简报展示候选依据。实际接洽和初筛进度以团队登记为准。'));
    }
  }
  function decisions(part){
    if(!snapshot){
      if(!brief){part.append(el('p','iv-note',window.DealStore.error));return;}
      part.append(band('目前暂无公开披露的投资记录','企业创办、获奖和试点可以说明科研转化进度。基金投资需要独立的决策记录和出资凭证。'));
      const events=el('div','iv-events');
      row(events,'研究基础','核对研究人员、论文、技术原型和知识产权。',()=>listPeople(people.filter(p=>linked.has(p.id)),'有成果关联的教师'));
      row(events,'团队与试点','核对团队角色、试点目标与执行情况。',()=>listResearch('试点探索',research.filter(n=>phaseOf(n.id)?.name==='试点探索')));
      row(events,'企业主体','核对注册主体、人员关系及成果使用权。',()=>listResearch('企业创办',research.filter(n=>phaseOf(n.id)?.name==='企业创办')));
      part.append(events);
      return;
    }
    const {professors,partners,reviewedStudents,validated,reserved,incubating,proposed,paused,rejected,invested}=snapshot.summary;
    const bar=band('投资决策 · '+(brief?'匿名汇总':'本机记录'),'按项目最新决策统计，包含已归档项目。已投资单独统计，须有日期及出资依据。');
    if(!brief)bar.append(button('查看决策阶段',()=>toStage('投资决策'),'iv-primary','deals'));
    part.append(bar);
    metrics(part,[['暂缓',paused],['不投',rejected],['拟投',proposed],['已投资',invested]]);
    const checks=band('在跟项目核验','已联系教授按人去重，其余按在跟项目统计。各项独立核验，已归档项目除外。');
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
      }else bar.append(el('span','','公开资料 · '+checkedAt));
      page.append(bar);
    }
    page.append(hero());
    const panel=el('section','iv-panel');
    const tabs=el('div','iv-tabs');
    const body=el('div','iv-section');
    const views=[['转化案例',cases],['投研进展',researchProgress],['投资进展',decisions]];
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
    footer.append(el('strong','','公开数据 · '+checkedAt),
      el('span','','按主方向去重统计。教授与成果的关联以原始资料记载的角色为准。'));
    if(!brief)footer.append(button('使用说明',()=>window.AtlasGuide.open(),'iv-link','book'));
    page.append(panel,footer);
    root.replaceChildren(page);
    function renderSections(){
      select(selected);
      if(brief){
        root.querySelector('.ar-report')?.remove();
        root.append(window.AtlasReport.build({flow,snapshot}));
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
