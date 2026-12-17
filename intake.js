/* A team's self-description may be copied or downloaded. It is never sent by
   this page, and importing it cannot set a review outcome or an internal ID. */
(() => {
  'use strict';
  const root = document.getElementById('intake');
  const index = window.AtlasIndex;
  const store = window.DealStore;
  if (!root || !index || !store) return;

  const publicLink = 'https://clzzzz5777.github.io/hkust-cse-research-topology/?v=overview1217h#submit';
  const format = 'hkust-cse.project-intake';
  const heading = '项目自荐 · HKUST CSE';
  const maxSize = 128 * 1024;
  const sections = [
    {
      title:'项目概况', icon:'briefcase',
      fields:[
        {key:'title', label:'项目名称', required:true, hint:'可填写暂用名'},
        {key:'directionId', label:'研究方向'},
        {key:'summary', label:'问题与方案', required:true, rows:3, hint:'目标用户遇到了什么问题？你们的技术或产品如何解决？'},
        {key:'teamStage', label:'当前阶段', hint:'如实验室验证、原型测试、客户试用'},
        {key:'needs', label:'希望获得的支持', hint:'如试点场景、产品打样、产业导师'}
      ]
    },
    {
      title:'团队与联系', icon:'people',
      fields:[
        {key:'team', label:'团队或机构名称', required:true, hint:'课题组、创业团队或企业名称'},
        {key:'studentInfo', label:'核心成员与分工', hint:'选填，如项目负责人、技术负责人及各自职责'},
        {key:'contact', label:'联系人与联系方式', wide:true, required:true, hint:'姓名及微信号、邮箱或电话'}
      ]
    },
    {
      title:'验证、专利与计划书', icon:'document', optional:true,
      fields:[
        {key:'evidence', label:'验证进展', rows:3, hint:'请概述实验结果、用户反馈或试点进展，注明已有依据与待验证的假设。'},
        {key:'evidenceUrl', label:'验证材料链接', url:true, hint:'论文、样机演示或试点材料'},
        {key:'patentNo', label:'专利号或申请号', hint:'多个编号请用顿号隔开'},
        {key:'rightsHolder', label:'申请人或权利人', hint:'学校、企业或个人全称'},
        {key:'patentUrl', label:'专利凭证链接', url:true, hint:'https://…'},
        {key:'funding', label:'融资需求', hint:'金额、币种与资金用途'},
        {key:'bpUrl', label:'商业计划书链接', url:true, hint:'https://…'}
      ]
    }
  ];
  const fields = sections.flatMap(section => section.fields);
  const byLabel = new Map(fields.map(field => [field.label, field]));
  // Keep text submitted through the previous form readable.
  byLabel.set('团队与院校',byLabel.get('团队或机构名称'));
  byLabel.set('学生身份',byLabel.get('核心成员与分工'));
  const directions = new Map([...index.byDirection.keys()].map(id => [index.records.get(id).title, id]));
  const paths = {
    briefcase:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12q9 4 18 0M12 13v3"/>',
    people:'<circle cx="8" cy="8" r="3.3"/><path d="M2 20a6 6 0 0 1 12 0M15 5a3.3 3.3 0 0 1 0 6.5M17 14a6 6 0 0 1 5 6"/>',
    document:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8m-8 4h5"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    copy:'<rect x="8" y="8" width="12" height="13" rx="2.5"/><path d="M5 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    back:'<path d="M15 5l-7 7 7 7"/>',
    open:'<path d="M14 4h6v6m0-6-9 9M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>'
  };

  function el(tag, className, text) {
    const result = document.createElement(tag);
    if (className) result.className = 'in-' + className;
    if (text != null) result.textContent = text;
    return result;
  }
  function icon(key) {
    const span = el('span','icon');
    span.setAttribute('aria-hidden','true');
    span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + paths[key] + '</svg>';
    return span;
  }
  function button(text, className, action, glyph) {
    const b = el('button',className,text);
    b.type = 'button';
    if (glyph) b.prepend(icon(glyph));
    if (action) b.onclick = action;
    return b;
  }
  function feedback() {
    const message = el('p','feedback');
    message.setAttribute('role','status');
    return (text, error = false) => {
      message.textContent = text;
      message.classList.toggle('in-error',error);
      return message;
    };
  }

  // Explicitly select the self-reported fields. Stages, dates and roles in the
  // private workspace have their own semantics and are assigned by reviewers.
  function validate(project) {
    if (!project || typeof project !== 'object' || Array.isArray(project) ||
        Object.keys(project).some(key => !fields.some(field => field.key === key))) {
      throw new Error('表单包含未识别的字段，请使用本页生成的项目文件。');
    }
    const clean = {};
    for (const field of fields) {
      const raw = project[field.key];
      if (field.key === 'directionId') {
        if (raw === undefined || raw === '') continue;
        if (!index.byDirection.has(raw)) throw new Error('研究方向未匹配，请核对原始资料。');
        clean.directionId = raw;
        continue;
      }
      const value = store.validateText(field.key,raw);
      if (!value && field.required) throw new Error('请填写' + field.label + '。');
      if (value) clean[field.key] = value;
    }
    return clean;
  }
  function displayValue(field, project) {
    const value = project[field.key];
    return field.key === 'directionId' ? index.records.get(value).title : value;
  }
  function toMessage(project) {
    const lines = [heading];
    for (const field of fields) {
      if (!project[field.key]) continue;
      const value = displayValue(field,project).replace(/\r?\n/g,'\n  ');
      lines.push(field.label + '：' + value);
    }
    return lines.join('\n');
  }
  function parse(raw) {
    if (!raw.trim()) throw new Error('请粘贴完整的项目简介或选择项目文件。');
    if (raw.length > maxSize) throw new Error('单份项目资料大小请控制在 128 KB 以内。');
    const text = raw.trim();
    if (text.startsWith('{')) {
      let doc;
      try { doc = JSON.parse(text); }
      catch { throw new Error('文件内容不完整，请重新选择团队生成的 JSON 文件。'); }
      if (doc.format !== format || doc.version !== 1 ||
          Object.keys(doc).some(key => !['format','version','project'].includes(key))) {
        throw new Error('请选择项目自荐页生成的 JSON 文件。');
      }
      return validate(doc.project);
    }
    const [first,...lines] = text.split(/\r?\n/);
    if (first !== heading && first !== '学生项目自荐 · HKUST CSE') throw new Error('请从「' + heading + '」一行开始粘贴完整简介。');
    const project = {};
    let last;
    for (const line of lines) {
      if (last && line.startsWith('  ')) {
        project[last] += '\n' + line.slice(2);
        continue;
      }
      if (!line.trim()) continue;
      const separator = line.search(/[:：]/);
      const field = byLabel.get(line.slice(0,separator).trim());
      if (!field || separator < 0) throw new Error('项目简介的格式有变动，请重新复制或选择 JSON 文件。');
      if (Object.hasOwn(project,field.key)) throw new Error('重复的' + field.label + '，请一次导入一个项目。');
      last = field.key;
      project[last] = line.slice(separator+1).trimStart();
    }
    if (project.directionId) {
      const id = directions.get(project.directionId.trim());
      if (!id) throw new Error('研究方向未匹配，请核对团队发来的资料。');
      project.directionId = id;
    }
    return validate(project);
  }

  async function copy(control, notify, success) {
    try {
      await navigator.clipboard.writeText(control.value);
      notify(success);
    } catch {
      control.focus();
      control.select();
      notify('请手动复制已选中的内容。');
    }
  }
  function download(project) {
    const data = JSON.stringify({format,version:1,project},null,2);
    const a = el('a');
    a.href = URL.createObjectURL(new Blob([data],{type:'application/json'}));
    a.download = '项目自荐-' + project.title.replace(/[\\/:*?"<>|]/g,'-').slice(0,50) + '.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }

  function directionPicker() {
    const select = el('select');
    select.add(new Option('暂未归类',''));
    for (const group of index.groups) {
      const list = el('optgroup');
      list.label = group.title;
      for (const id of group.directionIds) list.append(new Option(index.records.get(id).title,id));
      select.append(list);
    }
    return select;
  }
  function inputFor(field) {
    const label = el('label',field.rows || field.wide ? 'wide' : '');
    const caption = el('span','caption',field.label);
    if (field.required) {
      const mark = el('span','mark',' *');
      mark.setAttribute('aria-hidden','true');
      caption.append(mark);
    }
    const input = field.key === 'directionId' ? directionPicker() : el(field.rows?'textarea':'input');
    input.name = field.key;
    input.required = Boolean(field.required);
    if (field.hint) input.placeholder = field.hint;
    if (field.rows) input.rows = field.rows;
    if (field.url) input.type = 'url';
    if (input.tagName !== 'SELECT') input.maxLength = store.limits[field.key];
    label.append(caption,input);
    return label;
  }

  function open() {
    root.hidden = false;
    if (root.childElementCount) return;
    const page = el('div','page');
    const top = el('div','top');
    const backToDeals = document.body.dataset.intakePreview === 'true';
    const destination = backToDeals ? 'deals' : 'topology';
    const back = button(backToDeals?'返回项目管理':'研究图谱','link',()=>window.AtlasUI.switchView(destination),'back');
    top.append(back,el('span','brand','HKUST CSE'));
    const form = el('form','form');
    form.autocomplete = 'off';
    const preview = el('section','preview');
    preview.hidden = true;
    page.append(top,form,preview);
    root.replaceChildren(page);
    root.scrollTop = 0;
    form.append(el('h1','title','项目自荐'),el('p','intro','填写后生成项目简介，复制文字或下载文件，再通过微信或邮件发给对接人。'));
    for (const section of sections) {
      const card = el(section.optional?'details':'section','card');
      const title = el(section.optional?'summary':'h2','section-title',section.title);
      title.prepend(icon(section.icon));
      if (section.optional) title.append(el('small','','选填'));
      const group = el('div','grid');
      for (const field of section.fields) group.append(inputFor(field));
      card.append(title,group);
      form.append(card);
    }
    form.addEventListener('invalid',event=>{
      const panel = event.target.closest('details');
      if (panel) panel.open = true;
    },true);
    const notice = feedback();
    const footer = el('div','footer');
    const submit = button('生成项目简介','primary');
    submit.type = 'submit';
    footer.append(el('span','','* 为必填项。资料仅在本页生成。'),submit);
    form.append(notice(''),footer);
    form.onsubmit = event=>{
      event.preventDefault();
      let project;
      try { project = validate(Object.fromEntries(new FormData(form))); }
      catch (error) { notice(error.message,true); return; }
      notice('');
      const text = el('textarea','message');
      text.setAttribute('aria-label','项目简介');
      text.readOnly = true;
      text.value = toMessage(project);
      text.rows = Math.max(8,Math.min(17,text.value.split('\n').length+2));
      const actions = el('div','actions');
      const feedbackText = feedback();
      const edit = button('返回修改','link',()=>{
        preview.hidden = true;
        form.hidden = false;
        root.scrollTop = 0;
        form.elements.namedItem('title').focus();
      },'back');
      const save = button('下载 JSON','secondary',()=>{
        download(project);
        feedbackText('请将下载的 JSON 文件发给项目对接人。');
      },'download');
      const share = button('复制微信简介','primary',()=>copy(text,feedbackText,'已复制。请将简介粘贴到与对接人的聊天中。'),'copy');
      actions.append(edit,save,share);
      preview.replaceChildren(el('h1','title','核对项目简介'),
        el('p','intro','请将下方文字或下载的 JSON 文件发给对接人。对方收到后才能查看。'),
        text,feedbackText(''),actions);
      form.hidden = true;
      preview.hidden = false;
      root.scrollTop = 0;
      share.focus({preventScroll:true});
    };
  }
  function close() {
    document.querySelector('dialog.in-collect[open]')?.close();
    root.hidden = true;
    root.replaceChildren();
    delete document.body.dataset.intakePreview;
  }

  function collect(onSuccess) {
    const dialog = el('dialog','collect');
    dialog.setAttribute('aria-labelledby','intake-collect-heading');
    const bar = el('header','bar');
    const title = el('h2','','收集项目');
    title.id = 'intake-collect-heading';
    const cancel = button('','close',()=>dialog.close(),'close');
    cancel.setAttribute('aria-label','关闭收集项目');
    bar.append(title,cancel);
    const body = el('div','sheet');
    const share = el('section','share');
    const link = el('input','url');
    link.value = publicLink;
    link.readOnly = true;
    link.setAttribute('aria-label','项目自荐链接');
    const direct = el('div','line');
    const copied = feedback();
    direct.append(link,button('复制链接','secondary',()=>copy(link,copied,'已复制自荐链接，可直接发给团队。'),'copy'));
    const view = button('打开自荐表','link',()=>{
      dialog.close();
      document.body.dataset.intakePreview = 'true';
      window.AtlasUI.switchView('submit');
    },'open');
    const shareHead = el('div','line');
    shareHead.append(el('h3','','邀请项目团队'),view);
    share.append(shareHead,el('p','hint','将链接发给团队，请他们把生成的微信简介或 JSON 文件回传给你。'),direct,copied(''));
    const inbox = el('section','inbox');
    const paste = el('textarea');
    paste.rows = 5;
    paste.placeholder = '粘贴团队回传的完整项目简介…';
    paste.setAttribute('aria-label','项目简介或 JSON');
    const file = el('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.hidden = true;
    const read = button('选择 JSON 文件','secondary',()=>file.click(),'document');
    const error = feedback();
    const actions = el('div','actions');
    const review = el('section','review');
    review.hidden = true;
    const confirm = button('确认加入跟进','primary',()=>{
      let saved;
      try {
        saved = store.save({...current,source:'项目自荐'},'收到团队自荐，待核验');
      } catch (problem) { error(problem.message,true); return; }
      dialog.close();
      onSuccess?.(saved);
    });
    let current = null;
    function display() {
      error('');
      try { current = parse(paste.value); }
      catch (problem) { error(problem.message,true); return; }
      paste.value = toMessage(current);
      const list = el('dl');
      for(const field of fields) {
        if (current[field.key]) list.append(el('dt','',field.label),el('dd','',displayValue(field,current)));
      }
      share.hidden = inbox.hidden = true;
      review.hidden = false;
      review.replaceChildren(el('h3','','核对团队自述'),el('p','hint','确认后，项目仅加入本机跟进清单。团队信息、专利和验证资料需另行核验。'),list);
      actions.replaceChildren(button('返回修改','secondary',reset,'back'),confirm);
      body.scrollTop = 0;
      confirm.focus({preventScroll:true});
    }
    const show = button('预览项目','primary',display);
    function reset() {
      share.hidden = inbox.hidden = false;
      review.hidden = true;
      current = null;
      error('');
      actions.replaceChildren(read,show);
    }
    file.onchange = async ()=>{
      const selected = file.files[0];
      if (!selected) return;
      file.value = '';
      read.disabled = show.disabled = paste.disabled = true;
      try {
        if (selected.size > maxSize) throw new Error('项目文件请控制在 128 KB 以内。');
        paste.value = await selected.text();
        display();
      } catch (problem) { error(problem.message,true); }
      finally { read.disabled = show.disabled = paste.disabled = false; }
    };
    reset();
    inbox.append(el('h3','','接收团队资料'),paste,file);
    body.append(share,inbox,review);
    dialog.append(bar,body,error(''),actions);
    dialog.addEventListener('close',()=>dialog.remove());
    dialog.addEventListener('keydown',event=>event.stopPropagation());
    document.getElementById('atlas-shell').append(dialog);
    dialog.showModal();
  }

  window.AtlasIntake = {open,close,collect};
})();
