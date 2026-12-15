/* The left rail follows the selected academic branch. All membership counts
   come from explicit index edges, including on routes entered via search. */
(() => {
  'use strict';
  const catalog = window.AtlasIndex;
  const graph = window.AtlasScene;
  if (!catalog || !graph) return;
  const root = document.getElementById('browse-root');
  const heading = document.querySelector('.index-heading h2');
  const {groups, records} = catalog;
  const glyphs = window.AtlasSubjectIcons = {
    'disc-ai': '<path d="M12 3C7 3 6 7 6 9c-5 2-4 10 1 10 2 3 5 2 5 0V3c5 0 6 4 6 6 5 2 4 10-1 10-2 3-5 2-5 0M6 9l2 1m10-1-2 1m-8 5q4 0 4-4m4 4q-4 0-4-4"/>',
    'disc-perception': '<path d="M3 8V6q0-3 3-3h2m8 0h2q3 0 3 3v2M3 16v2q0 3 3 3h2m8 0h2q3 0 3-3v-2M3 12q9-12 18 0-9 12-18 0Z"/><circle cx="12" cy="12" r="2.6"/>',
    'disc-systems': '<rect x="4" y="4" width="16" height="16" rx="4"/><rect x="8.5" y="8.5" width="7" height="7" rx="1.5"/><path d="M9 1.5V4m6-2.5V4M9 20v2.5m6-2.5v2.5M1.5 9H4m-2.5 6H4m16-6h2.5M20 15h2.5"/>',
    'disc-data': '<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5Z"/><circle cx="12" cy="10.5" r="2.1"/><path d="M12 13v2.5"/>',
    'disc-theory': '<path d="M3 7h18M7 3v3m10 12v3M3 17h18M12 3v18"/><circle cx="7" cy="12" r="2.25"/><circle cx="17" cy="12" r="2.25"/>',
    'disc-climate': '<path d="M4 11a5 5 0 1 1 8-5M3 17q3-2 6 0t6 0 6 0M3 21q3-2 6 0t6 0 6 0M8 13a3 3 0 0 1 2-4 5 5 0 0 1 9 1q3 0 3 3"/>',
    'disc-finance': '<path d="M3 3v15q0 3 3 3h15M7 15l5-6 3 3 6-8M15 4h6v6"/>',
    'disc-materials': '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M7 5.5 16 10"/>',
  };
  const element = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  function open(id) {
    if (matchMedia('(max-width:820px)').matches) window.AtlasShellIndex.close();
    window.AtlasUI.locate(id);
  }
  function row(n, hint, options = {}) {
    const button = element('button', '', 'nav-entry ' + n.kind);
    button.dataset.id = n.id;
    if (n.color) button.style.setProperty('--tone', n.color);
    if (options.current) button.setAttribute('aria-current', 'true');
    if (n.kind === 'discipline') {
      const icon = element('span', '', 'nav-symbol');
      icon.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24">' + glyphs[n.id] + '</svg>';
      button.append(icon);
    }
    const title = element('span', '', 'nav-caption');
    title.append(element('strong', (n.local?'本机 · ':'')+n.title));
    if (hint) title.append(element('small', hint));
    button.append(title);
    if (!options.current && n.kind !== 'discipline') button.append(element('span', '', 'nav-next'));
    button.onclick = () => open(n.id);
    button.onpointerenter = e => { if (e.pointerType !== 'touch') graph.setHoverDirection(n.id); };
    button.onpointerleave = () => graph.setHoverDirection(null);
    return button;
  }
  const comparison = element('div', '', 'distribution');
  const switcher = element('div', '', 'distribution-switch');
  switcher.setAttribute('role','group');
  switcher.setAttribute('aria-label','按收录类型比较各学科占比');
  for (const [kind, metric] of graph.distributions) {
    const button = element('button', metric.name);
    button.dataset.metric = kind;
    button.onclick = () => graph.setDistribution(kind);
    switcher.append(button);
  }
  const summary = element('p');
  summary.setAttribute('aria-live', 'polite');
  comparison.append(switcher, summary);
  root.before(comparison);
  function drawDistribution(kind) {
    const metric = graph.distributions.get(kind);
    for (const button of switcher.children) {
      button.setAttribute('aria-pressed', String(button.dataset.metric === kind));
    }
    const scope = metric.local ? '（含补录）' : '';
    summary.textContent = '共 ' + metric.total + ' ' + metric.unit + scope + ' · ' + metric.rule;
    for (const group of groups) {
      const share = metric.shares.get(group.id);
      const entry = row(group);
      const line = element('small', '', 'distribution-line');
      const quantity = share.count + ' ' + metric.unit;
      const track = element('span', '', 'distribution-track');
      const fill = element('span');
      fill.style.width = share.percentage + '%';
      track.append(fill);
      line.append(element('span', quantity), track, element('span', share.text));
      entry.querySelector('.nav-caption').append(line);
      entry.setAttribute('aria-label', group.title + '，' + metric.name + quantity + '，占 ' + share.text);
      root.append(entry);
    }
  }
  function addList(label, ids, selected, emptyText) {
    const h = element('h3', label);
    h.append(element('span', String(ids.length)));
    root.append(h);
    if (!ids.length) root.append(element('p', emptyText, 'nav-desc'));
    for (const id of ids) {
      const n = records.get(id);
      const meta = n.kind === 'person' ? n.nameEn : n.category;
      root.append(row(n, meta, {current: selected === id}));
    }
  }
  function draw(s) {
    const group = records.get(s.disciplineId);
    const section = records.get(s.sectionId);
    const dir = records.get(s.directionId);
    root.replaceChildren();
    root.scrollTop = 0;
    root.classList.toggle('overview', !group);
    heading.textContent = !group ? '学科收录占比' : dir ? '方向概览' : '研究方向';
    comparison.hidden = !!group;
    if (!group) {
      drawDistribution(s.distribution);
      return;
    }
    root.style.setProperty('--group', group.color);
    const home = element('button', '全部学科', 'nav-home');
    home.onclick = () => open('');
    root.append(home);
    const headline = dir || group;
    root.append(element('h2', headline.title), element('p', dir ? dir.summary : group.description,'nav-desc'));
    if (!dir) {
      for (const branch of group.sections) {
        const current = branch.id === section?.id;
        const button = element('button', branch.title,'branch-link');
        if (current) button.setAttribute('aria-current','true');
        button.dataset.id = branch.id;
        button.onclick = () => open(current ? group.id : branch.id);
        root.append(button);
        for (const id of branch.directionIds) {
          const n = records.get(id);
          root.append(row(n, n.personIds.length+' 位教授　'+n.projectIds.length+' 项成果与课题'));
        }
      }
    } else {
      addList('方向收录教授',dir.personIds,s.selectedId,'人员资料待补充');
      addList('项目与成果',dir.projectIds,s.selectedId,'项目待梳理');
      if (s.cross && dir.secondaryProjectIds?.length) addList('交叉方向',dir.secondaryProjectIds,s.selectedId);
      const source = window.ATLAS_TAXONOMY.sourceDirections.find(d => d.id === dir.id);
      if (source?.sourceUrl) {
        const ref = element('a','查看原始方向表','nav-source');
        ref.href = source.sourceUrl;
        ref.target = '_blank';
        ref.rel = 'noopener noreferrer';
        root.append(ref);
      }
    }
    root.querySelector('.nav-entry[aria-current],.branch-link[aria-current]')?.scrollIntoView({block:'nearest'});
  }
  let route;
  function refresh(s) {
    const next = [s.disciplineId,s.sectionId,s.directionId,s.selectedId,s.cross,s.distribution].join('/');
    if (route === next) return;
    route = next;
    draw(s);
  }
  window.AtlasBrowse = {
    snapshot: () => ({scroll: root.scrollTop}),
    restore: snap => { root.scrollTop = snap.scroll; },
    focusSearch: () => (comparison.hidden ? root.querySelector('button') : switcher.querySelector('[aria-pressed="true"]'))?.focus({preventScroll:true})
  };
  refresh(graph.getState());
  window.addEventListener('atlaschange', e => refresh(e.detail));
  window.addEventListener('atlashover', e => {
    const id = e.detail.id;
    const group = catalog.byDirection.get(e.detail.directionId)?.group.id;
    for (const el of root.querySelectorAll('.nav-entry')) {
      el.classList.toggle('hovering', el.dataset.id === id || el.dataset.id === group);
    }
  });
})();
