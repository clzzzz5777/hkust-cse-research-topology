/* Domain-first overview. Public decisions, research topics and research awards use separate counts. */
(() => {
  'use strict';
  const m=window.MarketAtlas;
  const {records,entries}=window.AtlasIndex;
  const people=entries.filter(n=>n.kind==='person'&&!n.local);
  const works=entries.filter(n=>n.kind==='project'&&!n.local);
  const directions=entries.filter(n=>n.kind==='direction'&&!n.local);
  const allOwners=f=>[f.person,...(f.people||[])];
  const names=f=>allOwners(f).map(id=>records.get(id).title).join('、');
  const ownerCount=new Set(m.enterprise.flatMap(allOwners)).size;
  const wan=amount=>Number((amount/10000).toFixed(2)).toLocaleString('zh-CN');
  const headline=amount=>amount>=1e8?(amount/1e8).toFixed(2)+' 亿港元':wan(amount)+' 万港元';
  const svgNS='http://www.w3.org/2000/svg';
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!=null)el.textContent=text;
    return el;
  };
  function button(text,callback,cls=''){
    const b=node('button',cls,text);
    b.onclick=callback;
    return b;
  }
  function icon(type){
    const el=node('span');
    window.AtlasUI.icon(el,type);
    return el;
  }
  function glyph(sector){
    const svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svgNS,'path');
    path.setAttribute('d',sector.path);
    svg.append(path);
    return svg;
  }
  function bars(values,caption){
    const chart=node('span','mk-bars');
    chart.title=caption;
    chart.setAttribute('aria-label',caption);
    const high=Math.max(1,...values);
    values.forEach(n=>{
      const col=node('i');
      col.style.height=n?(100*n/high)+'%':'2px';
      if(!n)col.className='mk-zero';
      chart.append(col);
    });
    return chart;
  }
  function build({brief,dialog,showWork,showPerson,showTeachers,showWorks,actions}){
    const date='2026-12-17';
    function piDialog(mode,direction=null){
      const d=dialog(direction?.title||'教师主持的科研项目',direction?'按首位收录主持人的主方向统计':'课题索引 · 按项目去重');
      d.classList.add('mk-popup');
      const controls=node('div','mk-filters');
      const tabs=node('div','mk-options');
      const report=node('p','mk-desc');
      const search=node('input','mk-query');
      search.type='search';
      search.placeholder='搜索教授、企业、课题';
      search.setAttribute('aria-label',search.placeholder);
      const count=node('span','mk-count');
      const results=node('div','mk-items');
      const pool=direction?m.pi.filter(f=>records.get(f.person).directionIds[0]===direction.id):m.pi;
      const enterprise=pool.filter(f=>f.enterprise);
      const money=pool.filter(m.eligible).sort((a,b)=>b.amount-a.amount);
      const large=money.filter(f=>f.amount>=1000000);
      const total=money.reduce((sum,f)=>sum+f.amount,0);
      const partners=new Set(enterprise.flatMap(allOwners)).size;
      const amountNote=direction?'本方向共 '+total.toLocaleString('zh-CN')+' 港元。':
        '合计 '+m.hkd.toLocaleString('zh-CN')+' 港元，中位数 '+m.median.toLocaleString('zh-CN')+' 港元。';
      const choices=[
        ['全部',pool,'来自近三年项目表，含执行期跨年的项目。相同项目链接及期间合并，共同主持只算一次。'],
        ['企业合作',enterprise,'原库明确列出企业资助或研究合作方的课题，涉及 '+partners+' 位教师。其他材料中的补充合作独立放在教授档案。'],
        ['公开资助',money,amountNote+'剔除项目总预算、建议额、未披露金额。金额为项目口径，实际到账另查。'],
        ['百万以上',large,'按单项资助至少 100 万港元筛选，含共同主持项目。']
      ];
      function render(){
        const term=search.value.toLowerCase().trim();
        const [,list,note]=choices[mode];
        report.textContent=note;
        [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
        const selected=list.filter(f=>[
          names(f),...allOwners(f).map(id=>records.get(id).nameEn),
          f.org,...m.companyNames(f.org),f.title,f.originalTitle,f.date
        ].join(' ').toLowerCase().includes(term));
        count.textContent=selected.length+' 项';
        results.replaceChildren();
        if(!selected.length)results.append(node('p','mk-desc',term?'没有匹配的课题，请换个关键词。':'该范围暂未收录相应课题。'));
        const pageSize=12;
        let visible=0;
        function next(){
          const chunk=selected.slice(visible,visible+pageSize);
          for(const f of chunk){
            const entry=m.detail(f,f.enterprise?'企业合作':'');
            const who=node('div','mk-who');
            allOwners(f).forEach(id=>who.append(button(records.get(id).title,()=>showPerson(id,d))));
            if(!brief){
              const start=button('登记或查看线索',()=>{d.close();window.AtlasDeals.addFromPI(f);},'mk-enroll');
              who.append(start);
            }
            entry.prepend(who);
            results.append(entry);
          }
          visible+=chunk.length;
          if(visible<selected.length)results.append(button('查看更多（剩余 '+(selected.length-visible)+' 项）',e=>{
            e.currentTarget.remove();
            next();
          },'mk-more'));
        }
        next();
      }
      choices.forEach(([label,list],i)=>tabs.append(button(label+' '+list.length,()=>{mode=i;render();})));
      search.oninput=render;
      controls.append(search,count);
      d.append(tabs,report,controls,results);
      render();
      d.showModal();
    }
    function newsDialog(initial=''){
      const d=dialog('市场匹配与前沿时机','2026.01.01 – 2026.12.17');
      d.classList.add('mk-popup');
      d.append(node('p','mk-desc','新闻声量按收录的公开报道、公告与技术发布链接去重。按应用领域归类，反映样本内关注度。行业动向与具体团队进展分别标明。'));
      const options=node('div','mk-options');
      const list=node('div','mk-items');
      const all=['',...m.sectors.map(s=>s.title)];
      function filter(name){
        [...options.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(all[i]===name)));
        list.replaceChildren();
        if(name){
          const group=m.sectors.find(s=>s.title===name);
          const prompts=node('div','mk-probes');
          prompts.append(node('b','','可向客户求证的问题'));
          for(const id of group.ids){
            const scene=m.forProject(id);
            prompts.append(button(scene.scene+' · '+scene.fit,()=>showWork(id)));
          }
          list.append(prompts);
        }
        for(const f of m.news.filter(v=>!name||v.sector===name)){
          const card=m.detail(f,(f.person?'团队动态':'行业动向')+' · '+f.sector);
          if(f.project)card.append(button('查看 '+records.get(f.project).title,()=>showWork(f.project,d),'iv-link'));
          else if(f.person)card.append(button('查看 '+records.get(f.person).title,()=>showPerson(f.person,d),'iv-link'));
          list.append(card);
        }
      }
      for(const name of all){
        const size=m.news.filter(v=>!name||v.sector===name).length;
        options.append(button((name||'全部')+' '+size,()=>filter(name)));
      }
      d.append(options,list);
      filter(initial);
      d.showModal();
    }
    function rolesDialog(){
      const d=dialog('教师的企业经历','公开履历 · '+m.priorRoles.size+' 位');
      const tabs=node('div','mk-options');
      const list=node('div','mk-items');
      const filters=[['创办企业',m.isFounder],['企业任职',m.isEmployment],['实习与咨询等',f=>!m.isFounder(f)&&!m.isEmployment(f)]];
      function draw(index){
        const rows=m.roles.filter(filters[index][1]);
        [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
        list.replaceChildren();
        for(const f of rows){
          const row=m.detail(f);
          row.prepend(button(names(f),()=>showPerson(f.person,d),'mk-name'));
          list.append(row);
        }
      }
      filters.forEach(([name,test],i)=>tabs.append(button(name+' '+new Set(m.roles.filter(test).map(f=>f.person)).size,()=>draw(i))));
      d.append(node('p','mk-desc','按人去重，同一人可以有多段经历。历史任职及实习按来源列出，企业的股权、上市与基金关系需独立确认。'),tabs,list);
      draw(0);
      d.showModal();
    }
    function definitions(){
      const d=dialog('统计口径与资料范围','资料更新至 '+date);
      for(const [title,note] of [
        ['收录范围','香港科技大学 CSE 及关联院系的 '+people.length+' 位教师、'+directions.length+' 个研究方向。产业分组与访谈问题由本图归纳。'],
        ['主持项目与企业合作','原知识库 52 张近三年 PI 表共 '+m.pi.reduce((s,f)=>s+allOwners(f).length,0)+' 条记录，以项目链接及起止日期去重，收录 '+m.pi.length+' 项。企业合作统计具名企业资助或联合研究。纯捐赠、算力支持及匿名资助另列。'],
        ['资助量级','取可比的港元项目资助额，计 '+m.displayedMoney.length+' 项。项目总预算、建议金额、未披露项均不计。合研只计整项一次，不能作为教师个人所得或项目融资额。'],
        ['市场匹配与新闻声量','应用场景是待验证的市场假设。新闻指 2026 年内本期收录的 '+m.news.length+' 条新闻、公告与技术发布，按来源链接去重。采样范围有限，客户及订单需另查。'],
        ['课题与成果','图谱精选 '+works.length+' 条研究主题、工具、学生项目与企业案例，和 PI 资助项目的统计单位不同。'+m.papers.filter(f=>f.direct).length+' 条有直接对应论文，另 '+m.papers.filter(f=>!f.direct).length+' 条有相关方向或团队论文。各类依据可同时成立。']
      ])d.append(node('h3','',title),node('p','',note));
      const source=node('a','iv-source','原始目录 · HKUST CSE 研究脉络 ↗');
      source.href='https://yehongxu1.github.io/hkust-cse-research-atlas/';
      source.target='_blank';
      source.rel='noopener noreferrer';
      d.append(source);
      d.showModal();
    }
    function overview(){
      const head=node('div','mk-head');
      const intro=node('div','mk-intro');
      intro.append(node('h2','','科研转化全景'));
      const stats=node('div','mk-caption');
      stats.append(node('span','','香港科技大学 · 学生种子基金'));
      for(const [label,action] of [
        [people.length+' 位教师',showTeachers],
        [m.pi.length+' 项主持课题',()=>piDialog(0)],
        [works.length+' 组课题与成果',showWorks]
      ])stats.append(button(label,()=>action()));
      intro.append(stats);
      const help=button('统计口径',definitions,'iv-link');
      help.prepend(icon('info'));
      actions.prepend(help);
      head.append(intro,actions);
      const layout=node('div','mk-metrics');
      function metric(label,value,unit,caption,chart,action){
        const b=button('',action,'mk-metric');
        const heading=node('span','mk-label',label);
        heading.append(icon('forward'));
        const number=node('b','',String(value));
        number.append(node('small','',unit));
        const text=node('div','mk-metric-copy');
        text.append(heading,number,node('span','mk-note',caption));
        b.append(text,chart);
        layout.append(b);
      }
      const circle=node('span','mk-donut');
      const pct=100*m.enterprise.length/m.pi.length;
      circle.style.setProperty('--share',pct+'%');
      circle.append(node('span','',pct.toFixed(0)+'%'));
      circle.title='占收录的 '+m.pi.length+' 项主持课题的比例';
      metric('企业合作课题',m.enterprise.length,'项','涉及 '+ownerCount+' 位教师 · 具名合作方',circle,()=>piDialog(1));
      const buckets=[0,50,100,200,500].map((start,i,ns)=>m.displayedMoney.filter(p=>p.amount>=start*1e4&&p.amount<(ns[i+1]??Infinity)*1e4).length);
      metric('资助量级 · 单项中位数',wan(m.median),'万港元',m.displayedMoney.length+' 项 · 共约 '+headline(m.hkd),bars(buckets,'资助分档（万港元） <50、50–100、100–200、200–500、≥500 各 '+buckets.join('、')+' 项'),()=>piDialog(2));
      const volume=Array.from({length:12},(_,i)=>m.news.filter(f=>Number(f.date.slice(5,7))===i+1).length);
      metric('市场匹配与前沿时机',m.news.length,'条动态','2026 年新闻与公告样本',bars(volume,'1 至 12 月收录量 '+volume.join('、')),()=>newsDialog());
      metric('教师企业经历',m.priorRoles.size,'位','其中 '+m.founders.size+' 位创办过企业',node('span','mk-people'),rolesDialog);
      layout.lastChild.lastChild.append(icon('people'));
      return [head,layout];
    }
    function applications(part){
      const app=node('section','mk-app');
      const side=node('div','mk-sectors');
      const main=node('div','mk-main');
      function choose(i){
        const sector=m.sectors[i];
        [...side.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
        main.replaceChildren();
        const feed=m.news.filter(f=>f.sector===sector.title);
        const feature=feed.find(f=>!f.person)||feed[0];
        const signal=button('',()=>newsDialog(sector.title),'mk-signal');
        if(feed.length){
          signal.append(node('b','','产业动态'),node('span','',feature.title),node('small','',feature.date+'　·　'+feed.length+' 条'),icon('forward'));
          main.append(signal);
        }
        const labels=node('div','mk-work mk-columns');
        for(const text of ['应用场景','课题与成果 / 待验证问题','关联教师或作者','公开依据'])labels.append(node('span','',text));
        main.append(labels);
        for(const id of sector.ids){
          const work=records.get(id), mapping=m.forProject(id);
          const line=node('div','mk-work');
          const workButton=button('',()=>showWork(id),'mk-title');
          workButton.append(node('b','',work.title),node('span','',mapping.fit));
          const staff=node('div','mk-team');
          for(const pid of work.personIds)staff.append(button(records.get(pid).title,()=>showPerson(pid)));
          if(!staff.childElementCount){
            const authors=button(work.team?.split('（')[0]||'查看团队',()=>showWork(id));
            authors.title=work.roleNote||work.team||'';
            staff.append(authors);
          }
          const tags=m.tags(id);
          const proof=button('',()=>showWork(id),'mk-proof');
          const relevant=tags.filter(t=>t!=='新闻动态');
          if(relevant.length>1 && relevant[0].endsWith('论文'))relevant.push(relevant.shift());
          for(const label of relevant.slice(0,3))proof.append(node('span','',label));
          if(!proof.childElementCount)proof.append(node('span','',tags[0]||'原始资料'));
          line.append(button(mapping.scene,()=>showWork(id),'mk-scene'),workButton,staff,proof);
          main.append(line);
        }
      }
      m.sectors.forEach((sector,i)=>{
        const b=button('',()=>choose(i));
        b.append(glyph(sector),node('span','',sector.title),node('small','',String(sector.ids.length)));
        side.append(b);
      });
      choose(0);
      app.append(side,main);
      part.append(app);
    }
    function byDirection(part){
      const table=node('div','mk-directions');
      const top=node('div','mk-direction mk-columns');
      for(const label of ['研究方向 / 教师数','代表教师','可能应用领域','企业课题','披露资助（港元）'])top.append(node('span','',label));
      table.append(top);
      for(const d of directions){
        const group=people.filter(p=>p.directionIds[0]===d.id);
        const pi=m.pi.filter(f=>group.some(p=>p.id===f.person));
        const subtotal=pi.filter(m.eligible).reduce((s,p)=>s+p.amount,0);
        const name=button(d.title+' · '+group.length,()=>showTeachers(group,d.title),'mk-scene');
        const roster=node('div','mk-team');
        group.slice(0,3).forEach(p=>roster.append(button(p.title,()=>showPerson(p.id))));
        if(group.length>3)roster.append(button('+'+(group.length-3),()=>showTeachers(group,d.title)));
        const row=node('div','mk-direction');
        const count=pi.filter(p=>p.enterprise).length;
        const enterprise=count?button(String(count),()=>piDialog(1,d),'mk-number'):node('span','','0');
        const amount=subtotal?button(wan(subtotal)+' 万',()=>piDialog(2,d),'mk-number'):node('span','','—');
        row.append(name,roster,node('span','',m.sceneForDirection(d.id)),enterprise,amount);
        table.append(row);
      }
      part.append(node('p','mk-explanation','按首位收录主持人的主方向归类，每项课题只计一次。破折号表示尚无符合口径的金额。'),table);
    }
    return {overview,applications,byDirection,piDialog,newsDialog};
  }
  window.MarketOverview={build};
})();
