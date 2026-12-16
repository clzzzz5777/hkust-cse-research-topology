(() => {
  'use strict';
  const root = document.getElementById('directory');
  if (!root) return;

  const index = window.AtlasIndex;
  const taxonomy = window.ATLAS_TAXONOMY;
  const panels = new Map();
  const patents = window.TransferData?.patents || [];
  const market = window.MarketAtlas;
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
    if (!index?.search || !taxonomy?.facultyTopics || !market) {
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

  function browse(view, criteria = {}) {
    if (!['people', 'projects'].includes(view)) return;
    if (profile.open) profile.close();
    window.AtlasUI.switchView(view);
    panels.get(view)?.apply(criteria);
  }

  window.AtlasDirectory = {open, close, inspect, browse, view: () => active};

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

  function applications(record) {
    const ids = record.kind === 'person' ? record.projectIds : [record.id];
    return ids.map(id => market.forProject(id)).filter(Boolean);
  }

  function companyTitle(item) {
    return !item.org || item.title.includes(item.org) ? item.title : item.org + ' · ' + item.title;
  }

  function industrySummary(person, tag, query) {
    const items = market.factsFor(person.id);
    const projects = market.piFor(person.id);
    const roles = items.filter(item => item.kind === 'role');
    const collaborations = projects.filter(item => item.enterprise);
    const grants = projects.filter(market.eligible);
    const summary = el('span', 'dir-industry');
    const collaboration = collaborations[0] || items.find(item => item.kind === 'collab');
    const award = grants[0] || market.grantsFor(person.id)[0] || items.find(item => item.kind === 'grant');
    const focus = {
      企业创办: roles.find(market.isFounder),
      企业任职: roles.find(market.isEmployment),
      实习与咨询等: roles.find(role => !market.isFounder(role) && !market.isEmployment(role)),
      企业合作: collaboration,
      公开资助: award,
      新闻动态: items.find(item => item.kind === 'news')
    };
    const match = query && [...items, ...projects].find(item => companyTitle(item).toLowerCase().includes(query));
    const main = match || focus[tag] || roles[0] || collaboration || award || projects[0];
    if (main) {
      const title = el('span', 'dir-industry-title', companyTitle(main));
      title.title = main.detail || main.title;
      summary.append(title);
    }
    const notes = [];
    if (roles.length > 1 || (roles.length && main.kind !== 'role')) notes.push('企业经历 ' + roles.length + ' 条');
    if (collaborations.length) notes.push('企业课题 ' + collaborations.length + ' 项');
    if (grants.length) notes.push('披露金额 ' + grants.length + ' 项');
    if (notes.length) summary.append(el('small', '', notes.join(' · ')));
    if (main?.amount > 0) summary.append(el('small', '', [market.formatAmount(main), main.scope].filter(Boolean).join(' · ')));
    if (!summary.childElementCount) summary.append(el('span', 'dir-missing', '本期未收录'));
    return summary;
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
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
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

  function personRow(person, tag, query) {
    const row = el('button', 'dir-person dir-columns');
    const identity = el('span', 'dir-identity');
    identity.append(el('strong', '', person.title));
    if (person.nameEn && person.nameEn !== person.title) identity.append(el('span', '', person.nameEn));
    identity.append(el('span', 'dir-role', person.identity));
    if (person.local) identity.append(localLabel(person));
    const directions = el('span', 'dir-directions');
    directions.append(...person.directionIds.map(directionLabel));
    const words = taxonomy.facultyTopics[person.id]?.keywords;
    const research = el('span', 'dir-topics', words?.join(' · ') || person.summary);
    directions.append(research);
    const works = el('span', 'dir-related');
    for (const patent of patents) {
      if (patent.personId !== person.id) continue;
      const proof = el('span', 'dir-proof', patent.title);
      proof.prepend(el('span', '', patent.stage));
      works.append(proof);
    }
    if (person.projectIds.length) works.append(el('span', 'dir-work-titles', relatedNames(person.projectIds)));
    if (!works.childElementCount) works.append(el('span', 'dir-missing', '本期未收录'));
    row.append(identity, directions, industrySummary(person, tag, query), works, icon('arrow'));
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
    const opportunity = market.forProject(project.id);
    const category = el('span', 'dir-category', opportunity?.sector || project.category);
    if (project.category === '学生团队项目') category.classList.add('dir-student');
    top.append(category);
    if (project.local) top.append(localLabel(project));
    const content = el('span', 'dir-card-body');
    content.append(el('strong', '', project.title));
    const tags = market.tags(project.id);
    if (opportunity || tags.length) {
      const metadata = [...new Set([opportunity && project.category, ...tags].filter(Boolean))];
      content.append(el('span', 'dir-original', metadata.join(' · ')));
    }
    content.append(el('span', 'dir-description', proofs.get(project.id)?.summary || project.summary));
    const details = el('span', 'dir-card-foot');
    const team = project.team || relatedNames(project.personIds) || '待补充';
    const registration = publicChecks(project).registration;
    const stage = registration && registration !== '待核验' ? registration : project.stage;
    const scene = opportunity?.scene || apps.map(app => app.title).join('、');
    if (scene) details.append(fact('潜在应用', scene));
    details.append(fact(teamLabel(project), team));
    if (stage && stage !== '待核验') details.append(fact('进展', stage));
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
      const details = [person ? target.category : target.identity, edge.label];
      if (person) details.push(market.forProject(target.id)?.scene);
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
    const opportunities = applications(record);
    const scenes = [...new Set(opportunities.map(item => item.scene).filter(Boolean))];
    if (scenes.length) facts.append(fact('潜在应用', scenes.join('、')));
    if (!person) {
      facts.append(fact(teamLabel(record), record.team || relatedNames(record.personIds) || '待补充'));
      if (record.stage && record.stage !== '待核验') facts.append(fact('进展依据', record.stage));
      if (opportunities[0]?.fit) facts.append(fact('访谈问题', opportunities[0].fit));
    }
    const tasks = apps.map(item => item.title).filter(title => !scenes.includes(title));
    if (tasks.length) facts.append(fact('相关任务', tasks.join('、')));
    main.append(facts);
    const findings = market.evidence(record.id);
    if (findings) main.append(findings);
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
    if (!apps.length && !scenes.length) pending.push('应用方向');
    const checks = works.map(publicChecks);
    const recorded = field => checks.some(item => item[field] && item[field] !== '待核验');
    if (!market.papersFor(record.id).some(paper => paper.direct) && !recorded('publication') &&
        !works.some(item => /录用|发表/.test(item.stage))) pending.push('论文发表情况');
    if (!person || !patents.some(item => item.personId === record.id)) pending.push(person ? '关联专利' : '专利使用情况');
    if (!person && !recorded('registration')) pending.push('公司注册信息');
    if (!recorded('grant') && !market.grantsFor(record.id).length && !market.piFor(record.id).some(item => item.amount > 0) &&
        !market.factsFor(record.id).some(item => item.kind === 'grant')) pending.push('政府资助情况');
    if (pending.length) section(side, '待补资料').append(el('p', '', pending.join('、')));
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

  // The export follows the visible ordering and keeps each source with its claim.
  function exportFaculty(people) {
    const rows = [[
      '姓名', '英文姓名', '职称', '研究方向', '关联成果', '成果潜在应用', '证据标签',
      '企业经历（含历史职务）', '企业经历来源', '企业合作课题（原库）', '合作来源', '资助及金额口径（原库）', '资助来源',
      '其他公开资料（与原库可能重合）', '补充来源', '人员资料'
    ]];
    for (const person of people) {
      const facts = market.factsFor(person.id);
      const roles = facts.filter(item => item.kind === 'role');
      const projects = market.piFor(person.id);
      const collaborations = projects.filter(item => item.enterprise);
      const grants = projects.filter(item => item.amount > 0);
      const additional = facts.filter(item => item.kind !== 'role');
      const describe = items => items.map(item => [item.date, companyTitle(item), item.detail].filter(Boolean).join(' · ')).join('\n');
      const sources = items => items.map(item => {
        const atlas = item.coPIs?.find(co => co.person === person.id)?.atlas || item.atlas;
        const links = new Set([item.url, item.roleUrl, item.teamUrl, item.fundingUrl, atlas]);
        return [item.source, ...links].filter(Boolean).join(' ');
      }).join('\n');
      const sceneNames = applications(person).map(item => item.scene).filter(Boolean);
      rows.push([
        person.title, person.nameEn, person.identity, relatedNames(person.directionIds), relatedNames(person.projectIds),
        [...new Set(sceneNames)].join('、'), market.tags(person.id).join('、'), describe(roles), sources(roles),
        describe(collaborations), sources(collaborations),
        grants.map(item => [companyTitle(item), market.formatAmount(item), item.proposed && '建议资助', item.scope, item.detail].filter(Boolean).join(' · ')).join('\n'),
        sources(grants), describe(additional), sources(additional),
        [person.local ? '本机补录' : '', ...(person.sources || []).map(item => item.url || item.title)].filter(Boolean).join('\n')
      ]);
    }
    function quote(value) {
      const raw = String(value || '');
      const safe = /^\s*[=+\-@]/.test(raw) ? "'" + raw : raw;
      return '"' + safe.replaceAll('"', '""') + '"';
    }
    const content = rows.map(row => row.map(quote).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', content], {type: 'text/csv;charset=utf-8'}));
    const link = el('a');
    link.download = 'HKUST-教授名录-' + people.length + '位.csv';
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function createPanel(view) {
    const people = view === 'people';
    const kind = people ? 'person' : 'project';
    const title = people ? '教授名录' : '项目与成果';
    const records = index.entries.filter(item => item.kind === kind);
    const tags = new Map(records.map(record => [record.id, market.tags(record.id)]));
    const available = new Set([...tags.values()].flat());
    const preferred = ['企业创办', '企业任职', '企业合作', '公开资助', '成果论文', '相关论文', '工具原型', '试点入选', '新闻动态', '实习与咨询等'];
    const options = [...new Set([...preferred, ...available])].filter(name => available.has(name));
    let activeTag = '';
    let results = [];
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
    input.placeholder = people ? '搜索姓名、企业、方向或专利' : '搜索项目、应用或关联人员';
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
    const download = action('导出 CSV', 'dir-export', () => exportFaculty(results), 'download');
    download.title = '导出当前筛选的教授、企业经历与资料来源';
    const tools = el('div', 'dir-tools');
    tools.append(reset);
    if (people) tools.append(download);
    const tabs = el('div', 'dir-evidence-tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', '按证据筛选');
    const buttons = new Map();
    for (const label of ['', ...options]) {
      const button = action(label || '全部', '', () => {
        activeTag = label;
        render();
      });
      button.append(el('span'));
      tabs.append(button);
      buttons.set(label, button);
    }
    tabs.hidden = !options.length;
    const list = el('div', 'dir-results dir-' + view);
    list.setAttribute('aria-label', title + '搜索结果');
    const labels = el('div', 'dir-labels dir-columns');
    for (const text of ['姓名与职称', '研究方向', '企业经历与科研合作', '关联成果与专利']) labels.append(el('span', '', text));
    const empty = el('div', 'dir-empty');
    const retry = el('button', '', '查看全部');
    empty.append(el('span', '', '没有符合条件的记录'), retry);
    controls.append(heading, search, toggle, filters, tools);
    panel.append(controls, tabs);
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
    const type = filter(people ? '职称' : '类型', types.map(title => ({title, id: title})));
    const sector = filter('应用领域', market.sectors.map(item => ({title: item.title, id: item.title})));
    const app = people ? null : filter('具体任务', apps);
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
      if (sector.value && !applications(record).some(item => item.sector === sector.value)) return false;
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
      const item = people ? personRow(record, activeTag, input.value.trim().toLowerCase()) : projectCard(record, appMap.get(record.id));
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
      const base = hits.filter(matches);
      for (const [label, button] of buttons) {
        const total = label ? base.filter(record => tags.get(record.id).includes(label)).length : base.length;
        button.lastElementChild.textContent = total;
        button.setAttribute('aria-pressed', String(activeTag === label));
        button.disabled = Boolean(label && total === 0 && activeTag !== label);
      }
      results = activeTag ? base.filter(record => tags.get(record.id).includes(activeTag)) : base;
      const n = selects.filter(select => select.value).length;
      const unit = people ? ' 位' : ' 条';
      count.textContent = (results.length === records.length ? records.length : results.length + ' / ' + records.length) + unit;
      toggleLabel.textContent = n ? '筛选 · ' + n : '筛选';
      reset.disabled = !n && !input.value && !activeTag;
      download.disabled = !results.length;
      list.hidden = !results.length;
      empty.hidden = Boolean(results.length);
      labels.hidden = !results.length;
      list.replaceChildren(...results.map(entry));
      list.scrollTop = 0;
    }
    function apply({query = '', tag = '', sector: field = '', direction: id = ''} = {}) {
      input.value = query;
      activeTag = available.has(tag) ? tag : '';
      for (const select of selects) select.value = '';
      sector.value = field;
      direction.value = id;
      updateDirections();
      render();
      buttons.get(activeTag).scrollIntoView({block: 'nearest', inline: 'nearest'});
    }
    function clear() {
      apply();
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
      apply,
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
