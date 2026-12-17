/* The worklist is private to DealStore. Atlas entries are read only and
   become prospects only after a person explicitly saves a follow-up. */
(() => {
  'use strict';
  const root = document.getElementById('deals');
  const store = window.DealStore;
  const index = window.AtlasIndex;
  if (!root || !store || !index) return;

  const entries = kind => index.entries.filter(row => row.kind === kind);
  const lookup = id => index.records.get(id);
  const projects = entries('project');
  const market = id => id && window.MarketAtlas?.forProject(id);
  function sceneText(id) {
    const entry = market(id);
    return entry ? [entry.sector,entry.scene].filter(Boolean).join(' · ') : '';
  }
  const people = entries('person').sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'));
  const directions = entries('direction');
  const icons = {
    add: '<path d="M12 4v16m-8-8h16"/>',
    collect: '<path d="M4 13V9a2 2 0 0 1 2-2h1m10 0h1a2 2 0 0 1 2 2v4m-16 0h5l1 3h4l1-3h5v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1ZM12 2v9m-3-3 3 3 3-3"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
    backup: '<path d="M3 6v5h5M4 10a8.6 8.6 0 1 1 2 8m6-11v5l3 2"/>',
    search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    right:'<path d="m9 5 7 7-7 7"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    board:'<rect x="3" y="4" width="7" height="16" rx="2"/><rect x="14" y="4" width="7" height="10" rx="2"/>',
    rank:'<path d="M4 20h16M6 16v-5m6 5V4m6 12V8"/>',
    list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.7M3 12h.7M3 18h.7"/>',
    person:'<circle cx="12" cy="7" r="4"/><path d="M4 20a8 7 0 0 1 16 0"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    archive:'<path d="M4 8v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8m-11 4h6"/><rect x="2.5" y="4" width="19" height="4" rx="1"/>',
    file:'<path d="M14 3H7a2 2 0 0 0-2 2v14c0 1 .8 2 2 2h10c1 0 2-1 2-2V8l-5-5Zm0 0v5h5M9 12h6m-6 4h4"/>',
    export:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    import:'<path d="M12 15V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'
  };
  const el = (tag, cls, text) => {
    const item = document.createElement(tag);
    if (cls) item.className = 'deal-' + cls;
    if (text != null) item.textContent = text;
    return item;
  };
  function icon(name) {
    const glyph = el('span','icon');
    glyph.setAttribute('aria-hidden','true');
    glyph.innerHTML = '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
    return glyph;
  }
  function button(label, cls, action, glyph) {
    const item = el('button',cls,label);
    item.type = 'button';
    if (glyph) item.prepend(icon(glyph));
    item.onclick = action;
    return item;
  }
  function namedIcon(name, label, action) {
    const b = button('', 'round', action, name);
    b.setAttribute('aria-label',label);
    b.title = label;
    return b;
  }
  function choices(options, prompt) {
    const input = el('select');
    if (prompt) input.add(new Option(prompt, ''));
    for (const entry of options) {
      if (typeof entry === 'string') input.add(new Option(entry==='待核验'?'待补充':entry,entry));
      else input.add(new Option(entry.title + (entry.local?' · 本机':''),entry.id));
    }
    return input;
  }
  function dialog(title, style) {
    const box = el('dialog',style);
    box.setAttribute('aria-label',title);
    const header = el('header','dialog-head');
    header.append(el('h3','',title));
    box.append(header);
    box.addEventListener('close',()=>box.remove(),{once:true});
    box.addEventListener('keydown',event=>event.stopPropagation());
    root.append(box);
    return box;
  }
  function confirm(title, text, label, action, danger = false) {
    const box = dialog(title,'confirm');
    const footer = el('footer','actions');
    const cancel = button('取消','minor',()=>box.close());
    const ok = button(label,danger?'danger':'main',()=>{
      box.close();
      action();
    });
    footer.append(cancel,ok);
    box.append(el('p','hint',text), footer);
    box.showModal();
    cancel.focus();
  }

  const page = el('div','page');
  const content = el('div','content');
  const notice = el('p','notice');
  notice.setAttribute('role','status');
  const rankDefaults = (min=0) => ({min, pending:false, order:'总分从高到低', stage:'', search:''});
  let ranking = null;
  const defaults = (stage='新线索') => ({stage, origin:'', priority:'', owner:'', due:'', search:'', action:''});
  let filter = defaults();
  let display = 'list';
  const archivedStage = store.stages.at(-1);
  // Use the device's calendar day. UTC midnight is not local midnight.
  const today = () => new Date().toLocaleDateString('sv-SE');
  const timeText = stamp => new Date(stamp).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
  function notify(text, error=false) {
    notice.hidden = !text;
    notice.textContent = text || '';
    notice.classList.toggle('deal-error',error);
    if (text) root.scrollTop = 0;
  }
  function committed(text,stage) {
    if(!ranking){
      filter=defaults(stage);
      display='list';
    }
    render();
    notify(text);
  }
  function collect(){
    ensureActive();
    window.AtlasIntake.collect(saved=>{
      committed('已添加「'+saved.title+'」，可继续安排跟进。');
      edit(saved);
    });
  }

  function backups(){
    const box = dialog('跟进项目备份','confirm');
    box.firstElementChild.append(namedIcon('close','关闭备份窗口',()=>box.close()));
    const input = el('input');
    input.type='file';
    input.accept='.json,application/json';
    input.hidden=true;
    const error=el('p','error');
    error.setAttribute('role','alert');
    input.onchange=async()=>{
      const file=input.files[0];
      input.value='';
      if(!file)return;
      try{
        if(file.size > store.maxBytes)throw Error('请选择不超过 2 MB 的项目备份文件。');
        const raw=await file.text();
        if(!box.open)return;
        const result=store.previewImport(raw);
        if(!result.added){
          error.textContent='没有可新增的项目，已跳过 '+result.skipped+' 条重复记录。';
          return;
        }
        confirm('导入项目备份','新增 '+result.added+' 个项目，跳过 '+result.skipped+' 个重复项目。','导入',()=>{
          try{
            const added=store.importJSON(raw);
            box.close();
            committed('已导入 '+added+' 个项目。');
          }catch(e){error.textContent=e.message;}
        });
      }catch(e){error.textContent=e.message;}
    };
    const download=button('导出备份','main',()=>{
      try{
        const link=el('a');
        link.href=URL.createObjectURL(new Blob([store.exportJSON()],{type:'application/json'}));
        link.download='HKUST-项目跟进-'+today()+'.json';
        box.append(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(link.href),60000);
        box.close();
        notify('已生成项目跟进备份，请在浏览器下载记录中查看。');
      }catch(e){error.textContent=e.message;}
    },'export');
    download.disabled=!store.list().length;
    const actions=el('footer','actions');
    actions.append(button('导入备份','minor',()=>input.click(),'import'), download);
    box.append(el('p','hint','备份包含本机跟进清单、联系人、内部备注和推进记录。请妥善保管，换设备时可导入合并。'),input,error,actions);
    box.showModal();
  }

  function sourceDraft(project){
    const example=window.TransferData.results.find(r=>r.id===project.id);
    const citation=project.sources?.find(src=>/^https?:\/\//i.test(src?.url||''));
    return {
      title:project.title, summary:project.summary, team:project.team,
      origin:'资料库发掘', notes:project.roleNote||'',
      source:(project.local?'本机补录':'研究图谱')+' · '+(sceneText(project.id)||project.category),
      projectId:project.id, directionId:project.primaryDirectionId||project.directionIds[0],
      personId:project.personIds.length===1?project.personIds[0]:'',
      teamStage:project.stage, evidenceUrl:example?.sources[0][1]||citation?.url||'',
      evidence:example?.proof||project.sourceText||'', nextStep:example?.next||''
    };
  }
  function ensureActive(){
    if(root.hidden)window.AtlasUI.switchView('deals');
  }
  function openRecord(id,tab) {
    ensureActive();
    const record=store.get(id);
    if(!record)return notify('找不到该跟进记录，请刷新后重试。',true);
    edit(record,tab);
  }
  function addFromProject(id) {
    ensureActive();
    const project=lookup(id);
    if(project?.kind!=='project')return notify('找不到该成果，请刷新后重试。',true);
    edit(linkedDeal(store.list(),project) || sourceDraft(project));
  }
  function addFromPerson(id) {
    ensureActive();
    const person=lookup(id);
    if(person?.kind!=='person')return notify('找不到该教师，请刷新后重试。',true);
    edit({origin:'资料库发掘',personId:person.id,directionId:person.directionIds[0],source:'教授名录 · '+person.title});
  }

  function addFromPI(f) {
    ensureActive();
    const person=lookup(f.person);
    const source='主持课题 · '+person.title+' · '+f.code;
    const existing=store.list().find(d=>d.source===source&&d.evidenceUrl===f.url);
    if(existing)return edit(existing);
    edit({
      origin:'资料库发掘',title:f.title.slice(0,100),
      summary:[f.title,f.org,f.date].filter(Boolean).join(' · '),
      source,personId:f.person,directionId:person.directionIds[0],evidenceUrl:f.url,
      evidence:[f.scope,window.MarketAtlas.formatAmount(f),f.atlas].filter(Boolean).join(' · ')
    });
  }
  function addFromPatent(item) {
    ensureActive();
    const patent=window.TransferData?.patents.find(p=>p.id===item?.id);
    if(!patent)return notify('找不到该专利，请刷新后重试。',true);
    const family=[patent.id,patent.application,patent.sameFamily].filter(Boolean);
    const existing=store.list().find(deal=>{
      const numbers=deal.patentNo.toUpperCase().replace(/[\s.-]/g,'').split(/[^A-Z0-9]+/);
      return family.some(id=>numbers.includes(id)) || deal.source==='专利线索 · '+patent.id;
    });
    if(existing)return edit(existing);
    const [citation,url]=patent.sources[0];
    const granted=patent.stage.endsWith('授权');
    const evidence=[
      patent.date+' · '+patent.stage+' · '+patent.id,
      '发明人记录 · '+patent.inventors,
      '依据 · '+citation
    ];
    if(patent.application!==patent.id)evidence.push('申请公开 · '+patent.application);
    if(patent.sameFamily)evidence.push('同族 · '+patent.sameFamily);
    edit({
      origin:'资料库发掘', title:'技术线索 · '+patent.title, source:'专利线索 · '+patent.id,
      summary:patent.summary, nextStep:patent.next,
      directionId:patent.directionId, personId:patent.personId,
      ipStatus:granted?'已授权':'待核验', patentNo:patent.id,
      rightsHolder:patent.institution, patentUrl:url, patentEvidence:evidence.join('\n'),
      evidence:patent.proof, evidenceUrl:url,
      notes:'当前权属、许可条件、学生团队与创业意向待核验。'
    });
  }

  function historyPanel(record) {
    const panel=el('section','history');
    const timeline=record.timeline || [];
    if(!timeline.length)panel.append(el('p','hint','保存后可查看推进记录。'));
    for(const log of timeline) {
      const row=el('article','log');
      const header=el('header');
      header.append(el('strong','',log.stage),el('time','',timeText(log.at)));
      row.append(header);
      if(log.note)row.append(el('p','',log.note));
      if(log.owner||log.nextStep||log.dueDate)row.append(el('p','hint',[log.owner,log.nextStep,log.dueDate].filter(Boolean).join(' · ')));
      panel.append(row);
    }
    return panel;
  }
  function edit(record={},initial='跟进') {
    const editing=!!record.id;
    const box=dialog(editing?record.title:'添加项目','form');
    const form=el('form','editor');
    form.autocomplete='off';
    form.noValidate=true;
    const tabs=el('nav','tabs');
    tabs.setAttribute('aria-label','项目信息');
    const controls={};
    const sections=[];
    const tabIds=new Map();
    const error=el('p','error');
    error.setAttribute('role','alert');
    let dirty=false;
    let currentPanel;
    function selectTab(i) {
      sections.forEach((panel,j)=>{
        panel.hidden=i!==j;
        tabs.children[j].setAttribute('aria-pressed',String(i===j));
      });
    }
    function tab(name,panel=el('section','fields')){
      const i=sections.length;
      tabIds.set(name,i);
      const b=button(name,'tab',()=>selectTab(i));
      tabs.append(b);
      currentPanel=panel;
      sections.push(panel);
    }
    function field(name,label,options={}) {
      const wrap=el('label',options.wide?'wide':'field');
      const caption=el('span','caption',label);
      if(name==='title')caption.append(el('span','required',' *'));
      const multiline=options.rows || (!options.type && /[\r\n]/.test(record[name]||''));
      const input=options.items?choices(options.items,options.prompt):el(multiline?'textarea':'input');
      input.name=name;
      if(options.type)input.type=options.type;
      if(options.rows)input.rows=options.rows;
      if(options.placeholder)input.placeholder=options.placeholder;
      if(store.limits[name])input.maxLength=store.limits[name];
      if(name==='title')input.required=true;
      if(record[name]) {
        input.value=record[name];
        if(options.items && input.value!==record[name]){
          input.add(new Option('原关联已失效',record[name]));
          input.value=record[name];
        }
      }
      if(options.type==='url' && /^https?:\/\//i.test(record[name]||'')){
        const anchor=el('a','','打开链接');
        anchor.href=record[name];
        anchor.target='_blank';
        anchor.rel='noopener noreferrer';
        caption.append(anchor);
        input.addEventListener('input',()=>{anchor.hidden=input.value!==record[name];});
      }
      wrap.append(caption,input);
      const host=options.host||currentPanel;
      host.append(wrap);
      controls[name]=input;
      return input;
    }
    function hint(text){currentPanel.append(el('p','hint',text));}
    function group(title,expanded=false) {
      const details=el('details','research-group');
      const caption=el('summary');
      caption.append(el('strong','',title),icon('right'));
      currentPanel=el('div','fields');
      details.open=expanded;
      details.append(caption,currentPanel);
      sections.at(-1).append(details);
      return details;
    }
    function discard(){
      if(!dirty)return box.close();
      confirm('放弃未保存的修改？','关闭后，本次输入的内容将丢失。','放弃修改',()=>box.close(),true);
    }
    function deleteDeal(){
      confirm('删除项目？','「'+record.title+'」的跟进信息和推进记录将从本机删除。','删除项目',()=>{
        try{
          store.remove(record.id);
          box.close();
          committed('已删除「'+record.title+'」。',filter.stage);
        }catch(e){error.textContent=e.message;}
      },true);
    }
    box.firstElementChild.append(namedIcon('close','关闭项目窗口',discard));
    box.addEventListener('cancel',e=>{e.preventDefault();discard();});
    form.addEventListener('input',()=>dirty=true);
    form.addEventListener('change',()=>dirty=true);

    tab('跟进');
    const follow=currentPanel;
    const linked=['projectId','personId','directionId'];
    if(linked.some(key=>record[key]&&!lookup(record[key]))){
      const tip=el('p','hint');
      tip.append(button('原图谱记录已移除，重新关联','link',()=>problem('projectId',''),'right'));
      follow.append(tip);
    }else if(!editing && record.source){
      hint(record.source);
    }
    field('title','项目名称',{wide:true,placeholder:'只有名称为必填项'});
    field('summary','一句话介绍',{wide:true,rows:2,placeholder:'帮谁解决什么问题？'});
    field('owner','负责人',{placeholder:'谁来推进'});
    field('dueDate','下次跟进',{type:'date'});
    field('nextStep','下一步',{wide:true,placeholder:'如约谈学生团队，了解原型测试进展'});
    const expand=button('更多资料与评分','link',()=>{
      reveal();
      controls.stage.focus();
    },'right');
    if(!editing)follow.append(expand);
    field('stage','当前阶段',{items:store.stages});
    field('priority','优先级',{items:store.priorities});
    if(record.timeline?.[0].stage==='孵化中'){
      hint('旧版「孵化中」已移至「投资决策」，请单独记录决策结果。');
    }
    field('note','本次进展',{wide:true,rows:2,placeholder:'讨论结论或待补充事项'});
    group('项目来源与联系方式');
    field('origin','线索渠道',{items:store.origins});
    field('source','项目来源',{placeholder:'如导师推荐、校内路演'});
    field('contact','联系人与联系方式',{wide:true,rows:2});
    field('notes','内部备注',{wide:true,rows:2});
    const screening=group('初筛',record.stage==='初筛中');
    hint('根据已有资料选择，确认后请补充出处。');
    const references=store.screening.map(item=>{
      const status=field(item.key,item.label,{items:item.options});
      const reference=el('small','reference');
      status.after(reference);
      const proof=field(item.evidence,item.label+'来源',{placeholder:item.hint,rows:2});
      const toggleProof=()=>{
        proof.parentElement.hidden=status.value===item.options[0] && !proof.value.trim();
        status.parentElement.classList.toggle('deal-wide',proof.parentElement.hidden);
      };
      status.addEventListener('change',toggleProof);
      toggleProof();
      return reference;
    });
    field('seedRound','融资轮次',{items:store.seedRounds});
    field('seedSource','融资轮次依据',{rows:2,placeholder:'如团队确认日期、融资计划或 BP 页码'});
    field('trialLevel','外部试用',{items:store.trialLevels});
    field('trialSource','外部试用依据',{rows:2,placeholder:'如试用单位、日期和具体反馈，区分试点入选与实际试用'});
    hint('轮次和外部试用均需依据。学生身份与技术验证在「项目调研」中填写。');
    function refreshReferences(){
      const project=controls.projectId.value;
      const checks=window.TransferData.results.find(row=>row.id===project)?.checks;
      references.forEach((reference,i)=>{
        const label=checks?.[i];
        reference.hidden=!label||label==='待核验';
        reference.textContent=reference.hidden?'':'公开资料 · '+label;
      });
    }
    controls.stage.addEventListener('change',()=>{
      if(controls.stage.value==='初筛中')screening.open=true;
    });
    if(editing){
      group('推进记录');
      currentPanel.append(historyPanel(record));
    }

    tab('项目调研',el('section','research'));
    const research=currentPanel;
    group('团队与商业计划书');
    field('team','团队与成员角色',{wide:true,rows:2});
    field('bpStatus','BP 状态',{items:store.bpStatuses});
    field('bpUrl','BP 链接',{type:'url',placeholder:'https://'});
    field('teamStage','技术成熟度',{placeholder:'如原型测试、试点验证'});
    field('funding','融资需求');
    field('needs','所需孵化资源',{wide:true,rows:2,placeholder:'如临床场景、算力、市场验证伙伴'});
    field('studentInfo','学生背景',{placeholder:'院系、学籍与项目角色'});
    field('studentStatus','学生身份',{items:store.studentStatuses});
    field('studentEvidence','学生身份依据',{wide:true,placeholder:'如学校证明、学生证或团队访谈记录'});
    group('关联成果与教授');
    field('projectId','关联图谱成果',{items:projects,prompt:'未关联'});
    field('directionId','研究方向',{items:directions,prompt:'待梳理'});
    const person=field('personId','关联教授',{items:people,prompt:'未关联'});
    field('contactStatus','教授联系状态',{items:store.contactStatuses});
    field('contactEvidence','联系或合作依据',{wide:true,rows:2,placeholder:'沟通日期、方式与记录'});
    person.addEventListener('change',()=>{
      controls.contactStatus.value=store.contactStatuses[0];
      controls.contactEvidence.value='';
    });
    controls.projectId.addEventListener('change',refreshReferences);
    refreshReferences();
    group('技术验证与专利');
    field('validationStatus','技术验证状态',{items:store.validationStatuses});
    field('evidenceUrl','技术证明链接',{type:'url',placeholder:'https://'});
    field('evidence','技术验证依据',{wide:true,rows:2,placeholder:'如原型测试、试点结果或技术验证报告'});
    field('ipStatus','专利状态',{items:store.ipStatuses});
    field('patentNo','申请号、公开或授权号');
    field('rightsHolder','申请人或权利人');
    field('patentUrl','专利凭证链接',{type:'url',placeholder:'https://'});
    field('patentEvidence','专利及权属依据',{wide:true,rows:2,placeholder:'如申请回执、专利证书或许可范围'});

    const groups=new Map();
    for(const item of store.researchFields){
      if(!groups.has(item.group))groups.set(item.group,[]);
      groups.get(item.group).push(item);
    }
    const opinionGroup='投资与孵化意见';
    const researchHints={
      roundValuation:'轮次、币种及投前或投后估值',
      productPricing:'产品规格、测试条件、单价与币种',
      barriers:'关键技术、可替代性及验证依据',
      production:'产能、良率、交付或部署能力',
      customers:'目标客户、试用进展与付费订单',
      roadmap:'下一项产品或商业化目标及预计时间',
      forecast:'预测期、收入、利润及关键假设',
      marketSize:'市场范围、规模、统计年份及出处',
      techPath:'现有方案与替代路线的性能及成本差异',
      competition:'主要竞争者、市场份额与竞争优势',
      capitalUse:'本轮金额、估值口径及资金分配计划',
      exits:'历史融资、可比交易及退出案例',
      strengths:'核心优势和已验证事实',
      risks:'关键风险、影响及待核事项',
      researchSource:'如 BP 版本与页码、访谈日期、原文链接'
    };
    for(const [heading,items] of groups){
      if(heading===opinionGroup)continue;
      const basic=heading==='项目基本信息';
      const details=group(heading);
      if(basic)research.prepend(details);
      const progress=el('small');
      const summary=details.firstElementChild;
      summary.insertBefore(progress,summary.lastElementChild);
      const fields=[];
      for(const {key,label} of items){
        const options={placeholder:researchHints[key]};
        if(key==='reviewDate')options.type='date';
        if(!basic){options.rows=3;options.wide=true;}
        fields.push(field(key,label,options));
      }
      const updateProgress=()=>{
        const count=fields.filter(input=>input.value.trim()).length;
        progress.textContent='已填 '+count+' / '+fields.length;
      };
      for(const input of fields)input.addEventListener('input',updateProgress);
      updateProgress();
    }
    if(window.AtlasScoring)tab('项目评分',window.AtlasScoring.panel(record.reviewCard));
    tab('投研与决策',el('section','research'));
    group('访谈与评估',record.stage!=='投资决策');
    field('interview','访谈记录',{wide:true,rows:3,placeholder:'访谈日期、参与人、关键问答与待补材料'});
    field('assessment','深度评估',{wide:true,rows:3,placeholder:'市场验证、技术风险、可转化条件和评估意见'});
    group(opinionGroup);
    for(const {key,label} of groups.get(opinionGroup))field(key,label,{rows:3});
    field('milestone','里程碑跟踪',{wide:true,rows:2,placeholder:'下一次判断是否投入资源的可验证目标与核对日期'});
    field('reserveStatus','基金储备状态',{items:store.reserveStatuses,wide:true});
    field('reserveEvidence','入储或孵化依据',{wide:true,rows:2,placeholder:'如内部确认日期、记录名称或批准人'});
    group('投资决策',record.stage==='投资决策'||record.stage===archivedStage);
    hint('请在投资决策或已归档阶段填写结论。「拟投」与资金实际投入分开统计。');
    field('decision','决策结果',{items:store.decisions});
    field('decisionDate','决策日期',{type:'date'});
    field('decisionEvidence','决策依据',{wide:true,rows:2,placeholder:'请填写决议编号或会议记录。「已投资」请注明出资凭证。'});
    const advanced=editing?[]:[...follow.children].slice([...follow.children].indexOf(expand)+1);
    selectTab(tabIds.get(initial)??0);

    const footer=el('footer','actions');
    if(editing)footer.append(button('删除项目','remove',deleteDeal));
    const preview=button('预览调研表','link',()=>{
      try{
        window.ProjectMemo.open(Object.fromEntries(new FormData(form)));
      }catch(cause){
        error.textContent='无法预览调研表。'+cause.message;
      }
    },'file');
    footer.append(preview);
    const save=button(editing?'保存修改':'保存项目','main');
    save.type='submit';
    footer.append(button('取消','minor',discard),save);
    form.append(tabs,...sections,error,footer);
    box.append(form);
    function reveal() {
      expand.hidden=true;
      tabs.hidden=false;
      preview.hidden=false;
      for(const item of advanced)item.hidden=false;
    }
    if(!editing){
      tabs.hidden=true;
      preview.hidden=true;
      for(const item of advanced)item.hidden=true;
    }
    function problem(key,message) {
      const input=controls[key];
      if(!follow.contains(input) || advanced.some(item=>item.contains(input)))reveal();
      input.parentElement.hidden=false;
      selectTab(sections.findIndex(panel=>panel.contains(input)));
      const group=input.closest('details');
      if(group)group.open=true;
      error.textContent=message;
      input.focus();
    }
    form.onsubmit=e=>{
      e.preventDefault();
      const input=Object.fromEntries(new FormData(form));
      const note=input.note;
      delete input.note;
      if(editing){
        input.id=record.id;
        input.updatedAt=record.updatedAt;
      }
      if(!input.title.trim())return problem('title','请填写项目名称。');
      for(const [name,field] of Object.entries(controls)){
        if(!store.limits[name])continue;
        try{store.validateText(name,field.value);}
        catch(e){return problem(name,e.message);}
      }
      try{
        const saved=store.save(input,note);
        box.close();
        const score=saved.reviewCard?window.AtlasScoring.read(saved.reviewCard).result:null;
        if(input.reviewCard!==record.reviewCard && Number.isFinite(score?.total)){
          ranking=rankDefaults();
        }
        const detail=Number.isFinite(score?.total)?' · '+score.progress:'';
        if(ranking && !Number.isFinite(score?.total))ranking={...rankDefaults(),pending:true};
        committed('已保存「'+saved.title+'」至'+saved.stage+detail+'。',saved.stage);
      }catch(e){
        const missing=store.screening.find(item=>e.message.startsWith('请填写'+item.label));
        if(missing)return problem(missing.evidence,e.message);
        if(e.message.includes('融资轮次'))return problem('seedSource',e.message);
        if(e.message.includes('外部试用'))return problem('trialSource',e.message);
        if(e.message.includes('评分日期'))return problem('reviewDate',e.message);
        if(e.message.includes('项目评分')){
          reveal();
          selectTab(tabIds.get('项目评分'));
        }
        else if(e.message.includes('当前阶段'))return problem('stage',e.message);
        else if(e.message.includes('决策')){
          const target=!input.decisionDate||e.message.includes('晚于')?'decisionDate':'decisionEvidence';
          return problem(target,e.message);
        }
        else if(/教授|合作依据/.test(e.message))return problem(input.personId?'contactEvidence':'personId',e.message);
        else if(e.message.includes('专利'))return problem(input.patentNo?'patentEvidence':'patentNo',e.message);
        else if(e.message.includes('学生'))return problem('studentEvidence',e.message);
        else if(e.message.includes('技术验证'))return problem('evidence',e.message);
        else if(/入储|孵化/.test(e.message))return problem('reserveEvidence',e.message);
        else if(/关联|已有跟进/.test(e.message))return problem('projectId',e.message);
        else if(/同名|名称/.test(e.message))return problem('title',e.message);
        else if(e.message.includes('日期'))return problem('dueDate',e.message);
        error.textContent=e.message;
      }
    };
    box.showModal();
    if(initial!=='跟进')tabs.children[tabIds.get(initial)??0].focus();
    else (editing?controls.stage:controls.title).focus();
  }


  function searchInput(prompt, value, action){
    const label=el('label','search');
    const input=el('input');
    input.type='search';
    input.placeholder=prompt;
    input.setAttribute('aria-label',prompt);
    input.value=value;
    input.oninput=()=>action(input.value);
    label.append(icon('search'),input);
    return label;
  }
  function linkedDeal(items,project) {
    const key=title=>title.normalize('NFKC').toLowerCase().replace(/\s+/gu,'');
    return items.find(d=>d.projectId===project.id) || items.find(d=>key(d.title)===key(project.title));
  }
  function candidates(items,modal){
    const panel=el('section','candidates');
    const head=el('div','toolbar');
    const title=el('div');
    const rows=el('div','options');
    const caseIds=new Set(window.TransferData.results.map(entry=>entry.id));
    const available=projects.filter(p=>!linkedDeal(items,p)).sort((a,b)=>Number(caseIds.has(b.id))-Number(caseIds.has(a.id)));
    if(!modal&&!available.length)return null;
    const scope=modal?choices(['待登记','全部成果']):null;
    const sectors=modal?[...new Set(projects.map(project=>market(project.id)?.sector).filter(Boolean))]:[];
    const sector=sectors.length?choices(sectors,'全部应用领域'):null;
    function filterOptions(query){
      const all=scope?.value==='全部成果'?projects:available;
      const listing=sector?.value?all.filter(project=>market(project.id)?.sector===sector.value):all;
      let matches=modal?listing:listing.slice(0,3);
      if(query.trim()){
        const hits=index.search(query,{kinds:'project'}).map(hit=>hit.node);
        const extra=listing.filter(p=>sceneText(p.id).toLowerCase().includes(query.toLowerCase().trim()));
        matches=[...new Set([...hits.filter(p=>listing.includes(p)),...extra])];
      }
      rows.replaceChildren();
      if(!matches.length)rows.append(el('p','empty','未找到相关条目'));
      for(const project of matches){
        const row=el('article','candidate');
        const show=button('','source',()=>{
          modal?.close();
          window.AtlasDirectory.inspect(project.id,'deals');
        });
        show.title='查看图谱资料与来源';
        const title=el('div','source-name');
        const name=el('strong','',project.title);
        name.append(icon('right'));
        const faculty=project.personIds.map(id=>lookup(id)?.title).filter(Boolean);
        title.append(name,el('small','',faculty.length?'关联教师 · '+faculty.join('、'):project.category));
        const description=el('span','source-info');
        description.append(el('span','',market(project.id)?.fit||project.summary));
        const direction=lookup(project.primaryDirectionId)?.title;
        description.append(el('small','',[sceneText(project.id)||direction,project.category].filter(Boolean).join(' · ')));
        show.append(title,description);
        const tracked=linkedDeal(items,project);
        const action=tracked?'查看跟进':'登记新线索';
        const open=button(action,'outline',()=>{
          modal?.close();
          addFromProject(project.id);
        },tracked?'arrow':'add');
        open.setAttribute('aria-label',action+' · '+project.title);
        row.append(show,open);
        rows.append(row);
      }
    }
    if(modal){
      scope.setAttribute('aria-label','成果范围');
      if(!available.length)scope.value='全部成果';
      const search=searchInput('搜索名称、团队或应用场景','',filterOptions);
      scope.onchange=()=>filterOptions(search.querySelector('input').value);
      head.append(scope);
      if(sector){
        sector.setAttribute('aria-label','应用领域');
        sector.onchange=scope.onchange;
        head.append(sector);
      }
      head.append(search);
    }else{
      title.append(el('h3','','课题与成果 · '+available.length+' 项'),
        el('p','hint','优先展示转化案例。选择感兴趣的条目，登记后进入跟进清单。'));
      head.append(title,button('查看全部课题与成果','link',()=>prospectPicker(items),'search'));
    }
    panel.append(head,rows);
    filterOptions('');
    return panel;
  }
  function prospectPicker(items){
    const box=dialog('从资料库选择项目与成果','picker');
    box.firstElementChild.append(namedIcon('close','关闭选择窗口',()=>box.close()));
    box.append(candidates(items,box));
    box.showModal();
    box.querySelector('input').focus();
  }
  function stageName(stage) {
    const name=el('span','stage',stage);
    name.dataset.i=store.stages.indexOf(stage);
    return name;
  }
  function showStage(stage) {
    ensureActive();
    if(store.error)return;
    filter=defaults(stage);
    ranking=null;
    display='list';
    notify('');
    render();
    root.scrollTop=0;
  }
  function flow(items) {
    const bar=el('nav','flow');
    bar.setAttribute('aria-label','跟进清单 · 按阶段查看');
    for(const stage of store.stages){
      const child=button('','step',()=>showStage(stage));
      const count=items.filter(d=>d.stage===stage).length;
      child.append(stageName(stage),el('b','',count));
      child.setAttribute('aria-pressed',String(filter.stage===stage));
      bar.append(child);
    }
    return bar;
  }
  function due(deal, date) {
    if(deal.stage===archivedStage)return '归档';
    if(!deal.dueDate)return '未排期';
    if(deal.dueDate<date)return '已逾期';
    if(deal.dueDate===date)return '今天';
    return '待跟进';
  }
  function dealItem(deal, date, board=false){
    const item=button('',board?'card':'row',()=>edit(deal));
    const project=el('div','name');
    const detail=[deal.origin,deal.source].filter(Boolean).join(' · ');
    project.append(el('strong','',deal.title),el('small','',detail));
    const score=window.AtlasScoring?.summary(deal.reviewCard);
    project.append(el('small','review',score||'待评分'));
    if(deal.stage==='投资决策'||deal.stage===archivedStage){
      const result=deal.stage===archivedStage && deal.decision==='待决策'?'未记录决策':deal.decision;
      project.append(el('small','review',[result,deal.decisionDate].filter(Boolean).join(' · ')));
    }
    const priority=el('span','priority',deal.priority);
    priority.dataset.priority=deal.priority;
    const owner=el('span','owner',deal.owner || '待分配');
    const task=el('span','task',deal.nextStep || (deal.stage===archivedStage?'—':'待安排'));
    const timing=due(deal,date);
    const appointment=el('span','due',timing==='已逾期'?'逾期 · '+deal.dueDate:timing==='今天'?'今天':deal.dueDate||'—');
    appointment.dataset.due=timing;
    if(board){
      owner.prepend(icon('person'));
      appointment.prepend(icon('clock'));
      const bottom=el('div','card-meta');
      bottom.append(owner,appointment);
      item.append(priority,project,task,bottom);
    }else{
      item.append(project,stageName(deal.stage),priority,owner,task,appointment,icon('right'));
    }
    return item;
  }
  function boardView(rows,date){
    const grid=el('div','board');
    for(const stage of store.stages) {
      if(filter.stage && filter.stage!==stage)continue;
      const column=el('section','column');
      const set=rows.filter(d=>d.stage===stage);
      const title=el('h4');
      title.append(stageName(stage),el('small','',set.length));
      column.append(title);
      for(const d of set)column.append(dealItem(d,date,true));
      grid.append(column);
    }
    return grid;
  }
  function listView(rows,date){
    const table=el('div','table');
    const heading=el('div','heading');
    for(const label of ['项目与来源','当前阶段','优先级','负责人','下一步','跟进日期']){
      heading.append(el('span','',label));
    }
    table.append(heading);
    for(const row of rows)table.append(dealItem(row,date));
    return table;
  }
  function weeklyReport(items) {
    const now=new Date();
    const monday=new Date(now);
    monday.setDate(now.getDate()-(now.getDay()+6)%7);
    monday.setHours(0,0,0,0);
    const recent=stamp=>new Date(stamp)>=monday && new Date(stamp)<=now;
    const added=items.filter(d=>recent(d.createdAt));
    const updated=items.filter(d=>!recent(d.createdAt)&&recent(d.updatedAt));
    const lines=['种子基金线索周报',monday.toLocaleDateString('sv-SE')+' 至 '+today()];
    for(const [label,rows] of [['本周新增',added],['存量更新',updated]]){
      lines.push('',label+' · '+rows.length+' 项');
      for(const d of rows){
        const detail=[d.title,d.origin,d.stage];
        if(d.decision!=='待决策')detail.push(d.decision);
        lines.push(detail.join(' · '));
        if(d.stage!==archivedStage)lines.push('下一步　'+(d.nextStep||'待安排')+(d.dueDate?'（'+d.dueDate+'）':''));
      }
    }
    return lines.join('\n');
  }
  function screeningReport(items){
    const rows=items.filter(d=>d.stage==='初筛中');
    const byDirection=new Map();
    for(const d of rows){
      const key=lookup(d.directionId)?.title||'待分类';
      if(!byDirection.has(key))byDirection.set(key,[]);
      byDirection.get(key).push(d);
    }
    const lines=['种子基金初筛汇总 · '+today(),'初筛中 '+rows.length+' 项，供讨论约谈名单。'];
    for(const [heading,group] of byDirection){
      lines.push('',heading+' · '+group.length+' 项');
      for(const d of group){
        lines.push(d.title+'（'+d.origin+'）');
        lines.push(store.screening.map(field=>field.label+' '+d[field.key]).join(' / '));
        lines.push('融资轮次 '+d.seedRound+' / 外部试用 '+d.trialLevel+' / 学生身份 '+d.studentStatus+' / 技术 '+d.validationStatus);
        const score=window.AtlasScoring?.summary(d.reviewCard);
        lines.push('项目评分 '+(score||'待评')+' / BP '+d.bpStatus);
      }
    }
    return lines.join('\n');
  }
  function report(items,screening) {
    const box=dialog(screening?'初筛汇总':'线索周报','report');
    box.firstElementChild.append(namedIcon('close','关闭汇总',()=>box.close()));
    const text=el('textarea');
    text.setAttribute('aria-label','待复制内容');
    text.value=screening?screeningReport(items):weeklyReport(items);
    const help=screening?'按研究方向汇总全部初筛项目。':'按本机时间，从本周一统计至今，新增和存量更新分别去重。';
    const status=el('p','hint',help+' 仅供内部讨论，复制前可直接编辑。');
    status.setAttribute('role','status');
    const footer=el('footer','actions');
    footer.append(button('复制内容','main',async()=>{
      try{
        await navigator.clipboard.writeText(text.value);
        status.textContent='已复制，可粘贴到内部工作群。';
      }catch{
        text.focus();
        text.select();
        status.textContent='已选中文字，请手动复制。';
      }
    }));
    box.append(status,text,footer);
    box.showModal();
  }

  const stageGuide={
    '新线索':'可从图谱登记、手动添加或接收学生自荐。',
    '初筛中':'点开项目，在「跟进」下补充初筛资料，汇总后讨论约谈名单。',
    '已约谈':'在「投研与决策」记录访谈要点，核对 BP、团队意愿与待补材料，再进入深度评估。',
    '深度评估':'补充技术验证、知识产权与市场依据，完成项目评分和评估意见后提交投资决策。',
    '投资决策':'在「投研与决策」登记结论、日期和依据。拟投与已投资分开记录，完成后归档。',
    '已归档':'保留已结束的项目、决策和推进记录。需要重启时，打开项目调整当前阶段。'
  };
  function listPage(items) {
    const top=el('div','toolbar');
    const nav=el('div','views');
    const tools=el('div','controls');
    const body=el('section','results');
    const leads=filter.stage==='新线索';
    const current=items.filter(d=>!filter.stage||filter.stage===d.stage);
    const section=el('div');
    const title=el('div','subhead');
    const count=el('span','count');
    count.setAttribute('aria-live','polite');
    title.append(el('h3','',filter.stage||'全部阶段'),count);
    section.append(title,el('p','hint',stageGuide[filter.stage]||'按登记阶段查看项目，点击记录可更新负责人、进度和依据。'));
    const reset=()=>{filter=defaults(filter.stage);listPage(items);};
    const clear=button('清除筛选','link',reset);
    const compare=(a,b)=>{
      // Upcoming work is sorted by date; archived records stay at the bottom.
      if((a.stage===archivedStage)!==(b.stage===archivedStage))return a.stage===archivedStage?1:-1;
      return (a.dueDate||'9999-12-31').localeCompare(b.dueDate||'9999-12-31')
        || store.priorities.indexOf(b.priority)-store.priorities.indexOf(a.priority)
        || b.updatedAt.localeCompare(a.updatedAt);
    };
    const tasks={
      '待分配负责人':d=>!d.owner,
      '待定下一步':d=>!d.nextStep,
      '待核学生身份':d=>d.studentStatus==='待核验',
      '待索取 BP':d=>d.bpStatus==='待索取',
      '待核知识产权':d=>d.ipStatus==='待核验',
      '已确认入储或孵化':d=>d.reserveStatus!=='未确认'
    };
    function update(){
      const date=today();
      const text=filter.search.trim().toLowerCase();
      const rows=current.filter(d=>{
        if(filter.origin&&d.origin!==filter.origin)return false;
        if(filter.action&&(d.stage===archivedStage||!tasks[filter.action](d)))return false;
        if(filter.owner&&d.owner!==filter.owner)return false;
        if(filter.priority&&d.priority!==filter.priority)return false;
        if(filter.due&&due(d,date)!==filter.due)return false;
        const values=[d.title,d.source,d.team,d.contact,d.owner,d.nextStep,d.patentNo,d.summary,
          lookup(d.personId)?.title,lookup(d.directionId)?.title,lookup(d.projectId)?.title,sceneText(d.projectId)];
        return values.join(' ').toLowerCase().includes(text);
      }).sort(compare);
      const limited=filter.search||filter.action||filter.owner||filter.priority||filter.due;
      const filtered=filter.origin||limited;
      const showSuggestions=leads&&!limited&&filter.origin!=='外部征集';
      clear.hidden=!filtered;
      count.textContent=filtered?'显示 '+rows.length+' / '+current.length+' 项':'已登记 '+rows.length+' 项';
      body.replaceChildren();
      if(display==='board')body.append(boardView(rows,date));
      else if(rows.length)body.append(listView(rows,date));
      else if(filtered&&!showSuggestions){
        const message=el('div','empty',leads&&filter.origin==='外部征集'&&!current.some(d=>d.origin===filter.origin)
          ?'暂无外部线索，可用上方「收集项目」接收自荐，或「添加项目」手工登记。'
          :'暂无符合条件的登记记录。');
        body.append(message);
      }else if(!leads){
        const message=el('div','empty',filter.stage?'此阶段暂无登记项目。':'暂无登记项目。');
        const previous=store.stages[store.stages.indexOf(filter.stage)-1];
        message.append(button(previous?'查看'+previous:'查看新线索','link',()=>showStage(previous||'新线索')));
        body.append(message);
      }
      if(showSuggestions){
        const suggestions=candidates(items);
        if(suggestions)body.append(suggestions);
        else body.append(button('检索全部成果','link',()=>prospectPicker(items),'search'));
      }
    }
    function selector(key,prompt,options) {
      const input=choices(options,prompt);
      input.setAttribute('aria-label',prompt);
      input.value=filter[key];
      input.onchange=()=>{filter[key]=input.value;update();};
      return input;
    }
    for(const key of ['list','board']){
      const t=button(key==='list'?'清单':'看板','view',()=>{
        if(key===display)return;
        display=key;
        filter=defaults('');
        listPage(items);
      },key);
      t.setAttribute('aria-pressed',String(key===display));
      nav.append(t);
    }
    const actions=el('div','actions');
    if(leads)actions.append(button('线索周报','link',()=>report(items,false),'file'));
    if(filter.stage==='初筛中')actions.append(button('初筛汇总','link',()=>report(items,true),'file'));
    if(filter.stage)actions.append(button('全部阶段','link',()=>showStage('')));
    actions.append(nav);
    top.append(section,actions);
    const owners=[...new Set(current.map(d=>d.owner).filter(Boolean))];
    if(leads){
      const channels=el('div','views');
      for(const origin of ['','资料库发掘','外部征集']){
        const option=button(origin||'全部来源','view',()=>{
          filter=defaults(filter.stage);
          filter.origin=origin;
          listPage(items);
        });
        option.setAttribute('aria-pressed',String(origin===filter.origin));
        channels.append(option);
      }
      tools.append(channels);
    }
    if(current.length){
      tools.append(searchInput('搜索项目、团队、教授或来源',filter.search,value=>{filter.search=value;update();}));
      if(!leads)tools.append(selector('origin','全部来源',store.origins));
      if(filter.stage!==archivedStage){
        tools.append(selector('action','在跟事项',Object.keys(tasks)),
          selector('due','跟进日期',['已逾期','今天','待跟进','未排期']));
      }
      if(owners.length)tools.append(selector('owner','负责人',owners));
      tools.append(selector('priority','优先级',store.priorities),clear);
    }
    update();
    content.replaceChildren(flow(items),top,tools,body);
  }

  function showRanking(min=0){
    ensureActive();
    if(store.error)return;
    ranking=rankDefaults(Number.isFinite(min)?Math.min(115,Math.max(0,min)):0);
    notify('');
    render();
    root.scrollTop=0;
  }

  const scoreLabels=['科研技术','产业','团队转化','加分'];
  function scoreBreakdown(score){
    const box=el('div','breakdown');
    const bar=el('div','score-bar');
    bar.setAttribute('aria-hidden','true');
    const labels=el('div','score-parts');
    [...score.parts,score.bonus].forEach((points,i)=>{
      const piece=el('i');
      piece.style.width=points/115*100+'%';
      const label=el('span','',scoreLabels[i]+' ');
      label.append(el('b','',points.toFixed(1)));
      labels.append(label);
      bar.append(piece);
    });
    box.append(bar,labels);
    return box;
  }
  function rankedRow({deal,score}){
    const row=button('','rank-item',()=>edit(deal,'项目评分'));
    const project=el('div','name');
    project.append(el('strong','',deal.title));
    const scene=sceneText(deal.projectId)||lookup(deal.directionId)?.title;
    if(scene)project.append(el('small','',scene));
    const total=el('div','total');
    const scored=Number.isFinite(score.total);
    if(scored)total.append(el('b','',score.total.toFixed(1)),el('small','',score.band));
    else total.append(el('small','',deal.reviewCard?score.progress:'待评分'));
    const review=scored?scoreBreakdown(score):el('span','link',deal.reviewCard?'继续评分':'开始评分');
    const action=el('div','name');
    action.append(el('span','task',deal.nextStep||'待安排'),el('small','',[deal.owner||'待分配',deal.dueDate].filter(Boolean).join(' · ')));
    row.append(project,total,review,stageName(deal.stage),action,icon('right'));
    return row;
  }
  function rankPage(items){
    const controls=el('div','controls');
    const filters=el('div','views');
    const stage=choices(store.stages,'全部阶段');
    stage.setAttribute('aria-label','按阶段筛选');
    stage.value=ranking.stage;
    stage.onchange=()=>{ranking.stage=stage.value;update();};
    const order=choices(['总分从高到低','总分从低到高',...scoreLabels.map(label=>label+'优先')]);
    order.setAttribute('aria-label','评分排序');
    order.value=ranking.order;
    order.onchange=()=>{ranking.order=order.value;update();};
    const minimum=el('input');
    minimum.type='number';
    minimum.min=0;
    minimum.max=115;
    minimum.step='any';
    minimum.inputMode='decimal';
    minimum.value=ranking.min||'';
    minimum.placeholder='最低分';
    minimum.setAttribute('aria-label','最低总分');
    minimum.oninput=()=>{
      ranking.min=minimum.valueAsNumber||0;
      update();
    };
    const search=searchInput('搜索项目、场景或负责人',ranking.search,value=>{
      ranking.search=value;
      update();
    });
    const info=el('p','hint');
    info.setAttribute('aria-live','polite');
    const table=el('div','table');
    const all=items.map(deal=>{
      const card=window.AtlasScoring.read(deal.reviewCard);
      return {deal,score:card.result,weights:card.template.criteria.map(k=>k.weight).join(',')};
    });
    const completed=all.filter(row=>Number.isFinite(row.score.total));
    const pending=all.filter(row=>!Number.isFinite(row.score.total));
    const presets=[
      ['已评分 '+completed.length,0],
      ['≥ 75 分',75],
      ['≥ 90 分',90],
      ['待评分 '+pending.length,null]
    ];
    for(const [label,min] of presets){
      const preset=button(label,'view',()=>{
        ranking.pending=min===null;
        ranking.min=min??0;
        minimum.value=ranking.min||'';
        update();
      });
      filters.append(preset);
    }

    function compare(a,b){
      const recent=b.deal.updatedAt.localeCompare(a.deal.updatedAt);
      if(ranking.pending)return recent;
      const byTotal=b.score.total-a.score.total;
      const i=order.selectedIndex-2;
      if(i===-1)return -byTotal||recent;
      if(i===3)return b.score.bonus-a.score.bonus||byTotal||recent;
      if(i>=0)return b.score.parts[i]-a.score.parts[i]||byTotal||recent;
      return byTotal||recent;
    }
    function update(){
      const query=ranking.search.trim().toLowerCase();
      const pool=ranking.pending?pending:completed;
      const rows=pool.filter(({deal,score})=>{
        if(!ranking.pending&&score.total<ranking.min)return false;
        if(ranking.stage&&deal.stage!==ranking.stage)return false;
        return [deal.title,deal.owner,deal.team,sceneText(deal.projectId),lookup(deal.directionId)?.title]
          .join(' ').toLowerCase().includes(query);
      }).sort(compare);
      minimum.hidden=order.hidden=ranking.pending;
      presets.forEach(([,min],i)=>{
        const selected=ranking.pending?min===null:min===ranking.min;
        filters.children[i].setAttribute('aria-pressed',String(selected));
      });
      const mixed=new Set(rows.map(row=>row.weights)).size>1;
      info.textContent='显示 '+rows.length+' / '+pool.length+' 项　'+(ranking.pending?
        '点击项目补充评分，完成后进入排行。':mixed?
        '项目使用了不同权重，点开可查看各自的评分依据。':'总分为三项加权分与加分之和。点击项目查看评分依据。');
      table.replaceChildren();
      if(!minimum.validity.valid&&!ranking.pending){
        table.append(el('div','empty','最低总分应在 0 至 115 之间。'));
        return;
      }
      if(rows.length){
        const header=el('div','rank-head');
        for(const text of ['项目',ranking.pending?'进度':'总分',ranking.pending?'操作':'得分构成','阶段','下一步与负责人']){
          header.append(el('span','',text));
        }
        table.append(header);
        for(const row of rows)table.append(rankedRow(row));
        return;
      }
      const message=el('div','empty');
      if(!items.length){
        message.append('还没有登记项目。',button('从课题与成果中选择','link',()=>prospectPicker(items),'arrow'));
      }else if(!ranking.pending&&!completed.length){
        message.append('还没有完成评分的项目。',button('查看待评分项目','link',()=>filters.lastElementChild.click(),'arrow'));
      }else if(ranking.pending&&!pending.length){
        message.append('已登记项目均已评分。',button('查看评分排行','link',()=>showRanking(),'arrow'));
      }else{
        message.append('暂无符合条件的项目。',button('清除筛选','link',()=>{
          ranking={...rankDefaults(),pending:ranking.pending};
          render();
        }));
      }
      table.append(message);
    }
    controls.classList.add('deal-ranking');
    controls.append(filters,minimum,stage,order,search);
    content.replaceChildren(controls,info,table);
    update();
  }

  const switcher=el('nav','switcher');
  switcher.setAttribute('aria-label','项目管理视图');
  const workButton=button('项目跟进','tab',()=>{
    if(!ranking)return;
    ranking=null;
    notify('');
    render();
  },'list');
  const rankButton=button('评分排行','tab',()=>showRanking(),'rank');
  switcher.append(workButton,rankButton);
  function render(){
    const fragment=ranking?'#ranking':'#deals';
    if(!root.hidden && location.hash!==fragment){
      try{history.replaceState(null,'',fragment);}catch{ /* Some offline browsers block history changes. */ }
    }
    workButton.setAttribute('aria-pressed',String(!ranking));
    rankButton.setAttribute('aria-pressed',String(!!ranking));
    const items=store.list();
    if(ranking)rankPage(items);
    else listPage(items);
  }
  function build(){
    const header=el('div','toolbar');
    const title=el('div','title');
    const local=el('small','','仅保存在本机浏览器');
    local.prepend(icon('lock'));
    title.append(el('h2','','项目管理'),local);
    const actions=el('div','actions');
    const backup=button('备份与恢复','link',backups,'backup');
    const intake=button('收集项目','minor',collect,'collect');
    const add=button('添加项目','main',()=>edit(),'add');
    for(const b of [backup,intake,add,rankButton,workButton])b.disabled=!!store.error;
    actions.append(backup,intake,add);
    header.append(title,actions);
    page.append(header,switcher,notice,content);
    root.append(page);
  }
  function open(){
    ranking=null;
    root.hidden=false;
    if(!page.isConnected)build();
    notify(store.error,!!store.error);
    if(!store.error)render();
  }
  function close(){
    for(const box of root.querySelectorAll('dialog[open]'))box.close();
    root.hidden=true;
  }
  window.AtlasDeals={open,close,showStage,showRanking,linkedDeal,openRecord,addFromProject,addFromPerson,addFromPI,addFromPatent,collect};
})();
