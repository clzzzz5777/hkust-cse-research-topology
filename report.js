/* Print the published catalogue. Optional internal figures arrive as counts only. */
(() => {
  'use strict';

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function link(label, url) {
    const a = element('a', label);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  function table(columns, rows) {
    const grid = element('table');
    const header = grid.createTHead().insertRow();
    for (const label of columns) header.append(element('th', label));
    const body = grid.createTBody();
    for (const fields of rows) {
      const row = body.insertRow();
      for (const value of fields) row.insertCell().append(value);
    }
    return grid;
  }

  function figures(pairs) {
    const stats = element('div', null, 'ar-figures');
    for (const [label, value] of pairs) {
      const cell = element('div');
      cell.append(element('strong', value), element('span', label));
      stats.append(cell);
    }
    return stats;
  }

  function build({flow, snapshot = null}) {
    const {groups, entries, records} = window.AtlasIndex;
    const {phases, results, checkedAt} = window.TransferData;
    const teachers = entries.filter(n => n.kind === 'person' && !n.local);
    const works = entries.filter(n => n.kind === 'project' && !n.local);
    const contributors = new Set(window.LAYER_ATLAS.relations
      .filter(r => !r.local && r.type === 'person-project').map(r => r.from));
    const candidates = phases.slice(1).flatMap(phase =>
      phase.ids.map(id => ({work: records.get(id), phase: phase.name})));
    const report = element('div', null, 'ar-report');

    function page(title, lead) {
      const index = report.childElementCount + 1;
      const sheet = element('section', null, 'ar-sheet');
      const head = element('header');
      head.append(element('b', 'HKUST CSE　学生种子基金研究'), element('span', '投资人简报'));
      const foot = element('footer');
      const date = '公开资料核对日　' + checkedAt + (snapshot ? '　　 项目统计日　' + snapshot.date : '');
      foot.append(element('span', date), element('b', index + ' / 5'));
      const body = element('div');
      body.append(element('h1', title), element('p', lead, 'ar-lead'));
      sheet.append(head, body, foot);
      report.append(sheet);
      return body;
    }

    const overview = page('科研转化总览',
      '本期覆盖香港科技大学计算机科学及工程学系和部分关联院系。收录的 ' + teachers.length +
      ' 位教师中，有 ' + contributors.size + ' 位可查到具体的课题或成果关联。');
    overview.append(figures([
      ['学科大类', groups.length], ['研究方向', new Set(groups.flatMap(g => g.directionIds)).size],
      ['收录教师', teachers.length], ['课题与成果', works.length]
    ]));
    const groupRows = groups.map(group => [
      group.title,
      group.directionIds.map(id => records.get(id).title).join('、'),
      teachers.filter(person => group.directionIds.includes(person.directionIds[0])).length,
      works.filter(work => group.directionIds.includes(work.primaryDirectionId)).length
    ]);
    const disciplines = table(['学科', '研究方向', '教师', '条目'], groupRows);
    disciplines.className = 'ar-disciplines';
    const catalogue = window.ATLAS_TAXONOMY.source;
    overview.append(element('h2', '各学科覆盖范围'), disciplines,
      element('h2', '统计口径'),
      element('p', '学科大类用于归并原目录中的方向。教师按首个收录方向统计，成果按主方向统计，跨方向关联只计一次。教师与成果的关系包括作者、创办人、导师和资料提及等角色，接洽及合作情况需单独核验。'),
      link('查阅原始目录《' + catalogue.title + '》', catalogue.url));

    const stages = page('学科与成果阶段',
      '左侧按学科统计，右侧按已有证据归类。连线越宽，对应的条目越多。每条成果只归入一个阶段。');
    const caption = element('div', null, 'ar-caption');
    caption.append(element('b', '学科分布'), element('b', '成果阶段'));
    const phaseRows = phases.map(phase => [
      phase.name, phase.ids.length, (100 * phase.ids.length / works.length).toFixed(1) + '%', phase.definition
    ]);
    stages.append(caption, flow(), element('h2', '阶段判定依据'),
      table(['阶段', '条目', '占比', '定义'], phaseRows),
      element('p', '同一成果可能兼有论文、原型或试点记录。图中采用当前材料能支持的最具体阶段。寻找试点与已入选试点分别标注，企业注册和股权关系需另查登记材料。', 'ar-note'));

    const cases = page('转化案例',
      '选取有公开资料可追溯的案例，分别核对团队角色、技术验证和产业应用情况。点击各项来源可查阅原文。');
    for (const item of results) {
      const block = element('article');
      const heading = element('h2', item.title);
      heading.append(element('span', item.type));
      block.append(heading, element('p', item.team), element('p', item.summary + item.proof));
      const next = element('p', null, 'ar-next');
      next.append(element('b', '待核验　'), item.next);
      const sources = element('div', null, 'ar-links');
      for (const [label, url] of item.sources) sources.append(link(label, url));
      block.append(next, sources);
      cases.append(block);
    }

    const research = page('投研进展',
      '资料库中有 ' + candidates.length + ' 项已出现论文、原型、试点或企业创办记录，可供团队逐条核查。登记为新线索后，才进入基金跟进清单。');
    if (snapshot) {
      const counts = ['新线索', '初筛中', '已约谈', '深度评估'].map(stage => [stage, snapshot.stages[stage]]);
      research.append(figures(counts),
        element('p', '本周新增 ' + snapshot.weekNew + ' 条，更新 ' + snapshot.weekUpdated +
          ' 条。上方按各项目当前所处阶段统计，下表为公开资料库候选。', 'ar-note'));
    } else {
      research.append(element('p', '本页列出公开候选。基金的接洽、初筛、约谈及深度评估记录由项目团队另行确认。', 'ar-note'));
    }
    const candidateRows = candidates.map(({work, phase}) => {
      const evidence = results.find(item => item.id === work.id);
      const url = evidence?.sources[0]?.[1] || work.sources.find(s => /^https?:/.test(s.url))?.url;
      return [url ? link(work.title, url) : work.title, phase, work.stage];
    });
    research.append(element('h2', '可核查的公开条目'),
      table(['名称及来源', '阶段', '材料记载'], candidateRows),
      element('h2', '初筛与约谈'),
      element('p', '团队主动发掘和外部征集的项目统一登记。先核对学生身份、师生分工、政府资助、公司注册和论文发表情况，汇总给投决会讨论。约谈时记录尚待补证的事项、负责人和下次跟进时间。'));

    const decisions = page('投资进展',
      snapshot ? '以下汇总按项目最近登记的决策结果统计，包含已归档项目。每项决策均须有日期和依据。'
        : '本期公开资料暂未披露基金投资结果。研究成果、试点入选和企业创办记录仅用于发现候选项目。');
    if (snapshot) {
      const {proposed, invested, paused, rejected} = snapshot.summary;
      decisions.append(figures([['拟投', proposed], ['已投资', invested], ['暂缓', paused], ['不投', rejected]]),
        element('p', '当前处于投资决策阶段 ' + snapshot.stages['投资决策'] + ' 项，归档 ' +
          snapshot.stages['已归档'] + ' 项。待决策项目尚无结论，归档项目保留已记录的结论。', 'ar-note'));
    }
    decisions.append(element('h2', '深度评估的三条主线'),
      table(['主线', '核验内容', '可查证材料'], [
        ['科研技术', '学术影响、竞争性资助、技术壁垒与知识产权', '论文与引用来源、资助文件、复现实验、权属或许可文件'],
        ['产业应用', '需求与技术的匹配程度、工程化能力与进入市场的时机', '客户访谈、试点对照、生产成本与部署周期'],
        ['团队转化', '创始人投入、商业合伙人及团队分工', '团队访谈、岗位安排、全职计划与合作协议']
      ]),
      element('p', '九项指标按评审模板加权，产业合作与转化验证、非共识机会可另附加分依据。评审人员需记录判断和可推翻判断的证据，投决会单独记录决策结论。', 'ar-note'),
      element('h2', '投资决策记录'),
      table(['结论', '后续核验'], [
        ['拟投', '列明前置条件、待补材料、复核人和截止时间。'],
        ['已投资', '核验实际投资凭证，保留项目主体、执行时间及后续跟进记录。'],
        ['暂缓', '记录影响判断的关键假设和再次评估的触发条件。'],
        ['不投', '记录结论和主要理由，归档时保留对应证据。']
      ]),
      element('h2', '建议讨论'),
      element('p', '哪些团队需要优先安排约谈？哪一项验证最可能改变当前判断？谁来取得证明材料，何时复核？'));
    return report;
  }

  window.AtlasReport = {build};
})();
