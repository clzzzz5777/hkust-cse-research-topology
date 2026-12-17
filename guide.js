/* The dialog and the downloadable manual share the same public definitions.
   Private update counts are appended to the on-screen history only. */
(() => {
  'use strict';

  const version = '2026.12.17';
  const title = '香港科技大学 CSE 研究脉络拓扑图使用说明书';
  const chapters = [
    {
      id: 'start', label: '系统导航', heading: '从应用场景找到研究团队',
      intro: '投资人可从「总览」查看应用、代表成果及公开依据。团队可从同一条成果登记线索，再到「项目管理」安排跟进。',
      rows: [
        ['总览', '点击大数字查看研究方向、教师和主持课题。流向图同时展示 8 个学科与 8 个潜在应用领域。点「查看明细」看当前图表的全部条目，点学科、应用、连线或柱形筛选对应记录。'],
        ['教授与项目线索', '总览下方两张图分别统计教师的产业经历与早期成果。点击横条查看名单，点击名称追溯资料。同一人或成果可以出现在多行。'],
        ['种子轮项目核验', '项目进展中只统计未归档且待决策或拟投的项目。种子轮须有明确轮次和依据。三项核验分别查看学生身份、技术验证和外部试用反馈，资料齐备不等于获得投资。'],
        ['教授名录', '用姓名、企业、方向或专利检索，筛选企业创办、任职、合作等经历。点「导出 CSV」保存当前筛选结果和资料出处。'],
        ['项目与成果', '按应用领域、学科或证据标签筛选。打开条目查看研究问题、潜在应用、关联人员与原始资料。'],
        ['全景图谱', '按学科、研究方向逐层展开。点「数据库与数据管理」下的 GEM，查看作者角色、关联依据和论文来源。'],
        ['3D 星图', '从学科进入研究方向，点选教师和成果查看资料。拖动旋转、滚轮缩放、右键平移，双指可缩放。'],
        ['搜索', '按 ⌘ K 或 Ctrl K，输入方向、教授、技术、项目或专利号。内部跟进记录请在项目管理中查找。'],
        ['项目管理', '在「项目跟进」登记或接收学生自荐。在「评分排行」按分数和阶段筛选，点项目查看评分依据。'],
        ['帮助', '在「资料维护」补录教授、项目和研究成果。帮助菜单还提供收录范围、使用说明、更新记录、全屏和星图开场。']
      ]
    },
    {
      id: 'terms', label: '统计口径', heading: '哪些数字可以放在一起看',
      intro: '本期公开图谱收录 CSE 及关联院系的 52 位教师、20 个研究方向和 36 组课题与成果。教师主持的资助项目单独统计。',
      rows: [
        ['产业应用', '8 个应用领域按需求组织，课题和成果各自按一个主要应用统计。技术与潜在客户的匹配属于初步判断，需通过客户访谈、测试、订单等进一步验证。'],
        ['研究方向', '保留原资料的 20 个方向。点方向查看代表教师和潜在应用。同一条研究可以有论文、原型和试点等多种证据，各标签数量可能重叠。'],
        ['论文依据', '查看出处时区分直接报告该成果的论文，以及同一团队或研究方向的相关工作。'],
        ['教师主持项目', 'PI 指项目负责人。主持项目来自收录教师的资助项目表，与图谱中按研究内容整理的课题和成果分开计数。'],
        ['企业合作课题', '按主持项目表中列明企业资助方的课题统计。教授本人创办公司、曾在企业任职等经历可在教授名录单独查看。'],
        ['资助量级', '仅汇总主持项目中已披露的港元金额。未披露金额的记录不计入合计。核对具体口径时，请查看该笔资助的来源及范围。'],
        ['前沿时机', '新闻声量按本期收录的 2026 年年初至更新日的报道计数。结合报道日期、应用试点和潜在客户需求判断进入市场的时机。'],
        ['转化案例', '查看试点、开放验证、技术转移或公司登记的依据，并核对每位成员的实际角色。'],
        ['项目进展', '跟进阶段显示项目当前走到哪一步。决策结果按每项最新结论汇总，包含已归档项目。投资人简报默认列出每项成果的公开进展和访谈问题。'],
        ['星图布局', '各学科等距排列。资料仍在补充，学术权重待评估。']
      ]
    },
    {
      id: 'process', label: '项目跟进', heading: '先登记线索，再补充调研',
      intro: '新增只需填写名称。一句话介绍、负责人、下次跟进日期和下一步都可以稍后补充。需要立即评分时，点「更多资料与评分」。',
      rows: [
        ['图谱登记', '36 组课题与成果均可登记。打开「新线索」下的「查看全部课题与成果」，按应用领域或关键词查找，点「登记新线索」并保存。'],
        ['外部征集', '可直接「添加项目」，或将「收集项目」中的自荐链接发给学生团队。对方回传简介或 JSON 后，再从同一入口预览、确认。'],
        ['跟进', '打开已登记项目，更新负责人、阶段和下一步。展开「项目来源与联系方式」补充联系人，展开「推进记录」查看历史。'],
        ['新线索', '点「线索周报」汇总本周一至今新增和更新的项目，核对后手工分享。'],
        ['初筛中', '在「跟进」展开「初筛」，按已有资料选择团队构成、政府资助、公司注册和论文情况。另填融资轮次与外部试用依据。用「初筛汇总」按方向整理约谈名单。'],
        ['已约谈', '在「投研与决策」记录访谈，在「项目调研」补充团队、商业计划书、融资与所需资源。'],
        ['深度评估', '在「项目调研」按需展开技术与专利、市场、交易估值、投资亮点与风险等分组。在「项目评分」记录评分依据。'],
        ['投资决策', '在「投研与决策」填写结论、日期和依据。确认实际投入后再登记为已投资。旧版孵化中记录转入此阶段，决定待核。'],
        ['已归档', '保留决定和推进记录。需要重启时可打开项目更新阶段。'],
        ['预览调研表', '点「预览调研表」，核对当前表单内容并导出 Word 或打印为 PDF。调研表含内部资料，预览后点「返回编辑」并保存。']
      ]
    },
    {
      id: 'ranking', label: '评分排行', heading: '找到优先跟进的项目',
      intro: '在「项目管理」切换到「评分排行」。默认按总分从高到低排列全部阶段的已评分项目，含已归档记录。可限定阶段查看。',
      rows: [
        ['设置模板', '在项目的「项目评分」中导入或粘贴 JSON 评分模板，也可手填权重。内部调研版已预装权重。保存的评分会保留当次模板。'],
        ['评分依据', '科研技术、产业和团队转化共九项，权重合计 100%。各项填写 0 至 100 分及依据。产业合作与转化验证可附依据加分。非共识机会加分要写明观察和能推翻判断的证据。'],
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
        ['团队类型', '学生团队项目指材料载明学生组成团队、围绕具体应用开展的项目。学生参与科研指学生参与论文或工具研究。创业意愿与在校身份需单独核实。'],
        ['企业与方案', '毕业生创办企业、团队前成员创办企业分别按创办人背景登记。企业案例指有公司主体的实例，方案线索指尚待核对落地情况的应用方案。'],
        ['核验状态', '待核验表示资料有缺口。原材料记载表示可查原文。录入人已核验表示经人工复核，须保留核验依据。'],
        ['跟进项目', '独立保存项目编号、来源、关联对象、阶段、负责人和下次行动。访谈、初筛、评分与决策各有记录。'],
        ['推进记录', '每次保存项目会追加时间、阶段及跟进内容。可在「跟进」中展开「推进记录」，回看每次更新的负责人和下一步。'],
        ['存储范围', '公开资料随网站版本发布。本机补录和项目跟进保存在当前浏览器、当前站点。更换浏览器或设备需通过备份迁移。'],
        ['资料复核', '按月核对教师主页、论文、专利公告及项目近况。访谈时确认学生角色、团队意愿和公司主体，记录来源及日期。'],
        ['投研复核', '逐条对照初筛依据，核验团队、资助、主体、论文和评分理由。周会确认约谈名单、跟进人和截止时间。'],
        ['演示与分享', '投资人简报链接只展示公开资料。内部会议可勾选附加匿名统计，在本机打印或另存 PDF。项目清单、周报、初筛汇总与备份由团队内部保管。'],
        ['备份与恢复', '换设备或清除站点数据前，分别导出资料维护与项目管理的 JSON。先恢复补录，再恢复跟进。预览数量并核对冲突。'],
        ['问题反馈', '记录版本、设备、入口、复现步骤、预期和实际结果。修复后按相同步骤复测，检查相邻功能。']
      ]
    },
    {
      id: 'history', label: '更新记录', heading: '公开版本记录',
      intro: '下列日期按版本发布顺序排列。条目与关系分别计数，补充已有成果的证据时只计更新。',
      rows: [
        [version + ' 本版', '总览展示研究方向、教师和主持课题总数。流向图在一张图内展示全部学科和应用。顶部恢复小字检索，在项目管理中查看评分排行。'],
        ['2026.12.17  0aa2bef', '总览恢复教师与成果大数字，增加学科与应用、企业合作、科研资助、市场动态四张可切换图表。合并项目进展，调整案例说明和星图学科间距。'],
        ['2026.12.17  c33900e', '首页增加产业应用与研究方向对照。补充企业经历、企业合作、资助、论文和新闻依据。简化线索登记，新增评分排行与教授名录导出。'],
        ['2026.12.15  f065f93', '增加科研转化总览、项目调研、项目评分、使用说明与本机更新统计。'],
        ['2026.12.15  5d4bd33', '调整概览与简报，补充技术验证依据和入储记录。公开教师与成果数量持平。'],
        ['2026.12.15  36a141b', '补充 3 组专利资料和 3 条已有成果的案例依据，上线投资人简报、学生自荐与项目管理。'],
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
