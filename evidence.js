// Build all links from public metadata. Only PI-index entries feed the headline totals.
(() => {
  'use strict';
  const market=window.MarketAtlas;
  function item(tag,cls,text){
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text)n.textContent=text;
    return n;
  }
  function link(parent,label,url){
    if(!url||!/^https?:\/\//.test(url))return;
    const a=item('a','e-link',label+' ↗');
    a.href=url;
    a.rel='noopener noreferrer';
    a.target='_blank';
    parent.append(a);
  }
  function detail(f,extra=''){
    const card=item('article','e-item');
    const info=[f.org,f.date,extra].filter(Boolean);
    if(info.length)card.append(item('small','',info.join(' · ')));
    card.append(item('strong','',f.title));
    if(f.originalTitle)card.append(item('small','',f.originalTitle));
    if(f.amount>0)card.append(item('span','e-money',market.formatAmount(f)+(f.proposed?' · 建议资助':'')));
    if(f.scope)card.append(item('p','',f.scope));
    if(f.detail)card.append(item('p','',f.detail));
    const refs=item('div','e-refs');
    link(refs,f.source||'课题来源',f.url);
    if(f.fundingUrl&&f.fundingUrl!==f.url)link(refs,'金额来源',f.fundingUrl);
    if(f.roleUrl||f.teamUrl)link(refs,'团队依据',f.roleUrl||f.teamUrl);
    if(f.atlas&&f.atlas!==f.url)link(refs,'原库 '+f.code,f.atlas);
    card.append(refs);
    return card;
  }
  function section(box,title,list,opened=false,hint=''){
    if(!list.length)return;
    const block=item('details','e-section');
    block.open=opened;
    const header=item('summary','',title);
    header.append(item('span','',String(list.length)));
    block.append(header);
    if(hint)block.append(item('p','e-explain',hint));
    for(const f of list)block.append(detail(f));
    box.append(block);
  }
  function evidence(id){
    const facts=market.factsFor(id), pi=market.piFor(id);
    const articles=market.papersFor(id);
    if(!facts.length&&!pi.length&&!articles.length)return null;
    const group=type=>facts.filter(f=>f.kind===type);
    const box=item('section','e-record');
    if(pi.length){
      const head=item('div','e-totals');
      const industry=pi.filter(p=>p.enterprise);
      const amounts=pi.filter(market.eligible);
      const sum=amounts.reduce((s,p)=>s+p.amount,0);
      const total=sum?new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1}).format(sum/10000)+' 万':'未披露';
      for(const [n,k] of [[pi.length,'主持 / 共同主持'],[industry.length,'其中企业合作'],[total,'披露资助（港元）']]){
        const metric=item('span');
        metric.append(item('b','',String(n)),item('small','',k));
        head.append(metric);
      }
      box.append(head);
      if(amounts.length)box.append(item('p','e-explain','含 '+amounts.length+' 项公开港元金额。合研按整项列示，多人金额不可相加。'));
    }
    const roles=group('role');
    section(box,'创办与企业经历',roles,roles.length>0);
    if(pi.length){
      const rows=pi.map(p=>{
        const co=p.coPIs?.find(other=>other.person===id);
        return {...p,code:co?.code||p.code,atlas:co?.atlas||p.atlas,
          source:p.enterprise?'企业合作 · 课题来源':'课题来源'};
      });
      section(box,'主持项目明细',rows.sort((a,b)=>Number(b.enterprise)-Number(a.enterprise)),false,
        '按原库各教师的近三年项目表统计，含跨期项目。有企业署名资助或联合研究的课题单独标识。');
    }
    const research=group('collab').concat(group('grant'));
    section(box,'合作与资助依据',research,!pi.length&&!roles.length&&research.length===1,
      pi.length?'以下补充资料可能与主持项目重合，单独列出供核对。':'');
    section(box,'论文依据',articles.map(p=>({...p,org:p.direct?'直接报告该成果':'相关研究'})),true);
    section(box,'相关动态',group('news').sort((a,b)=>b.date.localeCompare(a.date)),!pi.length);
    return box;
  }
  Object.assign(market,{detail,evidence});
})();
