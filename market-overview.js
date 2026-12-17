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
  const {groups,byDirection}=window.AtlasIndex;
  const linkedPeople=new Set(window.LAYER_ATLAS.relations
    .filter(r=>r.type==='person-project'&&!r.local)
    .map(r=>r.from));
  const contributors=people.filter(p=>linkedPeople.has(p.id));
  const colors=['#6559eb','#387cef','#229ecb','#12aa9f','#8380db','#4eaf98','#c2894b','#ab76cd'];

  const fieldOrder=['disc-ai','disc-perception','disc-theory','disc-systems',
    'disc-data','disc-finance','disc-materials','disc-climate'];
  const fields=groups.map((g,i)=>({
    id:g.id,title:g.shortTitle,color:colors[i],
    items:works.filter(n=>byDirection.get(n.primaryDirectionId)?.group===g)
  })).sort((a,b)=>fieldOrder.indexOf(a.id)-fieldOrder.indexOf(b.id));

  // Both ends and the ribbons use the same subset. The full view and print
  // report use all fields, even if a different group is open on screen.
  function flow(showWorks,selection=fields){
    const chart=node('div','mk-flow');
    const left=selection.map(field=>({...field}));
    const items=left.flatMap(field=>field.items);
    const right=m.sectors.map(sector=>({
      title:sector.title,items:items.filter(n=>sector.ids.includes(n.id))
    })).filter(sector=>sector.items.length);
    // Order application labels by the mean position of their incoming links.
    function centre(group){
      const positions=group.items.map(work=>left.findIndex(field=>field.items.includes(work)));
      return positions.reduce((sum,i)=>sum+i,0)/Math.max(1,positions.length);
    }
    right.sort((a,b)=>centre(a)-centre(b));
    const svg=document.createElementNS(svgNS,'svg');
    const height=280;
    // Reserve space between adjacent ribbons, including when new records arrive.
    const laneHeight=height/Math.max(left.length,right.length,1);
    const largestGroup=Math.max(1,...left.map(g=>g.items.length),...right.map(g=>g.items.length));
    const unit=Math.min(5.4,laneHeight*.7/largestGroup);
    svg.setAttribute('viewBox','0 0 400 '+height);
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    const ribbons=[];
    function highlight(test){
      for(const link of ribbons)link.path.style.opacity=test?(test(link)?'0.88':'0.09'):'';
    }
    function side(data,key){
      const wrap=node('div','mk-endpoints mk-'+key);
      const step=height/data.length;
      for(const [index,group] of data.entries()){
        const size=group.items.length*unit;
        group.y=(index+.5)*step-size/2;
        const mark=showWorks?button('',()=>showWorks(group.title,group.items),'mk-point'):node('span','mk-point');
        mark.style.top=(index+.5)*step/height*100+'%';
        mark.style.setProperty('--ink',group.color||'#738ba5');
        mark.style.setProperty('--size',size/height);
        mark.append(node('span','',group.title),node('b','',String(group.items.length)));
        if(showWorks){
          mark.onmouseenter=mark.onfocus=()=>highlight(link=>link[key]===group);
          mark.onmouseleave=mark.onblur=()=>highlight();
        }
        wrap.append(mark);
      }
      return wrap;
    }
    chart.append(side(left,'from'),svg,side(right,'to'));
    for(const from of left){
      for(const to of right){
        const items=from.items.filter(n=>to.items.includes(n));
        if(!items.length)continue;
        const path=document.createElementNS(svgNS,'path');
        const h=items.length*unit;
        const y=from.y,z=to.y;
        path.setAttribute('d',`M0 ${y} C175 ${y} 225 ${z} 400 ${z} v${h} C225 ${z+h} 175 ${y+h} 0 ${y+h}Z`);
        path.setAttribute('fill',from.color);
        if(showWorks){
          const title=from.title+' → '+to.title;
          const hint=document.createElementNS(svgNS,'title');
          hint.textContent=title+' · '+items.length+' 项';
          path.append(hint);
          path.onclick=()=>showWorks(title,items);
          path.onmouseenter=()=>highlight(link=>link.path===path);
          path.onmouseleave=()=>highlight();
        }
        svg.append(path);
        ribbons.push({path,from,to});
        from.y+=h;
        to.y+=h;
      }
    }
    return chart;
  }
  function build({brief,dialog,showWork,showPerson,showDirections,showTeachers,showWorks,actions,onChartChange}){
    const date='2026-12-17';
    let chartKey='';
    const fieldsPerPage=4;
    const pageCount=Math.ceil(fields.length/fieldsPerPage);
    const params=new URLSearchParams(location.hash.slice(1));
    const requestedPage=Number(params.get('group'))-1;
    let groupIndex=Number.isInteger(requestedPage)&&requestedPage>=0&&requestedPage<pageCount ? requestedPage : 0;
    function piDialog(mode,direction=null,scope=null){
      const scopedTitle=scope && (mode===1?scope.label+' · 企业合作课题':'单项资助 '+scope.label+' 万港元');
      const d=dialog(scopedTitle||direction?.title||'教师主持的科研项目',
        (direction || (scope && mode===1))?'按首位收录主持人的主方向统计':'课题索引 · 按项目去重');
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
      const pool=direction?m.pi.filter(f=>records.get(f.person).directionIds[0]===direction.id):(scope?.items||m.pi);
      const enterprise=pool.filter(f=>f.enterprise);
      const money=pool.filter(m.eligible).sort((a,b)=>b.amount-a.amount);
      const large=money.filter(f=>f.amount>=1000000);
      const total=money.reduce((sum,f)=>sum+f.amount,0);
      const partners=new Set(enterprise.flatMap(allOwners)).size;
      const amountNote='合计 '+total.toLocaleString('zh-CN')+' 港元。';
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
        if(mode===1&&!direction&&!scope){
          report.append(button('教师企业经历 · '+m.priorRoles.size+' 位',rolesDialog,'iv-link'));
        }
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
      if(!scope)d.append(tabs);
      d.append(report,controls,results);
      render();
      d.showModal();
    }
    function newsDialog(initial='',month=null){
      const feed=month?month.items:m.news;
      const d=dialog('市场匹配与前沿时机',month?'2026 年 '+month.label:'2026.01.01 – 2026.12.17');
      d.classList.add('mk-popup');
      d.append(node('p','mk-desc','新闻声量按收录的公开报道、公告与技术发布链接去重。按应用领域归类，反映样本内关注度。行业动向与具体团队进展分别标明。'));
      const options=node('div','mk-options');
      const list=node('div','mk-items');
      const all=['',...m.sectors.map(s=>s.title).filter(name=>feed.some(f=>f.sector===name)||initial===name)];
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
        for(const f of feed.filter(v=>!name||v.sector===name)){
          const card=m.detail(f,(f.person?'团队动态':'行业动向')+' · '+f.sector);
          if(f.project)card.append(button('查看 '+records.get(f.project).title,()=>showWork(f.project,d),'iv-link'));
          else if(f.person)card.append(button('查看 '+records.get(f.person).title,()=>showPerson(f.person,d),'iv-link'));
          list.append(card);
        }
      }
      for(const name of all){
        const size=feed.filter(v=>!name||v.sector===name).length;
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
        ['收录范围','香港科技大学 CSE 及关联院系的 '+people.length+' 位教师、'+directions.length+' 个研究方向。其中 '+contributors.length+' 位教师与图谱精选的成果有关联。每项成果在流向图上按主学科和一种潜在应用计入一次。产业分组和访谈问题由本图归纳。'],
        ['主持项目与企业合作','原知识库 52 张近三年 PI 表共 '+m.pi.reduce((s,f)=>s+allOwners(f).length,0)+' 条记录，以项目链接及起止日期去重，收录 '+m.pi.length+' 项。企业合作统计具名企业资助或联合研究。纯捐赠、算力支持及匿名资助另列。'],
        ['资助量级','取可比的港元项目资助额，计 '+m.displayedMoney.length+' 项。项目总预算、建议金额、未披露项均不计。合研只计整项一次，不能作为教师个人所得或项目融资额。'],
        ['市场匹配与新闻声量','应用场景是待验证的市场假设。新闻指 2026 年内本期收录的 '+m.news.length+' 条新闻、公告与技术发布，按来源链接去重。采样范围有限，客户及订单需另查。'],
        ['课题与成果','图谱精选 '+works.length+' 条研究主题、工具、学生项目与企业案例，和 PI 资助项目的统计单位不同。'+m.papers.filter(f=>f.direct).length+' 条有直接对应论文，另 '+m.papers.filter(f=>!f.direct).length+' 条有相关方向或团队论文。各类依据可同时成立。']
      ])d.append(node('h3','',title),node('p','',note));
      const source=node('a','iv-source','原始目录 · HKUST CSE 研究脉络 ↗');
      source.href='https://yehongxu1.github.io/hkust-cse-research-atlas/';
      source.target='_blank';
      source.rel='noopener noreferrer';
      d.append(button('查看有成果关联的 '+contributors.length+' 位教师',()=>showTeachers(contributors,'有成果关联的教师'),'iv-link'),source);
      d.showModal();
    }
    function overview(){
      const head=node('section','mk-head');
      const intro=node('div','mk-intro');
      const lead=node('p','mk-lead','覆盖 '+groups.length+' 个学科，展示代表成果与应用场景。');
      lead.append(node('br'),'课题数含教师近三年主持及共同主持的项目。');
      intro.append(node('p','mk-kicker','香港科技大学 CSE 及关联院系 · 学生种子基金'),
        node('h2','','科研成果与项目储备'),lead);
      const stats=node('div','mk-totals');
      for(const [label,value,open] of [
        ['研究方向',directions.length,showDirections],
        ['收录教师',people.length,()=>showTeachers(people,'收录教师')],
        ['教师主持课题',m.pi.length,()=>piDialog(0)]
      ]){
        const b=button('',open);
        b.append(node('strong','',String(value)),node('span','',label));
        stats.append(b);
      }
      const help=button('统计口径',definitions,'iv-link');
      help.prepend(icon('info'));
      actions.append(help);
      intro.append(stats,actions);

      const panel=node('div','mk-charts');
      const tabs=node('div','mk-chart-tabs');
      tabs.setAttribute('role','group');
      tabs.setAttribute('aria-label','总览图表');
      const plot=node('div','mk-plot');
      const note=node('div','mk-legend');
      const views=[
        ['','学科与应用',applicationsChart],
        ['partners','企业合作',cooperation],
        ['funding','科研资助',funding],
        ['news','市场动态',marketNews]
      ];
      function choose(key){
        const view=views.find(v=>v[0]===key)||views[0];
        chartKey=view[0];
        [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(views[i]===view)));
        plot.replaceChildren();
        note.replaceChildren();
        view[2]();
      }
      function fullFlow(){
        const d=dialog('学科与潜在应用');
        d.classList.add('mk-flow-dialog');
        d.append(node('p','iv-note',fields.length+' 个学科 · '+works.length+' 项课题与成果。线宽表示条目数，点选可查明细。'),flow(showWorks));
        d.showModal();
      }
      function applicationsChart(){
        caption(works.length+' 项','精选课题与成果',fullFlow,'查看全图');
        const pager=node('div','mk-pager');
        const position=node('span');
        position.setAttribute('aria-live','polite');
        function pageButton(label,kind,step){
          const b=button('',()=>{
            groupIndex+=step;
            render();
            if(b.disabled)(step>0?previous:next).focus({preventScroll:true});
            onChartChange();
          });
          b.setAttribute('aria-label',label);
          b.title=label;
          b.append(icon(kind));
          return b;
        }
        const previous=pageButton('上一组学科','back',-1);
        const next=pageButton('下一组学科','forward',1);
        pager.append(previous,position,next);
        note.append(pager);
        const panel=node('div','mk-flow-stage');
        plot.append(panel);
        function render(){
          const start=groupIndex*fieldsPerPage;
          const selected=fields.slice(start,start+fieldsPerPage);
          const size=selected.reduce((total,field)=>total+field.items.length,0);
          panel.replaceChildren(flow(showWorks,selected));
          position.textContent=(groupIndex+1)+' / '+pageCount+'　·　本组 '+size+' 项';
          previous.disabled=groupIndex===0;
          next.disabled=groupIndex===pageCount-1;
        }
        render();
      }
      function caption(total,label,action,link='查看明细'){
        const top=node('div','mk-chart-head');
        const details=button(link,action,'iv-link');
        details.append(icon('forward'));
        top.append(node('b','',total),node('span','',label),details);
        plot.append(top);
      }
      function cooperation(){
        caption(m.enterprise.length+' 项','企业合作课题，涉及 '+ownerCount+' 位教师',()=>piDialog(1));
        const fields=groups.map((g,i)=>({
          label:g.shortTitle,color:colors[i],
          items:m.enterprise.filter(f=>g.directionIds.includes(records.get(f.person).directionIds[0]))
        })).filter(f=>f.items.length).sort((a,b)=>b.items.length-a.items.length);
        const chart=node('div','mk-horizontal');
        const high=Math.max(1,...fields.map(f=>f.items.length));
        for(const field of fields){
          const b=button('',()=>piDialog(1,null,field));
          const bar=node('i');
          bar.style.width=100*field.items.length/high+'%';
          bar.style.background=field.color;
          b.append(node('span','',field.label),bar,node('b','',String(field.items.length)));
          chart.append(b);
        }
        plot.append(chart);
        note.append('按课题主持人的主学科归类，合作课题按项目去重。');
      }
      function columns(groups,onSelect){
        const chart=node('div','mk-columns-plot');
        const largest=Math.max(1,...groups.map(g=>g.items.length));
        for(const group of groups){
          const b=button('',()=>onSelect(group));
          b.disabled=!group.items.length;
          const value=node('b','',String(group.items.length));
          const col=node('i');
          col.style.height=(group.items.length/largest*76)+'%';
          b.append(value,col,node('span','',group.label));
          chart.append(b);
        }
        plot.append(chart);
      }
      function funding(){
        caption('约 '+headline(m.hkd),m.displayedMoney.length+' 项课题披露的资助合计',()=>piDialog(2));
        columns(m.fundingBands,group=>piDialog(2,null,group));
        note.append('横轴为单项资助（万港元），各档含下限。柱顶为课题数。');
      }
      function marketNews(){
        caption(m.news.length+' 条','2026 年收录的新闻与公告',()=>newsDialog());
        const months=Array.from({length:12},(_,index)=>({
          label:index+1+'月',items:m.news.filter(f=>Number(f.date.slice(5,7))===index+1)
        }));
        columns(months,month=>newsDialog('',month));
        plot.lastChild.classList.add('mk-months');
        note.append('按月统计已收录的报道和公告，同一链接只计一次。');
      }
      for(const [key,label] of views){
        tabs.append(button(label,()=>{
          choose(key);
          onChartChange();
        }));
      }
      choose(params.get('chart'));
      panel.append(tabs,plot,note);
      head.append(intro,panel);
      return [head];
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
    return {overview,applications,byDirection,
      get chartParams(){
        if(chartKey)return '&chart='+chartKey;
        return groupIndex?'&group='+(groupIndex+1):'';
      }
    };
  }
  window.MarketOverview={build,flow};
})();
