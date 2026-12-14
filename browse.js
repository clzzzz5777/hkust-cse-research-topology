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
    'disc-ai': '<path d="M12 6a3 3 0 0 0-6 0 4 4 0 0 0-2 7 4 4 0 0 0 2 5 3 3 0 0 0 6 0V6a3 3 0 0 1 6 0 4 4 0 0 1 2 7 4 4 0 0 1-2 5 3 3 0 0 1-6 0M6 6v2m12-2v2M7 13a4 4 0 0 0 5-4m5 6a4 4 0 0 1-5-4"/>',
    'disc-perception': '<path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="4"/>',
    'disc-systems': '<rect x="4.5" y="4.5" width="15" height="15" rx="3"/><path d="M9 9h6v6H9zM9 2v2m6-2v2M9 20v2m6-2v2M2 9h2m-2 6h2m16-6h2m-2 6h2"/>',
    'disc-data': '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 4 16 4 16 0v-13M4 12c0 4 16 4 16 0"/>',
    'disc-theory': '<path d="m9 5-7 7 7 7m6-14 7 7-7 7M14 3l-4 18"/>',
    'disc-climate': '<path d="M6 19a4 4 0 1 1 .3-8A6 6 0 0 1 18 10a4.5 4.5 0 1 1 0 9H6Z"/><path d="M3 8a4 4 0 0 1 5-5"/>',
    'disc-finance': '<path d="M3 3v17h18M6 14l5-6 4 4 6-8M16 4h5v5"/>',
    'disc-materials': '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10m-5-17 9 5"/>'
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
    if (!options.current) button.append(element('span', '', 'nav-next'));
    button.onclick = () => open(n.id);
    button.onpointerenter = e => { if (e.pointerType !== 'touch') graph.setHoverDirection(n.id); };
    button.onpointerleave = () => graph.setHoverDirection(null);
    return button;
  }
  function groupInfo(group) {
    const staff = new Set(group.directionIds.flatMap(id => records.get(id).personIds));
    return group.directionIds.length + ' 个方向　' + staff.size + ' 位教授';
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
    heading.textContent = !group ? '学科导航' : dir ? '方向概览' : '研究方向';
    if (!group) {
      for (const g of groups) root.append(row(g, groupInfo(g)));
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
    const next = [s.disciplineId,s.sectionId,s.directionId,s.selectedId,s.cross].join('/');
    if (route === next) return;
    route = next;
    draw(s);
  }
  window.AtlasBrowse = {
    snapshot: () => ({scroll: root.scrollTop}),
    restore: snap => { root.scrollTop = snap.scroll; },
    focusSearch: () => root.querySelector('button')?.focus({preventScroll:true})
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
