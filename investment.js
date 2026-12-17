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
  const market = window.MarketAtlas;
  const glyphs = [
    '<g transform="rotate(-25 16 16)"><path d="M11 11l10 10M21 11 11 21"/><rect x="13" y="12" width="6" height="8" rx="2" fill="currentColor"/><circle cx="8" cy="8" r="5"/><circle cx="24" cy="8" r="5"/><circle cx="24" cy="24" r="5"/><circle cx="8" cy="24" r="5"/></g>',
    '<rect x="4" y="5" width="24" height="22" rx="5"/><path d="M4 11h24M9 16l4 4-4 3m8-1 4 0M9 8h.2m3 0h.2"/>',
    '<path d="m4 10 12-6 12 6-12 6zM4 16l12 6 12-6M4 22l12 6 12-6"/><circle cx="16" cy="10" r="1" fill="currentColor"/>',
    '<path d="M13 22H8a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3v12l-2 2M10 10h12m-12 5h4m4 8v6l3-2 3 2v-6"/><circle cx="21" cy="20" r="4"/>'
  ];
  let snapshot = null;
  let brief = false;
  let returnToInvest = false;
  let pageTab = '';
  let home;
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
    d.append(close);
    if(kicker)d.append(el('small','iv-kicker',kicker));
    d.append(el('h2','',title));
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
  function workDialog(title,description){
    const d=dialog(title);
    d.classList.add('iv-work');
    d.append(el('p','iv-description',description));
    return d;
  }
  function inspect(item){
    const isPatent=!!item.stage;
    const d=isPatent?dialog(item.title,item.stage):workDialog(item.title,item.description);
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
      paragraph(d,'应用场景追问',item.question);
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
    const example=results.find(x=>x.id===id);
    const d=workDialog(n.title,example?.description||n.category+' · '+info.scene);
    d.classList.add('mk-popup');
    d.append(el('p','',n.summary||n.subtitle||'待补充'));
    const actions=el('div','iv-actions');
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
        button('复制公开链接',()=>copy('https://clzzzz5777.github.io/hkust-cse-research-topology/#'+fragment(),'已复制公开简报链接'),'iv-soft','copy'));
    }
    return actions;
  }
  function cases(part){
    const grid=el('div','iv-grid');
    for(const [i,item] of results.entries()){
      const card=button('',()=>inspect(item),'iv-card');
      const title=el('div','iv-meta');
      const arrow=el('span');
      ui().icon(arrow,'forward');
      title.append(symbol(i),el('h3','',item.title),arrow);
      card.append(title,el('p','iv-description',item.description),el('p','iv-summary-text',item.summary),
        el('small','',item.credit),el('strong','',item.highlight));
      grid.append(card);
    }
    part.append(grid);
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
      seed:window.SeedResearch.anonymous(rows),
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
  function publicProgress(part){
    const intro=band('公开进展与下一步','根据公开记录整理。基金接洽和投资情况暂未披露。');
    intro.append(button('查看 '+research.length+' 组课题与成果',()=>listResearch(),'iv-soft','box'));
    const events=el('div','iv-events iv-milestones');
    const header=el('div','iv-columns');
    for(const label of ['项目与成果','已公开的进展','建议向团队了解']){
      header.append(el('span','',label));
    }
    events.append(header);
    for(const item of results){
      const b=button('',()=>inspect(item),'iv-row');
      const arrow=el('span');
      ui().icon(arrow,'forward');
      b.append(el('strong','',item.title),el('small','',item.highlight),
        el('small','iv-question',item.question),arrow);
      events.append(b);
    }
    part.append(intro,events);
  }
  function previewProgress(){
    const {professors,partners,reviewedStudents,validated,reserved,proposed,paused,rejected,invested}=snapshot.summary;
    const d=dialog('匿名进展','仅含汇总数字');
    const text=[
      '学生种子基金 · '+snapshot.date,
      '本周新增 '+snapshot.weekNew+' 项，另有 '+snapshot.weekUpdated+' 项更新。',
      '联系教授 '+professors+' 位，其中确认合作 '+partners+' 位。',
      '已核实学生身份 '+reviewedStudents+' 项，技术已验证 '+validated+' 项，已入储 '+reserved+' 项。',
      '决策结果（含归档） · 拟投 '+proposed+' 项，已投资 '+invested+' 项，暂缓 '+paused+' 项，不投 '+rejected+' 项。'
    ].join('\n');
    d.append(el('p','iv-summary',text),button('复制摘要',async()=>{
      await copy(text,'已复制摘要');
      d.close();
    },'iv-primary','copy'));
    d.showModal();
  }
  function seedResources(part){
    const pair=el('div','iv-seed-pair');
    for(const [i,g] of window.SeedResearch.publicGroups().entries()){
      const card=el('section','iv-seed-group');
      const head=el('div','iv-seed-head');
      head.append(el('h3','',g.label),el('small','',i?'精选成果 '+g.base.length+' 组':'收录教师 '+g.base.length+' 位'));
      card.append(head);
      const max=Math.max(1,...g.rows.map(r=>r[1].length));
      for(const [label,items,definition] of g.rows){
        const b=button('',()=>{
          const d=dialog(label+' · '+items.length+g.unit,i?'精选课题与成果':'教师公开资料');
          d.append(el('p','',definition+'。'));
          for(const item of items){
            let detail;
            if(i){
              const scene=market.forProject(item.id)?.scene||item.subtitle;
              const names=item.personIds.map(id=>records.get(id)?.title).filter(Boolean);
              detail=scene+' · '+(names.join('、')||'关联教师待核');
            }else if(label==='主持企业合作课题'){
              const found=market.piFor(item.id).filter(f=>f.enterprise);
              detail=found.length+' 项 · '+found[0].title;
            }else if(label==='关联精选成果'){
              detail=research.filter(w=>w.personIds.includes(item.id)).map(w=>w.title).join('、');
            }else{
              const match=label==='曾创办企业'?market.isFounder:market.isEmployment;
              detail=market.factsFor(item.id).filter(match).map(f=>f.org+' · '+f.title).join('、');
            }
            row(d,item.title,detail,()=>i?showWork(item.id):showPerson(item.id));
          }
          d.showModal();
        },'iv-seed-bar');
        b.setAttribute('aria-label',label+'，'+items.length+g.unit+'，查看明细');
        b.title=definition;
        const track=el('i');
        track.style.setProperty('--reach',(100*items.length/max)+'%');
        track.setAttribute('aria-hidden','true');
        b.append(el('span','',label),track,el('b','',String(items.length)));
        card.append(b);
      }
      pair.append(card);
    }
    const note=el('div','iv-seed-method');
    note.append(el('p','iv-seed-caveat','点击横条查看明细。两图分别按人数、成果组数统计，各项可能重叠。公开资料不能确认融资轮次。'),
      button('查看统计口径 →',()=>{
        const d=dialog('教授与项目线索','统计口径');
        for(const g of window.SeedResearch.publicGroups()){
          d.append(el('h3','',g.label));
          for(const [label,items,definition] of g.rows)d.append(el('p','',label+'（'+items.length+g.unit+'）　'+definition+'。'));
        }
        d.append(el('p','','两图各自以最长横条为标尺。企业经历不代表已与基金合作。学生参与记录不能确认当前学籍、创业意愿或融资轮次。'));
        d.showModal();
      }));
    part.append(pair,note);
  }
  function seedProgress(part){
    if(!snapshot)return;
    const card=el('section','iv-seed-private');
    const head=el('div','iv-seed-head');
    head.append(el('h3','','种子轮项目核验'),el('small','',brief?'匿名汇总':'仅本机 · 项目管理记录'));
    const {values,unknown}=snapshot.seed;
    card.append(head);
    if(!values[0][1]){
      card.append(el('p','iv-seed-caveat','当前没有在跟记录，暂不统计种子轮项目。登记项目后，在「跟进 → 初筛」中填写融资轮次并补充依据。'));
    }else{
      const checks=el('div','iv-seed-checks');
      values.forEach(([label,value],i)=>{
        const b=(!brief&&value)?button('',()=>{
          const d=dialog(label,'仅本机 · 项目明细');
          const items=window.SeedResearch.counts(window.DealStore.list()).groups[i][1];
          for(const item of items)row(d,item.title,[item.seedRound,item.stage,item.nextStep||'下一步待补充'].join(' · '),()=>{
            d.close();ui().switchView('deals');window.AtlasDeals.openRecord(item.id);
          });
          d.showModal();
        }):el('div');
        b.append(el('b','',String(value)),el('span','',label));
        checks.append(b);
      });
      card.append(checks,el('p','iv-seed-caveat','在跟项目只含未归档的待决策或拟投记录，其中 '+unknown+' 项轮次待核。核验的三项依据为港科大学生身份、技术验证和外部试用反馈，均仅统计已核实种子轮的记录。依据齐备不代表通过投决。'));
    }
    if(!brief)card.append(button('进入项目管理 →',()=>toStage(''),'iv-link'));
    part.append(card);
  }
  function projectProgress(part){
    seedProgress(part);
    if(!snapshot){
      if(brief)publicProgress(part);
      else part.append(el('p','iv-note',window.DealStore.error));
      return;
    }
    const {stages,weekNew,weekUpdated,summary}=snapshot;
    const total=Object.values(stages).reduce((sum,n)=>sum+n,0);
    const active=total-stages['已归档'];
    const weekly='本周新增 '+weekNew+' 项，另有 '+weekUpdated+' 项更新。';
    const heading=band('项目跟进'+(brief?' · 匿名汇总':''),
      total?'当前跟进 '+active+' 项。'+weekly:'本机还没有登记项目。');
    if(!brief){
      const actions=el('div','iv-actions');
      if(total)actions.append(button('预览匿名进展',previewProgress,'iv-link','copy'));
      actions.append(button('进入项目管理',()=>toStage(total?'':'新线索'),'iv-primary','deals'));
      heading.append(actions);
    }
    part.append(heading);
    if(!total){
      if(!brief){
        const start=el('div','iv-events');
        row(start,'从课题中选取','查看 '+research.length+' 组课题与成果，在详情中登记线索。',()=>listResearch());
        row(start,'收集学生项目','打开自荐表，接收学生团队回传的项目简介。',()=>window.AtlasDeals.collect());
        part.append(start);
      }
      return;
    }
    metrics(part,Object.entries(stages),!brief);
    if(!brief){
      const scores=window.DealStore.list().map(d=>window.AtlasScoring.read(d.reviewCard).result.total).filter(Number.isFinite);
      const high=scores.filter(n=>n>=75).length;
      const jump=button('',()=>window.AtlasDeals.showRanking(high?75:0),'iv-rank');
      const arrow=el('span');
      ui().icon(arrow,'forward');
      jump.append(el('b','','评分排行'),el('span','','已评 '+scores.length+' 项，75 分及以上 '+high+' 项'),arrow);
      part.append(jump);
    }
    const {professors,partners,reviewedStudents,validated,reserved,incubating,proposed,paused,rejected,invested}=summary;
    const decisions=band('决策结果','按每个项目的最新结论统计，含已归档项目。');
    if(!brief)decisions.append(button('查看决策阶段',()=>toStage('投资决策'),'iv-link','deals'));
    part.append(decisions);
    metrics(part,[['拟投',proposed],['已投资',invested],['暂缓',paused],['不投',rejected]]);
    const coverage=el('details','iv-coverage');
    coverage.append(el('summary','','团队联系、技术验证与项目储备'));
    const note=band('在跟项目','已联系教师按人去重，其余按项目统计。');
    if(!brief&&reserved)note.append(button('查看入储项目',listReserves,'iv-soft','box'));
    coverage.append(note);
    metrics(coverage,[['已联系教师',professors],['其中确认合作',partners],['已核实学生身份',reviewedStudents],['技术已验证',validated],['已入储项目',reserved],['其中确认孵化',incubating]]);
    part.append(coverage);
  }
  function fragment(){
    return (brief?'brief':'invest')+(pageTab?'&tab='+pageTab:'')+(home?.chartParams||'');
  }
  function syncFragment(){
    try{history.replaceState(null,'','#'+fragment());}
    catch{ /* Some offline previews restrict changes to the URL. */ }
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
    function showDirections(){
      const index=views.findIndex(([key])=>key==='directions');
      select(index);
      syncFragment();
      tabs.children[index].focus({preventScroll:true});
      panel.scrollIntoView({block:'start'});
    }
    home=window.MarketOverview.build({brief,dialog,showWork,showPerson,showDirections,onChartChange:syncFragment,
      showTeachers:listPeople,showWorks:listResearch,actions:pageActions()});
    page.append(...home.overview());
    const panel=el('section','iv-panel');
    const tabs=el('div','iv-tabs');
    const body=el('div','iv-section');
    const views=[
      ['seed','教授与项目线索',seedResources],
      ['cases','转化案例',cases],
      ['applications','产业应用',home.applications],
      ['directions','研究方向',home.byDirection],
      ['progress','项目进展',projectProgress]
    ];
    const requested=new URLSearchParams(location.hash.slice(1)).get('tab');
    let selected=Math.max(0,views.findIndex(([key])=>key===requested));
    function select(i){
      selected=i;
      pageTab=i===0?'':views[i][0];
      Array.from(tabs.children).forEach((tab,j)=>tab.setAttribute('aria-pressed',String(i===j)));
      body.replaceChildren();
      views[i][2](body);
    }
    views.forEach(([,name],i)=>tabs.append(button(name,()=>{
      select(i);
      syncFragment();
    })));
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
    home=null;
    if(brief)returnToInvest=false;
    brief=false;
  }
  window.AtlasInvestment={open,close,inspect,fragment};
})();
