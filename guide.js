/* The dialog and the downloadable manual share the same public definitions.
   Private update counts are appended to the on-screen history only. */
(() => {
  'use strict';

  const version = '2026.12.15';
  const title = '香港科技大学 CSE 研究脉络拓扑图使用说明书';
  const chapters = [
    {
      id: 'start', label: '系统导航', heading: '从研究方向找到可跟进的项目',
      intro: '本系统服务港科大学生种子基金。先看公开研究覆盖，再查团队与成果，最后在项目管理中登记跟进。',
      rows: [
        ['总览', '在科研转化总览查看教师及成果数量、各学科的成果阶段分布。下方依次查看转化案例、投研进展和投资进展。'],
        ['全景图谱', '按学科、研究方向逐层展开。点「数据库与数据管理」下的 GEM，查看作者角色、关联依据和论文来源。'],
        ['教授名录', '用姓名或方向找教师，查看关联成果及已有专利。可搜索王帅，核对他与 Agora OS 的关系及试点状态。'],
        ['项目与成果', '用成果名称或技术关键词检索，按学科和类型筛选。点开条目，核对团队、原始分类与出处。'],
        ['3D 分布', '在学科导航切换方向、教师或成果，比较各学科的收录占比。拖动旋转、滚轮缩放、右键平移，双指可缩放。'],
        ['搜索', '按 ⌘ K 或 Ctrl K，输入方向、教授、技术、项目或专利号，选中结果定位。内部跟进记录请在项目管理中查找。'],
        ['资料维护', '补录教授、项目和研究成果，选择所属方向，注明来源与角色。保存后可在本机检索。'],
        ['项目管理', '把候选项目登记为线索，安排负责人和下一步，记录约谈、评估与决策。'],
        ['帮助', '查看收录范围与来源、更新记录，或切换全屏、播放星图开场。在使用说明底部可以复制或下载整份说明书。']
      ]
    },
    {
      id: 'terms', label: '统计口径', heading: '如何读懂概览',
      intro: '公开范围为本期收录的 CSE 及关联院系。学科和技术分支是为检索而做的归类，研究方向保留原始目录。',
      rows: [
        ['收录教师', '按人员编号去重。有成果关联的教师须有至少一条可追溯的人员与成果关系。接洽与合作由基金另行核验。'],
        ['学科分布', '每条公开成果按主方向归入一个学科。流线宽度表示条目数。同一成果跨多个方向也只计一次。'],
        ['成果阶段', '按材料能证明的具体进展归类。每条成果只归入一类。发表、试点与企业创办可以并存，详情保留各项依据。'],
        ...(window.TransferData?.phases || []).map(phase => [phase.name, phase.definition]),
        ['转化案例', '选列有试点、工具开放验证、技术转移或企业方案依据的实例。点开核对具体证据。'],
        ['投研进展', '记录已登记线索的初筛、约谈和评估情况。基金储备须有单独入储依据。'],
        ['投资进展', '按决策记录区分暂缓、不投、拟投和已投资。已投资按实际投资依据统计，含已归档项目。'],
        ['3D 占比', '分母为全图同类条目数，含本机补录。教师按首个收录方向、成果按主方向归类。占比反映收录构成。']
      ]
    },
    {
      id: 'process', label: '项目跟进', heading: '从发现线索到记录决策',
      intro: '点击阶段名称查看对应清单。阶段表示团队当前在做什么，技术进展和投资决定分别登记。',
      rows: [
        ['资料库发掘', '从有来源、有明确进展的成果中筛出候选。一般研究课题留在资料库。核对是否已有同名或关联项目，保存后计入清单。'],
        ['外部征集', '手工添加项目，或将自荐表链接发给团队。请对方回传生成的简介或 JSON，通过收集入口预览、确认。'],
        ['新线索', '记录项目来源、团队、负责人、下一步及跟进日期。点「线索周报」汇总本周一至今新增和更新的项目，核对后手工分享。'],
        ['初筛中', '逐项核对团队构成、政府资助、公司注册和论文发表，填写证据。点「初筛汇总」按方向汇总该阶段全部项目，供讨论约谈名单。'],
        ['已约谈', '记录团队访谈，核对创业意愿、商业计划书（BP）、融资与资源需求，列出还要补充的材料。'],
        ['深度评估', '核对技术验证、学生身份、教授关系和专利权属。记录判断依据、分歧和待解决的问题。'],
        ['投资决策', '填写决定、日期和依据。拟投表示投资意向，实际投入后再更新为已投资。旧版孵化中记录迁入此阶段，决定待核。'],
        ['已归档', '保留决定和推进记录，退出在跟清单。归档可保留暂缓、不投或已投资等不同结果。'],
        ['项目调研', '在跟进项目内填写项目基本信息、主营业务、市场与壁垒、交易与估值、投资亮点与风险。公司概况与团队沿用「项目资料」，意见与里程碑在「投研与决策」填写。'],
        ['预览调研表', '在项目编辑页点「预览调研表」，可先核对未保存的表单内容，再导出 Word 或打印为 PDF。调研表含内部资料，预览后点「返回编辑」并保存项目。'],
        ['项目评分', '在本机设置或导入模板。九项权重合计 100%，逐项填写 0 至 100 分及依据。填齐后计算加权分与加分之和，资料不足时可暂存。'],
        ['评估维度', '默认从学术影响力、竞争性资助量级、技术壁垒、知识产权清晰度、场景契合与技术市场匹配、可工程化与前沿时机、创始人产业化意愿与投入度、市场化合伙人引入和团队完整性九方面评估。'],
        ['加分依据', '产业合作与转化验证、非共识机会可另行加分。记录具体理由及来源，保留评分时的模板，供复核。']
      ]
    },
    {
      id: 'schema', label: '数据结构', heading: '每条记录保存什么',
      intro: '图谱按唯一编号关联资料，内部项目通过编号引用图谱条目。每一条联系都需要可追溯的角色或来源。',
      rows: [
        ['学科与方向', '8 个学科、14 个技术分支映射至 20 个原始方向。每个方向保留原名及编号，资料可关联多个方向。'],
        ['教授与成果', '教师记录中英文姓名、身份、机构与方向。成果记录名称、问题、类型、团队、阶段与来源。两者可以多对多关联。'],
        ['关系与来源', '一条关系保存两端编号、角色和依据。同方向表示归类，合作、师生或引荐关系须查对应证据。'],
        ['应用与专利', '应用场景通过成果编号追溯。专利按发明内容归并同族，保留申请号、公告、发明人和来源。许可范围须单独核验。'],
        ['团队类型', '学生团队项目指材料载明学生组成团队、围绕具体应用开展的项目。学生参与科研指学生参与论文或工具研究。创业意愿与在校身份需单独核实。'],
        ['企业与方案', '毕业生创办企业、团队前成员创办企业分别按创办人背景登记。企业案例指有公司主体的实例，方案线索指尚待核对落地情况的应用方案。'],
        ['核验状态', '待核验表示资料有缺口。原材料记载表示可查原文。录入人已核验表示经人工复核，须保留核验依据。'],
        ['跟进项目', '独立保存项目编号、来源、关联对象、阶段、负责人和下次行动。访谈、评分、核验与决策各有记录。'],
        ['推进记录', '每次保存项目会追加时间、阶段及跟进内容。可在项目内回看这次更新的负责人和下一步。'],
        ['存储范围', '公开资料随网站版本发布。本机补录和项目跟进保存在当前浏览器、当前站点。更换浏览器或设备需通过备份迁移。']
      ]
    },
    {
      id: 'operations', label: '维护与测试', heading: '日常核对与版本验收',
      intro: '团队共用同一份说明。每次调整分类或流程，同时更新定义、测试用例和版本记录。',
      rows: [
        ['资料复核', '按月核对教师主页、论文、专利公告及项目近况。访谈时确认学生角色、团队意愿和公司主体，记录来源及日期。'],
        ['投研复核', '逐条对照初筛依据，核验团队、资助、主体、论文和评分理由。周会确认约谈名单、跟进人和截止时间。'],
        ['演示与分享', '投资人简报链接只展示公开资料。内部会议可勾选附加匿名统计，在本机打印或另存 PDF。项目清单、周报、初筛汇总与备份由团队内部保管。'],
        ['备份与恢复', '换设备或清除站点数据前，分别导出资料维护与项目管理的 JSON。先恢复补录，再恢复跟进。预览数量并核对冲突。'],
        ['检索测试', '分别用姓名、英文项目名和专利号检索，核对列表与详情。检查图谱展开、返回、重置和移动端按钮。'],
        ['流程测试', '在独立测试环境录入临时项目，检查重名提示、六阶段筛选、评分、归档、刷新和备份恢复。核对简报只含公开内容。'],
        ['问题反馈', '记录版本、设备、入口、复现步骤、预期和实际结果。修复后按相同步骤复测，检查相邻功能。']
      ]
    },
    {
      id: 'history', label: '更新记录', heading: '公开版本记录',
      intro: '下列日期按版本发布顺序排列。条目与关系分别计数，补充已有成果的证据时只计更新。',
      rows: [
        [version + ' 本版', '改用科研转化总览作为首页，按成果阶段归类 36 条课题与成果。项目跟进延伸到投资决策，增加项目评分、使用说明与本机更新统计。'],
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
      element('p', '从本版起按本地日期统计保存次数，导入按实际新增条数计。此处只保留计数，项目详情见各自的推进记录。')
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
