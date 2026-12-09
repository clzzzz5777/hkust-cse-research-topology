(() => {
  'use strict';
  const root = document.getElementById('browse-root');
  if (!root) return;

  const data = window.LAYER_ATLAS, taxonomy = window.ATLAS_TAXONOMY, index = window.AtlasIndex;
  if (!data?.nodes || !Array.isArray(taxonomy?.groups) || !index?.search) {
    root.textContent = '研究索引未能加载，请刷新页面重试。';
    return;
  }
  const groups = taxonomy.groups;
  const records = new Map(data.nodes.map(record => [record.id, record]));
  const people = data.nodes.filter(record => record.kind === 'person');
  const projects = data.nodes.filter(record => record.kind === 'project');
  const directions = data.nodes.filter(record => record.kind === 'direction');
  const groupsById = new Map(groups.map(group => [group.id, group]));
  const sectionsById = new Map();
  const membership = new Map();
  for (const group of groups) {
    for (const section of group.sections) {
      sectionsById.set(section.id, {group, section});
      for (const id of section.directionIds) membership.set(id, {group, section});
    }
  }

  // Display facets preserve the distinctions made by the record's original category.
  const types = [
    ['student-project', '学生团队项目', category => category === '学生团队项目'],
    ['student-research', '学生参与科研', category => category.includes('学生团队科研')],
    ['alumni-company', '毕业生创办企业', category => category.includes('毕业生创办')],
    ['former-company', '团队前成员创办企业', category => category.includes('前成员创办')],
    ['company-case', '企业案例', category => category === '企业案例'],
    ['paper', '论文与研究成果', category => /论文|研究成果/.test(category)],
    ['prototype', '研究原型与工具', category => /工具|原型/.test(category)],
    ['research', '研究课题与主题', category => /课题|研究主题/.test(category)],
    ['lead', '方案线索', category => category === '方案线索'],
    ['other', '其他记录', () => true]
  ];
  const categoryOf = new Map(projects.map(n => [n.id, types.find(([, , matches]) => matches(n.category || ''))[0]]));
  const directionIds = new Map(data.nodes.map(n => [n.id, new Set([...(n.directionIds || []), ...(n.secondaryDirectionIds || []), n.primaryDirectionId].filter(Boolean))]));
  const peopleFor = new Map(directions.map(n => [n.id, new Set()]));
  const worksFor = new Map(directions.map(n => [n.id, new Set()]));
  for (const relation of data.relations || []) {
    if (relation.type === 'indexed-person') peopleFor.get(relation.from)?.add(relation.to);
    if (relation.type === 'primary') worksFor.get(relation.from)?.add(relation.to);
  }

  const scene = () => window.AtlasScene;
  const modes = {discipline:'学科', people:'教授', projects:'项目 / 成果'};
  const emptyRoster = () => ({query:'', group:'', section:'', direction:'', type:'', custom:false, scroll:0});
  let mode = 'discipline';
  let state = scene()?.getState?.() || {};
  let tree = {query:'', opened:new Set(), sections:new Set(), scroll:0};
  let rosters = {people:emptyRoster(), projects:emptyRoster()};
  let visibleKey = '';
  let selectionKey = '';
  let restoring = false;

  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }
  function button(className, text) {
    const el = element('button', className, text); el.type = 'button'; return el;
  }
  function symbol(name) {
    const path = {
      find:'<circle cx="10.5" cy="10.5" r="6.4"/><path d="m15.2 15.2 4.5 4.5"/>',
      close:'<path d="m6 6 12 12M18 6 6 18"/>',
      next:'<path d="m9 5 7 7-7 7"/>',
      clear:'<path d="M4 10a8 8 0 1 1 1 7M4 5v5h5"/>'
    }[name];
    const el = element('span', 'browse-icon');
    el.setAttribute('aria-hidden','true');
    el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
    return el;
  }
  const tabs = element('div', 'browse-tabs');
  tabs.setAttribute('role','tablist'); tabs.setAttribute('aria-label','浏览方式');
  const tabButtons = new Map();
  for (const [id, label] of Object.entries(modes)) {
    const tab = button('browse-tab', label);
    tab.id = 'browse-tab-'+id; tab.dataset.mode = id; tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls','browse-panel');
    tab.addEventListener('click', () => setMode(id));
    tab.addEventListener('keydown', event => {
      const keys = Object.keys(modes), at = keys.indexOf(id);
      let next;
      if (event.key === 'ArrowRight') next = keys[(at + 1) % keys.length];
      if (event.key === 'ArrowLeft') next = keys[(at + keys.length - 1) % keys.length];
      if (event.key === 'Home') next = keys[0];
      if (event.key === 'End') next = keys[keys.length - 1];
      if (next) { event.preventDefault(); setMode(next); tabButtons.get(next).focus(); }
    });
    tabs.append(tab); tabButtons.set(id,tab);
  }
  const panel = element('div', 'browse-panel'); panel.id = 'browse-panel'; panel.setAttribute('role','tabpanel');
  const searchBox = element('div','browse-search');
  const query = element('input'); query.type = 'search'; query.id = 'browse-query'; query.autocomplete = 'off';
  const clearQuery = button('browse-clear-query'); clearQuery.setAttribute('aria-label','清空搜索词'); clearQuery.append(symbol('close'));
  searchBox.append(symbol('find'), query, clearQuery);
  const facets = element('div','browse-facets');
  const status = element('div','browse-status');
  const summary = element('span'); summary.id = 'browse-count'; summary.setAttribute('aria-live','polite');
  const clearAll = button('browse-clear'); clearAll.append(symbol('clear'),document.createTextNode('清除筛选'));
  status.append(summary,clearAll);
  const list = element('div','browse-list'); list.id = 'browse-list'; list.setAttribute('aria-label','浏览结果');
  const outside = element('p','browse-outside'); outside.hidden = true;
  panel.append(searchBox,facets,status,outside,list); root.replaceChildren(tabs,panel);

  const current = () => mode === 'discipline' ? tree : rosters[mode];
  const allGroupDirections = group => group.sections.flatMap(section => section.directionIds);
  const closeMobile = () => {
    if (matchMedia('(max-width:820px)').matches) window.AtlasShellIndex?.close?.();
  };
  function publishVisible(ids) {
    const key = ids == null ? 'all' : 'ids:'+ids.join('|');
    if (key === visibleKey) return;
    visibleKey = key;
    scene()?.setVisibleResults?.(ids);
  }
  function syncScroll() { current().scroll = list.scrollTop; }
  list.addEventListener('scroll',syncScroll,{passive:true});
  function setQuery(value) {
    window.dispatchEvent(new CustomEvent('atlasmanual'));
    current().query = value; current().scroll = 0;
    if (mode !== 'discipline') rosters[mode].custom = true;
    render();
  }
  query.addEventListener('input', () => setQuery(query.value));
  query.addEventListener('keydown',event=>{
    if (!['Enter','ArrowDown'].includes(event.key) || event.isComposing) return;
    const first = list.querySelector('button');
    if (!first) return;
    event.preventDefault();
    if (event.key==='Enter' && mode!=='discipline') first.click(); else first.focus();
  });
  clearQuery.addEventListener('click', () => { setQuery(''); query.focus(); });
  clearAll.addEventListener('click', () => {
    window.dispatchEvent(new CustomEvent('atlasmanual'));
    if (mode === 'discipline') { tree.query = ''; tree.scroll = 0; }
    else { rosters[mode] = emptyRoster(); rosters[mode].custom = true; }
    render();
  });
  function scopeFromScene(roster) {
    if (roster.custom) return;
    const branch = membership.get(state.directionId);
    roster.group = branch?.group.id || (groupsById.has(state.disciplineId) ? state.disciplineId : '');
    roster.section = branch?.section.id || (sectionsById.has(state.sectionId) ? state.sectionId : '');
    roster.direction = records.get(state.directionId)?.kind === 'direction' ? state.directionId : '';
  }
  function setMode(value) {
    if (!modes[value] || value === mode) return;
    // Scene history captures the previous mode's live filters before emitting atlaschange.
    if (scene()?.setBrowseMode) scene().setBrowseMode(value);
    if (mode !== value) {syncScroll();mode=value;if (mode!=='discipline') scopeFromScene(rosters[mode]);render();}
  }
  function selectNode(id) {
    window.dispatchEvent(new CustomEvent('atlasmanual'));
    scene()?.go(id);
    closeMobile();
  }
  function renderHeader() {
    for (const [id, tab] of tabButtons) {
      tab.setAttribute('aria-selected',String(id === mode)); tab.tabIndex = id === mode ? 0 : -1;
    }
    panel.setAttribute('aria-labelledby','browse-tab-'+mode);
    const label = {discipline:'筛选学科与研究方向', people:'搜索教授姓名、英文名或方向', projects:'搜索成果、团队或应用场景'}[mode];
    query.setAttribute('aria-label',label); query.placeholder = label;
    if (query.value !== current().query) query.value = current().query;
    clearQuery.hidden = !query.value;
  }
  function emptyList() {
    const content = element('div','browse-empty');
    content.append(element('strong','',mode === 'discipline' ? '没有匹配的学科或方向' : '没有符合条件的记录'),element('span','','可缩短关键词或清除筛选。'));
    list.append(content);
  }

  function treeButton(id, title, note, color, level, expanded, active, activate) {
    const row = button('browse-tree-row browse-level-'+level);
    row.dataset.nodeId = id; row.style.setProperty('--branch',color || '#8bbcc5');
    const mark = element('i','browse-tree-mark'); mark.setAttribute('aria-hidden','true');
    const text = element('span','browse-tree-label');
    text.append(element('span','browse-row-title',title));
    if (note) text.append(element('small','browse-row-note',note));
    row.append(mark,text);
    if (expanded != null) {
      row.setAttribute('aria-expanded',String(expanded)); row.append(symbol('next'));
    }
    if (active) row.setAttribute('aria-current','true');
    row.addEventListener('click',activate);
    if (level === 'direction') {
      const enter = () => scene()?.setHoverDirection?.(id);
      const leave = () => scene()?.setHoverDirection?.(null);
      row.addEventListener('pointerenter',enter); row.addEventListener('pointerleave',leave);
      row.addEventListener('focus',enter); row.addEventListener('blur',leave);
    }
    return row;
  }
  function toggleBranch(group, section) {
    const id = section?.id || group.id;
    const opened = section ? tree.sections : tree.opened;
    const activeId = section ? state.sectionId : state.disciplineId;
    const origin = list.querySelector('[data-node-id="'+CSS.escape(id)+'"]');
    const restoreFocus = document.activeElement === origin;
    const atBranch = activeId === id && !state.directionId && (section || !state.sectionId);
    if (atBranch && opened.has(id)) {
      opened.delete(id);
    } else {
      window.dispatchEvent(new CustomEvent('atlasmanual'));
      if (section) scene()?.selectSection?.(id);
      else scene()?.selectDiscipline?.(id);
      tree.opened.add(group.id); opened.add(id);
    }
    render();
    if (restoreFocus) list.querySelector('[data-node-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});
  }
  function renderTree() {
    const term = tree.query.trim(), found = term
      ? new Set(index.search(term,{kinds:['discipline','section','direction']}).map(hit => hit.node.id))
      : null;
    let groupCount = 0, directionCount = 0;
    for (const group of groups) {
      const groupHit = !found || found.has(group.id);
      const branches = group.sections.map(section => ({
        section,
        ids:section.directionIds.filter(id => records.has(id) && (groupHit || found.has(section.id) || found.has(id)))
      })).filter(branch => branch.ids.length);
      if (!branches.length) continue;
      groupCount++;
      const ids = branches.flatMap(branch => branch.ids);
      directionCount += ids.length;
      const groupOpen = !!term || tree.opened.has(group.id);
      const unit = element('div','browse-branch');
      const peopleCount = new Set(ids.flatMap(id => [...(peopleFor.get(id)||[])])).size;
      unit.append(treeButton(group.id,group.title,ids.length+' 个方向 · '+peopleCount+' 位教师',group.color,'discipline',groupOpen,state.disciplineId === group.id,() => toggleBranch(group)));
      if (groupOpen) {
        const branchList = element('div','browse-children');
        for (const {section,ids:sectionIds} of branches) {
          const sectionOpen = !!term || tree.sections.has(section.id);
          branchList.append(treeButton(section.id,section.title,sectionIds.length+' 个方向',group.color,'section',sectionOpen,state.sectionId === section.id,() => toggleBranch(group,section)));
          if (sectionOpen) {
            for (const id of sectionIds) {
              const dir = records.get(id), peopleCount = peopleFor.get(id)?.size || 0, worksCount = worksFor.get(id)?.size || 0;
              const row = treeButton(id,dir.title,peopleCount+' 位教师 · '+worksCount+' 组课题与成果',group.color,'direction',null,state.directionId === id,() => selectNode(id));
              branchList.append(row);
            }
          }
        }
        unit.append(branchList);
      }
      list.append(unit);
    }
    summary.textContent = groupCount+' 个学科 · '+directionCount+' 个方向';
    clearAll.hidden = !term;
    if (!groupCount) emptyList();
  }

  function addSelect(id, title, options, value, change) {
    const control = element('label','browse-facet');
    const label = element('span','',title), select = element('select'); select.id = id;
    select.setAttribute('aria-label',title);
    for (const [key,name] of options) {
      const option = element('option','',name); option.value = key; select.append(option);
    }
    select.value = value; select.addEventListener('change',() => change(select.value));
    control.append(label,select); facets.append(control);
  }
  function changeFacet(name,value) {
    window.dispatchEvent(new CustomEvent('atlasmanual'));
    const f = rosters[mode]; f.custom = true; f.scroll = 0; f[name] = value;
    if (name === 'group') { f.section = ''; f.direction = ''; }
    render();
    const id = {group:'browse-discipline',direction:'browse-direction',type:'browse-project-type'}[name];
    if (id) document.getElementById(id)?.focus({preventScroll:true});
  }
  function renderFacets(f) {
    addSelect('browse-discipline','学科',[['','全部学科'],...groups.map(g=>[g.id,g.shortTitle || g.title])],f.group,id=>changeFacet('group',id));
    const dirs = f.section ? sectionsById.get(f.section)?.section.directionIds || [] : f.group ? allGroupDirections(groupsById.get(f.group)) : directions.map(n=>n.id);
    addSelect('browse-direction','研究方向',[['','全部方向'],...dirs.filter(id=>records.has(id)).map(id=>[id,records.get(id).title])],f.direction,id=>changeFacet('direction',id));
    if (mode === 'projects') {
      const used = new Set(categoryOf.values());
      addSelect('browse-project-type','条目类型',[['','全部类型'],...types.filter(([id])=>used.has(id)).map(([id,label])=>[id,label])],f.type,id=>changeFacet('type',id));
    }
    if (f.section && !f.direction) {
      const chip = button('browse-scope',sectionsById.get(f.section)?.section.title || '');
      chip.append(symbol('close')); chip.setAttribute('aria-label','取消分组筛选 '+chip.textContent);
      chip.onclick = () => changeFacet('section',''); facets.append(chip);
    }
  }
  function matchesFacets(n, f) {
    if (f.type && mode === 'projects' && categoryOf.get(n.id) !== f.type) return false;
    const dirs = directionIds.get(n.id);
    if (f.direction) return dirs?.has(f.direction);
    if (f.section) return [...(dirs || [])].some(id => membership.get(id)?.section.id === f.section);
    if (f.group) return [...(dirs || [])].some(id => membership.get(id)?.group.id === f.group);
    return true;
  }
  function recordCard(n, reason, searching) {
    const isPerson = n.kind === 'person';
    const row = button('browse-card'); row.dataset.nodeId = n.id;
    const primary = n.primaryDirectionId || n.directionIds?.[0];
    row.style.setProperty('--branch',membership.get(primary)?.group.color || '#83b9bf');
    const top = element('span','browse-card-heading'), title = element('strong','browse-card-name',n.title);
    top.append(title, symbol('next')); row.append(top);
    const type = isPerson ? n.identity || n.category || '职称待核验' : n.category || '类型待核验';
    if (isPerson) {
      if (n.nameEn && n.nameEn !== n.title) row.append(element('span','browse-card-alias',n.nameEn));
      row.append(element('span','browse-card-desc',[type,n.institution||n.affiliation].filter(Boolean).join(' · ')));
      const topics=taxonomy.facultyTopics?.[n.id]?.keywords;
      if (topics?.length) row.append(element('span','browse-card-topics',topics.slice(0,3).join(' · ')));
    } else {
      if (n.subtitle && n.title !== n.subtitle) row.append(element('span','browse-card-desc',n.subtitle));
      row.append(element('span','browse-card-type',type));
      const facts=element('span','browse-card-facts');
      for (const [label,value] of [['团队',n.team||'待补充'],['阶段',n.stage||'待核验']]) {
        const info=element('span','browse-fact-value',value); info.title=value;
        facts.append(element('small','',label),info);
      }
      row.append(facts);
    }
    const relevant = searching && reason && typeof reason === 'string' ? reason : records.get(primary)?.title;
    if (relevant && relevant !== n.title && relevant !== n.subtitle) row.append(element('span','browse-card-context',relevant));
    if (state.selectedId === n.id) row.setAttribute('aria-current','true');
    row.onclick = () => selectNode(n.id);
    return row;
  }
  function renderRoster() {
    const f = rosters[mode], source = mode === 'people' ? people : projects;
    renderFacets(f);
    const hasFilter = !!(f.group || f.section || f.direction || f.type || f.query.trim());
    const candidates = source.filter(n=>matchesFacets(n,f)).map(n=>n.id);
    const result = index.search(f.query,{kinds:[mode === 'people' ? 'person' : 'project'],ids:new Set(candidates)});
    for (const {node,reason} of result) list.append(recordCard(node,reason,!!f.query.trim()));
    const active=records.get(state.selectedId);
    if(hasFilter && active?.kind===(mode==='people'?'person':'project') && !result.some(hit=>hit.node.id===active.id)){
      outside.textContent='当前查看的“'+active.title+'”在筛选范围外。';
      outside.hidden=false;
    }
    summary.textContent = (hasFilter ? result.length+' / '+source.length : String(source.length))+(mode==='people' ? ' 位教师' : ' 组课题与成果');
    clearAll.hidden = !hasFilter;
    if (!result.length) emptyList();
    return hasFilter ? result.map(hit=>hit.node.id) : null;
  }
  function render(updatePlot=true) {
    const targetScroll = current().scroll;
    renderHeader(); facets.replaceChildren(); list.replaceChildren();outside.hidden=true;
    facets.hidden = mode === 'discipline';
    let plotIds = null;
    if (mode === 'discipline') renderTree(); else plotIds = renderRoster();
    list.scrollTop = targetScroll;
    if (updatePlot) publishVisible(plotIds);
  }

  function applyScene(next) {
    const previous=state;
    state = {...state,...next};
    const child = membership.get(state.directionId);
    const pathChanged=!selectionKey || state.disciplineId!==previous.disciplineId || state.sectionId!==previous.sectionId || state.directionId!==previous.directionId;
    if(pathChanged){
      if (state.disciplineId || child) tree.opened.add(state.disciplineId || child.group.id);
      if (state.sectionId || child) tree.sections.add(state.sectionId || child.section.id);
    }
    const modeChanged=modes[state.browseMode] && state.browseMode !== mode;
    if (modeChanged) {
      syncScroll(); mode = state.browseMode;
    }
    if (mode !== 'discipline' && !state.selectedId && (modeChanged || pathChanged)) scopeFromScene(rosters[mode]);
    const key = JSON.stringify([mode,state.disciplineId,state.sectionId,state.directionId,state.selectedId,rosters[mode]?.group,rosters[mode]?.direction]);
    if (selectionKey === key) return;
    selectionKey = key;
    render(!restoring);
    if (state.selectedId && state.selectedId!==previous.selectedId && list.clientHeight) {
      list.querySelector('.browse-card[aria-current]')?.scrollIntoView({block:'nearest'});
    }
  }
  window.addEventListener('atlaschange',event=>applyScene(event.detail||{}));
  window.addEventListener('atlashover',event=>{
    const id = event.detail?.directionId || '';
    for (const row of list.querySelectorAll('.browse-level-direction')) row.classList.toggle('browse-hover',row.dataset.nodeId===id);
  });
  function snapshot() {
    syncScroll();
    return {mode,tree:{query:tree.query,opened:[...tree.opened],sections:[...tree.sections],scroll:tree.scroll},people:{...rosters.people},projects:{...rosters.projects}};
  }
  function restore(saved) {
    if (!saved || !modes[saved.mode]) return;
    restoring = true;
    try {
      mode = saved.mode;
      const t = saved.tree || {};
      tree = {query:t.query||'',opened:new Set(t.opened||[]),sections:new Set(t.sections||[]),scroll:t.scroll||0};
      rosters = {people:{...emptyRoster(),...saved.people},projects:{...emptyRoster(),...saved.projects}};
      selectionKey = ''; render();
    } finally {restoring = false;}
  }
  function reset() {
    mode='discipline';tree={query:'',opened:new Set(),sections:new Set(),scroll:0};
    rosters={people:emptyRoster(),projects:emptyRoster()};
    selectionKey='';render();
  }
  window.AtlasBrowse = {
    setMode, snapshot, restore, reset, getState:snapshot,
    focusSearch(){query.focus({preventScroll:true});},
    open(value){window.AtlasShellIndex?.open?.();if(value)setMode(value);query.focus({preventScroll:true});}
  };
  applyScene(state);
})();
