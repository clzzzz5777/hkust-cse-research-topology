/* Private working records are independent of AtlasRecords, the public search
   catalogue and the renderer. Only IDs refer back to the research atlas. */
(() => {
  'use strict';

  const format = 'hkust-cse.deals';
  const version = 1;
  const storageKey = format + '.v' + version;
  const maxBytes = 2 * 1024 * 1024;
  const stages = Object.freeze(['新线索', '初筛中', '已约谈', '深度评估', '投资决策', '已归档']);
  const origins = Object.freeze(['外部征集', '资料库发掘']);
  const decisions = Object.freeze(['待决策', '暂缓', '不投', '拟投', '已投资']);
  const screening = Object.freeze([
    {key:'teamType', label:'团队构成', options:['待核验','科研团队','创业团队','企业团队','联合团队','师生共同参与','学生独立团队','其他团队'], evidence:'teamEvidence', hint:'成员名单、各自角色及核实日期'},
    {key:'grantStatus', label:'政府资助', options:['待核验','申请中','已获资助','确认未获资助'], evidence:'grantEvidence', hint:'计划名称、获批公告或核实记录'},
    {key:'companyStatus', label:'公司注册', options:['待核验','筹备中','已注册','确认未注册'], evidence:'companyEvidence', hint:'公司全称、注册号或核实记录'},
    {key:'publicationStatus', label:'论文发表', options:['待核验','预印本','已录用','已发表','确认未发表'], evidence:'publicationEvidence', hint:'论文题名、期刊或会议、链接或核实记录'}
  ]);
  // The editor and the private project memo share the same ordered fields.
  const researchFields = Object.freeze([
    {key:'roundValuation', label:'轮次及估值', group:'项目基本信息'},
    {key:'presenter', label:'汇报人', group:'项目基本信息'},
    {key:'reviewer', label:'评分人', group:'项目基本信息'},
    {key:'reviewDate', label:'评分日期', group:'项目基本信息'},
    {key:'productPricing', label:'产品指标及售价', group:'一、主营业务描述'},
    {key:'barriers', label:'技术壁垒', group:'一、主营业务描述'},
    {key:'production', label:'生产能力', group:'一、主营业务描述'},
    {key:'customers', label:'主要客户', group:'一、主营业务描述'},
    {key:'roadmap', label:'后续规划', group:'一、主营业务描述'},
    {key:'forecast', label:'财务预测', group:'一、主营业务描述'},
    {key:'marketSize', label:'市场规模', group:'二、市场与壁垒'},
    {key:'techPath', label:'技术路径', group:'二、市场与壁垒'},
    {key:'competition', label:'竞争格局', group:'二、市场与壁垒'},
    {key:'capitalUse', label:'融资规模、估值与资金用途', group:'三、交易动态与估值'},
    {key:'exits', label:'历史融资与退出对标', group:'三、交易动态与估值'},
    {key:'strengths', label:'投资亮点', group:'四、投资亮点与风险'},
    {key:'risks', label:'投资风险', group:'四、投资亮点与风险'},
    {key:'researchSource', label:'资料来源', group:'四、投资亮点与风险'},
    {key:'investmentOpinion', label:'投资意见', group:'投资与孵化意见'},
    {key:'incubationOpinion', label:'孵化意见', group:'投资与孵化意见'}
  ]);
  const priorities = Object.freeze(['普通', '重点', '紧急']);
  const studentStatuses = Object.freeze(['待核验', '已确认港科大学生', '其他身份']);
  const validationStatuses = Object.freeze(['待核验', '已验证']);
  const ipStatuses = Object.freeze(['待核验', '申请中', '已授权', '无需专利']);
  const bpStatuses = Object.freeze(['待补充', '待索取', '已收到', '已审阅']);
  const contactStatuses = Object.freeze(['待核验', '待联系', '已联系', '已确认合作']);
  const reserveStatuses = Object.freeze(['未确认', '已确认入储', '已确认孵化']);
  const seedRounds=Object.freeze(['待核验','种子轮','种子前轮','天使轮','其他轮次','尚未启动融资']);
  const trialLevels=Object.freeze(['待核验','尚无外部试用','试用中','已有外部试用反馈']);
  const choices = {
    seedRound:seedRounds, trialLevel:trialLevels,
    stage: stages, origin: origins, decision: decisions,
    ...Object.fromEntries(screening.map(item => [item.key, item.options])),
    priority: priorities, studentStatus: studentStatuses, ipStatus: ipStatuses,
    validationStatus: validationStatuses,
    bpStatus: bpStatuses, contactStatus: contactStatuses, reserveStatus: reserveStatuses
  };
  const limits = Object.freeze({
    ...Object.fromEntries(researchFields.map(item => [item.key, 4000])),
    roundValuation: 300, presenter: 100, reviewer: 100, reviewDate: 10,
    ...Object.fromEntries(screening.map(item => [item.evidence, 1000])),
    seedSource: 1000, trialSource: 1000,
    interview: 3000, assessment: 3000, decisionEvidence: 1500, reviewCard: 16000,
    title: 100, summary: 1200, team: 400, contact: 240, source: 240, owner: 80,
    nextStep: 500, studentInfo: 500, teamStage: 200, needs: 1000, evidence: 1500,
    evidenceUrl: 1500, bpUrl: 1500, patentUrl: 1500, funding: 500, patentNo: 300,
    rightsHolder: 300, milestone: 1000, notes: 3000, contactEvidence: 1000,
    reserveEvidence: 1000, studentEvidence: 1000, patentEvidence: 1000, note: 1500
  });
  const descriptions = {
    ...Object.fromEntries(researchFields.map(item => [item.key, item.label])),
    ...Object.fromEntries(screening.map(item => [item.evidence, item.label + '依据'])),
    seedSource:'融资轮次依据', trialSource:'外部试用依据',
    interview: '访谈记录', assessment: '投研评估', decisionEvidence: '决策依据', reviewCard: '项目评分',
    title: '项目名称', summary: '项目简介', team: '团队', contact: '联系方式', source: '来源',
    owner: '负责人', nextStep: '下一步', studentInfo: '核心成员与分工', teamStage: '项目阶段',
    needs: '资源需求', evidence: '验证依据', evidenceUrl: '证据链接', bpUrl: 'BP 链接',
    patentUrl: '专利链接', funding: '融资情况', patentNo: '专利号', rightsHolder: '权属人',
    milestone: '孵化条件', notes: '备注', contactEvidence: '教授联系依据',
    reserveEvidence: '入储或孵化依据', studentEvidence: '学生身份依据',
    patentEvidence: '专利及权属依据', note: '跟进记录'
  };
  const linkTypes = {projectId: 'project', directionId: 'direction', personId: 'person'};
  const dataFields = Object.keys(limits).filter(key => key !== 'note');
  const recordKeys = [
    'id', 'createdAt', 'updatedAt', 'timeline', 'dueDate', 'decisionDate',
    ...dataFields, ...Object.keys(linkTypes), ...Object.keys(choices)
  ];
  const activityKeys = ['at', 'note', 'stage', 'owner', 'nextStep', 'dueDate'];
  const clone = object => JSON.parse(JSON.stringify(object));
  let snapshot = null;
  let rows = [];
  let error = '';

  function requireValue(valid, message) {
    if (!valid) throw new Error(message);
  }

  function validateKeys(input, allowed) {
    requireValue(input && typeof input === 'object' && Object.getPrototypeOf(input) === Object.prototype &&
      Object.keys(input).every(key => allowed.includes(key)), '项目数据格式有误，请核对文件和字段。');
  }

  function text(key, value = '') {
    const name = descriptions[key];
    requireValue(typeof value === 'string', name + '应为文字。');
    const clean = value.trim();
    requireValue(clean.length <= limits[key], name + '最多可填写 ' + limits[key] + ' 个字符。');
    requireValue(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]|<\/?[a-z!][^>]*>/iu.test(clean),
      name + '请使用纯文本。');
    if (clean && key.endsWith('Url')) {
      const message = name + '须为完整的 http 或 https 网址。';
      requireValue(/^https?:\/\/[^/]/i.test(clean) && !/[\s<>"\\]/u.test(clean), message);
      let url;
      try { url = new URL(clean); } catch { throw new Error(message); }
      requireValue(url.hostname && !url.username && !url.password, message);
    }
    return clean;
  }

  function dueDate(value = '', field = '跟进日期') {
    if (value === '') return '';
    requireValue(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value, '请填写有效的' + field + '。');
    return value;
  }

  function timestamp(value) {
    requireValue(typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
      value.length === 24 && new Date(value).toISOString() === value, '项目时间格式无效。');
    return value;
  }

  function choice(key, value = choices[key][0]) {
    requireValue(choices[key].includes(value), '项目阶段或状态不在可选范围内。');
    return value;
  }

  function validateActivity(entry) {
    validateKeys(entry, activityKeys);
    return {
      at: timestamp(entry.at), note: text('note', entry.note), stage: entry.stage === '孵化中' ? entry.stage : choice('stage', entry.stage),
      owner: text('owner', entry.owner), nextStep: text('nextStep', entry.nextStep), dueDate: dueDate(entry.dueDate)
    };
  }

  function validateFields(input, previous, restoring = false) {
    const data = {};
    for (const key of dataFields) data[key] = text(key, input[key]);
    requireValue(data.title, '请填写项目名称。');
    data.dueDate = dueDate(input.dueDate);
    data.decisionDate = dueDate(input.decisionDate, '决策日期');
    data.reviewDate = dueDate(data.reviewDate, '评分日期');
    for (const key in choices) data[key] = choice(key, input[key]);
    for (const item of screening) {
      if (data[item.key] !== '待核验') {
        requireValue(data[item.evidence], '请填写' + item.label + '的信息来源。');
      }
    }
    if (data.seedRound !== '待核验') requireValue(data.seedSource, '请填写融资轮次依据。');
    if (data.trialLevel !== '待核验') requireValue(data.trialSource, '请填写外部试用依据。');
    if (data.reviewCard) window.AtlasScoring?.validate(data.reviewCard);
    if (data.decision !== '待决策') {
      requireValue(data.stage === '投资决策' || data.stage === '已归档',
        '请先将当前阶段调整为投资决策或已归档。');
      requireValue(data.decisionDate && data.decisionEvidence, '请填写决策日期与决策依据。');
      if (!restoring) {
        requireValue(data.decisionDate <= new Date().toLocaleDateString('sv-SE'), '决策日期不能晚于今天。');
      }
    }
    for (const [key, kind] of Object.entries(linkTypes)) {
      const id = input[key] ?? '';
      if (id) {
        // Keep unresolved links when the related local atlas entry is absent
        // on another device, but never resolve a stale ID by a name match.
        const target = window.AtlasIndex?.records.get(id);
        requireValue(typeof id === 'string' && /^[a-z0-9-]{1,128}$/i.test(id) &&
          (target ? target.kind === kind : restoring || previous?.[key] === id), '关联资料无效，请重新选择。');
      }
      requireValue(typeof id === 'string', '关联编号无效。');
      data[key] = id;
    }
    if (data.studentStatus === '已确认港科大学生') {
      requireValue(data.studentEvidence, '请填写确认港科大学生身份的依据。');
    }
    if (data.validationStatus === '已验证') {
      requireValue(data.evidence || data.evidenceUrl, '请填写技术验证依据或证明链接。');
    }
    if (['申请中', '已授权'].includes(data.ipStatus)) {
      requireValue(data.patentNo && (data.patentUrl || data.patentEvidence), '请填写申请号或专利号，以及专利链接或专利及权属依据。');
    }
    if (['已联系', '已确认合作'].includes(data.contactStatus)) {
      requireValue(data.personId && data.contactEvidence, '请关联教授并填写联系或合作依据。');
    }
    if (data.reserveStatus !== '未确认') {
      requireValue(data.reserveEvidence, '请填写基金团队确认入储或孵化的依据。');
    }
    return data;
  }

  function restoreRecord(input) {
    validateKeys(input, recordKeys);
    requireValue(typeof input.id === 'string' && /^deal-[a-f0-9]{32}$/.test(input.id), '项目编号无效。');
    const createdAt = timestamp(input.createdAt);
    const updatedAt = timestamp(input.updatedAt);
    requireValue(Array.isArray(input.timeline) && input.timeline.length, '备份缺少项目跟进记录。');
    const timeline = input.timeline.map(validateActivity);
    // Keep the original event history. A legacy incubation entry is awaiting
    // a decision unless the team explicitly records a subsequent outcome.
    const legacyStage = input.stage === '孵化中';
    requireValue(!legacyStage || !input.decision || input.decision === '待决策', '旧版孵化记录须重新核验投资决策。');
    const origin = /^(研究图谱|本机补录|教授名录|专利线索) · /.test(input.source) ? '资料库发掘' : '外部征集';
    const data = validateFields({
      ...input, origin: input.origin ?? origin,
      stage: legacyStage ? '投资决策' : input.stage
    }, null, true);
    requireValue(timeline[0].at === updatedAt && timeline.at(-1).at === createdAt &&
      timeline.every((event, i) => !i || event.at < timeline[i - 1].at) &&
      data.stage === (timeline[0].stage === '孵化中' ? '投资决策' : timeline[0].stage) &&
      ['owner', 'nextStep', 'dueDate'].every(key => data[key] === timeline[0][key]),
      '跟进记录与项目状态不一致，请核对备份文件。');
    return {id: input.id, createdAt, updatedAt, ...data, timeline};
  }

  function unique(records) {
    const ids = new Set();
    const names = new Set();
    const projects = new Set();
    for (const row of records) {
      const name = row.title.normalize('NFKC').toLowerCase().replace(/\s+/gu, '');
      requireValue(!ids.has(row.id), '备份中存在重复的项目编号。');
      requireValue(!names.has(name), '已有同名项目“' + row.title + '”，请打开原记录继续跟进。');
      requireValue(!row.projectId || !projects.has(row.projectId), '该成果已有跟进记录，请打开原项目。');
      ids.add(row.id);
      names.add(name);
      if (row.projectId) projects.add(row.projectId);
    }
  }

  function checkSize(raw) {
    requireValue(typeof raw === 'string' && raw.length <= maxBytes && new TextEncoder().encode(raw).length <= maxBytes,
      '项目备份超出 2 MB 限制，请缩减资料后重试。');
  }

  function decode(raw) {
    checkSize(raw);
    let bundle;
    try { bundle = JSON.parse(raw); } catch { throw new Error('无法解析项目备份，请核对文件。'); }
    validateKeys(bundle, ['format', 'version', 'deals']);
    requireValue(bundle.format === format && bundle.version === version && Array.isArray(bundle.deals),
      '请选择本项目库导出的第 1 版备份。');
    const records = bundle.deals.map(restoreRecord);
    unique(records);
    return records;
  }

  function encode(records) {
    unique(records);
    const raw = JSON.stringify({format, version, deals: records});
    checkSize(raw);
    return raw;
  }

  function read() {
    try { return window.localStorage.getItem(storageKey); }
    catch { throw new Error('无法读取本机项目，请检查站点存储权限。'); }
  }

  function checkFresh() {
    if (error) throw new Error(error);
    requireValue(read() === snapshot, '项目库已在其他页面更新，请刷新后再操作。');
  }

  function commit(next) {
    const raw = encode(next);
    checkFresh();
    try { window.localStorage.setItem(storageKey, raw); }
    catch { throw new Error('项目保存失败，请检查可用空间与站点存储权限。'); }
    window.AtlasGuide?.track('deals', rows, next);
    rows = next;
    snapshot = raw;
  }

  function newId() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return 'deal-' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  }

  function save(input, note = '') {
    validateKeys(input, recordKeys);
    const previous = input.id ? rows.find(row => row.id === input.id) : null;
    requireValue(!input.id || previous, '找不到要修改的项目，请刷新后重试。');
    requireValue(!input.updatedAt || previous?.updatedAt === input.updatedAt, '项目已有更新，请重新打开。');
    const data = validateFields({...previous, ...input}, previous);
    const id = previous?.id || newId();
    const now = Math.max(Date.now(), previous ? Date.parse(previous.updatedAt) + 1 : 0);
    const updatedAt = new Date(now).toISOString();
    const createdAt = previous?.createdAt || updatedAt;
    const change = !previous ? '收录项目线索' : previous.stage !== data.stage ?
      previous.stage + ' → ' + data.stage : '更新项目资料';
    const decisionChange = (previous?.decision || '待决策') !== data.decision
      ? ' · 决策' + data.decision + (data.decisionDate ? '（' + data.decisionDate + '）' : '') : '';
    const activity = {
      at: updatedAt, note: text('note', note) || change + decisionChange, stage: data.stage,
      owner: data.owner, nextStep: data.nextStep, dueDate: data.dueDate
    };
    const timeline = [activity, ...(previous?.timeline || [])];
    const saved = {id, createdAt, updatedAt, ...data, timeline};
    commit(previous ? rows.map(row => row.id === id ? saved : row) : [saved, ...rows]);
    return clone(saved);
  }

  function remove(id) {
    const next = rows.filter(row => row.id !== id);
    requireValue(next.length !== rows.length, '找不到要删除的项目。');
    commit(next);
  }

  function merge(raw, write) {
    checkFresh();
    const incoming = decode(raw);
    const existing = new Map(rows.map(row => [row.id, row]));
    const next = rows.slice();
    for (const row of incoming) {
      const local = existing.get(row.id);
      if (!local) next.push(row);
      else requireValue(JSON.stringify(local) === JSON.stringify(row),
        '“' + row.title + '”与本机版本有冲突，请核对后再导入。');
    }
    const added = next.length - rows.length;
    if (write && added) commit(next);
    else encode(next);
    return {added, skipped: incoming.length - added};
  }

  function summary() {
    // Workflow progress and self-reported claims never establish a confirmed relationship.
    const active = rows.filter(row => row.stage !== '已归档');
    const confirmed = active.filter(row => row.reserveEvidence && row.reserveStatus !== '未确认');
    const contacts = active.filter(row => row.contactEvidence && window.AtlasIndex?.records.get(row.personId)?.kind === 'person');
    return {
      invested: rows.filter(row => row.decision === '已投资').length,
      proposed: rows.filter(row => row.decision === '拟投').length,
      paused: rows.filter(row => row.decision === '暂缓').length,
      rejected: rows.filter(row => row.decision === '不投').length,
      reserved: confirmed.length,
      incubating: confirmed.filter(row => row.reserveStatus === '已确认孵化').length,
      validated: active.filter(row => row.validationStatus === '已验证' && (row.evidence || row.evidenceUrl)).length,
      professors: new Set(contacts.filter(row => ['已联系', '已确认合作'].includes(row.contactStatus)).map(row => row.personId)).size,
      partners: new Set(contacts.filter(row => row.contactStatus === '已确认合作').map(row => row.personId)).size,
      reviewedStudents: active.filter(row => row.studentStatus === '已确认港科大学生' && row.studentEvidence).length
    };
  }

  try {
    snapshot = read();
    if (snapshot !== null) rows = decode(snapshot);
  } catch (cause) {
    error = '本机项目库读取失败。' + cause.message;
  }

  window.DealStore = Object.freeze({
    seedRounds, trialLevels, stages, origins, decisions, screening, researchFields, priorities, studentStatuses, validationStatuses, ipStatuses, bpStatuses, contactStatuses, reserveStatuses,
    limits, maxBytes, error, validateText: text,
    list: () => clone(rows),
    get(id) { const match = rows.find(row => row.id === id); return match && clone(match); },
    save, remove, summary,
    exportJSON() { checkFresh(); return encode(rows); },
    previewImport: raw => merge(raw, false),
    importJSON: raw => merge(raw, true).added
  });
})();
