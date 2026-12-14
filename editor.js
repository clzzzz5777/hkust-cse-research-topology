(() => {
  'use strict';

  const root = document.getElementById('editor');
  if (!root) return;
  const store = window.AtlasRecords;
  const index = window.AtlasIndex;
  const feedbackKey = 'hkust.atlas.editor.feedback';
  const statuses = {pending:'待核验', stated_in_source:'材料记载', verified:'已核实'};
  const icons = {
    person:'<circle cx="12" cy="7.7" r="4"/><path d="M4 20v-1.1c0-3 3.2-4.8 8-4.8s8 1.8 8 4.8V20Z"/>',
    project:'<path d="M5.5 7.5V6c0-1.5 1-2.5 2.5-2.5h10.5A2.5 2.5 0 0 1 21 6v9.5"/><rect x="3" y="7.5" width="14.5" height="13" rx="2.5"/><path d="M6.5 12h7.5m-7.5 4H11"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',
    close:'<path d="M6 6l12 12M6 18 18 6"/>',
    search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
    upload:'<path d="M3.5 14v4a2.5 2.5 0 0 0 2.5 2.5h12a2.5 2.5 0 0 0 2.5-2.5v-4M12 14V3.5m-4.5 4.5L12 3.5l4.5 4.5"/>',
    download:'<path d="M3.5 14v4a2.5 2.5 0 0 0 2.5 2.5h12a2.5 2.5 0 0 0 2.5-2.5v-4M12 3.5V14m-4.5-4.5L12 14l4.5-4.5"/>',
    folder:'<path d="M2.5 6.5A2.5 2.5 0 0 1 5 4h4l2.5 2.5H19A2.5 2.5 0 0 1 21.5 9v8.5A2.5 2.5 0 0 1 19 20H5a2.5 2.5 0 0 1-2.5-2.5ZM3 10h18"/>'
  };

  function el(tag, text, className) {
    const element = document.createElement(tag);
    if (text != null) element.textContent = text;
    if (className) element.className = 'ed-' + className;
    return element;
  }
  function icon(name) {
    const span = el('span', null, 'icon');
    span.setAttribute('aria-hidden','true');
    span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
    return span;
  }
  function button(text, style, click, glyph) {
    const b = el('button', text, style);
    b.type = 'button';
    if (glyph) b.prepend(icon(glyph));
    if (click) b.addEventListener('click',click);
    return b;
  }
  function dialog(title, id) {
    const box = el('dialog', null, id);
    const heading = el('h2',title);
    heading.id = 'ed-' + id + '-title';
    box.setAttribute('aria-labelledby',heading.id);
    const header = el('div', null, 'dialog-head');
    header.append(heading);
    box.append(header);
    box.addEventListener('keydown', event => event.stopPropagation());
    box.addEventListener('close', () => box.remove());
    root.append(box);
    return box;
  }
  function confirmAction(title, message, label, accept, destructive = false) {
    const box = dialog(title, 'confirm');
    const actions = el('div', null, 'actions');
    const cancel = button('取消', 'secondary', () => box.close());
    const agree = button(label, destructive ? 'danger' : 'primary', () => {
      box.close();
      accept();
    });
    actions.append(cancel,agree);
    box.append(el('p',message),actions);
    box.showModal();
    cancel.focus();
  }

  const notice = el('p', null, 'notice');
  notice.setAttribute('role','status');
  function notify(message, error = false) {
    notice.hidden = !message;
    notice.textContent = message || '';
    notice.classList.toggle('ed-error',error);
    if (message) root.scrollTop = 0;
  }
  function refresh(message) {
    try { sessionStorage.setItem(feedbackKey, message); } catch { notify(message); }
    location.reload();
  }
  function choices(items, prompt) {
    const select = el('select');
    if (prompt) select.add(new Option(prompt, ''));
    for (const [id, title] of items) select.add(new Option(title, id));
    return select;
  }
  function pickDirection() {
    const select = choices([], '请选择研究方向');
    for (const group of index.groups) {
      const section = el('optgroup');
      section.label = group.title;
      for (const id of group.directionIds) section.append(new Option(index.records.get(id).title,id));
      select.append(section);
    }
    return select;
  }
  function pickRelated(person, linkedBy) {
    const kind = person ? 'project' : 'person';
    const records = index.entries.filter(item => item.kind === kind && !linkedBy.has(item.id))
      .sort((a,b) => a.title.localeCompare(b.title, 'zh-CN'));
    const select = choices([], person ? '选择项目或成果' : '选择教授');
    for (const item of records) {
      const suffix = item.nameEn && item.nameEn !== item.title ? ' · ' + item.nameEn : '';
      select.add(new Option(item.title + suffix,item.id));
    }
    select.setAttribute('aria-label',person ? '关联项目或成果' : '关联教授');
    return select;
  }

  function edit(kind, record) {
    const person = kind === 'person';
    const entity = person ? '教授' : '项目或成果';
    const box = dialog((record ? '编辑' : '添加') + entity,'form');
    const form = el('form');
    const body = el('div',null,'form-body');
    const fields = el('div',null,'fields');
    const footer = el('div',null,'form-footer');
    const error = el('p',null,'error');
    error.setAttribute('role','alert');
    const controls = {};
    let dirty = false;
    const changed = () => { dirty = true; error.textContent = ''; };
    form.addEventListener('input',changed);
    form.addEventListener('change',changed);

    function field(name, label, input, {wide, required, max, placeholder} = {}) {
      const wrapper = el('label',null,wide ? 'wide' : 'field');
      const caption = el('span',label);
      if (required) {
        const star = el('span',' *','required');
        star.setAttribute('aria-hidden','true');
        caption.append(star);
        input.required = true;
      }
      if (max) input.maxLength = max;
      if (placeholder) input.placeholder = placeholder;
      input.name = name;
      if (record?.[name] != null) {
        input.value = name === 'keywords' ? record.keywords.join('、') : record[name];
      }
      controls[name] = input;
      wrapper.append(caption,input);
      fields.append(wrapper);
    }
    function repeatingRow(host, label, inputs) {
      const row = el('div',null,'repeated');
      const remove = button(null,'remove',() => {
        row.remove();
        changed();
        host.querySelector('.ed-add').focus();
      },'close');
      remove.setAttribute('aria-label','移除' + label);
      for (const input of inputs) input.required = true;
      row.append(...inputs,remove);
      host.insertBefore(row,host.querySelector('.ed-add'));
    }
    field('title',person ? '教授姓名' : '项目或成果名称',el('input'),{required:true,max:100});
    if (person) {
      field('nameEn','英文姓名',el('input'),{max:100});
      field('institution','所属机构',el('input'),{max:150,placeholder:'学校、院系或实验室'});
      field('identity','职称',el('input'),{max:64,placeholder:'待核验'});
    } else {
      field('category','条目类型',choices(store.categories.map(c => [c,c]),'请选择类型'),{required:true});
      field('team','团队或创办人',el('input'),{max:400});
      field('stage','当前阶段',el('input'),{max:200,placeholder:'待核验'});
      field('subtitle','技术特点',el('input'),{wide:true,max:160,placeholder:'简述关键方法或技术特色'});
    }
    const directionBox = el('div',null,'directions');
    const primary = pickDirection();
    field('mainDirection','主要研究方向',primary,{wide:true,required:true});
    primary.value = record?.directionIds[0] || '';
    function addDirection(id) {
      const select = pickDirection();
      select.setAttribute('aria-label','其他研究方向');
      select.value = id || '';
      repeatingRow(directionBox,'其他研究方向',[select]);
      if (!id) { changed(); select.focus(); }
    }
    directionBox.append(button('添加其他方向','add',() => addDirection(),'plus'));
    fields.append(directionBox);
    for (const id of record?.directionIds.slice(1) || []) addDirection(id);
    if (person) {
      field('keywords','研究关键词',el('input'),{wide:true,placeholder:'用顿号或逗号分隔，最多 20 个'});
    }
    field('summary',person ? '研究简介' : '项目简介',el('textarea'),{
      wide:true,max:1200,placeholder:person ? '研究的主要问题和方法' : '面向谁、解决什么问题、如何应用'
    });

    fields.append(el('h3','来源与核验'));
    field('sourceTitle','来源名称与页码',el('input'),{max:240,placeholder:'文件、论文标题或会议记录'});
    field('status','资料状态',choices(Object.entries(statuses)));
    const url = el('input');
    url.type = 'url';
    field('sourceUrl','来源链接',url,{wide:true,max:1500,placeholder:'https://'});
    const related = el('div',null,'links');
    const subject = person ? '项目或成果' : '教授';
    related.append(el('p','添加关联或更新核验状态时，需填写来源名称或链接。','hint'));
    const linkedBy = new Set();
    if (record) {
      for (const other of store.list()) {
        const link = other.links.find(item => item.id === record.id);
        if (!link) continue;
        linkedBy.add(other.id);
        related.append(el('p','教授角色为「'+link.role+'」，请在「'+other.title+'」中编辑这条关联。','linked'));
      }
    }
    function addLink(link) {
      const select = pickRelated(person,linkedBy);
      select.value = link?.id || '';
      const role = el('input');
      role.maxLength = 60;
      role.setAttribute('aria-label','教授在该项目中的角色');
      role.placeholder = '教授角色，如论文作者';
      role.value = link?.role || '';
      repeatingRow(related,'关联',[select,role]);
      if (!link) { changed(); select.focus(); }
    }
    related.append(button('关联'+subject,'add',() => addLink(),'plus'));
    fields.append(related);
    for (const link of record?.links || []) addLink(link);

    function discard() {
      if (!dirty) { box.close(); return; }
      confirmAction('放弃修改？','关闭后将丢失这次尚未保存的内容。','放弃修改',() => box.close(),true);
    }
    box.addEventListener('cancel',event => { event.preventDefault(); discard(); });
    const close = button(null,'remove',discard,'close');
    close.setAttribute('aria-label','关闭编辑窗口');
    box.firstElementChild.append(close);
    const submit = button('保存到本机','primary');
    submit.type = 'submit';
    const actions = el('div',null,'actions');
    actions.append(button('取消','secondary',discard),submit);
    footer.append(error,actions);
    body.append(fields);
    form.append(body,footer);
    box.append(form);
    form.addEventListener('submit',event => {
      event.preventDefault();
      const next = {kind};
      if (record) { next.id = record.id; next.updatedAt = record.updatedAt; }
      for (const [key,input] of Object.entries(controls)) {
        if (key !== 'mainDirection') next[key] = input.value.trim();
      }
      if (person) next.keywords = next.keywords.split(/[、，,；;\n]/).map(k=>k.trim()).filter(Boolean);
      next.directionIds = [primary.value,...Array.from(directionBox.querySelectorAll('select'),s=>s.value)];
      next.links = Array.from(related.querySelectorAll('.ed-repeated'),row=>({
        id:row.querySelector('select').value,role:row.querySelector('input').value.trim()
      }));
      try {
        const result = store.save(next);
        dirty = false;
        submit.disabled = true;
        refresh('已保存「' + result.title + '」，可在图谱中查看。');
      } catch (e) {
        error.textContent = e.message;
      }
    });
    box.showModal();
    controls.title.focus();
  }

  async function importFile(file) {
    if (!file) return;
    try {
      if (file.size > 1.5*1024*1024) throw Error('文件过大，请选择不超过 1.5 MB 的 JSON 备份。');
      const json = await file.text();
      if (root.hidden) return;
      const {added,skipped} = store.previewImport(json);
      if (!added) { notify('已检查备份，可新增 0 条，跳过重复记录 '+skipped+' 条。'); return; }
      const prompt = '将新增 '+added+' 条本机记录，跳过 '+skipped+' 条重复记录。';
      confirmAction('导入备份',prompt,'确认导入',() => {
        try {
          const count = store.importJSON(json);
          refresh('已导入 ' + count + ' 条本机记录。');
        } catch (e) { notify(e.message,true); }
      });
    } catch (e) {
      notify(e instanceof SyntaxError ? '无法识别文件，请选择由图谱导出的 JSON 备份。' : e.message,true);
    }
  }
  function exportFile() {
    try {
      const blob = new Blob([store.exportJSON()],{type:'application/json'});
      const link = el('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'HKUST-CSE-本机补录-' + new Date().toISOString().slice(0,10) + '.json';
      root.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href),60000);
      notify('已生成本机补录的 JSON 备份，请在浏览器下载记录中查看。');
    } catch (e) { notify(e.message,true); }
  }
  function deleteRecord(record) {
    const message = '删除「'+record.title+'」将同时移除该记录在本机的关联。';
    confirmAction('删除本机记录？',message,'确认删除',() => {
      try {
        store.remove(record.id);
        refresh('已删除「'+record.title+'」。');
      } catch (e) { notify(e.message,true); }
    },true);
  }

  function addEntry(kind, name, description) {
    const b = button(null,'entry',() => edit(kind),kind);
    b.dataset.kind = kind;
    const caption = el('span',null,'caption');
    caption.append(el('strong',name),el('span',description));
    b.append(caption,icon('plus'));
    b.setAttribute('aria-label',name);
    return b;
  }
  function listRow(record, reason) {
    const row = el('div',null,'row');
    const isPerson = record.kind === 'person';
    const title = button(record.title,'name',() => window.AtlasUI.locate(record.id));
    title.title = '在图谱中查看';
    const description = isPerson ? [record.nameEn,record.identity].filter(Boolean).join(' · ') : record.category;
    const caption = el('div',null,'caption');
    caption.append(title);
    if (description) caption.append(el('span',description));
    if (reason) caption.append(el('span',reason,'reason'));
    const status = el('span',statuses[record.status],'status');
    status.dataset.status = record.status;
    const date = new Date(record.updatedAt);
    const actions = el('div',null,'actions');
    actions.append(button('编辑','change',() => edit(record.kind,record)),button('删除','delete',() => deleteRecord(record)));
    const labels = record.directionIds.map(id=>index.records.get(id)?.title).filter(Boolean);
    row.append(caption,el('span',labels.join('、'),'direction'),status,el('time',date.toLocaleDateString('zh-CN'),'date'),actions);
    return row;
  }

  function build() {
    const page = el('div',null,'page');
    root.append(page);
    const toolbar = el('div',null,'toolbar');
    const intro = el('div',null,'intro');
    intro.append(el('h2','图谱资料'),el('p','补录的教授与成果仅保存在当前浏览器。换设备前请先导出备份。'));
    toolbar.append(intro);
    page.append(toolbar,notice);
    if (!store || !index || store.error) {
      notify(store?.error || '补录数据加载失败，请刷新页面重试。',true);
      return;
    }
    const records = store.list().slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
    const byId = new Map(records.map(record => [record.id,record]));
    const actions = el('div',null,'actions');
    const file = el('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.hidden = true;
    file.addEventListener('change', () => {
      const chosen = file.files[0];
      file.value = '';
      importFile(chosen);
    });
    const backup = button('导出备份','secondary',exportFile,'download');
    backup.disabled = !records.length;
    actions.append(file,button('导入备份','secondary',()=>file.click(),'upload'),backup);
    toolbar.append(actions);
    const entries = el('div',null,'entries');
    entries.append(addEntry('person','添加教授','登记所属机构、研究方向和代表成果'),
      addEntry('project','添加项目或成果','收录学生项目、论文、工具和企业线索'));
    page.append(entries);
    const section = el('section',null,'list');
    const filters = el('div',null,'filters');
    const input = el('input');
    input.type = 'search';
    input.placeholder = '搜索本机补录';
    input.setAttribute('aria-label',input.placeholder);
    const search = el('div',null,'search');
    search.append(icon('search'),input);
    const tabs = el('div',null,'tabs');
    const list = el('div',null,'results');
    let kind = '';
    function render() {
      for (const tab of tabs.children) tab.setAttribute('aria-pressed',String(tab.dataset.kind===kind));
      const query = input.value.trim();
      const rows = query
        ? index.search(query,{ids:byId.keys(),kinds:kind||null}).map(hit => listRow(byId.get(hit.node.id),hit.reason))
        : records.filter(r => !kind || r.kind===kind).map(record => listRow(record));
      list.replaceChildren();
      if (!rows.length) {
        const empty = el('div',null,'empty');
        empty.append(icon('folder'),el('strong',records.length?'没有符合条件的记录':'还没有本机补录'));
        if (records.length) empty.append(button('清除筛选','change',()=>{ input.value=''; kind=''; render(); }));
        else empty.append(el('p','可在教授名录和项目与成果中查看已有资料，或在上方添加新条目。'));
        list.append(empty);
        return;
      }
      const columns = el('div',null,'row');
      columns.classList.add('ed-labels');
      for (const name of ['名称','研究方向','核验状态','更新时间','操作']) columns.append(el('span',name));
      list.append(columns,...rows);
    }
    for (const [type,label] of [['','本机补录'],['person','教授'],['project','项目与成果']]) {
      const tab = button(label,'tab',()=>{kind=type;render();});
      tab.dataset.kind = type;
      const count = records.filter(r=>!type||r.kind===type).length;
      tab.append(el('span',String(count)));
      tabs.append(tab);
    }
    input.addEventListener('input',render);
    filters.append(tabs,search);
    section.append(filters,list);
    page.append(section);
    render();
    try {
      notify(sessionStorage.getItem(feedbackKey));
      sessionStorage.removeItem(feedbackKey);
    } catch { notify(''); }
  }

  window.AtlasEditor = {
    open() {
      root.hidden = false;
      if (!root.childElementCount) build();
    },
    close() {
      for (const box of root.querySelectorAll('dialog[open]')) box.close();
      root.hidden = true;
    }
  };
})();
