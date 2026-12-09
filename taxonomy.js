// The two upper levels are editorial. The source index below preserves original headings and membership.
window.ATLAS_TAXONOMY = {
  groups: [
    {
      id: "disc-ai",
      title: "人工智能与机器学习",
      shortTitle: "人工智能",
      english: "Artificial Intelligence and Machine Learning",
      color: "#BCB0F3",
      description: "研究机器如何理解语言、生成不同形式的内容，以及如何从数据学习并制定行动。",
      sections: [
        {"id": "branch-ai-language", "title": "语言与多模态", "directionIds": ["04", "14"]},
        {"id": "branch-ai-decision", "title": "学习与决策", "directionIds": ["11", "12"]}
      ]
    },
    {
      id: "disc-perception",
      title: "视觉、交互与机器人",
      shortTitle: "视觉与交互",
      wideLabel: "视觉·交互·机器人",
      english: "Vision, Interaction and Robotics",
      color: "#89CDCD",
      description: "从图像和信号中感知环境，呈现场景，研究人与系统的交互，以及机器人的自主行动。",
      sections: [
        {"id": "branch-perception-vision", "title": "视觉与图形计算", "directionIds": ["01", "13"]},
        {"id": "branch-perception-interaction", "title": "人机交互与移动感知", "directionIds": ["07", "08"]},
        {"id": "branch-perception-autonomy", "title": "自主机器人", "directionIds": ["17"]}
      ]
    },
    {
      id: "disc-systems",
      title: "计算系统与软件",
      shortTitle: "系统与软件",
      english: "Computer Systems and Software",
      color: "#8BB8F0",
      description: "研究处理器、网络与计算系统如何运行，以及怎样编写、编译、测试和维护软件。",
      sections: [
        {"id": "branch-systems-infrastructure", "title": "网络与计算架构", "directionIds": ["02", "15"]},
        {"id": "branch-systems-programming", "title": "软件与程序语言", "directionIds": ["05", "16"]}
      ]
    },
    {
      id: "disc-data",
      title: "数据管理与安全",
      shortTitle: "数据与安全",
      english: "Data Management and Security",
      color: "#8CD5B9",
      description: "研究如何组织和查询数据，以及如何保护系统、隐私与计算结果。",
      sections: [
        {"id": "branch-data-query", "title": "数据存储与查询", "directionIds": ["06"]},
        {"id": "branch-data-security", "title": "安全与隐私保护", "directionIds": ["03"]}
      ]
    },
    {
      id: "disc-theory",
      title: "计算理论与算法",
      shortTitle: "理论与算法",
      english: "Theory of Computation and Algorithms",
      color: "#DDD0A2",
      description: "分析几何问题的计算代价与误差，以及信息编码能够达到的纠错界限。",
      sections: [
        {"id": "branch-theory-geometry", "title": "几何算法", "directionIds": ["09"]},
        {"id": "branch-theory-information", "title": "信息与编码", "directionIds": ["10"]}
      ]
    },
    {
      id: "disc-climate",
      title: "气候与环境科学",
      shortTitle: "气候科学",
      english: "Climate and Environmental Science",
      color: "#8EBFC7",
      description: "追踪大气水汽，研究季风、极端天气以及延伸期气候预测。",
      sections: [
        {"id": "branch-climate-hydrology", "title": "水循环与极端天气", "directionIds": ["18"]}
      ]
    },
    {
      id: "disc-finance",
      title: "金融学",
      shortTitle: "金融学",
      english: "Finance",
      color: "#EBA9B2",
      description: "从持仓、交易和对冲行为研究股票、债券等资产的价格形成。",
      sections: [
        {"id": "branch-finance-markets", "title": "金融市场与投资行为", "directionIds": ["19"]}
      ]
    },
    {
      id: "disc-materials",
      title: "材料与光电工程",
      shortTitle: "材料与光电",
      english: "Materials and Optoelectronics",
      color: "#D5ACED",
      description: "研究钙钛矿材料的微观缺陷、太阳能电池的稳定性和大面积光伏组件。",
      sections: [
        {"id": "branch-materials-photovoltaics", "title": "光伏材料与器件", "directionIds": ["20"]}
      ]
    }
  ],
  source: {"title": "HKUST-CSE 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/", "scope": "香港科技大学 · CSE 及其他院系", "checkedAt": "2026-12-09", "directionCount": 20, "peopleCount": 52},
  note: "原站首页把 CSE 和其他院系的教师编在同一份目录中。以下学科及分支用于浏览；方向名称与人员归属按原站首页各表保留。",
  sourceDirections: [
    {
      id: "01",
      title: "计算机视觉",
      english: "Computer Vision",
      aliases: ["CV", "视觉识别"],
      sourceAnchor: "page-root-root--doxjpUOGkhY5DDHPd3ZjMbCJeMd",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpUOGkhY5DDHPd3ZjMbCJeMd",
      peopleIds: ["person-qifeng-chen", "person-hao-chen", "person-sai-kit-yeung", "person-jiaya-jia", "person-long-quan", "person-chi-keung-tang", "person-dan-xu", "person-long-chen", "person-yinghao-xu"],
      peopleCount: 9,
      scopeNote: "原站教师索引。"
    },
    {
      id: "02",
      title: "计算机网络与系统",
      english: "Computer Networks and Systems",
      aliases: ["networking", "网络系统"],
      sourceAnchor: "page-root-root--doxjp1JL51mA5RLcWGOJqUV4qVx",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjp1JL51mA5RLcWGOJqUV4qVx",
      peopleIds: ["person-kai-chen", "person-mo-li", "person-binhang-yuan", "person-xiaomin-ouyang", "person-song-guo", "person-bo-li", "person-brahim-bensaou", "person-wei-wang"],
      peopleCount: 8,
      scopeNote: "原站教师索引。"
    },
    {
      id: "03",
      title: "计算机安全与隐私",
      english: "Computer Security and Privacy",
      aliases: ["cybersecurity", "信息安全"],
      sourceAnchor: "page-root-root--doxjpd78BVrQKVvtWIvn8FT9ACh",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpd78BVrQKVvtWIvn8FT9ACh",
      peopleIds: ["person-shuai-wang", "person-dimitris-papadopoulos", "person-mingxun-zhou"],
      peopleCount: 3,
      scopeNote: "原站教师索引。"
    },
    {
      id: "04",
      title: "自然语言处理",
      english: "Natural Language Processing",
      aliases: ["NLP", "语言处理"],
      sourceAnchor: "page-root-root--doxjpcwDCLyOyCNwp8qC4cJpcig",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpcwDCLyOyCNwp8qC4cJpcig",
      peopleIds: ["person-junxian-he", "person-yangqiu-song", "person-yi-r-fung"],
      peopleCount: 3,
      scopeNote: "原站教师索引。"
    },
    {
      id: "05",
      title: "软件工程",
      english: "Software Engineering",
      aliases: ["SE", "软件测试"],
      sourceAnchor: "page-root-root--doxjpLGyxEo4n1boul7iJEODUxJ",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpLGyxEo4n1boul7iJEODUxJ",
      peopleIds: ["person-shing-chi-cheung", "person-charles-zhang", "person-jiasi-shen"],
      peopleCount: 3,
      scopeNote: "原站教师索引。"
    },
    {
      id: "06",
      title: "数据库与数据管理",
      english: "Databases and Data Management",
      aliases: ["DB", "DBMS", "数据库系统"],
      sourceAnchor: "page-root-root--doxjpkJt9hzUkcjnPNQdTuj7wIb",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpkJt9hzUkcjnPNQdTuj7wIb",
      peopleIds: ["person-ke-yi", "person-xiaofang-zhou", "person-raymond-chi-wing-wong", "person-lei-chen", "person-qiong-luo"],
      peopleCount: 5,
      scopeNote: "原站教师索引。"
    },
    {
      id: "07",
      title: "人机交互与可视化",
      english: "Human–Computer Interaction and Visualization",
      aliases: ["HCI", "可视分析"],
      sourceAnchor: "page-root-root--doxjpSsy4SxdRAAjLF3IX933A7b",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpSsy4SxdRAAjLF3IX933A7b",
      peopleIds: ["person-linping-yuan", "person-huamin-qu", "person-xiaojuan-ma", "person-arpit-narechania"],
      peopleCount: 4,
      scopeNote: "原站教师索引。"
    },
    {
      id: "08",
      title: "移动计算与感知",
      english: "Mobile Computing and Sensing",
      aliases: ["移动感知", "移动设备"],
      sourceAnchor: "page-root-root--doxjpaHgheCDO37LNT6bEbGHrjc",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpaHgheCDO37LNT6bEbGHrjc",
      peopleIds: ["person-qian-zhang", "person-gary-shueng-han-chan"],
      peopleCount: 2,
      scopeNote: "原站教师索引。"
    },
    {
      id: "09",
      title: "计算几何与算法",
      english: "Computational Geometry and Algorithms",
      aliases: ["计算几何", "几何算法"],
      sourceAnchor: "page-root-root--doxjpfUlN5rEGZQ98lQYuW4hBEd",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpfUlN5rEGZQ98lQYuW4hBEd",
      peopleIds: ["person-siu-wing-cheng", "person-sunil-arya"],
      peopleCount: 2,
      scopeNote: "原站教师索引。"
    },
    {
      id: "10",
      title: "编码与信息论",
      english: "Coding and Information Theory",
      aliases: ["编码理论", "纠错码"],
      sourceAnchor: "page-root-root--doxjprODGZ9ghWIlSJC1OVnzdCb",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjprODGZ9ghWIlSJC1OVnzdCb",
      peopleIds: ["person-cunsheng-ding"],
      peopleCount: 1,
      scopeNote: "原站教师索引。"
    },
    {
      id: "11",
      title: "机器学习理论与优化",
      english: "Machine Learning Theory and Optimization",
      aliases: ["ML", "机器学习"],
      sourceAnchor: "page-root-root--doxjpIHPtirWVBHyG6wbdRCTEbc",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpIHPtirWVBHyG6wbdRCTEbc",
      peopleIds: ["person-james-tin-yau-kwok", "person-nevin-lianwen-zhang", "person-zihan-zhang"],
      peopleCount: 3,
      scopeNote: "原站教师索引。"
    },
    {
      id: "12",
      title: "知识表示与规划",
      english: "Knowledge Representation and Planning",
      aliases: ["KR", "知识表示"],
      sourceAnchor: "page-root-root--doxjpvSUqUcxfPflrVFJTFBre5g",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpvSUqUcxfPflrVFJTFBre5g",
      peopleIds: ["person-fangzhen-lin"],
      peopleCount: 1,
      scopeNote: "原站教师索引。"
    },
    {
      id: "13",
      title: "计算机图形学",
      english: "Computer Graphics",
      aliases: ["CG", "图形学"],
      sourceAnchor: "page-root-root--doxjpNmLg9z3x83HbGBQiulgRjb",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpNmLg9z3x83HbGBQiulgRjb",
      peopleIds: ["person-pedro-sander"],
      peopleCount: 1,
      scopeNote: "原站教师索引。"
    },
    {
      id: "14",
      title: "音频与多模态生成",
      english: "Audio and Multimodal Generation",
      aliases: ["多模态", "音频生成"],
      sourceAnchor: "page-root-root--doxjpvmcZ9QHh88ruizZXiu9tNc",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpvmcZ9QHh88ruizZXiu9tNc",
      peopleIds: ["person-yike-guo"],
      peopleCount: 1,
      scopeNote: "原站教师索引。"
    },
    {
      id: "15",
      title: "计算机体系结构",
      english: "Computer Architecture",
      aliases: ["体系结构", "计算机架构"],
      sourceAnchor: "page-root-root--doxjpCEJ89pq0ll1qxTTLrIcRPg",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpCEJ89pq0ll1qxTTLrIcRPg",
      peopleIds: ["person-chaojian-li"],
      peopleCount: 1,
      scopeNote: "原站教师索引。"
    },
    {
      id: "16",
      title: "编程语言与编译器",
      english: "Programming Languages and Compilers",
      aliases: ["PL", "编程语言", "编译器"],
      sourceAnchor: "page-root-root--doxjpb1goPcdKJrz4fS57SX4DLb",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpb1goPcdKJrz4fS57SX4DLb",
      peopleIds: ["person-lionel-parreaux"],
      peopleCount: 1,
      scopeNote: "原站教师索引。"
    },
    {
      id: "17",
      title: "机器人与自主系统",
      english: "Robotics and Autonomous Systems",
      aliases: ["robotics", "机器人"],
      sourceAnchor: "page-root-root--doxjp8enZU8Sq6QcXTN4H3WMcUa",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjp8enZU8Sq6QcXTN4H3WMcUa",
      peopleIds: ["person-fumin-zhang"],
      peopleCount: 1,
      scopeNote: "原站跨院系条目。张福民的资料页列出电子及计算机工程学系、机械及航空航天工程学系、海洋科学系。"
    },
    {
      id: "18",
      title: "水文气象与气候预测",
      english: "Hydrometeorology and Climate Prediction",
      aliases: ["hydrology", "meteorology", "水文气象"],
      sourceAnchor: "page-root-root--doxjpVAlyl6UHMe8Tn7G6ckuJvb",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpVAlyl6UHMe8Tn7G6ckuJvb",
      peopleIds: ["person-mengqian-lu"],
      peopleCount: 1,
      scopeNote: "原站跨院系条目。陆萌茜的资料页列出土木与环境工程系、海洋科学系、金融学系。"
    },
    {
      id: "19",
      title: "资产定价与行为金融",
      english: "Asset Pricing and Behavioral Finance",
      aliases: ["behavioral finance", "行为金融"],
      sourceAnchor: "page-root-root--doxjpMIPUO4mE62uUm7a2gtkdLh",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpMIPUO4mE62uUm7a2gtkdLh",
      peopleIds: ["person-dong-lou"],
      peopleCount: 1,
      scopeNote: "原站跨院系条目。楼栋的资料页列出金融学系。"
    },
    {
      id: "20",
      title: "钙钛矿半导体与光电器件",
      english: "Perovskite Semiconductors and Optoelectronic Devices",
      aliases: ["perovskites", "钙钛矿", "光电器件"],
      sourceAnchor: "page-root-root--doxjpPTUy9KDIgpYyZHGWd1d9Yg",
      sourceUrl: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-root-root--doxjpPTUy9KDIgpYyZHGWd1d9Yg",
      peopleIds: ["person-yuanyuan-zhou"],
      peopleCount: 1,
      scopeNote: "原站跨院系条目。周圆圆的资料页列出材料系、化学及生物工程学系。"
    }
  ],
  facultyTopics: {
    "person-qifeng-chen": {
      keywords: ["计算摄影", "图像编辑", "视频生成", "自动驾驶感知"],
      summary: "研究如何按指令修改图像或视频，以及机器如何凭视觉辨识驾驶环境。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-qifeng-main"
    },
    "person-hao-chen": {
      keywords: ["数字病理", "医学影像", "肿瘤影像", "手术视频"],
      summary: "研究从病理切片和医学影像中定位病变，并让医生能复核模型所用的依据。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-hao-main"
    },
    "person-sai-kit-yeung": {
      keywords: ["水下影像", "珊瑚监测", "全景定位", "三维场景编辑"],
      summary: "用视觉数据观测海洋生物，也研究相机在全景场景中的定位与场景编辑。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-yeung-main"
    },
    "person-jiaya-jia": {
      keywords: ["图像理解", "可控编辑", "视频生成", "视觉语言模型"],
      summary: "研究如何将语言指令对应到画面中的对象，使模型能修改指定区域或生成视频。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-jia-main"
    },
    "person-long-quan": {
      keywords: ["多视角几何", "三维重建", "物体编辑", "空间关系"],
      summary: "由照片和视频恢复物体与场景的形状，研究重建模型的局部编辑。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-quan-main"
    },
    "person-chi-keung-tang": {
      keywords: ["视频追踪", "三维运动", "图像配准", "精细分割"],
      summary: "研究镜头和物体都在运动时，如何在多帧画面中找准对应的对象与位置。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-cktang-main"
    },
    "person-dan-xu": {
      keywords: ["动态场景", "三维重建", "新视角合成", "开放类别识别"],
      summary: "研究从有限的移动视角恢复场景，并生成原相机没有拍到的画面。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-danxu-main"
    },
    "person-long-chen": {
      keywords: ["视觉关系", "多模态推理", "跨模态检索", "可控生成"],
      summary: "研究模型能否正确理解画面中对象的关系，并以此检索、生成或调整内容。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-longchen-main"
    },
    "person-yinghao-xu": {
      keywords: ["三维视觉", "空间记忆", "视频世界模型", "机器人控制"],
      summary: "研究模型如何记住相机经过的空间，并预测不同机器人动作带来的画面变化。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-justimyhxu-main"
    },
    "person-kai-chen": {
      keywords: ["数据中心网络", "分布式训练", "GPU 集群", "拥塞控制"],
      summary: "研究多台服务器训练模型时的数据传输、共享 GPU 的任务排队和网络拥塞。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-kai-main"
    },
    "person-mo-li": {
      keywords: ["低功耗物联网", "无线感知", "活动识别", "低空通信"],
      summary: "研究传感器和移动设备的通信与行为识别，以及低空服务所需的网络覆盖。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-mo-main"
    },
    "person-binhang-yuan": {
      keywords: ["异构 GPU", "分布式训练", "大模型推理", "气象数据"],
      summary: "研究如何组合不同型号的 GPU 执行模型任务，也分析模型处理气象资料的可靠性。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-binhang-main"
    },
    "person-xiaomin-ouyang": {
      keywords: ["移动感知", "传感器融合", "动作识别", "端侧信号处理"],
      summary: "研究用手机和穿戴设备的多路信号，在观测缺失或受干扰时辨认人的活动。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-ouyang-main"
    },
    "person-song-guo": {
      keywords: ["边缘计算", "协同训练", "大模型推理", "在轨计算"],
      summary: "研究设备算力和通信条件不同的情况下，怎样协作训练、部署和运行模型。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-songguo-main"
    },
    "person-bo-li": {
      keywords: ["分布式训练", "跨机构学习", "边缘视频", "网络传输"],
      summary: "研究多机和跨机构训练中的通信开销，以及边缘设备怎样处理和传送视频。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-bli-main"
    },
    "person-brahim-bensaou": {
      keywords: ["数据中心网络", "拥塞控制", "请求调度", "内容网络"],
      summary: "研究服务器集中发送数据时的排队问题，尤其关注短请求的等待时间。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-csbb-main"
    },
    "person-wei-wang": {
      keywords: ["GPU 资源调度", "在线推理", "分布式训练", "云函数"],
      summary: "研究共享算力时任务在哪里等待，以及怎样给推理、训练和云函数调度资源。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-weiwa-main"
    },
    "person-shuai-wang": {
      keywords: ["隐私计算", "结果验证", "模型权限", "智能体风控"],
      summary: "研究在原始数据受保护时怎样核对分析结果，也关注模型权限和交易智能体的风险监测。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-shuai-main"
    },
    "person-dimitris-papadopoulos": {
      keywords: ["零知识证明", "可验证计算", "模型验证", "数据库隐私"],
      summary: "研究怎样让第三方核对计算或查询结果，同时控制证明开销和数据披露。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-dipapado-main"
    },
    "person-mingxun-zhou": {
      keywords: ["隐私检索", "数据匹配", "身份验证", "匿名数据收集"],
      summary: "研究如何在查询、匹配和验证过程中减少中介看到的个人信息。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-mingxunz-main"
    },
    "person-junxian-he": {
      keywords: ["智能体评测", "语言模型推理", "答案核验", "工具调用"],
      summary: "研究怎样检验智能体的多步操作是否真正完成任务，以及语言模型推理的成本和可靠性。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-junxian-main"
    },
    "person-yangqiu-song": {
      keywords: ["知识图谱", "语言模型", "隐私判断", "知识检索"],
      summary: "研究从文本构建可检索的知识，以及语言模型如何判断哪些信息可以使用。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-yqsong-main"
    },
    "person-yi-r-fung": {
      keywords: ["多模态推理", "长任务评测", "视觉证据", "语言理解"],
      summary: "研究模型如何综合文字、画面和声音完成多步任务，并定位推理出错的环节。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-yrfung-main"
    },
    "person-shing-chi-cheung": {
      keywords: ["自动化测试", "代码翻译", "软件变更", "错误定位"],
      summary: "研究怎样产生有效测试、验证跨语言翻译，并从版本变化中找出致错修改。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-cheung-main"
    },
    "person-charles-zhang": {
      keywords: ["程序分析", "数据依赖", "并发程序", "二进制分析"],
      summary: "研究如何从源代码或编译产物中还原数据流和线程之间的等待关系。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-charlesz-main"
    },
    "person-jiasi-shen": {
      keywords: ["软件迁移", "编译优化", "程序验证", "代码生成"],
      summary: "研究在迁移或改写现有软件时，怎样检查新程序是否保留原有行为。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-sjs-main"
    },
    "person-ke-yi": {
      keywords: ["查询优化", "增量计算", "差分隐私", "实时统计"],
      summary: "围绕数据库查询与统计，研究怎样减少重复计算，并控制发布结果时的数据泄露。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-keyi-main"
    },
    "person-xiaofang-zhou": {
      keywords: ["向量数据库", "多向量检索", "大模型推理", "空间基础模型"],
      summary: "研究向量库中的相似检索、大模型推理的开销，以及空间模型对位置和时间的理解。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-zxf-main"
    },
    "person-raymond-chi-wing-wong": {
      keywords: ["交互式查询", "偏好学习", "推荐系统", "数据可视化"],
      summary: "研究如何利用简短询问和用户选择，找准用户想看的数据或推荐结果。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-raywong-main"
    },
    "person-lei-chen": {
      keywords: ["异构数据", "知识图谱", "问答检索", "图计算"],
      summary: "研究把分散、表述不一的数据整合成可以查询和验证的知识。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-leichen-main"
    },
    "person-qiong-luo": {
      keywords: ["图数据查询", "科学数据", "结构比对", "分布式计算"],
      summary: "研究如何在图和科学数据中减少无效搜索，以及分布式处理时不必要的传输。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-luo-main"
    },
    "person-linping-yuan": {
      keywords: ["空间可视化", "沉浸式创作", "人机交互", "生成式 AI 纠错"],
      summary: "研究空间数据的展示和沉浸式创作，以及用户怎样纠正生成式系统对任务的误解。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-linping-main"
    },
    "person-huamin-qu": {
      keywords: ["数据可视化", "学习分析", "制造排产", "分析过程核验"],
      summary: "研究如何把学习、协作和分析过程呈现出来，让参与者能检查关键判断。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-huamin-main"
    },
    "person-xiaojuan-ma": {
      keywords: ["人机协作", "意图理解", "机器人交互", "协作对话"],
      summary: "研究智能系统如何理解人的意图，并在对话、协作或机器人操作中恰当地参与。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-mxj-main"
    },
    "person-arpit-narechania": {
      keywords: ["证据核查", "分析记录", "可视分析", "自然语言界面"],
      summary: "研究人怎样复核 AI 给出的依据，并在交互式数据分析中找回判断过程。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-arpit-main"
    },
    "person-qian-zhang": {
      keywords: ["可穿戴感知", "健康监测", "光谱检测", "低功耗无线"],
      summary: "研究用日常设备捕捉声音和反射等微弱信号，以观测生理状态或材料特征。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-qianzh-main"
    },
    "person-gary-shueng-han-chan": {
      keywords: ["室内定位", "移动视觉", "导航", "人流分析"],
      summary: "研究手机如何在室内定位和导航，并在有限的端侧算力下处理视觉信息。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-gchan-main"
    },
    "person-siu-wing-cheng": {
      keywords: ["计算几何", "轨迹简化", "误差界", "稀疏信号"],
      summary: "研究运动轨迹的比较与压缩，分析降低计算量后可以保证的精度。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-scheng-main"
    },
    "person-sunil-arya": {
      keywords: ["计算几何", "凸体近似", "几何分类", "距离度量"],
      summary: "研究几何形状可以近似得多简洁，以及距离定义如何影响点集的划分。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-arya-main"
    },
    "person-cunsheng-ding": {
      keywords: ["纠错码", "循环码", "编码界限", "组合设计"],
      summary: "研究码长与冗余对纠错能力的约束，以及怎样构造满足条件的编码。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-cding-main"
    },
    "person-james-tin-yau-kwok": {
      keywords: ["多目标学习", "时间序列", "优化", "知识检索"],
      summary: "研究多目标之间如何取舍，以及在多变量观测与外部知识条件下进行预测。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-jamesk-main"
    },
    "person-nevin-lianwen-zhang": {
      keywords: ["潜变量模型", "聚类", "跨数据适应", "视觉推理"],
      summary: "研究怎样从未标注的数据中发现结构，并检验模型能否适用于新的数据。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-lzhang-main"
    },
    "person-zihan-zhang": {
      keywords: ["决策学习", "试错成本", "部署约束", "计算预算"],
      summary: "研究试错机会或部署次数有限时，策略学习能够取得怎样的保证。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-zihanz-main"
    },
    "person-fangzhen-lin": {
      keywords: ["知识表示", "自动规划", "机器人调度", "不确定性推理"],
      summary: "研究在信息不足时怎样制定计划，以及如何同时分派仓库订单和安排机器人路线。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-flin-main"
    },
    "person-pedro-sander": {
      keywords: ["三维重建", "新视角合成", "动态场景", "三维布局"],
      summary: "研究利用少量素材重建动态场景，并从新的视角或时间重放画面。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-psander-main"
    },
    "person-yike-guo": {
      keywords: ["声音生成", "多模态模型", "创作控制", "视觉问答"],
      summary: "研究创作者怎样控制生成的声音，以及如何核查多模态模型对画面的判断。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-yikeguo-main"
    },
    "person-chaojian-li": {
      keywords: ["计算机架构", "端侧计算", "三维渲染", "AI 加速器"],
      summary: "研究在显存、算力和能耗约束下运行三维视觉与机器人任务的体系结构。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-chaojian-main"
    },
    "person-lionel-parreaux": {
      keywords: ["程序语言", "类型检查", "函数式编程", "编译优化"],
      summary: "研究如何检查组合程序的正确性，并降低函数式程序在运行时的资源开销。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-parreaux-main"
    },
    "person-fumin-zhang": {
      keywords: ["水下机器人", "海洋观测", "多机协同", "灵巧操作"],
      summary: "研究礁区长期观测、低空多机协作，以及机器人对柔性物体的操作。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-fumin-main"
    },
    "person-mengqian-lu": {
      keywords: ["水汽输送", "东亚季风", "极端天气", "延伸期预报"],
      summary: "研究暴雨水汽的来源、季风与极端事件的联系，以及数周尺度的降雨和高温预报。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-mengqian-main"
    },
    "person-dong-lou": {
      keywords: ["资产定价", "行为金融", "持仓交易", "汇率对冲"],
      summary: "分析真实持仓和市场交易，研究集中交易、被迫卖出及对冲与证券价格之间的联系。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-donglou-main"
    },
    "person-yuanyuan-zhou": {
      keywords: ["钙钛矿", "薄膜缺陷", "光伏组件", "电池稳定性"],
      summary: "研究薄膜微观缺陷怎样影响太阳能电池的衰减，以及组件放大后的效率保持。",
      url: "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-yuanyuan-main"
    }
  }
};
