/* The dialog and the downloadable manual share the same public definitions.
   Private update counts are appended to the on-screen history only. */
(() => {
  'use strict';

  const version = '2026.12.17';
  const title = '香港科技大学 CSE 研究脉络拓扑图使用说明书';
  const chapters = [
    {
      id: 'start', label: '系统导航', heading: '从总览开始，找到值得走访的团队',
      intro: '先看「总览」上方的科研资源，再看下方四个栏目。转化案例展示研究团队的公开进展，产业应用和研究方向帮你找到团队，项目进展汇总基金在本机登记的工作。',
      rows: [
        ['总览上方', '点左侧数字查看方向、教师或课题。右侧「学科与应用」把研究和潜在用途连起来。点学科、应用或一条连线可查对应成果。切换到企业合作、科研资助或市场动态，再看每项判断的依据。'],
        ['转化案例', '点开卡片，先查「已有证据」，再看「应用场景追问」和「下次访谈建议」。用公开材料准备第一次沟通。'],
        ['产业应用', '已有业务需求时，先选应用领域。横向看同一行的应用场景、成果与待验证问题、关联教师或作者、公开依据。点开成果，确认团队的研究能解决需求中的哪一步。'],
        ['研究方向', '准备拜访院系时，按方向比较代表教师、可能应用领域和企业课题。点开教师档案，核对主持课题、关联成果和本人角色，再确定拜访对象。'],
        ['项目进展', '看基金实际登记的跟进阶段与最新决策。进入「项目管理」安排下一步。首次打开没有记录时，可从图谱挑选成果，或邀请团队提交资料。'],
        ['教授名录', '按姓名、方向、企业或专利检索，区分创办、任职和合作经历。点「导出 CSV」保存筛选结果及出处。'],
        ['项目与成果', '按应用领域、学科或证据标签筛选。打开条目核对研究问题、潜在用途、团队分工和原始资料。'],
        ['全景图谱与星图', '用「全景图谱」逐层展开学科、方向和成果。用「3D 星图」看关联，拖动旋转、滚轮或双指缩放、右键平移。学科等距排列，位置不表示实力排名。'],
        ['快速查找', '已知人名、成果名或专利号时，用顶部搜索框或按 ⌘ K / Ctrl K。查内部记录请进「项目管理」。从「帮助」可回到本说明或进入「资料维护」。']
      ]
    },
    {
      id: 'terms', label: '统计口径', heading: '总览里的数字分别怎么算',
      intro: '本期覆盖香港科技大学 CSE 及关联院系。237 项按资助课题统计，36 项按研究内容整理，4 张案例卡片选自这 36 项。课题和成果并不一一对应，不能据此计算转化率。',
      rows: [
        ['研究覆盖', '8 个学科、20 个研究方向、52 位收录教师。教师按人统计，实际联系人数以基金的沟通记录为准。'],
        ['教师主持课题', '收录教师近三年主持或共同主持的课题共 237 项。按项目链接和起止日期去重，多位教师共同主持同一项只算一次。PI 指项目负责人。'],
        ['学科与应用', '36 项代表性课题与成果各按一个主学科和一个潜在应用领域计入一次。线越宽，收录的成果越多。客户需求和实际使用效果还需访谈或测试。'],
        ['企业合作', '237 项中有 75 项列明企业资助方或研究合作方，涉及 27 位教师。纯捐赠、算力支持和匿名资助另列。核对客户与订单时，还要查看合同或使用记录。'],
        ['科研资助', '只汇总可比的港元项目资助额，剔除总预算、建议额和未披露项。共同主持只计一次。该金额不能当作教师个人收入或企业融资额。'],
        ['市场动态', '本期收录的 2026 年报道、公告和技术发布按来源链接去重。数量反映样本内的关注度，市场需求还要向实际使用方确认。'],
        ['论文与标签', '核对论文是否直接报告了这项成果。同一团队的相关研究可作背景。论文、原型、试点等标签可以重叠，按标签分组后不能直接相加。']
      ]
    },
    {
      id: 'cases', label: '转化案例', heading: '从公开进展确定下一次访谈的重点',
      intro: '「转化案例」选取有公开依据的研究成果，展示团队在走向实际应用的过程中已经做成了什么。同一家企业也能开发工具、参加试点。卡片描述可以同时成立的事实，不按成熟度或融资轮次排序。',
      rows: [
        ['试点', '入选名单说明团队获得了验证机会。约谈时核对试点是否开始、在哪条路线测试、与原有方式相比用时和成本如何变化。'],
        ['评测工具', '公开代码和测试任务可供查验。进一步了解外部团队能否复现结果，测试条件与实际业务是否一致。'],
        ['模型', '论文和评测记录说明模型在特定数据上的表现。换一家机构、换一批数据后效果怎样，需要看独立验证结果。'],
        ['企业', '登记资料能确认公司主体。再核对团队成员的实际分工、技术授权情况、产品由谁试用及是否付费。'],
        ['打开卡片', '在「已有证据」核对原文和日期，把「应用场景追问」中尚未解决的问题写进访谈提纲。参考「下次访谈建议」，明确要找谁、要哪份材料。'],
        ['登记后再跟进', '公开案例可以先于基金接触团队。决定跟进时点「登记新线索」，补上负责人和下一步，保存后才计入本机「项目进展」。已经登记的项目请打开原记录更新。']
      ]
    },
    {
      id: 'intake', label: '收集项目', heading: '把图谱发现、推荐和自荐汇入同一份清单',
      intro: '先在「项目管理」按名称查重。现场只有项目名称时，可点「添加项目」直接保存。请团队补资料时，按以下步骤收取简介。',
      rows: [
        ['邀请团队', '打开「项目管理」中的「收集项目」，在「邀请项目团队」点「复制链接」，发给项目对接人。'],
        ['填写资料', '请团队填写项目名称、问题与方案、团队或机构名称、联系人与联系方式。测试结果、专利和商业计划书等材料可后补。'],
        ['回传简介', '点「生成项目简介」，选择「复制微信简介」或「下载 JSON」，再通过微信或邮件发给对接人。生成简介后不会自动进入基金的跟进清单。'],
        ['接收并核对', '在「接收团队资料」粘贴从「项目自荐 · HKUST CSE」开始的完整简介，点「预览项目」，也可点「选择 JSON 文件」。核对名称、团队和联系方式，查重后点「确认加入跟进」。'],
        ['从图谱登记', '在「项目与成果」打开目标条目，点「登记新线索」，核对带入的来源，补充下一步，点「保存项目」。已经登记过的条目可直接查看跟进。']
      ]
    },
    {
      id: 'process', label: '项目跟进', heading: '先登记线索，再补充调研',
      intro: '新增只需填写名称。一句话介绍、负责人、下次跟进日期和下一步都可以稍后补充。需要立即评分时，点「更多资料与评分」。',
      rows: [
        ['跟进', '打开已登记项目，更新负责人、阶段和下一步。展开「项目来源与联系方式」补充联系人，展开「推进记录」查看历史。'],
        ['新线索', '「线索周报」分别列出本周一至今新增的线索和已有项目的更新。核对负责人、进展和下一步，再发给参会同事。'],
        ['初筛中', '在「跟进」展开「初筛」，按已有资料选择团队构成、政府资助、公司注册和论文情况。「初筛汇总」按方向整理初筛资料，结合推荐理由和待核实问题，供投决会讨论优先约谈哪些团队。'],
        ['已约谈', '在「投研与决策」记录访谈，在「项目调研」补充团队、商业计划书、融资与所需资源。'],
        ['深度评估', '在「项目调研」按需展开技术与专利、市场、交易估值、投资亮点与风险等分组。在「项目评分」记录评分依据。'],
        ['投资决策', '在「投研与决策」填写结论、日期和依据。确认实际投入后再登记为已投资。「项目进展」按项目最新结论分别统计拟投、已投资、暂缓和不投，包含已归档项目。'],
        ['已归档', '保留决定和推进记录。需要重启时可打开项目更新阶段。'],
        ['预览调研表', '点「预览调研表」，核对当前表单内容并导出 Word 或打印为 PDF。调研表含内部资料，预览后点「返回编辑」并保存。']
      ]
    },
    {
      id: 'ranking', label: '评分排行', heading: '找到优先跟进的项目',
      intro: '在「项目管理」切换到「评分排行」。默认按总分从高到低排列全部阶段的已评分项目，含已归档记录。可限定阶段查看。',
      rows: [
        ['设置模板', '在项目的「项目评分」中导入或粘贴 JSON 评分模板，也可手填权重。内部调研版已预装权重。保存的评分会保留当次模板。'],
        ['评分依据', '科研技术、产业和团队转化共九项，权重合计 100%。各项填写 0 至 100 分及依据。产业合作与转化验证最多加 10 分，须附依据。非共识机会最多加 5 分，写明观察和能推翻判断的证据。'],
        ['总评', '各项得分乘以权重后求和，再加两项加分，合计取一位小数。完成评分并保存后自动进入排行。评分仅供项目比较，投决结论单独登记。'],
        ['筛选高分', '点「≥ 75 分」「≥ 90 分」或填写最低总分，配合阶段、关键词缩小范围。可按科研技术、产业、团队转化或加分排序。'],
        ['分数构成', '从色条查看各项贡献，点开项目查看权重与评分理由。分项各自保留一位小数，与总分可能有尾差。'],
        ['待评分', '未完成评分的记录单列在「待评分」。点开可补齐分数和依据，也可暂存草稿。']
      ]
    },
    {
      id: 'schema', label: '数据维护', heading: '记录、备份与分享',
      intro: '图谱按唯一编号关联资料，内部项目通过编号引用图谱条目。每一条联系都需要可追溯的角色或来源。',
      rows: [
        ['学科与方向', '8 个学科、14 个技术分支映射至 20 个原始方向。每个方向保留原名及编号，资料可关联多个方向。'],
        ['教授与成果', '教师记录中英文姓名、身份、机构与方向。成果记录名称、问题、类型、团队、阶段与来源。两者可以多对多关联。'],
        ['关系与来源', '一条关系保存两端编号、角色和依据。同方向表示归类，合作、师生或引荐关系须查对应证据。'],
        ['应用与专利', '应用场景通过成果编号追溯。专利按发明内容归并同族，保留申请号、公告、发明人和来源。许可范围须单独核验。'],
        ['成员角色', '根据来源分别登记论文作者、课题负责人、企业创办人及合作方。向团队核实目前分工、转化意愿和具体对接人。'],
        ['核验状态', '待核验表示资料有缺口。原材料记载表示可查原文。录入人已核验表示经人工复核，须保留核验依据。'],
        ['跟进项目', '独立保存项目编号、来源、关联对象、阶段、负责人和下次行动。访谈、初筛、评分与决策各有记录。'],
        ['推进记录', '每次保存项目会追加时间、阶段及跟进内容。可在「跟进」中展开「推进记录」，回看每次更新的负责人和下一步。'],
        ['存储范围', '公开资料随网站版本发布。本机补录和项目跟进保存在当前浏览器、当前站点。更换浏览器或设备需通过备份迁移。'],
        ['资料复核', '按月核对教师主页、论文、专利公告及项目近况。访谈时确认成员分工、团队意愿和公司主体，记录来源及日期。'],
        ['投研复核', '逐条对照初筛依据，核验团队、资助、主体、论文和评分理由。周会确认约谈名单、跟进人和截止时间。'],
        ['演示与分享', '投资人简报链接只展示公开资料。内部会议请从「总览」进入「投资人简报」，勾选「仅本次预览及打印附本机匿名统计」，再点「打印 / 存为 PDF」。项目清单、周报、初筛汇总与备份由团队内部保管。'],
        ['备份与恢复', '换设备或清除站点数据前，分别导出资料维护与项目管理的 JSON。先恢复补录，再恢复跟进。预览数量并核对冲突。'],
        ['问题反馈', '记录版本、设备、入口、复现步骤、预期和实际结果。修复后按相同步骤复测，检查相邻功能。']
      ]
    },
    {
      id: 'history', label: '更新记录', heading: '公开版本记录',
      intro: '下列日期按版本发布顺序排列。条目与关系分别计数，补充已有成果的证据时只计更新。',
      rows: [
        [version + ' 本版', '更新系统导航和统计口径，新增转化案例与收集项目说明，区分公开研究进展和基金跟进记录。'],
        ['2026.12.17', '总览展示研究方向、教师和主持课题总数。流向图在一张图内展示全部学科和应用。顶部恢复小字检索，在项目管理中查看评分排行。'],
        ['2026.12.17  0aa2bef', '总览恢复教师与成果大数字，增加学科与应用、企业合作、科研资助、市场动态四张可切换图表。合并项目进展，调整案例说明和星图学科间距。'],
        ['2026.12.17  c33900e', '首页增加产业应用与研究方向对照。补充企业经历、企业合作、资助、论文和新闻依据。简化线索登记，新增评分排行与教授名录导出。'],
        ['2026.12.15  f065f93', '增加科研转化总览、项目调研、项目评分、使用说明与本机更新统计。'],
        ['2026.12.15  5d4bd33', '调整概览与简报，补充技术验证依据和入储记录。公开教师与成果数量持平。'],
        ['2026.12.15  36a141b', '补充 3 组专利资料和 3 条已有成果的案例依据，上线投资人简报、项目自荐与项目管理。'],
        ['2026.12.14  21e86e3', '上线纵向全景图谱和本机资料补录。公开教师与成果数量持平。'],
        ['2026.12.14  efdd58d', '修订 3 条成果及 3 条关系的资料，新增成果 0 条。'],
        ['2026.12.09  a476a1f', '增加学科归类，支持按教师和成果检索。'],
        ['2026.12.03  851c135', '首次发布 20 个方向、52 位教师、36 条课题与成果，原始资料共 158 条关系。']
      ]
    }
  ];

  const logKey = 'hkust-cse.change-counts.v1';
  let logUnavailable = false;

  // Both stores retain the same objects for unchanged rows. Imports add only
  // unseen rows. Save counts only after the originating write has succeeded.
  function track(store, before, after) {
    try {
      const old = new Map(before.map(row => [row.id, row]));
      let added = 0;
      let updated = 0;
      for (const row of after) {
        if (!old.has(row.id)) added++;
        else if (old.get(row.id) !== row) updated++;
        old.delete(row.id);
      }
      const now = new Date();
      const day = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      const history = JSON.parse(localStorage.getItem(logKey) || '{}');
      const totals = history[day] ??= {};
      const changes = totals[store] ??= {added: 0, updated: 0, removed: 0};
      changes.added += added;
      changes.updated += updated;
      changes.removed += old.size;
      localStorage.setItem(logKey, JSON.stringify(history));
    } catch {
      // A full or restricted browser store must not block normal editing.
      logUnavailable = true;
    }
  }

  function localChanges() {
    const rows = [];
    try {
      const history = JSON.parse(localStorage.getItem(logKey) || '{}');
      for (const day of Object.keys(history).sort().reverse()) {
        const changes = [];
        for (const [key, label] of [['records', '图谱补录'], ['deals', '项目跟进']]) {
          const counts = history[day][key];
          if (counts) changes.push(label + '　新增 ' + counts.added + '　修改 ' + counts.updated + '　删除 ' + counts.removed);
        }
        rows.push([day, changes.join('\n')]);
      }
    } catch {
      logUnavailable = true;
    }
    return rows;
  }

  function markdown() {
    const lines = ['# ' + title, '', '版本 ' + version, ''];
    for (const chapter of chapters) {
      lines.push('## ' + chapter.label, '', chapter.intro, '');
      for (const [name, detail] of chapter.rows) lines.push('**' + name + '**　' + detail, '');
    }
    return lines.join('\n');
  }

  function element(tag, text, className) {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function list(rows) {
    const dl = element('dl');
    for (const [name, detail] of rows) {
      const pair = element('div');
      pair.append(element('dt', name), element('dd', detail));
      dl.append(pair);
    }
    return dl;
  }

  function showHistory(content) {
    const changes = localChanges();
    content.append(
      element('h3', '本机更新记录'),
      element('p', '按本地日期统计保存次数，导入按实际新增条数计。此处只保留计数，项目详情见各自的推进记录。')
    );
    if (logUnavailable) content.append(element('p', '本机更新记录可能不完整，请检查站点存储空间和权限。'));
    if (changes.length) content.append(list(changes));
    else if (!logUnavailable) content.append(element('p', '本机暂无变更。'));
  }

  function closeGuide() {
    document.querySelector('dialog.atlas-guide[open]')?.close();
  }

  function open(start = 'start') {
    closeGuide();
    const dialog = element('dialog', '', 'atlas-guide');
    dialog.setAttribute('aria-label', '使用说明');
    const header = element('header');
    const close = element('button');
    close.setAttribute('aria-label', '关闭使用说明');
    close.onclick = () => dialog.close();
    window.AtlasUI.icon(close, 'close');
    header.append(element('h2', '使用说明'), element('span', version), close);

    const main = element('div', '', 'guide-main');
    const menu = element('nav');
    menu.setAttribute('aria-label', '说明书章节');
    const content = element('article');
    content.tabIndex = 0;
    function select(chapter) {
      for (const button of menu.children) button.setAttribute('aria-pressed', button.dataset.chapter === chapter.id);
      content.replaceChildren(element('h3', chapter.heading), element('p', chapter.intro), list(chapter.rows));
      if (chapter.id === 'history') showHistory(content);
      content.scrollTop = 0;
    }
    for (const chapter of chapters) {
      const tab = element('button', chapter.label);
      tab.dataset.chapter = chapter.id;
      tab.onclick = () => select(chapter);
      menu.append(tab);
    }
    select(chapters.find(chapter => chapter.id === start) || chapters[0]);
    main.append(menu, content);

    const footer = element('footer');
    const status = element('span', '导出内容仅含公开说明与版本记录');
    status.setAttribute('role', 'status');
    const copy = element('button', '复制说明书');
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(markdown());
        status.textContent = '已复制公开说明书';
      } catch {
        status.textContent = '复制失败，请下载说明书';
      }
    };
    const download = element('button', '下载说明书 .md');
    download.onclick = () => {
      const url = URL.createObjectURL(new Blob([markdown()], {type: 'text/markdown;charset=utf-8'}));
      const link = element('a');
      link.href = url;
      link.download = 'HKUST-CSE-使用说明书-' + version + '.md';
      dialog.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    footer.append(status, copy, download);
    dialog.append(header, main, footer);
    dialog.onclose = () => dialog.remove();
    dialog.onclick = event => {
      if (event.target !== dialog) return;
      const {left, top, right, bottom} = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
    };
    document.body.append(dialog);
    dialog.showModal();
    menu.querySelector('[aria-pressed=true]').focus();
  }

  window.addEventListener?.('hashchange', closeGuide);
  window.AtlasGuide = {open, track};
})();
