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

  function fundingChart(bands) {
    const plot = element('div', null, 'ar-funding');
    const peak = Math.max(1, ...bands.map(band => band.items.length));
    for (const {label, items} of bands) {
      const column = element('div');
      const bar = element('i');
      bar.style.height = (items.length / peak * 12) + 'mm';
      column.append(element('strong', items.length + ' 项'), bar, element('span', label));
      plot.append(column);
    }
    return plot;
  }

  function build({snapshot = null} = {}) {
    const {groups, entries, records} = window.AtlasIndex;
    const {results} = window.TransferData;
    const market = window.MarketAtlas;
    const teachers = entries.filter(n => n.kind === 'person' && !n.local);
    const works = entries.filter(n => n.kind === 'project' && !n.local);
    const report = element('div', null, 'ar-report');

    function page(title, lead) {
      const index = report.childElementCount + 1;
      const sheet = element('section', null, 'ar-sheet');
      const head = element('header');
      head.append(element('b', 'HKUST CSE　学生种子基金研究'), element('span', '投资人简报'));
      const foot = element('footer');
      const date = '资料版本　2026-12-17' + (snapshot ? '　　 本机匿名统计日　' + snapshot.date : '');
      foot.append(element('span', date), element('b', index + ' / 6'));
      const body = element('div');
      body.append(element('h1', title), element('p', lead, 'ar-lead'));
      sheet.append(head, body, foot);
      report.append(sheet);
      return body;
    }

    const directionCount = new Set(groups.flatMap(g => g.directionIds)).size;
    const overview = page('教授资源与项目线索',
      '本期覆盖香港科技大学 CSE 及关联院系的 ' + groups.length + ' 个学科。');
    overview.append(figures([
      ['研究方向', directionCount], ['收录教师', teachers.length], ['教师主持课题', market.pi.length]
    ]));
    const groupRows = groups.map(group => [
      group.title,
      group.directionIds.map(id => records.get(id).title).join('、'),
      teachers.filter(person => group.directionIds.includes(person.directionIds[0])).length
    ]);
    const disciplines = table(['学科', '研究方向', '教师'], groupRows);
    disciplines.className = 'ar-disciplines';
    const catalogue = window.ATLAS_TAXONOMY.source;
    overview.append(element('h2', '从学科到应用场景 · ' + works.length + ' 项精选课题与成果'), window.MarketOverview.flow(),
      element('p', '连线越宽，收录的课题与成果越多。每项按主方向和一种潜在应用归类。', 'ar-note'),
      disciplines,
      element('p', '教师按首个收录方向归类。主持课题按课题页面和研究期限去重，共同主持只计一次。', 'ar-note'),
      link('查阅《' + catalogue.title + '》', catalogue.url));

    const seeds=page('教授与项目线索','根据教师公开经历和成果进展确定首轮走访对象。各行可重叠，不能相加推算种子轮项目数。');
    for(const group of window.SeedResearch.publicGroups()){
      seeds.append(element('h2',group.label+' · '+group.base.length+group.unit),
        table(['线索','数量','统计依据'],group.rows.map(([label,items,reason])=>[label,items.length+group.unit,reason])));
    }
    seeds.append(element('h2','走访时优先核实'),
      element('p','先向教授确认项目负责人，再向团队核实学生身份、融资轮次、技术验证与外部试用。试点入选不等于已有客户，论文署名也不能确认商业授权。'));
    if(snapshot?.seed){
      const {values,unknown}=snapshot.seed;
      seeds.append(element('h2','种子轮项目核验 · 本机匿名汇总'),
        element('p',values[0][1]?values.map(([k,v])=>k+' '+v+' 项').join('　'):'本机暂无在跟记录，暂不统计。'),
        element('p','在跟项目为未归档的待决策或拟投记录，其中 '+unknown+' 项轮次待核。学生、技术与试用三项仅统计核实为种子轮的项目。','ar-note'));
    }
    const sectors = page('从应用场景寻找研究机会',
      '把 ' + works.length + ' 条课题与成果按潜在用途归入 ' + market.sectors.length +
      ' 个产业领域。每个领域选一条研究或企业案例，列出约谈团队和潜在客户时最值得问的问题。');
    const sectorRows = market.sectors.map(({title, ids}) => {
      const work = records.get(ids[0]);
      const {scene, fit} = market.forProject(work.id);
      const item = results.find(entry => entry.id === work.id);
      const url = item?.sources[0]?.[1] || work.sources.find(source => source.url)?.url;
      const heading = element('div', title);
      heading.append(element('small', ids.length + ' 条'));
      return [heading, scene, url ? link(work.title, url) : work.title, fit];
    });
    const scenarios = table(['产业领域', '场景示例', '成果与来源', '市场验证问题'], sectorRows);
    scenarios.className = 'ar-scenes';
    sectors.append(scenarios,
      element('h2', '如何判断市场匹配'),
      element('p', '先请目标用户描述现有流程，再用同样的任务比较新方案与现有方案的成本、时间和效果。最后确认谁负责采购，试用达到什么标准才愿意付费。'),
      element('p', '场景由本图谱按潜在用途归纳。论文、工具、企业合作与试点可以同时存在。实际使用范围和付费情况仍需向团队与客户核实。', 'ar-note'));

    const cases = page('转化案例',
      '选取有公开资料可追溯的案例，分别核对团队角色、技术验证和产业应用情况。点击各项来源可查阅原文。');
    for (const item of results) {
      const block = element('article');
      block.append(element('h2', item.title), element('p', item.description + '　·　' + item.credit, 'ar-description'),
        element('p', item.summary + item.proof));
      const next = element('p', null, 'ar-next');
      next.append(element('b', '下一步　'), item.next);
      const sources = element('div', null, 'ar-links');
      for (const [label, url] of item.sources) sources.append(link(label, url));
      block.append(next, sources);
      cases.append(block);
    }

    const research = page('企业合作、资助与市场时机',
      '本页根据 ' + market.pi.length + ' 项教师主持或共同主持的课题，统计企业合作与公开资助。');
    const funding = market.hkd >= 1e8
      ? (market.hkd / 1e8).toFixed(2) + ' 亿'
      : (market.hkd / 1e4).toFixed(2) + ' 万';
    research.append(figures([
      ['企业合作课题', market.enterprise.length + ' 项'], ['公开资助合计（港元）', market.displayedMoney.length ? funding : '待补充'],
      ['有创办经历的教师', market.founders.size + ' 位'], ['2026 年收录动态', market.news.length + ' 条']
    ]));
    const industry = market.displayedMoney.find(row => row.enterprise);
    research.append(element('h2', '企业合作课题'),
      element('p', '按课题页面和期限去重，统计明确列出企业资助方或联合研究方的课题。'));
    if (industry) {
      const example = element('p', '例如，' + records.get(industry.person).title + '的', 'ar-note');
      example.append(link('《' + industry.title + '》', industry.url), '列明' + industry.org + '。' +
        industry.scope + '为 ' + market.formatAmount(industry) + '。');
      research.append(example);
    }
    research.append(element('h2', '单项资助金额分布（万港元）'),
      fundingChart(market.fundingBands),
      element('p', '共 ' + market.displayedMoney.length + ' 项课题披露港元资助，合计 ' + market.hkd.toLocaleString('zh-CN') +
        ' 港元。各档含下限、未含上限。共同主持按整项计算一次，剔除项目总预算和建议金额。', 'ar-note'));
    const founder = market.roles.find(item => item.person === 'person-jiaya-jia' && market.isFounder(item));
    if (founder) {
      const story = element('p', records.get(founder.person).title + ' · ');
      story.append(link(founder.org + ' ' + founder.title, founder.url), '。' + founder.detail);
      research.append(element('h2', '教师创业经历'), story);
    }
    const news = market.news.filter(item => item.person === 'person-jiaya-jia' || item.project === 'privacy' || item.project === 'solar').slice(0, 3);
    research.append(element('h2', '行业动态与进入时机'),
      table(['发布日期', '应用领域', '动态及来源'], news.map(item => [item.date, item.sector, link(item.title, item.url)])),
      element('p', '动态按本期收录的公开报道链接去重。同一事件可能有多篇报道。判断进入时机还需核对客户采购周期、竞品进展与试点反馈。', 'ar-note'));

    const decisions = page('项目进展',
      snapshot ? '本页按本机登记的跟进阶段与决策结果匿名汇总。决策统计包含已归档项目。'
        : '本期公开资料暂未披露基金投资结果。团队从研究资料和外部征集发掘线索，完成初筛、约谈与评估后再提交投决会。');
    if (snapshot) {
      const counts = ['新线索', '初筛中', '已约谈', '深度评估'].map(stage => [stage, snapshot.stages[stage]]);
      const {proposed, invested, paused, rejected} = snapshot.summary;
      decisions.append(figures(counts),
        element('p', '本周新增 ' + snapshot.weekNew + ' 条，更新 ' + snapshot.weekUpdated + ' 条。当前投资决策阶段 ' +
          snapshot.stages['投资决策'] + ' 项，已归档 ' + snapshot.stages['已归档'] + ' 项。', 'ar-note'),
        figures([['拟投', proposed], ['已投资', invested], ['暂缓', paused], ['不投', rejected]]));
    }
    decisions.append(element('h2', '深度评估的三条主线'),
      table(['主线', '评估内容', '可查证材料'], [
        ['科研技术', '学术影响、竞争性资助、技术壁垒与知识产权', '论文与引用来源、资助文件、复现实验、权属或许可文件'],
        ['产业应用', '需求与技术的匹配程度、工程化能力与进入市场的时机', '客户访谈、试点对照、生产成本与部署周期'],
        ['团队转化', '创始人投入、商业合伙人及团队分工', '团队访谈、岗位安排、全职计划与合作协议']
      ]),
      element('p', '九项指标按评审模板加权，产业合作与转化验证、非共识机会可另附加分依据。评审人员需记录判断和可推翻判断的证据，投决会单独记录决策结论。', 'ar-note'),
      element('h2', '投资决策记录'),
      table(['结论', '后续行动'], [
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
