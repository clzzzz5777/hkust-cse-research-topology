/* Public evidence for directions 04–08, checked 2026-12-17.
   Dates identify project starts, prior roles or publication dates, not current appointments.
   Amounts are recorded once at the level stated by the source. */
(() => {
  'use strict';
  const zhou = {
    person: 'person-xiaofang-zhou',
    source: '周晓方 · 课题与资助清单',
    url: 'https://sites.google.com/view/xiaofang-zhou/home/research-grants-and-projects'
  };
  const song = {
    person: 'person-yangqiu-song',
    source: '香港科大数学系 · 宋阳秋履历',
    url: 'https://www.math.hkust.edu.hk/people/faculty/profile/yqsong/'
  };
  const ma = {
    person: 'person-xiaojuan-ma',
    source: '麻晓娟 · 履历与资助项目，第 1–2 页',
    url: 'https://cse.hkust.edu.hk/~mxj/file/cv2023_XiaojuanMa-EN.pdf'
  };
  const arpit = {
    person: 'person-arpit-narechania',
    source: 'Arpit Narechania · 个人履历，第 1–2 页',
    url: 'https://narechania.com/docs/arpit_narechania_cv.pdf'
  };
  const knowledge = {
    person: 'person-lei-chen',
    source: '陈雷团队 · 知识库研究组',
    url: 'https://personal.hkust-gz.edu.cn/Chenlei/group-knowledge-base-projects.html?v=d443ad4914fd'
  };
  const medical = {
    person: 'person-lei-chen',
    source: '陈雷团队 · 医疗人工智能研究组',
    url: 'https://personal.hkust-gz.edu.cn/Chenlei/group-ai-for-medical-projects.html?v=d443ad4914fd'
  };
  const zhang = {
    person: 'person-charles-zhang',
    source: '香港科大计算机系 · 张川履历',
    url: 'https://cse.hkust.edu.hk/admin/people/faculty/profile/charlesz'
  };
  const gary = {
    person: 'person-gary-shueng-han-chan',
    source: '香港科大工学院 · 地理围栏技术转让',
    url: 'https://seng.hkust.edu.hk/news/20200319/hkust-researchers-develop-smart-geo-fencing-technology-home-quarantine-amid-covid-19-pandemic'
  };
  // The PI lists ten distinct industrial lab projects, without naming corporate partners.
  const jointProjects = [
    ['2025', '知识图谱增强检索生成', 500000],
    ['2024–2025', '大规模行业知识图谱构建', 1100000],
    ['2024–2026', '大模型数据预处理与合成数据生成', 835000],
    ['2024–2026', '多模态大模型训练数据质量评估', 210000],
    ['2023–2024', '电信行业定制大语言模型研发与应用', 2000000],
    ['2023–2024', '大规模货运装卸的实时交通预测', 500000],
    ['2023–2024', '基于动态金融知识图谱的量化投资数据引擎', 600000],
    ['2023–2024', '基于知识图谱的反洗钱方法', 500000],
    ['2022–2023', '基于知识图谱的专利评估', 682000],
    ['2022–2023', '大规模货运装卸系统的拥堵识别与根因分析', 600000]
  ];

  window.IndustryData = [
    {
      person: 'person-junxian-he', kind: 'role', org: 'Facebook AI Research',
      title: '曾在 Facebook AI Research 参与研究', date: '2019',
      detail: '何俊贤在个人主页列出这段研究经历。现时在 Meta 的具体职务待确认。',
      source: '何俊贤 · 个人主页', url: 'https://jxhe.github.io/'
    },
    {
      person: 'person-junxian-he', kind: 'role', org: 'Salesforce Research',
      title: '曾在 Salesforce Research 参与研究', date: '2020',
      detail: '何俊贤在博士阶段曾赴 Salesforce Research，主页未列具体职称。',
      source: '何俊贤 · 个人主页', url: 'https://jxhe.github.io/'
    },
    {
      person: 'person-junxian-he', kind: 'collab', org: 'DeepSeek-AI',
      title: 'CodeI/O · 从程序输入输出学习推理', date: '2025',
      detail: '项目作者来自 DeepSeek、上海交大与香港科大。何俊贤以香港科大身份共同署名，研究如何把代码执行过程转为推理训练数据。',
      source: 'CodeI/O · 项目组官网', url: 'https://codei-o.github.io/'
    },
    {
      person: 'person-junxian-he', project: 'tool', kind: 'news', org: 'OpenAI',
      title: 'GPT-5.4 发布报告列出 Toolathlon 评测', date: '2026-03-05',
      detail: 'OpenAI 在工具使用评测中列出 Toolathlon 结果。可查到外部使用记录，商业合作另需证明。',
      source: 'OpenAI · GPT-5.4 发布报告', url: 'https://openai.com/index/introducing-gpt-5-4/'
    },
    {
      person: 'person-junxian-he', project: 'tool', kind: 'news', org: 'OpenAI',
      title: 'GPT-5.4 mini 与 nano 引用 Toolathlon', date: '2026-03-17',
      detail: '同一厂商在小模型发布报告中再次用这套任务比较不同模型的工具调用表现。',
      source: 'OpenAI · 小模型发布报告', url: 'https://openai.com/index/introducing-gpt-5-4-mini-and-nano/'
    },
    {
      ...song, kind: 'role', org: '华为诺亚方舟实验室',
      title: '曾任访问研究员', date: '2012', detail: '2012–2013 年在香港科大做博士后的同时，在华为香港实验室访问研究。'
    },
    {
      ...song, kind: 'role', org: '微软亚洲研究院',
      title: '曾任副研究员', date: '2010', detail: '2010–2012 年任 Associate Researcher。'
    },
    {
      ...song, kind: 'role', org: 'IBM 中国研究院',
      title: '曾任研究员', date: '2009', detail: '2009–2010 年任 Staff Researcher。'
    },
    {
      person: 'person-yangqiu-song', kind: 'news', org: '腾讯 AI Lab',
      title: '获腾讯犀牛鸟专项研究奖', date: '2020',
      detail: '香港科大公布宋阳秋获得腾讯 AI Lab 2019 年度犀牛鸟专项研究计划 Research Excellence Award，活动于 2020 年举行。',
      source: '香港科大计算机系 · 腾讯专项研究计划', url: 'https://cse.hkust.edu.hk/News/TALRB2020/'
    },
    {
      person: 'person-yi-r-fung', kind: 'news', org: '香港科大工学院',
      title: '可信推理与智能体研究入选 AAAI 新教师展示', date: '2025-12-10',
      detail: '校方报道冯一人入选 AAAI 2026 新教师展示计划，研究聚焦以人为本的基础模型推理与智能体框架。',
      source: '香港科大工学院 · AAAI 2026', url: 'https://seng.hkust.edu.hk/news/20251210/prof-may-fung-and-alumna-dr-wang-yaqing-selected-aaai-new-faculty-highlights-program'
    },
    {
      person: 'person-shing-chi-cheung', kind: 'role', org: '汇丰银行',
      title: '提供金融软件测试技术咨询', date: '',
      detail: '个人专业活动清单列明面向对象技术和金融软件测试的咨询经历，具体年份待核。',
      source: '张成志 · 技术咨询清单', url: 'https://cse.hkust.edu.hk/faculty/scc/professional.html'
    },
    {
      person: 'person-shing-chi-cheung', kind: 'role', org: '摩根大通银行',
      title: '提供金融应用开发技术咨询', date: '',
      detail: '咨询涉及组件开发、通用安全服务和图形界面设计，任期未列。',
      source: '张成志 · 技术咨询清单', url: 'https://cse.hkust.edu.hk/faculty/scc/professional.html'
    },
    {
      person: 'person-shing-chi-cheung', kind: 'grant', org: '香港科大信和软件研究所',
      title: 'αGATE PORTAL · 射频识别智能货运闸门', date: '',
      detail: '研究所资助清单列出张成志及该课题，具体获批时间与金额待补。',
      source: '香港科大 · 信和软件研究所资助清单', url: 'https://cse.hkust.edu.hk/ssri/project/proj.html'
    },
    {
      ...zhang, kind: 'role', org: '华为', title: '曾任专家顾问', date: '',
      detail: '院系履历列明专家顾问经历，未注明任期。'
    },
    {
      ...zhang, kind: 'role', org: '摩托罗拉', title: '曾任软件工程师', date: '',
      detail: '院系履历列明在 Motorola Inc. 的软件开发经历。'
    },
    {
      person: 'person-jiasi-shen', kind: 'grant', org: '阿里巴巴 · 香港研资局',
      title: 'ProfiX · 用图神经网络优化编译器', date: '2025',
      detail: '沈嘉思等人的论文致谢列出阿里巴巴创新研究计划和研资局项目 26216025，具体金额待补。',
      source: 'ProfiX 论文 · 第 11 页', url: 'https://shenjiasi.com/assets/neurips25-profix.pdf#page=11'
    },
    {
      person: 'person-jiasi-shen', kind: 'news', org: '香港科大工学院',
      title: '自动化软件迁移研究在产学论坛展示', date: '2026-04-22',
      detail: '沈嘉思在计算机系研究与技术论坛介绍软件迁移和演进的自动化方法，校方报道了这次产业交流。',
      source: '香港科大工学院 · 研究与技术论坛', url: 'https://seng.hkust.edu.hk/news/20260422/research-and-technology-forum-highlights-cse-departments-research-and-industry-engagement'
    },
    {
      person: 'person-ke-yi', kind: 'collab', org: '阿里巴巴',
      title: '数值查询中的隐私数据发布', date: '2022',
      detail: '易珂与阿里巴巴研究人员共同发表 KDD 论文，致谢列明阿里巴巴创新研究计划支持。',
      source: 'KDD 2022 论文 · 署名与致谢', url: 'https://cse.hkust.edu.hk/~yike/Private_numerical_queries.pdf'
    },
    {
      ...zhou, project: 'gem', kind: 'grant', org: '香港研资局',
      title: '面向大规模最大内积检索的图索引', date: '2026',
      detail: '周晓方主持 2026–2028 年课题 16210625。GEM 论文致谢列出该课题，金额为整项资助，GEM 分摊额待核。',
      amount: 924121, currency: 'HKD', scope: '研资局整项课题',
      teamUrl: 'https://arxiv.org/pdf/2603.20336#page=14'
    },
    {
      person: 'person-xiaofang-zhou', project: 'gem', kind: 'collab',
      org: '微众银行 · 沐曦', title: 'GEM · 多向量检索的图索引', date: '2026',
      detail: '论文致谢列出港科大与微众银行、沐曦的联合实验室资助 WEB24EG01 和 METAX24EG01。两家机构共同支持的一项研究只计一次。',
      source: 'GEM 论文 · 第 14 页致谢', url: 'https://arxiv.org/pdf/2603.20336#page=14'
    },
    ...jointProjects.map(([period, title, amount]) => ({
      ...zhou, kind: 'collab', org: '香港科大产业联合实验室',
      title, date: period.slice(0, 4), amount, currency: 'HKD', scope: '产业联合实验室单项课题',
      detail: period + ' 年，周晓方担任项目负责人。清单列明产业联合实验室课题及金额，企业名称待补。'
    })),
    {
      ...zhou, kind: 'grant', org: '广州市南沙区政府', date: '2023',
      title: '数字内容合成技术与数字人示范应用', detail: '周晓方主持的 2023–2026 年项目 2023ZD007，使用大语言模型研究数字内容合成。',
      amount: 641580, currency: 'CNY', scope: '单项课题'
    },
    {
      person: 'person-raymond-chi-wing-wong', kind: 'role', org: 'IBM T. J. Watson 研究中心',
      title: '暑期研究实习', date: '2007', detail: '2007 年 8–9 月在 IBM 研究中心实习。',
      source: '黄智荣 · 个人履历', url: 'https://home.cse.hkust.edu.hk/~raywong/'
    },
    {
      person: 'person-raymond-chi-wing-wong', kind: 'collab', org: '华为诺亚方舟实验室',
      title: '动态路网的最快路径与时间查询', date: '2020',
      detail: '华为诺亚方舟实验室、香港科大与南洋理工大学研究者共同发表 SIGMOD 论文，研究路况变化时怎样快速重新规划路径。',
      source: 'SIGMOD 2020 · 联合论文', url: 'https://home.cse.ust.hk/~raywong/paper/sigmod20-dynamic.pdf'
    },
    {
      ...knowledge, kind: 'collab', org: 'Meta', date: '2023', title: 'CRAG · 检索增强生成评测与挑战赛',
      detail: '陈雷团队在产业合作清单中列出与 Meta 合作的 CRAG 项目，用于比较检索增强生成的表现。'
    },
    {
      ...knowledge, kind: 'collab', org: '中石油勘探院', date: '2023', title: '科研业务知识图谱的智能搜索',
      detail: '陈雷团队与中石油勘探院围绕科研业务资料研究智能搜索引擎算法。'
    },
    {
      ...medical, kind: 'collab', org: '安必平集团', date: '2023', title: '病理图片智能标注',
      detail: '陈雷医疗人工智能研究组列出的产业合作，目标是减少病理图像的人工标注工作。'
    },
    {
      ...medical, kind: 'collab', org: '安必平集团', date: '2025', title: '跨模态数据处理与机器学习模型训练',
      detail: '团队在 2025 年产业合作清单中单独列出这项模型训练课题。'
    },
    {
      ...medical, kind: 'collab', org: '中尚医疗', date: '2025', title: '阴道镜报告解读',
      detail: '陈雷团队列出的医学报告解读合作，医院使用范围和产品进展待核。'
    },
    {
      person: 'person-qiong-luo', kind: 'collab', org: '微软 · 新浪', date: '2008',
      title: 'Mars · 图形处理器上的 MapReduce 计算',
      detail: '罗琼团队与微软、新浪研究人员共同署名，探索由图形处理器执行大规模数据处理任务。',
      source: 'PACT 2008 · Mars 论文', url: 'https://cse.hkust.edu.hk/catalac/papers/mars_pact08.pdf'
    },
    {
      person: 'person-qiong-luo', kind: 'grant', org: '微软 SQL Server 中国研发团队 · 香港研资局',
      title: 'StarFlow · 天文观测数据处理', date: '',
      detail: '课题组列出企业资助编号 MRA11EG01 和三个研资局项目编号。资助金额与期限待补。',
      source: '香港科大 · StarFlow 项目组', url: 'https://cse.hkust.edu.hk/starflow/'
    },
    {
      person: 'person-linping-yuan', kind: 'role', org: 'UISEE Technology',
      title: '曾在驭势科技实习', date: '2019',
      detail: '袁林萍履历列出 2019 年在 UISEE Technology 南京的实习经历。',
      source: '袁林萍 · 个人履历', url: 'https://yuanlinping.top/cv/'
    },
    {
      person: 'person-linping-yuan', kind: 'grant', org: '香港科大',
      title: '校内研究支持金', date: '2026-09-08',
      detail: '校方研究档案列明袁林萍担任负责人。公开页未列资助金额或企业参与。',
      source: '香港科大研究档案 · 校内资助', url: 'https://researchportal.hkust.edu.hk/en/projects/internal-research-support-grant-66/'
    },
    {
      person: 'person-huamin-qu', people: ['person-mengqian-lu', 'person-xiaofang-zhou'],
      kind: 'grant', org: '香港研资局', date: '2025',
      title: '香港海岸数字孪生与极端风暴潮应对',
      detail: '屈华民、陆萌茜、周晓方均为联合负责人。三校获批预算 6,289.3 万港元，其中研资局资助 5,382.1 万港元，按项目计一次。',
      amount: 53821000, currency: 'HKD', scope: '三校联合项目 · 研资局资助部分',
      source: '香港研资局 · 第十四轮主题研究拨款', url: 'https://www.ugc.edu.hk/eng/rgc/funding_opport/trs/funded_research/trs14.html',
      teamUrl: 'https://researchportal.hkust.edu.hk/en/projects/a-digital-twin-for-enhancing-coastal-resilience-against-extreme-s-7/'
    },
    {
      person: 'person-huamin-qu', kind: 'news', org: '香港科大计算机系', date: '2026-08-21',
      title: '制造排产研究获 IEEE T-ASE 最佳论文奖',
      detail: '屈华民团队与北京大学合作，把工厂的非结构化资料转换为排产约束，研究如何降低人工配置工作量。',
      source: '香港科大计算机系 · 制造排产研究', url: 'https://cse.hkust.edu.hk/News/IEEETASE2026/'
    },
    {
      ...ma, kind: 'role', org: '华为诺亚方舟实验室', date: '2012',
      title: '曾任人机交互研究员', detail: '2012 年 12 月至 2015 年 6 月研究移动交互、移动智能和眼动追踪。',
      teamUrl: 'https://cse.hkust.edu.hk/~mxj/about.html'
    },
    {
      ...ma, kind: 'collab', org: '微众银行', date: '2019',
      title: '交互式协同在线广告', detail: '麻晓娟为项目 WEB19EG01-D 共同研究者，项目期为 2019 年 9 月至 2022 年 4 月。金额取自履历中的微众银行项目行。',
      amount: 418091, currency: 'HKD', scope: '企业项目经费'
    },
    {
      ...ma, kind: 'grant', org: '香港研资局', date: '2024',
      title: '人居环境中的机器人与物品交互', detail: '麻晓娟主持 2024–2026 年优配研究金项目 16207923，研究人们可以接受的机器人交互方式。',
      amount: 1228619, currency: 'HKD', scope: '单项课题'
    },
    {
      ...ma, kind: 'grant', org: '香港研资局', date: '2022',
      title: '结合知识和动作演示教机器人使用物品', detail: '麻晓娟主持 2022–2024 年优配研究金项目 16203421。',
      amount: 838393, currency: 'HKD', scope: '单项课题'
    },
    {
      ...ma, kind: 'grant', org: '香港创新科技基金', date: '2020',
      title: '5G 智联汽车的多模态车内助手', detail: '麻晓娟为 2020–2022 年项目 ITS/353/19FP 的共同研究者，金额按项目整体记录。',
      amount: 2945000, currency: 'HKD', scope: '联合项目'
    },
    {
      ...arpit, kind: 'role', org: 'Lumovia', date: '2018',
      title: '教育科技公司联合创始人', detail: '2018–2019 年在美国共同创办 Lumovia，负责开发结合增强现实与 5G 的物理教学应用。'
    },
    {
      ...arpit, kind: 'role', org: 'Rave Analytics', date: '2017',
      title: '曾任创始团队全栈工程师', detail: '2017–2018 年兼职开发美股交易平台前端，履历称公司后被收购。'
    },
    {
      ...arpit, kind: 'role', org: 'Adobe Research', date: '2021',
      title: '研究实习与数据分析工具研发', detail: '2021–2023 年多次研究实习。履历记载，数据准备研究成果部分功能已用于 Adobe 产品。'
    },
    {
      ...arpit, kind: 'grant', org: '阿里巴巴', date: '2026',
      people: ['person-xiaojuan-ma'], title: '与麻晓娟合作的研究资助',
      detail: 'Arpit Narechania 在履历中列明自己担任项目负责人，与麻晓娟合作。课题名称与金额待补。'
    },
    {
      person: 'person-qian-zhang', kind: 'role', org: '微软亚洲研究院', date: '1999',
      title: '曾任无线与网络研究组研究经理',
      detail: '张黔于 1999 年 7 月加入微软亚洲研究院，2005 年 9 月加入香港科大。',
      source: '张黔 · 个人主页', url: 'https://cse.hkust.edu.hk/~qianzh/'
    },
    {
      person: 'person-qian-zhang', kind: 'grant', org: '香港研资局', date: '2024-07-31',
      title: '用毫米波信号开展非接触人体感知',
      detail: '张黔获 2024/25 年度高级研究学者计划资助，课题面向非接触人体感知和老龄化研究。',
      amount: 8000000, currency: 'HKD', scope: '高级研究学者资助',
      source: '香港科大老龄科学中心 · 获资助项目',
      url: 'https://aging.hkust.edu.hk/news/hkust-academics-named-rgc-senior-research-and-research-fellows-aging-research-projects'
    },
    {
      ...gary, kind: 'role', org: 'Compathnion Technology', date: '2015',
      title: '室内定位企业创办人', detail: '据 2020 年校方报道，陈双幸于 2015 年创立这家公司，将室内定位技术用于商场和医院。'
    },
    {
      ...gary, kind: 'news', org: 'Compathnion Technology', date: '2020-03-19',
      title: '地理围栏技术获许可并用于 StayHomeSafe',
      detail: '香港科大披露，陈双幸团队的 Signature Home 技术已许可给 Compathnion 并用于该手机应用。'
    },
    {
      person: 'person-gary-shueng-han-chan', kind: 'collab', org: '新世界发展研发团队 · 电讯盈科企业方案 · 领展',
      title: '商场室内定位技术的商业试验', date: '2018-04-04',
      detail: '香港科大介绍陈双幸团队在海港城部署室内定位技术，并与多家企业开展商场试验。同一项试验按一个课题记录。',
      source: '香港科大计算机系 · 智慧城市定位', url: 'https://cse.hkust.edu.hk/pg/research/projects/gchan/lst/'
    }
  ];
})();
