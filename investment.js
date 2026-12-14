/* Public brief is built entirely from published, non-local records.
   Only the explicit internal progress tab reads the local deal ledger. */
(() => {
  'use strict';
  const root = document.getElementById('investment');
  const {patents, results, scope, checkedAt} = window.TransferData;
  const {records, entries, byDirection, groups} = window.AtlasIndex;
  const ui = () => window.AtlasUI;
  const research = entries.filter(n => !n.local && n.kind === 'project');
  const people = entries.filter(n => !n.local && n.kind === 'person');
  const links = window.LAYER_ATLAS.relations.filter(r => !r.local && r.type === 'person-project');
  const linked = new Set(links.map(r => r.from));
  const workTypes = [
    ['学生团队项目',['aero']], ['学生科研工具',['tool']],
    ['论文、工具与原型',['mstar','gem','sql','fint','smart']],
    ['企业与方案线索',['sing','iot','privacy','agora']], ['研究课题与主题',[]]
  ];
  const colors = ['#6359ec','#3d84ed','#38abd7','#1cb3ae','#686ad2','#53b89c','#c68a51','#ae79d5'];
  const caseLines = [
    ['应急物资配送','入选香港首批低空经济监管沙盒试点','联合救援机构，比较偏远地点的送达时间与单次配送成本。'],
    ['智能体评测','32 款软件，108 项可验证任务','由企业提供脱敏流程，测试智能体的任务完成率和单次调用成本。'],
    ['多模态数字病理','覆盖 32 种癌症，校方手册标注 TRL 6','由医疗伙伴设计跨院验证，先明确数据使用范围及评测标准。']
  ];
  const glyphs = [
    '<g transform="rotate(-25 16 16)"><path d="M11 11l10 10M21 11 11 21"/><rect x="13" y="12" width="6" height="8" rx="2" fill="currentColor"/><circle cx="8" cy="8" r="5"/><circle cx="24" cy="8" r="5"/><circle cx="24" cy="24" r="5"/><circle cx="8" cy="24" r="5"/></g>',
    '<rect x="4" y="5" width="24" height="22" rx="5"/><path d="M4 11h24M9 16l4 4-4 3m8-1 4 0M9 8h.2m3 0h.2"/>',
    '<path d="m4 10 12-6 12 6-12 6zM4 16l12 6 12-6M4 22l12 6 12-6"/><circle cx="16" cy="10" r="1" fill="currentColor"/>',
    '<path d="M13 22H8a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3v12l-2 2M10 10h12m-12 5h4m4 8v6l3-2 3 2v-6"/><circle cx="21" cy="20" r="4"/>'
  ];
  const plan = [
    ['第 1–30 天','确认学生团队与权属','基金走访课题组，核对学生负责人、创业意愿、技术来源及校方授权路径。','团队确认单与知识产权清单'],
    ['第 31–60 天','共同设计场景验证','产业投资人提出真实需求，学生团队提供原型，三方约定测试基线、成本上限与验收标准。','有负责人和截止日的试点方案'],
    ['第 61–90 天','复盘并决定下一步','对照实测结果、用户反馈和许可条件，决定继续孵化、补做验证或暂缓，并记录原因。','试点报告与下一阶段资源需求']
  ];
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
    if(!isPatent)paragraph(d,'可共同验证的场景',caseLines[results.indexOf(item)][2]);
    paragraph(d,'下一步核验',item.next);
    if(isPatent)d.append(el('p','iv-note','当前权属、许可可得性及项目采用情况待核验。'));
    d.append(el('h3','','公开来源 · '+checkedAt));
    for(const pair of item.sources)d.append(source(...pair));
    if(!brief){
      const actions=el('div','iv-actions');
      const jump=id=>{d.close();ui().locate(id);};
      actions.append(button('查看'+researcher.title,()=>jump(researcher.id),'iv-soft','person'));
      if(!isPatent)actions.append(button('管理项目跟进',()=>{d.close();ui().track(item.id);},'iv-primary','deals'));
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
  function listResearch(title,items){
    const d=dialog(title,'图谱公开资料 · '+items.length+' 条');
    for(const n of items){
      const names=links.filter(r=>r.to===n.id).map(r=>records.get(r.from).title);
      row(d,n.title,[n.category,...names].join(' · '),()=>{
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
        if(!brief)card.append(button('在图谱中查看',()=>{card.close();d.close();ui().locate(n.id);},'iv-primary','tree'));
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
        if(!brief){d.close();ui().locate(n.id);return;}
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
    const right=workTypes.map(([name])=>({name,items:[]}));
    const cells=left.map(()=>right.map(()=>[]));
    for(const n of research){
      const i=groups.indexOf(byDirection.get(n.primaryDirectionId).group);
      const index=workTypes.findIndex(([,ids])=>ids.includes(n.id));
      const j=index<0?right.length-1:index;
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
        const mark=button('',()=>listResearch(item.name,item.items),'iv-mark');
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
      p.onclick=()=>listResearch(a.name+' · '+b.name,items);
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
  function hero(){
    const head=el('div','iv-hero');
    const lead=el('div','iv-lead');
    lead.append(el('span','iv-kicker','香港科技大学 CSE 及关联院系 · 学生种子基金筹备研究'),
      el('h2','','科研转化与联合孵化'),
      el('p','','从课题组寻找有创业意愿的学生团队，与产业投资人共同设计试点，用实测数据决定是否继续孵化。'));
    const stats=el('div','iv-stats');
    for(const [value,name,action] of [
      [people.length,'收录教师',()=>listPeople(people,'收录教师')],
      [linked.size,'有成果关联的教师',()=>listPeople(people.filter(p=>linked.has(p.id)),'有成果关联的教师')],
      [research.length,'课题与成果',()=>listResearch('课题与成果',research)]
    ]){
      const b=button('',action);
      b.append(el('strong','',value),el('span','',name));
      stats.append(b);
    }
    const actions=el('div','iv-actions');
    if(!brief)actions.append(button('投资人简报',()=>{
      returnToInvest=true;
      ui().switchView('brief');
    },'iv-primary','present'));
    else actions.append(button('打印简报',()=>window.print(),'iv-primary','present'));
    actions.append(button('复制简报链接',()=>copy(
      'https://clzzzz5777.github.io/hkust-cse-research-topology/#brief','已复制公开简报链接'
    ),'iv-soft','copy'));
    lead.append(stats,actions);
    const plot=el('div','iv-plot');
    plot.append(flow(),el('p','iv-note','按主要学科与条目类型归类，线宽表示条目数。点选查看明细。'));
    head.append(lead,plot);
    return head;
  }
  function evidenceCard(item,i){
    const b=button('',()=>inspect(item),'iv-card');
    const meta=el('div','iv-meta');
    const arrow=el('span');
    ui().icon(arrow,'forward');
    const isPatent=!!item.stage;
    meta.append(symbol(isPatent?3:i),el('span','',item.stage||item.type),arrow);
    const person=records.get(item.personId);
    b.append(meta,el('h3','',item.title),el('small','',isPatent?person.title+' · '+item.id:person.title+' · '+caseLines[i][0]),
      el('p','',item.summary),el('strong','',isPatent?item.date+' · 查看公告与实验依据':caseLines[i][1]));
    return b;
  }
  function progress(part){
    if(window.DealStore.error){part.append(el('p','',window.DealStore.error));return;}
    const {professors,partners,reviewedStudents,reserved,incubating}=window.DealStore.summary();
    const active=window.DealStore.list().filter(d=>d.stage!=='已归档');
    const stats=el('div','iv-stats iv-progress');
    for(const [name,count] of [['已联系教授',professors],['其中确认合作',partners],['已核实学生身份的项目',reviewedStudents],['已入储项目',reserved],['其中孵化中',incubating]]){
      const b=el('div');
      b.append(el('strong','',count),el('span','',name));
      stats.append(b);
    }
    part.append(stats,el('p','iv-note','仅汇总本机在跟项目的核验记录。教授按人去重，确认合作人数包含在已联系人数内。'));
    const actions=el('div','iv-actions');
    actions.append(button('进入项目管理',()=>ui().switchView('deals'),'iv-primary','deals'));
    if(active.length){
      const stamp=new Date().toLocaleDateString('zh-CN');
      const text='学生种子基金跟进摘要 · '+stamp+'（本机在跟记录）'+
        '\n有联系记录的教授 '+professors+' 位，其中确认合作 '+partners+' 位。'+
        '\n在跟线索 '+active.length+' 条，其中有港科大学生身份核验依据的项目 '+reviewedStudents+' 项。'+
        '\n有入储确认依据的项目 '+reserved+' 项，其中已确认孵化 '+incubating+' 项。'+
        '\n以上各项独立核验，按团队登记统计，已归档记录除外。';
      actions.append(button('预览匿名进展',()=>{
        const d=dialog('匿名进展','内部核对 · 仅含汇总数字');
        const preview=el('p','iv-summary',text);
        const copyButton=button('复制摘要',async()=>{
          await copy(text,'已复制匿名摘要');
          d.close();
        },'iv-primary','copy');
        d.append(preview,copyButton);
        d.showModal();
      },'iv-soft','copy'));
    }
    part.append(actions);
  }
  function open(mode){
    brief=mode==='brief';
    root.hidden=false;
    root.scrollTop=0;
    const page=el('div','iv-page');
    if(brief){
      const bar=el('div','iv-bar');
      if(returnToInvest)bar.append(button('返回概览',()=>ui().switchView('invest'),'iv-return','back'));
      bar.append(el('strong','','HKUST CSE　/　投资人简报'),el('span','','公开资料 · '+checkedAt));
      page.append(bar);
    }
    page.append(hero());
    const panel=el('section','iv-panel');
    const tabs=el('div','iv-tabs');
    const names=['转化案例','专利样本','联合孵化计划'];
    if(!brief)names.push('本机进展');
    const nav=[];
    const sections=[];
    function select(index){
      nav.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(i===index));
        sections[i].hidden=i!==index;
      });
      if(index===3){sections[index].replaceChildren();progress(sections[index]);}
    }
    names.forEach((name,i)=>{
      const b=button(name,()=>select(i));
      nav.push(b);tabs.append(b);
      const section=el('div','iv-section');
      sections.push(section);
      section.append(el('h2','iv-print',name));
      if(i===3)return;
      const grid=el('div','iv-grid');
      const items=[results,patents,plan][i];
      items.forEach((item,j)=>{
        if(i!==2){
          const card=evidenceCard(item,j);
          const printable=el('div','iv-print');
          printable.append(el('p','',item.proof),el('p','','待核验事项　'+item.next),source(...item.sources[0]));
          card.append(printable);
          grid.append(card);
        }else{
          const card=el('article','iv-card');
          card.append(el('small','',item[0]),el('h3','',item[1]),el('p','',item[2]),el('strong','',item[3]));
          grid.append(card);
        }
      });
      section.append(grid,el('p','iv-note',[
        '公开资料仅说明研究与试点进展。学生创业意愿、基金接洽及入储状态待团队核验。',
        scope,'以上为建议流程。投资人可提供试点场景、行业导师与评测资源，按实际进展共同复盘。'
      ][i]));
    });
    panel.append(tabs,...sections);
    select(0);
    const campus=el('footer','iv-campus');
    campus.append(el('strong','','全校转化背景'),el('span','','2024/25 年度，港科大与 InnoHK 中心持有的 2,085 项专利中，639 项已获应用。'),
      source('校方年报','https://publications.hkust.edu.hk/Annual_Report/2024-2025/eng/Supplement/4/'));
    const pilotLabel=el('div','iv-pilot');
    pilotLabel.append(el('strong','','邀请产业伙伴参与试点'),
      el('p','','请提供一个真实业务问题、一位试点负责人和一个可量化的验收指标。基金团队据此寻找合适的学生团队，安排首次技术交流。'));
    sections[2].append(pilotLabel);
    page.append(panel,campus);
    root.replaceChildren(page);
  }
  function close(){
    for(const d of document.querySelectorAll('dialog.iv-dialog[open]'))d.close();
    root.hidden=true;
    root.replaceChildren();
    if(brief)returnToInvest=false;
    brief=false;
  }
  window.AtlasInvestment={open,close,inspect};
})();
