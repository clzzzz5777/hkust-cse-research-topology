(() => {
  'use strict';
  const root = document.getElementById('directory');
  if (!root) return;

  const index = window.AtlasIndex;
  const taxonomy = window.ATLAS_TAXONOMY;
  const panels = new Map();
  const patents = window.TransferData?.patents || [];
  const phases = window.TransferData?.phases || [];
  const proofs = new Map(window.TransferData?.results.map(item => [item.id, item]));
  const profile = document.createElement('dialog');
  profile.className = 'dir-profile';
  root.append(profile);
  let active = 'map';

  function open(view) {
    if (!['people', 'projects'].includes(view) || view === active) return;
    close();
    active = view;
    root.hidden = false;
    if (!index?.search || !taxonomy?.facultyTopics) {
      root.textContent = '资料未能加载，请重新加载页面。';
      return;
    }
    if (!panels.has(view)) panels.set(view, createPanel(view));
    panels.get(view).show();
  }

  function close() {
    if (profile.open) profile.close();
    panels.get(active)?.hide();
    root.hidden = true;
    active = 'map';
  }

  window.AtlasDirectory = {open, close, inspect, view: () => active};

  // These are display filters. Individual records retain their original classification.
  const projectTypes = [
    ['学生团队项目', /^学生团队项目/],
    ['学生参与科研', /^学生团队科研/],
    ['毕业生创办企业', /^毕业生创办企业/],
    ['团队前成员创办企业', /^团队前成员创办企业/],
    ['企业案例', /^企业案例/],
    ['论文与研究成果', /论文|研究成果/],
    ['研究原型与工具', /原型|工具/],
    ['研究课题与主题', /课题|研究主题/],
    ['方案线索', /^方案线索/]
  ];

  function entryType(record) {
    if (record.kind === 'person') return record.identity;
    return projectTypes.find(([, test]) => test.test(record.category))?.[0] || record.category;
  }

  function phaseFor(record) {
    return phases.find(phase => phase.ids.includes(record.id))?.name;
  }

  // Display the same source-backed checks as the overview, separate from fund records.
  function publicChecks(project) {
    const [team, grant, registration, publication] = proofs.get(project.id)?.checks || [];
    return {team, grant, registration, publication};
  }

  function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  }

  const icons = {
    search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    filter: '<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
    arrow: '<path d="m9 5 7 7-7 7"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    external: '<path d="M6 18 18 6M7 6h11v11"/>',
    plus: '<path d="M5 12h14m-7-7v14"/>',
    linked: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.7 2.7 5.4-5.4"/>'
  };
  function icon(name) {
    const symbol = el('span', 'dir-icon dir-' + name);
    symbol.setAttribute('aria-hidden', 'true');
    symbol.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
    return symbol;
  }

  function directionLabel(id) {
    const group = index.byDirection.get(id)?.group;
    const node = el('span', 'dir-direction', index.records.get(id)?.title || '方向待核验');
    node.style.setProperty('--field', group?.color || '#93a6bb');
    return node;
  }

  function localLabel(record) {
    const state = {pending: '待核验', stated_in_source: '材料记载', verified: '录入人核验'};
    return el('span', 'dir-local', '本机补录 · ' + state[record.status]);
  }

  function relatedNames(ids) {
    return ids.map(id => index.records.get(id)).filter(Boolean)
      .map(node => node.title + (node.local ? '（本机补录）' : '')).join('、');
  }

  function personRow(person) {
    const row = el('button', 'dir-person dir-columns');
    const identity = el('span', 'dir-identity');
    identity.append(el('strong', '', person.title));
    if (person.nameEn && person.nameEn !== person.title) identity.append(el('span', '', person.nameEn));
    if (person.local) identity.append(localLabel(person));
    const directions = el('span', 'dir-directions');
    directions.append(...person.directionIds.map(directionLabel));
    const words = taxonomy.facultyTopics[person.id]?.keywords;
    const research = el('span', 'dir-topics', words?.join(' · ') || person.summary);
    const works = el('span', 'dir-related');
    for (const patent of patents) {
      if (patent.personId !== person.id) continue;
      const proof = el('span', 'dir-proof', patent.title);
      proof.prepend(el('span', '', patent.stage));
      works.append(proof);
    }
    if (person.projectIds.length) works.append(el('span', 'dir-work-titles', relatedNames(person.projectIds)));
    if (!works.childElementCount) works.append(el('span', 'dir-missing', '本期未收录'));
    row.append(identity, el('span', 'dir-role', person.identity), directions, research, works, icon('arrow'));
    return row;
  }

  function fact(label, value) {
    const line = el('span', 'dir-fact');
    line.append(el('span', '', label), el('span', '', value));
    return line;
  }

  function teamLabel(project) {
    if (!project.team) return '相关人员';
    if (project.local) return '团队';
    if (/企业/.test(project.category)) return '创办者';
    if (/论文|研究成果/.test(project.category)) return '作者';
    return '团队';
  }

  function projectCard(project, apps) {
    const card = el('button', 'dir-project');
    const top = el('span', 'dir-card-top');
    const phase = phaseFor(project);
    const category = el('span', 'dir-category', phase || project.category);
    if (project.category === '学生团队项目') category.classList.add('dir-student');
    top.append(category);
    if (project.local) top.append(localLabel(project));
    const content = el('span', 'dir-card-body');
    content.append(el('strong', '', project.title));
    if (phase && phase !== project.category) content.append(el('span', 'dir-original', project.category));
    content.append(el('span', 'dir-description', proofs.get(project.id)?.summary || project.summary));
    const details = el('span', 'dir-card-foot');
    const team = project.team || relatedNames(project.personIds) || '待补充';
    const registration = publicChecks(project).registration;
    const stage = registration && registration !== '待核验' ? registration : project.stage;
    details.append(fact(teamLabel(project), team), fact('进展', stage || '待核验'));
    if (apps.length) details.append(fact('应用', apps.map(app => app.title).join('、')));
    const fields = el('span', 'dir-fields');
    fields.append(directionLabel(project.primaryDirectionId));
    if (project.secondaryDirectionIds.length) {
      fields.append(el('span', 'dir-secondary', '交叉 · ' + relatedNames(project.secondaryDirectionIds)));
    }
    fields.append(icon('arrow'));
    card.append(top, content, details, fields);
    return card;
  }

  function action(caption, className, handler, glyph) {
    const button = el('button', className, caption);
    button.type = 'button';
    if (glyph) button.prepend(icon(glyph));
    button.onclick = handler;
    return button;
  }

  function section(host, name) {
    const block = el('section', 'dir-block');
    block.append(el('h3', '', name));
    host.append(block);
    return block;
  }

  function citation(host, name, url) {
    if (!/^https?:\/\//i.test(url || '')) {
      host.append(el('span', 'dir-reference', name));
      return;
    }
    const link = el('a', 'dir-reference', name || url);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.href = url;
    link.append(icon('external'));
    host.append(link);
  }

  function sources(host, record, proof) {
    const box = section(host, '资料来源');
    const refs = new Map(proof?.sources.map(([title, url]) => [url, {title, url}]));
    for (const source of record.sources || []) {
      const key = source.url || source.title;
      if (!refs.has(key)) refs.set(key, source);
    }
    for (const ref of [...refs.values()].sort((a, b) => Number(!!b.url) - Number(!!a.url))) {
      citation(box, ref.title || ref.fileName, ref.url);
    }
    if (!refs.size) box.append(el('p', '', '待补充'));
    if (record.sourceText) {
      const details = el('details', 'dir-excerpt');
      details.append(el('summary', '', '材料摘录'), el('p', '', record.sourceText));
      box.append(details);
    }
    const date = record.checkedAt || record.localUpdatedAt?.slice(0, 10);
    if (date) box.append(el('small', '', (record.local ? '本机更新 ' : '条目核对 ') + date));
    if (proof) box.append(el('small', '', '补充材料核对 ' + window.TransferData.checkedAt));
  }

  function relatedButton(title, detail, description, handler) {
    const button = action('', 'dir-related-item', handler);
    const heading = el('span');
    heading.append(el('strong', '', title), icon('arrow'));
    button.append(heading, el('small', '', detail));
    if (description) button.append(el('span', 'dir-related-desc', description));
    return button;
  }

  function showPatents(host, person) {
    const items = patents.filter(item => item.personId === person.id);
    if (!items.length) return;
    const box = section(host, '发明人专利');
    for (const item of items) {
      box.append(relatedButton(item.title, item.stage + ' · ' + item.date, item.summary,
        () => window.AtlasInvestment.inspect(item)));
      const ref = item.sources.find(([, url]) => url.includes(item.id)) || item.sources[0];
      citation(box, item.id + ' · ' + (item.stage.includes('授权') ? '授权公告' : '申请公开文本'), ref[1]);
    }
  }

  function showRelations(host, record, follow) {
    const person = record.kind === 'person';
    const edges = window.LAYER_ATLAS.relations.filter(edge =>
      edge.type === 'person-project' && (person ? edge.from : edge.to) === record.id);
    const box = section(host, person ? '关联项目与成果' : '关联教授与角色');
    if (!edges.length) box.append(el('p', '', '本期资料尚未收录。'));
    for (const edge of edges) {
      const target = index.records.get(person ? edge.to : edge.from);
      const details = [person ? phaseFor(target) || target.category : target.identity, edge.label];
      if (edge.local) details.push('本机补录', edge.status === 'pending' ? '待核验' : '');
      const description = person ? proofs.get(target.id)?.summary || target.summary : edge.evidence;
      const item = relatedButton(target.title, details.filter(Boolean).join(' · '), description, () => follow(target));
      if (person) {
        const {registration, publication} = publicChecks(target);
        const status = [registration, publication].filter(value => value && value !== '待核验');
        if (target.roleNote) status.push(target.roleNote);
        if (status.length) item.append(el('span', 'dir-role-note', status.join(' · ')));
      }
      box.append(item);
    }
  }

  function profileContent(record, follow) {
    const person = record.kind === 'person';
    const topic = taxonomy.facultyTopics[record.id];
    const proof = proofs.get(record.id);
    const body = el('div', 'dir-profile-body');
    const main = el('div', 'dir-profile-main');
    const side = el('aside', 'dir-profile-side');
    const direction = el('div', 'dir-directions');
    direction.append(...record.directionIds.map(directionLabel));
    main.append(direction, el('p', 'dir-summary', topic?.summary || proof?.summary || record.summary || '研究内容待补充'));
    const works = person ? record.projectIds.map(id => index.records.get(id)) : [record];
    const ids = new Set(works.map(item => item.id));
    const apps = index.entries.filter(item => item.kind === 'application' && item.projectIds.some(id => ids.has(id)));
    const facts = el('div', 'dir-profile-facts');
    if (!person) {
      facts.append(fact('成果阶段', phaseFor(record) || '待核验'),
        fact('进展依据', record.stage || '待核验'), fact(teamLabel(record), record.team || relatedNames(record.personIds) || '待补充'));
    }
    facts.append(fact('应用方向', apps.map(item => item.title).join('、') || '待核验'));
    main.append(facts);
    if (proof) {
      const evidence = section(main, '公开验证记录');
      evidence.append(el('p', '', proof.proof));
      const {registration, publication, grant} = publicChecks(record);
      for (const [key, value] of [['公司注册', registration], ['论文发表', publication], ['政府资助', grant]]) {
        if (value && value !== '待核验') evidence.append(fact(key, value));
      }
    }
    showRelations(main, record, follow);
    if (!person && !record.personIds.length && record.roleNote) main.append(el('p', '', record.roleNote));
    if (person) showPatents(side, record);
    sources(side, record, proof);
    const pending = [];
    if (!person && !record.team) pending.push('团队组成');
    if (!apps.length) pending.push('应用方向');
    const checks = works.map(publicChecks);
    const recorded = field => checks.some(item => item[field] && item[field] !== '待核验');
    if (!recorded('publication') && !works.some(item => /录用|发表/.test(item.stage))) pending.push('论文发表情况');
    if (!person || !patents.some(item => item.personId === record.id)) pending.push(person ? '关联专利' : '专利使用情况');
    if (!recorded('registration')) pending.push('公司注册信息');
    if (!recorded('grant')) pending.push('政府资助情况');
    if (pending.length) section(side, record.local ? '资料待核验' : '公开资料待核验').append(el('p', '', pending.join('、')));
    body.append(main, side);
    return body;
  }

  // Keep the catalogue and its filters mounted while exploring linked profiles.
  function inspect(id, origin) {
    const start = index?.records.get(id);
    if (!start || !['person', 'project'].includes(start.kind)) return false;
    const view = start.kind === 'person' ? 'people' : 'projects';
    const returnLabel = origin === 'deals' ? '项目管理' : view === 'people' ? '教授名录' : '项目与成果';
    if (active !== view) window.AtlasUI.switchView(view);
    const trail = [];
    function route(record) {
      const query = new URLSearchParams({catalog: view});
      if (record && !record.local) {
        query.set('catalog', record.kind === 'person' ? 'people' : 'projects');
        query.set('node', record.id);
      }
      try { history.replaceState(null, '', '#' + query); }
      catch { /* Single-file previews may restrict URL changes. */ }
    }
    function dismiss() {
      profile.close();
      if (origin === 'deals') window.AtlasUI.switchView('deals');
      else route();
    }
    function back() {
      trail.pop();
      if (trail.length) render();
      else dismiss();
    }
    function follow(record) {
      if (trail.length) trail.at(-1).scroll = profile.querySelector('.dir-profile-body').scrollTop;
      const previous = trail.findIndex(item => item.record.id === record.id);
      if (previous === -1) trail.push({record, scroll: 0});
      else trail.length = previous + 1;
      render();
    }
    function render() {
      const {record, scroll} = trail.at(-1);
      const person = record.kind === 'person';
      const top = el('div', 'dir-profile-top');
      const previous = trail.at(-2)?.record.title;
      const goBack = action(previous ? '返回 ' + previous : '返回' + returnLabel,
        'dir-go-back', back, 'back');
      const exit = action('', 'dir-dismiss', dismiss, 'close');
      exit.setAttribute('aria-label', '关闭资料');
      top.append(goBack, exit);
      const identity = el('div', 'dir-profile-identity');
      const title = el('h2', '', record.title);
      if (record.local) identity.append(localLabel(record));
      identity.append(title);
      const subtitle = person
        ? [record.nameEn !== record.title && record.nameEn, record.identity, record.institution].filter(Boolean).join(' · ')
        : record.category;
      identity.append(el('p', '', subtitle));
      const body = profileContent(record, follow);
      const bottom = el('div', 'dir-profile-actions');
      const existing = !person && window.AtlasDeals.linkedDeal(window.DealStore.list(), record);
      bottom.append(
        action('查看关联图', 'dir-locate', () => window.AtlasUI.locate(record.id)),
        action(existing ? '查看跟进' : '登记新线索', 'dir-enroll', () => window.AtlasUI.track(record.id), existing ? 'linked' : 'plus')
      );
      profile.setAttribute('aria-label', record.title);
      profile.replaceChildren(top, identity, body, bottom);
      if (!profile.open) profile.showModal();
      goBack.focus({preventScroll: true});
      body.scrollTop = scroll;
      route(record);
    }
    profile.oncancel = event => { event.preventDefault(); back(); };
    profile.onclick = event => {
      const rect = profile.getBoundingClientRect();
      if (event.target === profile && (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom)) dismiss();
    };
    follow(start);
    return true;
  }

  function createPanel(view) {
    const people = view === 'people';
    const kind = people ? 'person' : 'project';
    const title = people ? '教授名录' : '项目与成果';
    const records = index.entries.filter(item => item.kind === kind);
    const apps = index.entries.filter(item => item.kind === 'application');
    const appMap = new Map();
    if (!people) {
      for (const item of records) appMap.set(item.id, apps.filter(app => app.projectIds.includes(item.id)));
    }
    const panel = el('section', 'dir-panel');
    panel.setAttribute('aria-label', title);
    const controls = el('div', 'dir-controls');
    const heading = el('h2', '', title);
    const count = el('span', 'dir-count');
    count.setAttribute('role', 'status');
    heading.append(count);

    const search = el('label', 'dir-query');
    const input = el('input');
    input.type = 'search';
    input.autocomplete = 'off';
    input.placeholder = people ? '搜索姓名、方向、专利或关键词' : '搜索项目、成果或关联人员';
    input.setAttribute('aria-label', input.placeholder);
    search.append(icon('search'), input);
    const toggle = el('button', 'dir-toggle');
    const toggleLabel = el('span', '', '筛选');
    toggle.append(icon('filter'), toggleLabel);
    const filters = el('div', 'dir-filters');
    filters.id = 'dir-filters-' + view;
    toggle.setAttribute('aria-controls', filters.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => {
      const expanded = panel.classList.toggle('dir-expanded');
      toggle.setAttribute('aria-expanded', String(expanded));
    });
    const reset = el('button', 'dir-reset', '清除筛选');
    const list = el('div', 'dir-results dir-' + view);
    list.setAttribute('aria-label', title + '搜索结果');
    const labels = el('div', 'dir-labels dir-columns');
    for (const text of ['姓名', '职称', '研究方向', '研究关键词', '关联条目']) labels.append(el('span', '', text));
    const empty = el('div', 'dir-empty');
    const retry = el('button', '', '查看全部');
    empty.append(el('span', '', '没有符合条件的记录'), retry);
    controls.append(heading, search, toggle, filters, reset);
    panel.append(controls);
    if (people) panel.append(labels);
    panel.append(list, empty);
    root.append(panel);

    function filter(label, entries) {
      const wrapper = el('label', 'dir-select');
      const select = el('select');
      select.setAttribute('aria-label', label);
      select.append(new Option('全部' + label, ''));
      for (const item of entries) select.append(new Option(item.title, item.id));
      wrapper.append(select, icon('down'));
      filters.append(wrapper);
      return select;
    }
    const group = filter('学科', index.groups);
    const direction = filter('方向', index.entries.filter(item => item.kind === 'direction'));
    const types = [...new Set(records.map(entryType))];
    if (!people) {
      const order = projectTypes.map(([label]) => label);
      types.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    }
    const phase = !people && phases.length ? filter('成果阶段', phases.map(item => ({title: item.name, id: item.name}))) : null;
    const type = filter(people ? '职称' : '类型', types.map(title => ({title, id: title})));
    const app = people ? null : filter('应用', apps);
    const evidence = people && patents.length ? filter('成果', [
      {id: 'patent', title: '收录专利'}, {id: 'project', title: '关联项目与成果'}
    ]) : null;
    const source = records.some(item => item.local) ? filter('来源', [
      {id: 'public', title: '公开条目'}, {id: 'local', title: '本机补录'}
    ]) : null;
    const selects = Array.from(filters.querySelectorAll('select'));

    function updateDirections() {
      const allowed = index.records.get(group.value)?.directionIds;
      for (const option of direction.options) {
        option.hidden = Boolean(option.value && allowed && !allowed.includes(option.value));
        option.disabled = option.hidden;
      }
      if (direction.selectedOptions[0]?.hidden) direction.value = '';
    }

    function matches(record) {
      if (group.value && !record.directionIds.some(id => index.byDirection.get(id)?.group.id === group.value)) return false;
      if (direction.value && !record.directionIds.includes(direction.value)) return false;
      if (type.value && entryType(record) !== type.value) return false;
      if (phase?.value && phaseFor(record) !== phase.value) return false;
      if (evidence?.value === 'patent' && !patents.some(item => item.personId === record.id)) return false;
      if (evidence?.value === 'project' && !record.projectIds.length) return false;
      if (source?.value && Boolean(record.local) !== (source.value === 'local')) return false;
      return !app?.value || appMap.get(record.id).some(entry => entry.id === app.value);
    }

    let scroll = 0;
    let selected = null;
    let tracked = [];

    function entry(record) {
      const wrapper = el('article', 'dir-entry');
      const item = people ? personRow(record) : projectCard(record, appMap.get(record.id));
      item.dataset.id = record.id;
      item.addEventListener('click', () => {
        selected = record.id;
        inspect(record.id);
      });
      const existing = !people && window.AtlasDeals.linkedDeal(tracked, record);
      const caption = existing ? '查看跟进' : '登记新线索';
      const action = el('button', 'dir-track', caption);
      action.type = 'button';
      action.prepend(icon(existing ? 'linked' : 'plus'));
      action.setAttribute('aria-label', caption + ' · ' + record.title);
      action.addEventListener('click', () => {
        selected = record.id;
        window.AtlasUI.track(record.id);
      });
      wrapper.append(item, action);
      return wrapper;
    }

    const sorted = records.slice();
    if (!people) {
      // Surface student work first without mixing student research with team projects.
      const priority = item => {
        if (item.category === '学生团队项目') return 0;
        if (item.category.includes('学生团队科研')) return 1;
        return 2;
      };
      sorted.sort((a, b) => priority(a) - priority(b));
    }
    function render() {
      const query = input.value.trim();
      const hits = query ? index.search(query, {kinds: kind}).map(hit => hit.node) : sorted;
      const results = hits.filter(matches);
      const n = selects.filter(select => select.value).length;
      const unit = people ? ' 位' : ' 条';
      count.textContent = (results.length === records.length ? records.length : results.length + ' / ' + records.length) + unit;
      toggleLabel.textContent = n ? '筛选 · ' + n : '筛选';
      reset.disabled = !n && !input.value;
      list.hidden = !results.length;
      empty.hidden = Boolean(results.length);
      labels.hidden = !results.length;
      list.replaceChildren(...results.map(entry));
      list.scrollTop = 0;
    }
    function clear() {
      input.value = '';
      for (const select of selects) select.value = '';
      updateDirections();
      render();
      input.focus();
    }
    input.addEventListener('input', render);
    input.addEventListener('keydown', event => {
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        list.querySelector('button')?.focus();
      }
      if (event.key === 'Enter') list.querySelector('button')?.click();
    });
    filters.addEventListener('change', () => { updateDirections(); render(); });
    reset.addEventListener('click', clear);
    retry.addEventListener('click', clear);
    return {
      show() {
        panel.hidden = false;
        if (!people) tracked = window.DealStore.list();
        if (!people || !list.childElementCount) render();
        list.scrollTop = scroll;
        if (selected) list.querySelector('[data-id="' + CSS.escape(selected) + '"]')?.focus({preventScroll: true});
        selected = null;
      },
      hide() {
        scroll = list.scrollTop;
        panel.hidden = true;
      }
    };
  }
})();
