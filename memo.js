/* Render one draft from the active form. No saved records are modified by preview or export. */
(() => {
  'use strict';
  const node=(tag,text)=>{
    const element=document.createElement(tag);
    if(text!=null)element.textContent=text;
    return element;
  };
  const missing='待补充';
  function outline(data){
    const {template,scores,result}=window.AtlasScoring.read(data.reviewCard);
    const blocks=[];
    const facts=window.DealStore.researchFields;
    const groups=[...new Set(facts.map(item=>item.group))];
    const answer=key=>data[key]?.trim()||missing;
    const rowsFor=group=>facts.filter(f=>f.group===group).map(f=>[f.label,answer(f.key)]);
    const rows=[['项目名称',answer('title')],...rowsFor(groups[0])];
    blocks.push({heading:'一、项目情况',rows});
    const sections=['主营业务描述','市场与壁垒','交易动态与估值','投资亮点与风险'];
    sections.forEach((name,i)=>{
      const rows=rowsFor(groups[i+1]);
      if(!i)rows.unshift(['公司概况与解决方案',answer('summary')],['团队与分工',answer('team')]);
      blocks.push({heading:name,rows});
    });
    blocks.push({heading:'团队与科研进展',rows:window.DealStore.screening.map(item=>{
      const status=data[item.key]&&data[item.key]!=='待核验'?data[item.key]:missing;
      return [item.label,status+(data[item.evidence]?'　'+data[item.evidence]:'')];
    })});
    blocks.push({heading:'融资轮次与外部试用',rows:[
      ['融资轮次',answer('seedRound')],['轮次依据',answer('seedSource')],
      ['外部试用',answer('trialLevel')],['试用依据',answer('trialSource')]
    ]});
    const scoreRows=[...template.criteria,...template.bonuses].map((item,i)=>{
      const track=i<4?'科研技术':i<6?'产业':i<9?'团队转化':'加分项';
      const {points,reason,counterEvidence}=scores[i];
      const note=counterEvidence?reason+'\n证伪条件　'+counterEvidence:reason;
      const bonus=i>=9;
      const applied=points!==null&&reason.trim()&&(bonus||item.weight!==null);
      const weighted=applied?(bonus?points:points*item.weight/100):null;
      const weight=bonus?'≤ '+item.max:item.weight===null?'待设置':item.weight+'%';
      return [track,item.name,weight,item.hint||'—',points===null?'—':String(points),
        weighted===null?'—':(Math.round((weighted+Number.EPSILON)*10)/10).toFixed(1),note||'—'];
    });
    blocks.push({heading:'二、评分表',columns:['主线','考核维度','权重','评分要点','得分','加权分','评分依据'],rows:scoreRows});
    const total=result.invalid?'评分记录异常，请先复核。':result.progress+'　'+result.detail;
    const breakdown=result.parts?['科研技术','产业','团队转化'].map((title,i)=>title+' '+result.parts[i].toFixed(1)).join('　'):'';
    const settings=template.name+' v'+template.version+(template.adjusted?'（权重已调整）':'');
    const bands=template.bands.map(b=>b.label+' ≥ '+b.min).join('　');
    blocks.push({heading:'评分汇总',paragraph:[total,breakdown,settings,bands,'基础分按各项得分和权重计算，合计后取一位小数。加分项须附依据。'].filter(Boolean).join('\n')});
    blocks.push({heading:'三、意见与推进方式',rows:[
      ['访谈记录',answer('interview')],['评估意见',answer('assessment')],...rowsFor(groups.at(-1)),
      ['里程碑',answer('milestone')],['下一步',answer('nextStep')],['负责人',answer('owner')],['下次跟进',answer('dueDate')],
      ['当前阶段',answer('stage')],['决策结果',answer('decision')],['决策日期',answer('decisionDate')],['决策依据',answer('decisionEvidence')]
    ]});
    return blocks;
  }
  function render(title,blocks){
    const article=node('article');
    article.className='memo-paper';
    article.append(node('small','HKUST CSE　/　内部投研资料'),node('h1',title+' · 项目调研表'));
    for(const block of blocks){
      const part=node('section');
      part.append(node('h2',block.heading));
      if(block.rows){
        const table=node('table');
        if(block.columns){
          table.className='memo-scores';
          const header=table.createTHead().insertRow();
          for(const item of block.columns)header.append(node('th',item));
        }
        const body=table.createTBody();
        for(const cells of block.rows){
          const row=body.insertRow();
          cells.forEach((text,i)=>row.append(node(!i&&!block.columns?'th':'td',text)));
        }
        part.append(table);
      }else part.append(node('p',block.paragraph));
      article.append(part);
    }
    return article;
  }
  function open(data){
    const title=data.title.trim()||'未命名项目';
    const blocks=outline(data);
    const modal=node('dialog');
    modal.className='project-memo';
    modal.setAttribute('aria-label','项目调研表预览');
    const toolbar=node('header');
    const back=node('button','返回编辑');
    back.onclick=()=>modal.close();
    const download=node('button','导出 Word');
    download.onclick=()=>window.MemoDocx.download(title,blocks);
    const print=node('button','打印 / 存为 PDF');
    const article=render(title,blocks);
    print.onclick=()=>window.print();
    toolbar.append(back,download,print);
    modal.append(toolbar,article);
    modal.onclose=()=>modal.remove();
    document.getElementById('atlas-shell').append(modal);
    modal.showModal();
  }
  window.ProjectMemo={open};
})();
