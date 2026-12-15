/* Personal additions are stored as inputs, never as rendered nodes or executable code.
   Rebuild a fresh graph on boot so deleting all additions restores the published data. */
(() => {
  'use strict';

  const atlas = window.LAYER_ATLAS;
  const taxonomy = window.ATLAS_TAXONOMY;
  if (!atlas || !taxonomy) return;

  const format = 'hkust-cse.local-records';
  const storageKey = format + '.v1';
  const original = new Map(atlas.nodes.map(node => [node.id, node]));
  const categories = Object.freeze([
    '学生团队项目', '学生团队科研 · 评测工具', '学生团队科研', '研究成果', '研究论文',
    '研究原型', '研究工具', '研究课题', '毕业生创办企业', '团队前成员创办企业', '企业案例', '方案线索'
  ]);
  const sharedFields = [
    'id', 'kind', 'title', 'directionIds', 'summary', 'sourceTitle', 'sourceUrl', 'status', 'links', 'updatedAt'
  ];
  const fields = {
    person: [...sharedFields, 'nameEn', 'identity', 'institution', 'keywords'],
    project: [...sharedFields, 'category', 'stage', 'team', 'subtitle']
  };
  const copy = value => JSON.parse(JSON.stringify(value));
  const nameKey = name => name.normalize('NFKC').toLowerCase().replace(/\s+/gu, '');
  const maxBytes = 1.5 * 1024 * 1024;
  let rows = [];
  let snapshot = null;
  let error = '';

  function check(valid, message) {
    if (!valid) throw new Error(message);
  }

  function checkObject(input, allowed) {
    check(input && typeof input === 'object' && Object.getPrototypeOf(input) === Object.prototype,
      '资料格式有误，请使用本网站导出的备份。');
    check(Object.keys(input).every(name => allowed.includes(name)), '资料中含有无法识别的字段。');
  }

  function text(value = '', label, limit, required = false) {
    check(typeof value === 'string', label + '应为文字。');
    const clean = value.trim();
    check(!required || clean, '请填写' + label + '。');
    check(clean.length <= limit, label + '最多可填写 ' + limit + ' 个字符。');
    check(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]|<\/?[a-z!][^>]*>/iu.test(clean),
      label + '请使用纯文本。');
    return clean;
  }

  function sourceUrl(value) {
    const raw = text(value, '来源链接', 1500);
    if (!raw) return '';
    const message = '请输入完整的 http 或 https 来源链接。';
    check(/^https?:\/\/[^/]/i.test(raw) && !/[\s<>"\\]/u.test(raw), message);
    let url;
    try { url = new URL(raw); } catch { throw new Error(message); }
    check(url.hostname && !url.username && !url.password, message);
    return raw;
  }

  function validateRecord(input) {
    check(input?.kind === 'person' || input?.kind === 'project', '请选择教授或项目。');
    checkObject(input, fields[input.kind]);
    const {id, kind, directionIds, status = 'pending', links = [], updatedAt} = input;
    check(typeof id === 'string' && /^local-(person|project)-[a-f0-9]{32}$/.test(id) &&
      id.startsWith('local-' + kind + '-'), '补录编号无效。');
    check(typeof updatedAt === 'string' && Number.isFinite(Date.parse(updatedAt)) &&
      new Date(updatedAt).toISOString() === updatedAt, '补录日期无效。');
    check(Array.isArray(directionIds) && directionIds.length && directionIds.length <= 20 &&
      directionIds.every(dir => original.get(dir)?.kind === 'direction') &&
      new Set(directionIds).size === directionIds.length, '请选择有效且不重复的研究方向。');
    check(['pending', 'stated_in_source', 'verified'].includes(status), '核验状态无效。');
    check(Array.isArray(links) && links.length <= 50, '每条记录可关联至多 50 个对象。');
    const record = {
      id, kind, updatedAt, status,
      title: text(input.title, kind === 'person' ? '教授姓名' : '项目名称', 100, true),
      directionIds: directionIds.slice(),
      summary: text(input.summary, '简介', 1200),
      sourceTitle: text(input.sourceTitle, '来源说明', 240),
      sourceUrl: sourceUrl(input.sourceUrl),
      links: links.map(link => {
        checkObject(link, ['id', 'role']);
        return {id: text(link.id, '关联对象', 128, true), role: text(link.role, '角色', 60, true)};
      })
    };
    check(record.sourceTitle || record.sourceUrl || (status === 'pending' && !links.length),
      '关联人员或项目、标记有材料或已核验时，请填写来源说明或链接。');
    if (kind === 'person') {
      const words = input.keywords ?? [];
      check(Array.isArray(words) && words.length <= 20, '研究关键词最多 20 个。');
      record.keywords = [...new Set(words.map(word => text(word, '关键词', 50, true)))];
      record.nameEn = text(input.nameEn, '英文名', 100);
      record.identity = text(input.identity, '职称', 64);
      record.institution = text(input.institution, '所在机构', 150);
    } else {
      record.category = input.category ?? '方案线索';
      check(categories.includes(record.category), '请选择有效的项目类型。');
      record.stage = text(input.stage, '当前阶段', 200);
      record.team = text(input.team, '团队', 400);
      record.subtitle = text(input.subtitle, '副标题', 160);
    }
    return record;
  }

  // Validate the final set so records may reference later items in a backup.
  function checkGraph(records) {
    const all = new Map(original);
    const names = new Set();
    for (const node of original.values()) {
      if (!['person', 'project'].includes(node.kind)) continue;
      for (const name of [node.title, node.shortTitle, node.nameEn]) {
        if (name) names.add(node.kind + ':' + nameKey(name));
      }
    }
    for (const record of records) {
      check(!all.has(record.id), '补录编号重复，请检查备份。');
      all.set(record.id, record);
      const keys = new Set([record.title, record.nameEn].filter(Boolean).map(name => record.kind + ':' + nameKey(name)));
      for (const key of keys) {
        check(!names.has(key), '已有同名条目“' + record.title + '”，请核对或在名称中加以区分。');
        names.add(key);
      }
    }
    const pairs = new Set();
    for (const record of records) {
      const targetKind = record.kind === 'person' ? 'project' : 'person';
      for (const link of record.links) {
        const other = all.get(link.id);
        check(other?.kind === targetKind, '“' + record.title + '”有失效的关联对象，请检查资料。');
        const pair = [record.id, other.id].sort().join(':');
        check(!pairs.has(pair), '“' + record.title + '”和“' + other.title + '”已有关联，请在最初添加关系的记录里维护。');
        pairs.add(pair);
      }
    }
  }

  function checkSize(raw) {
    check(typeof raw === 'string' && raw.length <= maxBytes && new TextEncoder().encode(raw).length <= maxBytes,
      '资料包超过 1.5 MB，请缩减后再试。');
  }

  function parse(raw) {
    checkSize(raw);
    let bundle;
    try { bundle = JSON.parse(raw); } catch { throw new Error('无法读取 JSON，请检查文件是否完整。'); }
    checkObject(bundle, ['format', 'version', 'records']);
    check(bundle.format === format && bundle.version === 1 && Array.isArray(bundle.records), '请选择本图谱导出的第 1 版补录备份。');
    return bundle.records.map(validateRecord);
  }

  function encode(records) {
    const raw = JSON.stringify({format, version: 1, records});
    checkSize(raw);
    return raw;
  }

  function read() {
    try { return window.localStorage.getItem(storageKey); }
    catch { throw new Error('此浏览器无法读取本机补录，请检查站点存储权限。'); }
  }

  function checkFresh() {
    if (error) throw new Error(error);
    check(read() === snapshot, '本机资料已在其他页面更新，请刷新后再修改。');
  }

  function commit(records) {
    checkGraph(records);
    const raw = encode(records);
    // Stage everything before the single storage write. A failed write leaves
    // both the stored data and this page's working copy intact.
    checkFresh();
    try { window.localStorage.setItem(storageKey, raw); }
    catch { throw new Error('本机保存失败，请检查浏览器存储权限或可用空间。'); }
    window.AtlasGuide?.track('records', rows, records);
    snapshot = raw;
    rows = records;
  }

  function save(input) {
    const next = rows.slice();
    const change = Boolean(input?.id);
    let slot = next.length;
    let id = input?.id;
    if (change) {
      slot = rows.findIndex(row => row.id === id);
      check(slot >= 0 && input.kind === rows[slot].kind, '只能修改本机补录的同类记录。');
      check(!input.updatedAt || input.updatedAt === rows[slot].updatedAt, '该记录已更新，请重新打开。');
    } else {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      id = 'local-' + input?.kind + '-' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    }
    const saved = validateRecord({...input, id, updatedAt: new Date().toISOString()});
    next[slot] = saved;
    commit(next);
    return copy(saved);
  }

  function remove(id) {
    check(rows.some(row => row.id === id), '只能删除本机补录的记录。');
    const next = rows.filter(row => row.id !== id).map(row => {
      const links = row.links.filter(link => link.id !== id);
      if (links.length === row.links.length) return row;
      return {...row, links, updatedAt: new Date().toISOString()};
    });
    commit(next);
  }

  function merge(raw, write) {
    checkFresh();
    const batch = parse(raw);
    const current = new Map(rows.map(row => [row.id, row]));
    const next = rows.slice();
    const ids = new Set();
    for (const record of batch) {
      check(!ids.has(record.id), '备份中存在重复的记录编号。');
      ids.add(record.id);
      const existing = current.get(record.id);
      if (!existing) next.push(record);
      else check(JSON.stringify(existing) === JSON.stringify(record),
        '备份中的“' + record.title + '”与本机版本冲突，请先核对。');
    }
    const added = next.length - rows.length;
    if (write && added) commit(next);
    else {
      checkGraph(next);
      encode(next);
    }
    return {added, skipped: batch.length - added};
  }

  function nodeFor(record) {
    const isPerson = record.kind === 'person';
    const statusText = {pending: '待核验', stated_in_source: '补录来源记载', verified: '录入人已核验'};
    const sources = [];
    if (record.sourceTitle || record.sourceUrl) {
      const source = {title: '本机补录 · ' + (record.sourceTitle || new URL(record.sourceUrl).hostname)};
      if (record.sourceUrl) source.url = record.sourceUrl;
      sources.push(source);
    }
    const identity = record.identity || '待核验';
    const node = {
      id: record.id, kind: record.kind, local: true, localUpdatedAt: record.updatedAt,
      title: record.title, shortTitle: record.title, summary: record.summary || '待补充',
      subtitle: isPerson ? identity : record.subtitle,
      aliases: [record.title, record.nameEn, record.subtitle].filter(Boolean),
      status: record.status, verificationStatus: record.status, sources,
      category: isPerson ? identity : record.category, stage: record.stage || '待核验',
      domainId: original.get(record.directionIds[0]).domainId,
      primaryDirectionId: record.directionIds[0], directionIds: record.directionIds.slice(),
      personIds: [], projectIds: [], representativePersonIds: [], representativeProjectIds: [],
      mappingNote: '由录入人选择所属方向。'
    };
    if (record.status === 'verified') node.checkedAt = record.updatedAt.slice(0, 10);
    if (isPerson) {
      node.nameCn = record.title;
      node.nameEn = record.nameEn;
      node.identity = identity;
      node.identityStatus = statusText[record.status];
      node.institution = record.institution;
    } else {
      node.team = record.team;
      node.secondaryDirectionIds = record.directionIds.slice(1);
    }
    return node;
  }

  function materialize(records) {
    const data = copy(atlas);
    const topics = {...taxonomy.facultyTopics};
    const nodes = new Map(data.nodes.map(n => [n.id, n]));
    const stats = data.stats;
    function addEdge(type, from, to, label, evidence, author) {
      data.relations.push({
        id: [type, from.id, to.id].join(':'), type, from: from.id, to: to.id,
        local: true, status: author.status, verificationStatus: author.status,
        sources: author.sources, label, evidence
      });
      stats.relationTypes[type]++;
    }
    for (const record of records) {
      const node = nodeFor(record);
      data.nodes.push(node);
      nodes.set(node.id, node);
      const person = node.kind === 'person';
      if (person) topics[node.id] = {summary: node.summary, keywords: record.keywords.slice()};
      stats[node.kind]++;
      stats[person ? 'people' : 'projects']++;
      for (const [i, id] of node.directionIds.entries()) {
        const direction = nodes.get(id);
        const domain = nodes.get(direction.domainId);
        const type = person ? 'indexed-person' : i === 0 ? 'primary' : 'secondary';
        const key = person ? 'personIds' : i === 0 ? 'projectIds' : 'secondaryProjectIds';
        const label = person ? '补录人员归类' : i === 0 ? '补录主要方向' : '补录交叉方向';
        direction[key].push(node.id);
        if (!domain[key].includes(node.id)) domain[key].push(node.id);
        addEdge(type, direction, node, label, '录入人将“' + node.title + '”归入“' + direction.title + '”。', node);
      }
    }
    for (const record of records) {
      const owner = nodes.get(record.id);
      for (const link of record.links) {
        const other = nodes.get(link.id);
        const person = owner.kind === 'person' ? owner : other;
        const project = owner.kind === 'project' ? owner : other;
        person.projectIds.push(project.id);
        project.personIds.push(person.id);
        const evidence = '本机补录 · ' + person.title + '与“' + project.title + '”的关系为“' + link.role + '”。';
        addEdge('person-project', person, project, link.role, evidence, owner);
      }
    }
    for (const n of data.nodes) {
      n.counts = {people: n.personIds.length, projects: n.projectIds.length, directions: n.directionIds.length};
      if (n.local) {
        n.representativePersonIds = n.personIds.slice(0, 2);
        n.representativeProjectIds = n.projectIds.slice(0, 2);
      }
    }
    stats.nodes = data.nodes.length;
    stats.relations = data.relations.length;
    window.LAYER_ATLAS = data;
    window.ATLAS_TAXONOMY = {...taxonomy, facultyTopics: topics};
  }

  try {
    snapshot = read();
    if (snapshot !== null) {
      const stored = parse(snapshot);
      checkGraph(stored);
      if (stored.length) materialize(stored);
      rows = stored;
    }
  } catch (cause) {
    error = '本机补录读取失败。' + cause.message;
  }
  window.AtlasRecords = Object.freeze({
    categories, error,
    list: () => copy(rows),
    save, remove,
    exportJSON() { checkFresh(); return encode(rows); },
    previewImport: raw => merge(raw, false),
    importJSON: raw => merge(raw, true).added
  });
})();
