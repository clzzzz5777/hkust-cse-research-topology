/* A project stores its own rubric. Importing a later version only changes
   the active editor and the default for projects with no saved review. */
(() => {
  'use strict';
  const key='hkust-cse.review-template.v1';
  const dimensions=[
    '学术影响力','竞争性资助量级','技术壁垒','知识产权清晰度',
    '场景契合与技术市场匹配','可工程化与前沿时机','创始人产业化意愿与投入度',
    '市场化合伙人引入','团队完整性'
  ];
  const headings={0:'科研技术',4:'产业',6:'团队转化',9:'加分项 · 选填'};
  function blankTemplate(){
    return {
      name:'手动设置',version:'1.0',bands:[],
      criteria:dimensions.map(name=>({name,weight:null,hint:''})),
      bonuses:[
        {name:'产业合作与转化验证',max:10,hint:''},
        {name:'非共识机会',max:5,hint:''}
      ]
    };
  }
  function check(ok,message){
    if(!ok)throw new Error('项目评分 · '+message);
  }
  function plain(text,max){
    check(typeof text==='string' && text.length<=max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]|<\/?[a-z!][^>]*>/iu.test(text),'请检查文本格式及长度。');
    return text.trim();
  }
  function label(text,max=50){
    const value=plain(text,max);
    check(value,'模板的名称、版本和各项标题须填写。');
    return value;
  }
  function validWeight(n){
    return Number.isInteger(n) && n>=0 && n<=100;
  }
  function weightTotal(criteria){
    return criteria.reduce((sum,c)=>sum+(c.weight||0),0);
  }
  function readTemplate(data,allowDraft=false){
    check(Array.isArray(data?.criteria) && data.criteria.length===9 &&
      Array.isArray(data.bonuses) && data.bonuses.length===2,'模板需包含 9 个评分维度和 2 项加分。');
    const criteria=data.criteria.map(c=>{
      check(validWeight(c?.weight) || (allowDraft && c?.weight===null),'每项权重为 0 至 100 的整数。');
      return {name:label(c.name),weight:c.weight,hint:plain(c.hint??'',180)};
    });
    if(!allowDraft)check(weightTotal(criteria)===100,'模板的九项权重合计须为 100%。');
    const bonuses=data.bonuses.map((c,i)=>{
      check(c?.max===[10,5][i],'两项加分的上限依次为 10 和 5。');
      return {name:label(c.name),max:c.max,hint:plain(c.hint??'',180)};
    });
    check(new Set([...criteria,...bonuses].map(c=>c.name)).size===11,'模板的维度名称须各不相同。');
    check(Array.isArray(data.bands) && data.bands.length<=12,'请检查模板分档格式。');
    let previous=116;
    const bands=data.bands.map(b=>{
      check(Number.isFinite(b?.min) && b.min>=0 && b.min<previous,'分档起点需在 0 至 115 之间，按降序填写。');
      previous=b.min;
      return {min:b.min,label:label(b.label,24)};
    });
    check(!bands.length || previous===0,'最低一档须从 0 分开始。');
    return {name:label(data.name),version:label(data.version,20),criteria,bonuses,bands,adjusted:allowDraft && data.adjusted===true};
  }
  function parse(raw){
    let card;
    try{card=JSON.parse(raw);}catch{throw new Error('项目评分 · 请检查记录格式。');}
    const template=readTemplate(card?.template,true);
    check(Array.isArray(card.scores) && card.scores.length===11,'请检查评分项数。');
    const scores=card.scores.map((s,i)=>{
      const max=i<9?100:template.bonuses[i-9].max;
      check(s?.points===null || (Number.isFinite(s?.points) && s.points>=0 && s.points<=max),'分数超出可填范围。');
      const entry={points:s.points,reason:plain(s.reason,250)};
      if(i===10 && s.counterEvidence!=null)entry.counterEvidence=plain(s.counterEvidence,250);
      return entry;
    });
    return {template,scores};
  }
  function defaultTemplate(){
    try{
      const local=localStorage.getItem(key);
      if(local)return readTemplate(JSON.parse(local));
    }catch{ /* Browser storage can be disabled for offline files. */ }
    if(window.AtlasPrivateTemplate){
      try{return readTemplate(window.AtlasPrivateTemplate);}
      catch{ /* Ignore malformed defaults. Manual entry remains available. */ }
    }
    return blankTemplate();
  }
  function read(raw){
    if(raw){
      try{
        const card=parse(raw);
        return {...card,result:calculate(card)};
      }catch{
        return {
          template:blankTemplate(),scores:emptyScores(),
          result:{invalid:true,progress:'评分待核对',detail:'评分记录格式异常。请先备份项目并核对记录。'}
        };
      }
    }
    const card={template:defaultTemplate(),scores:emptyScores()};
    return {...card,result:calculate(card)};
  }
  function emptyScores(){
    return Array.from({length:11},()=>({points:null,reason:''}));
  }
  // Sum in integer units at the finest entered decimal scale. Round the total
  // independently, without rounding the contributions or adding rounded parts.
  function weightedTotals(criteria,scores){
    const decimals=scores.map(({points})=>{
      const [digits,power=0]=String(points??0).split('e');
      const [whole,fraction='']=digits.split('.');
      return {value:BigInt(whole+fraction),places:fraction.length-Number(power)};
    });
    const scale=Math.max(...decimals.map(d=>d.places));
    const units=decimals.map(d=>d.value*10n**BigInt(scale-d.places));
    const groups=[0n,0n,0n];
    criteria.forEach((item,i)=>{
      groups[i<4?0:i<6?1:2]+=BigInt(item.weight)*units[i];
    });
    const base=groups.reduce((sum,n)=>sum+n,0n);
    const bonus=(units[9]+units[10])*100n;
    // Weights are percentages, so a tenth of a point is 10 scaled units.
    const tenth=10n**BigInt(scale+1);
    const rounded=value=>Number((value+tenth/2n)/tenth)/10;
    return {parts:groups.map(rounded),base:rounded(base),bonus:rounded(bonus),total:rounded(base+bonus)};
  }
  function calculate({template,scores}){
    const weight=weightTotal(template.criteria);
    const count=scores.slice(0,9).filter(s=>s.points!==null && s.reason.trim()).length;
    const progress='已评 '+count+'/9';
    if(template.criteria.some(c=>c.weight===null) || weight!==100)
      return {progress,weight,detail:'请填齐权重，合计须为 100%。'};
    if(count<9)return {progress,weight,detail:'填齐九项得分和依据后计算总评。'};
    const extras=scores.slice(9);
    if(extras.some(s=>s.points>0 && !s.reason.trim()))
      return {progress,weight,detail:'请补充加分依据。'};
    const exception=extras[1];
    if(exception.points>0 && template.bonuses[1].name==='非共识机会' && exception.counterEvidence?.trim()==='')
      return {progress,weight,detail:'请写下什么证据会推翻你的判断。'};
    const {base,bonus,total,parts}=weightedTotals(template.criteria,scores);
    const band=template.bands.find(b=>total>=b.min)?.label||'';
    return {
      weight,base,bonus,total,parts,band,progress:'总评 '+total.toFixed(1)+(band?' · '+band:''),
      detail:'基础分 '+base.toFixed(1)+'　加分 '+bonus.toFixed(1)
    };
  }
  function summary(raw){
    return raw?read(raw).result.progress:'';
  }
  function element(tag,className,text){
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text)node.textContent=text;
    return node;
  }
  function panel(raw=''){
    const panel=element('section','score-panel');
    const hidden=element('input');
    hidden.type='hidden';
    hidden.name='reviewCard';
    hidden.value=raw;
    panel.append(hidden);
    const {template,scores,result}=read(raw);
    if(result.invalid){
      panel.append(element('p','score-error',result.detail));
      return panel;
    }
    const card={template,scores};

    const top=element('div','score-tools');
    const title=element('strong');
    const pick=element('input');
    pick.type='file';
    pick.hidden=true;
    pick.accept='.json,application/json';
    const load=element('button','deal-minor','导入评分模板');
    load.type='button';
    load.title='选择 JSON 评分模板';
    load.onclick=()=>pick.click();
    const paste=element('button','deal-minor','粘贴模板');
    paste.type='button';
    const area=element('div','score-import');
    area.hidden=true;
    const code=element('textarea');
    code.rows=4;
    code.placeholder='粘贴评分模板的完整 JSON 内容';
    code.setAttribute('aria-label','评分模板内容');
    const apply=element('button','deal-minor','应用模板');
    apply.type='button';
    apply.onclick=()=>applyTemplate(code.value);
    area.append(code,apply);
    paste.setAttribute('aria-expanded','false');
    paste.onclick=()=>{
      area.hidden=!area.hidden;
      paste.setAttribute('aria-expanded',String(!area.hidden));
      if(!area.hidden)code.focus();
    };
    top.append(title,pick,load,paste);
    const message=element('p','score-message');
    message.setAttribute('role','status');
    const totals=element('div','score-totals');
    totals.setAttribute('aria-live','polite');
    const entries=element('div','score-entries');
    const guide=element('p','deal-hint');
    panel.append(top,area,message,guide,totals,entries);

    function update(){
      title.textContent=card.template.name+' · v'+card.template.version+(card.template.adjusted?' · 权重已调整':'');
      const result=calculate(card);
      guide.textContent=(result.weight===100?'各项按百分制填写，附上判断依据。':'导入评分模板或填写权重。')+'评完保存后可在「评分排行」查看。';
      const weights=card.template.criteria.map(item=>item.weight??0);
      const groupWeights=[weights.slice(0,4),weights.slice(4,6),weights.slice(6)]
        .map(list=>list.reduce((sum,n)=>sum+n,0));
      entries.querySelectorAll('.score-group').forEach((heading,i)=>{
        if(i>=3)return;
        heading.textContent=headings[[0,4,6][i]]+(groupWeights[i]?'　'+groupWeights[i]+'%':'');
        if(result.parts)heading.append(element('span','score-part',result.parts[i].toFixed(1)+' / '+groupWeights[i]+' 分'));
      });
      totals.replaceChildren(element('strong','',result.progress),element('span','','权重 '+result.weight+'%'),element('span','',result.detail));
    }
    function saveDraft(){
      hidden.value=JSON.stringify(card);
      update();
    }
    function numberInput(name,value,max,onEdit,integer=false){
      const input=element('input');
      let lastValid=value;
      input.type='number';
      input.inputMode=integer?'numeric':'decimal';
      input.min=0;
      input.max=max;
      input.step=integer?'1':'any';
      input.value=value??'';
      input.placeholder='—';
      input.setAttribute('aria-label',name);
      input.addEventListener('input',()=>{
        const valid=input.validity.valid;
        input.setAttribute('aria-invalid',String(!valid));
        if(!valid){
          totals.replaceChildren(element('strong','','请核对输入'),element('span','',name+'限 0–'+max+(integer?' 的整数':'')+'，超出时保留上次有效值。'));
          return;
        }
        lastValid=input.value!==''?input.valueAsNumber:null;
        onEdit(lastValid);
        saveDraft();
      });
      input.addEventListener('blur',()=>{
        if(input.validity.valid)return;
        input.value=lastValid??'';
        input.setAttribute('aria-invalid','false');
        update();
      });
      return input;
    }
    function render(){
      const {template,scores}=card;
      entries.replaceChildren();
      const labels=element('div','score-row score-head');
      for(const name of ['评估维度','权重 %','得分','评分依据'])labels.append(element('span','',name));
      entries.append(labels);
      [...template.criteria,...template.bonuses].forEach((c,i)=>{
        const bonus=i>=9;
        if(headings[i])entries.append(element('h4','score-group',headings[i]));
        const row=element('div','score-row');
        const head=element('div','score-name',c.name);
        const hint=c.hint || (i===10?'说明你的观点，以及哪些证据能推翻它。':'');
        if(hint)head.append(element('small','',hint));
        const weight=bonus?element('span','score-limit','≤ '+c.max+' 分'):
          numberInput(c.name+'权重',c.weight,100,value=>{
            if(value!==c.weight && template.name!=='手动设置')template.adjusted=true;
            c.weight=value;
          },true);
        const score=scores[i];
        const split=i===10 && c.name==='非共识机会';
        const counter=element('textarea');
        const points=numberInput(c.name+'得分',score.points,c.max||100,value=>{
          score.points=value;
          if(split){
            score.counterEvidence=counter.value;
            counter.hidden=!(value>0 || counter.value);
          }
        });
        const note=element('textarea');
        note.rows=1;
        note.maxLength=250;
        note.placeholder=bonus?'加分时请填写理由':'证据、出处或判断';
        if(split){
          const legacy=score.points>0 && score.counterEvidence==null;
          note.placeholder=legacy?'观点与证伪条件':'我看到了什么？';
          counter.rows=1;
          counter.maxLength=250;
          counter.placeholder='什么证据会证明我错了？';
          counter.setAttribute('aria-label','非共识机会证伪条件');
          counter.value=score.counterEvidence||'';
          counter.hidden=legacy||!(score.points>0 || counter.value);
          counter.oninput=()=>{
            score.counterEvidence=counter.value;
            saveDraft();
          };
        }
        note.setAttribute('aria-label',c.name+'评分依据');
        note.value=score.reason;
        note.oninput=()=>{
          score.reason=note.value;
          saveDraft();
        };
        if(split){
          const pair=element('div','score-judgement');
          pair.append(note,counter);
          row.append(head,weight,points,pair);
        }else row.append(head,weight,points,note);
        entries.append(row);
      });
      if(card.template.bands.length){
        entries.append(element('p','deal-hint','分档下限　'+card.template.bands.map(b=>b.label+' '+b.min).join('　')));
      }
      update();
    }

    pick.onchange=async()=>{
      const file=pick.files[0];
      if(!file)return;
      pick.value='';
      load.disabled=true;
      try{
        check(file.size<=65536,'请选择 64 KB 以内的模板。');
        applyTemplate(await file.text());
      }catch(error){
        message.className='score-message score-error';
        message.textContent=error.message||'无法读取文件，请粘贴模板。';
      }finally{
        load.disabled=false;
      }
    };
    function applyTemplate(raw){
      message.className='score-message';
      try{
        check(raw.length<=65536,'模板内容过长。');
        const template=readTemplate(JSON.parse(raw.trim()));
        const next=[...template.criteria,...template.bonuses];
        const old=[...card.template.criteria,...card.template.bonuses];
        check(card.scores.every((s,i)=>!s.reason && s.points===null || next[i].name===old[i].name),
          '已填分数的维度与新模板名称或顺序不同。请核对后再导入。');
        try{
          localStorage.setItem(key,JSON.stringify(template));
          message.textContent='已应用模板。已有评分的其他项目保留原模板。';
        }catch{
          message.textContent='模板仅应用于当前项目，本机未能保存默认设置。';
        }
        card.template=template;
        area.hidden=true;
        paste.setAttribute('aria-expanded','false');
        code.value='';
        render();
        saveDraft();
        hidden.dispatchEvent(new Event('input',{bubbles:true}));
      }catch(error){
        message.className='score-message score-error';
        message.textContent=error instanceof SyntaxError?'无法解析文件，请选择 JSON 格式的评分模板。':error.message;
      }
    }
    render();
    return panel;
  }
  window.AtlasScoring={panel,read,summary,validate(raw){if(raw)parse(raw);}};
})();
