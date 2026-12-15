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
      if (typeof entry === 'string') input.add(new Option(entry,entry));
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
  const defaults = () => ({stage:'', priority:'', owner:'', due:'', search:'', action:''});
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
  function committed(text) {
    filter=defaults();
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
      source:(project.local?'本机补录':'研究图谱')+' · '+project.category,
      projectId:project.id, directionId:project.primaryDirectionId||project.directionIds[0],
      personId:project.personIds.length===1?project.personIds[0]:'',
      teamStage:project.stage, evidenceUrl:example?.sources[0][1]||citation?.url||'',
      evidence:example?.proof||'', nextStep:example?.next||''
    };
  }
  function ensureActive(){
    if(root.hidden)window.AtlasUI.switchView('deals');
  }
  function openRecord(id) {
    ensureActive();
    const record=store.get(id);
    if(!record)return notify('找不到该跟进记录，请刷新后重试。',true);
    edit(record);
  }
  function addFromProject(id) {
    ensureActive();
    const project=lookup(id);
    if(project?.kind!=='project')return notify('找不到该成果，请刷新后重试。',true);
    edit(store.list().find(d=>d.projectId===id) || sourceDraft(project));
  }
  function addFromPerson(id) {
    ensureActive();
    const person=lookup(id);
    if(person?.kind!=='person')return notify('找不到该教师，请刷新后重试。',true);
    edit({personId:person.id,directionId:person.directionIds[0],source:'教授名录 · '+person.title});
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
      title:'技术线索 · '+patent.title, source:'专利线索 · '+patent.id,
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
  function edit(record={}) {
    const editing=!!record.id;
    const box=dialog(editing?record.title:'添加项目','form');
    const form=el('form','editor');
    form.autocomplete='off';
    form.noValidate=true;
    const tabs=el('nav','tabs');
    tabs.setAttribute('aria-label','项目信息');
    const controls={};
    const sections=[];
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
      currentPanel.append(wrap);
      controls[name]=input;
      return input;
    }
    function hint(text){currentPanel.append(el('p','hint',text));}
    function section(title){currentPanel.append(el('h4','',title));}
    function discard(){
      if(!dirty)return box.close();
      confirm('放弃未保存的修改？','关闭后，本次输入的内容将丢失。','放弃修改',()=>box.close(),true);
    }
    function deleteDeal(){
      confirm('删除项目？','「'+record.title+'」的跟进信息和推进记录将从本机删除。','删除项目',()=>{
        try{
          store.remove(record.id);
          box.close();
          committed('已删除「'+record.title+'」。');
        }catch(e){error.textContent=e.message;}
      },true);
    }
    box.firstElementChild.append(namedIcon('close','关闭项目窗口',discard));
    box.addEventListener('cancel',e=>{e.preventDefault();discard();});
    form.addEventListener('input',()=>dirty=true);
    form.addEventListener('change',()=>dirty=true);

    tab('跟进');
    const associations=['projectId','personId','directionId'];
    if(associations.some(key=>record[key]&&!lookup(record[key]))){
      const review=button('图谱关联已失效，前往核验','link',()=>selectTab(2),'right');
      const tip=el('p','hint');
      tip.append(review);
      currentPanel.append(tip);
    }
    field('title','项目名称',{wide:true,placeholder:'先记下名称，其他资料可以稍后补充'});
    field('source','项目来源',{placeholder:'如导师推荐、校内路演'});
    field('owner','负责人',{placeholder:'谁来推进'});
    field('stage','当前阶段',{items:store.stages});
    field('priority','优先级',{items:store.priorities});
    field('nextStep','下一步',{placeholder:'如约谈学生团队，确认原型测试结果'});
    field('dueDate','下次跟进',{type:'date'});
    field('note','本次推进记录',{wide:true,rows:2,placeholder:'本次沟通结论、风险和待核实事项'});
    if(editing){
      field('milestone','孵化里程碑',{wide:true,placeholder:'下一次判断是否投入资源的可验证目标'});
    } else {
      hint('保存在当前浏览器。阶段反映内部推进进度，入储与孵化需在「核验」中确认。');
    }
    tab('项目资料');
    field('summary','解决的问题与方案',{wide:true,rows:3});
    field('team','团队与成员角色',{rows:2});
    field('contact','联系人与联系方式',{rows:2});
    field('teamStage','技术成熟度',{placeholder:'如原型测试、试点验证'});
    field('funding','融资需求');
    field('needs','所需孵化资源',{wide:true,rows:2,placeholder:'如临床场景、算力、市场验证伙伴'});
    if(!editing)field('milestone','孵化里程碑',{wide:true});
    field('bpStatus','BP 状态',{items:store.bpStatuses});
    field('bpUrl','BP 链接',{type:'url',placeholder:'https://'});
    field('notes','内部备注',{wide:true,rows:3});
    tab('核验');
    if(editing&&[record.projectId,record.personId].some(id=>lookup(id)?.local)){
      hint('关联名称随图谱更新。已保存的项目资料和核验依据可在这里单独修改。');
    }
    section('项目与学生身份');
    field('projectId','关联图谱成果',{items:projects,prompt:'未关联'});
    field('directionId','研究方向',{items:directions,prompt:'待梳理'});
    field('studentInfo','学生背景',{placeholder:'院系、学籍与项目角色'});
    field('studentStatus','身份核验',{items:store.studentStatuses});
    field('studentEvidence','学生身份依据',{wide:true,placeholder:'确认学生身份时，填写独立核验依据'});
    section('技术验证');
    field('validationStatus','技术验证状态',{wide:true,items:store.validationStatuses});
    field('evidence','技术验证依据',{wide:true,rows:2,placeholder:'如原型测试、试点结果或技术验证报告'});
    field('evidenceUrl','证明链接',{wide:true,type:'url',placeholder:'https://'});
    hint('核对测试结果后手动选择「已验证」，并填写依据或证明链接。');
    section('教授与联系路径');
    const person=field('personId','关联教授',{items:people,prompt:'未关联'});
    field('contactStatus','教授联系状态',{items:store.contactStatuses});
    field('contactEvidence','联系或合作依据',{wide:true,rows:2,placeholder:'已联系或确认合作时，填写沟通日期、方式及依据'});
    person.addEventListener('change',()=>{
      controls.contactStatus.value=store.contactStatuses[0];
      controls.contactEvidence.value='';
    });
    section('专利与权属');
    field('ipStatus','专利状态',{items:store.ipStatuses});
    field('patentNo','申请号、公开或授权号');
    field('rightsHolder','申请人或权利人');
    field('patentUrl','专利凭证链接',{type:'url',placeholder:'https://'});
    field('patentEvidence','专利及权属依据',{wide:true,rows:2,placeholder:'如申请回执、专利证书或许可范围'});
    hint('申请中或已授权需填写编号，并提供专利链接或专利及权属依据。');
    section('基金储备');
    field('reserveStatus','确认状态',{items:store.reserveStatuses,wide:true});
    field('reserveEvidence','入储或孵化依据',{wide:true,rows:2,placeholder:'如内部确认日期、记录名称或批准人'});
    hint('填写确认依据后，项目将列入本机项目储备。');
    if(editing)tab('推进记录',historyPanel(record));
    selectTab(0);

    const footer=el('footer','actions');
    if(editing)footer.append(button('删除项目','remove',deleteDeal));
    const save=button(editing?'保存修改':'保存项目','main');
    save.type='submit';
    footer.append(button('取消','minor',discard),save);
    form.append(tabs,...sections,error,footer);
    box.append(form);
    function problem(key,message) {
      const input=controls[key];
      selectTab(sections.findIndex(panel=>panel.contains(input)));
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
        committed('已保存「'+saved.title+'」。');
      }catch(e){
        if(/教授|专利|入储|孵化|学生|依据|关联|已有跟进/.test(e.message))selectTab(2);
        else if(/同名|名称|日期/.test(e.message))selectTab(0);
        error.textContent=e.message;
      }
    };
    box.showModal();
    (editing?controls.note:controls.title).focus();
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
  function candidates(items,modal){
    const panel=el('section','candidates');
    const head=el('div','toolbar');
    const title=el('div');
    if(!modal)title.append(el('h3','','从图谱发现线索'));
    title.append(el('p','hint','选择成果并保存后，项目才进入本机跟进清单。'));
    const rows=el('div','options');
    const choicesById=new Map(items.map(d=>[d.projectId,d]));
    const first=['aero','tool','mstar','sql','gem'];
    const order=n=>n.local ? -1 : first.includes(n.id)?first.indexOf(n.id):first.length;
    const prospects=projects.slice().sort((a,b)=>order(a)-order(b));
    function filterOptions(query){
      const matches=query.trim()?index.search(query,{kinds:'project'}).map(hit=>hit.node):prospects;
      rows.replaceChildren();
      if(!matches.length)rows.append(el('p','empty','未找到相关条目'));
      for(const project of matches) {
        const row=el('article','candidate');
        const show=button('','source',()=>{
          if(modal)modal.close();
          window.AtlasUI.locate(project.id);
        });
        show.title='查看图谱资料与来源';
        const title=el('div','source-name');
        const name=el('strong','',project.title);
        name.append(icon('right'));
        title.append(name,el('small','',project.category+(project.local?' · 本机补录':'')));
        const description=el('span','source-info');
        description.append(el('span','',project.summary));
        const stage=project.stage&&project.stage!=='待核验'?project.stage:'阶段待核验';
        description.append(el('small','',[lookup(project.primaryDirectionId)?.title,stage].filter(Boolean).join(' · ')));
        show.append(title,description);
        const tracked=choicesById.has(project.id);
        const open=button(tracked?'查看跟进':'加入跟进','outline',()=>{
          if(modal)modal.close();
          addFromProject(project.id);
        },tracked?'arrow':'add');
        open.setAttribute('aria-label',(tracked?'查看跟进':'加入跟进')+' · '+project.title);
        row.append(show,open);
        rows.append(row);
      }
    }
    head.append(title,searchInput('搜索成果、团队或技术','',filterOptions));
    panel.append(head,rows);
    filterOptions('');
    return panel;
  }
  function prospectPicker(items){
    const box=dialog('从图谱选择','picker');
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
  function flow(items) {
    const bar=el('div','flow');
    bar.setAttribute('aria-label','按阶段筛选');
    for(const stage of store.stages){
      const choose=()=>{
        filter.stage=filter.stage===stage?'':stage;
        listPage(items);
      };
      const child=items.length?button('','step',choose):el('span','step');
      child.append(stageName(stage));
      if(items.length){
        const count=items.filter(d=>d.stage===stage).length;
        child.append(el('b','',count));
        child.setAttribute('aria-pressed',String(filter.stage===stage));
      }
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
    project.append(el('strong','',deal.title),el('small','',deal.source||'来源待补充'));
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
  function listPage(items) {
    const top=el('div','toolbar');
    const nav=el('div','views');
    const tools=el('div','controls');
    const body=el('section','results');
    const title=el('div','subhead');
    const count=el('span','count');
    count.setAttribute('aria-live','polite');
    title.append(el('h3','','跟进清单'),count);
    const sources=button('从图谱选择','link',()=>prospectPicker(items),'file');
    const reset=()=>{filter=defaults();listPage(items);};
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
      const rows=items.filter(d=>{
        if(filter.stage&&d.stage!==filter.stage)return false;
        if(filter.action&&(d.stage===archivedStage||!tasks[filter.action](d)))return false;
        if(filter.owner&&d.owner!==filter.owner)return false;
        if(filter.priority&&d.priority!==filter.priority)return false;
        if(filter.due&&due(d,date)!==filter.due)return false;
        const values=[d.title,d.source,d.team,d.contact,d.owner,d.nextStep,d.patentNo,d.summary,
          lookup(d.personId)?.title,lookup(d.directionId)?.title,lookup(d.projectId)?.title];
        return values.join(' ').toLowerCase().includes(text);
      }).sort(compare);
      clear.hidden=!Object.values(filter).some(Boolean);
      count.textContent=rows.length+' 项';
      body.replaceChildren();
      if(!rows.length){
        const message=el('div','empty','未找到匹配项目');
        message.append(button('查看全部','link',reset));
        body.append(message);
      }else body.append(display==='board'?boardView(rows,date):listView(rows,date));
    }
    function selector(key,prompt,options) {
      const input=choices(options,prompt);
      input.setAttribute('aria-label',prompt);
      input.value=filter[key];
      input.onchange=()=>{filter[key]=input.value;update();};
      return input;
    }
    for(const key of ['list','board']){
      const t=button(key==='list'?'清单':'看板','view',()=>{display=key;listPage(items);},key);
      t.setAttribute('aria-pressed',String(key===display));
      nav.append(t);
    }
    const actions=el('div','actions');
    actions.append(sources,nav);
    top.append(title,actions);
    const owners=[...new Set(items.map(d=>d.owner).filter(Boolean))];
    tools.append(
      searchInput('搜索项目、团队、教授或来源',filter.search,value=>{filter.search=value;update();}),
      selector('action','在跟事项',Object.keys(tasks)),
      selector('due','跟进日期',['已逾期','今天','待跟进','未排期']),
      selector('owner','负责人',owners),
      selector('priority','优先级',store.priorities),clear
    );
    update();
    content.replaceChildren(flow(items),top,tools,body);
  }

  function render(){
    const items=store.list();
    if(items.length){
      listPage(items);
    }else{
      const section=el('section','intro');
      const heading=el('h3','','跟进清单');
      const note=el('p','hint','目前还没有跟进项目。可直接添加，或向团队发送收集表。');
      section.append(heading,note,flow(items));
      content.replaceChildren(section,candidates(items));
    }
  }
  function build(){
    const header=el('div','toolbar');
    const title=el('div','title');
    const local=el('small','','仅保存在本机浏览器');
    local.prepend(icon('lock'));
    title.append(el('h2','','项目管理'),local);
    const actions=el('div','actions');
    const backup=namedIcon('backup','备份与恢复',backups);
    const intake=button('收集项目','minor',collect,'collect');
    const add=button('添加项目','main',()=>edit(),'add');
    for(const b of [backup,intake,add])b.disabled=!!store.error;
    actions.append(backup,intake,add);
    header.append(title,actions);
    page.append(header,notice,content);
    root.append(page);
  }
  function open(){
    root.hidden=false;
    if(!page.isConnected)build();
    notify(store.error,!!store.error);
    if(!store.error)render();
  }
  function close(){
    for(const box of root.querySelectorAll('dialog[open]'))box.close();
    root.hidden=true;
  }
  window.AtlasDeals={open,close,openRecord,addFromProject,addFromPerson,addFromPatent,collect};
})();
