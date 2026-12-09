// Applications are editorial groupings of tasks described in individual source records.
// directionIds refer only to the primary directions of those records.
// Evidence sourceIndices point into the same application’s sources array (zero-based).
window.ATLAS_APPLICATIONS = [
  {
    id: "app-digital-pathology",
    kind: "application",
    title: "数字病理",
    shortTitle: "数字病理",
    subtitle: "病理切片分析与数字病理工具。",
    projectIds: ["mstar", "smart"],
    directionIds: ["01"],
    sources: [
      {"title": "Nature Communications · 论文", "url": "https://doi.org/10.1038/s41467-025-66220-x"},
      {"title": "PubMed · 论文与作者", "url": "https://pubmed.ncbi.nlm.nih.gov/41387679/"},
      {"title": "交接数据 · samples / mstar", "file": "data/atlas_layers.json"},
      {"title": "《HKUST-CSE 研究脉络》· 第 1 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "1"},
      {"title": "陈浩 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-hao-main"},
      {"title": "交接数据 · samples / smart", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "mstar", "text": "mSTAR 研究怎样结合病理切片和配套的多模态资料，训练整张切片级别的病理模型。", "sourceIndices": [0, 1, 2]},
      {"projectId": "smart", "text": "材料记载 EmergingX 开发数字病理工具 SmartPath。", "sourceIndices": [3, 4, 5]}
    ]
  },
  {
    id: "app-clinical-conversation",
    kind: "application",
    title: "问诊记录与训练",
    shortTitle: "问诊记录与训练",
    subtitle: "把问诊对话整理为病历，或供医生练习问诊。",
    projectIds: ["smart"],
    directionIds: ["01"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 1 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "1"},
      {"title": "陈浩 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-hao-main"},
      {"title": "交接数据 · samples / smart", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "smart", "text": "SmartCare 研究从问诊对话整理病历，也开发医生问诊练习工具。", "sourceIndices": [0, 1, 2]}
    ]
  },
  {
    id: "app-data-retrieval",
    kind: "application",
    title: "数据库检索与查询",
    shortTitle: "数据库检索与查询",
    subtitle: "在向量库、结构化数据库或知识图谱中查询信息。",
    projectIds: ["gem", "sql", "kg"],
    directionIds: ["06"],
    sources: [
      {"title": "arXiv · 论文及录用说明", "url": "https://arxiv.org/abs/2603.20336"},
      {"title": "交接数据 · samples / gem", "file": "data/atlas_layers.json"},
      {"title": "《HKUST-CSE 研究脉络》· 第 3 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "3"},
      {"title": "易珂 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-keyi-main"},
      {"title": "交接数据 · samples / sql", "file": "data/atlas_layers.json"},
      {"title": "陈雷 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-leichen-main"},
      {"title": "宋阳秋 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-yqsong-main"},
      {"title": "交接数据 · samples / kg", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "gem", "text": "GEM 在向量集合上建立图索引，用于多向量相似检索。", "sourceIndices": [0, 1]},
      {"projectId": "sql", "text": "易珂条目的团队原型涉及 SQL 查询优化与增量计算。", "sourceIndices": [2, 3, 4]},
      {"projectId": "kg", "text": "宋阳秋条目涉及从文本建立可查询知识图谱。", "sourceIndices": [2, 5, 6, 7]}
    ]
  },
  {
    id: "app-logistics",
    kind: "application",
    title: "物流调度与急救配送",
    shortTitle: "物流调度与急救配送",
    subtitle: "涉及仓库订单调度，以及郊野救援物资投送试验。",
    projectIds: ["plan", "aero"],
    directionIds: ["12", "17"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 5 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "5"},
      {"title": "林方真 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-flin-main"},
      {"title": "交接数据 · samples / plan", "file": "data/atlas_layers.json"},
      {"title": "《HKUST-CSE 研究脉络》· 第 2 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "2"},
      {"title": "李默 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-mo-main"},
      {"title": "交接数据 · samples / aero", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "plan", "text": "订单与机器人路径联合规划研究在分派仓库订单时如何安排机器人的行走路线。", "sourceIndices": [0, 1, 2]},
      {"projectId": "aero", "text": "AeroRelief 学生团队试验用无人机向郊野求助者递送急救物资。", "sourceIndices": [3, 4, 5]}
    ]
  },
  {
    id: "app-tunnel-flight",
    kind: "application",
    title: "隧道自主飞行",
    shortTitle: "隧道自主飞行",
    subtitle: "研究无人机在狭窄隧道内的感知和自主飞行。",
    projectIds: ["fint"],
    directionIds: ["17"],
    sources: [
      {"title": "研究团队 · 论文与代码", "url": "https://github.com/HKUST-Aerial-Robotics/FINT"},
      {"title": "IEEE · 系统论文", "url": "https://doi.org/10.1109/TRO.2025.3548525"},
      {"title": "交接数据 · samples / fint", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "fint", "text": "FINT 的系统论文与公开代码针对狭窄隧道内的无人机自主飞行。", "sourceIndices": [0, 1, 2]}
    ]
  },
  {
    id: "app-reef-observation",
    kind: "application",
    title: "礁区环境观测",
    shortTitle: "礁区环境观测",
    subtitle: "研究水下机器人如何持续观测礁区环境。",
    projectIds: ["reef"],
    directionIds: ["17"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 6 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "6"},
      {"title": "张福民 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-fumin-main"},
      {"title": "交接数据 · samples / reef", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "reef", "text": "礁区水下机器人连续观测课题关注机器人在礁区持续观测海洋环境。", "sourceIndices": [0, 1, 2]}
    ]
  },
  {
    id: "app-media-generation",
    kind: "application",
    title: "视频与音频生成",
    shortTitle: "视频与音频生成",
    subtitle: "按给定要求编辑视频或生成音频。",
    projectIds: ["video"],
    directionIds: ["14"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 1 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "1"},
      {"title": "陈启峰 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-qifeng-main"},
      {"title": "《HKUST-CSE 研究脉络》· 第 5 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "5"},
      {"title": "郭毅可 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-yikeguo-main"},
      {"title": "交接数据 · samples / video", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "video", "text": "该条目并列收录可控视频编辑与指定情绪的音频生成两类研究。", "sourceIndices": [0, 1, 2, 3, 4]}
    ]
  },
  {
    id: "app-cluster-computing",
    kind: "application",
    title: "GPU 集群计算",
    shortTitle: "GPU 集群计算",
    subtitle: "研究算力集群的使用，以及不同型号 GPU 的协同训练与推理。",
    projectIds: ["sing", "gpu"],
    directionIds: ["02"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 2 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "2"},
      {"title": "陈凯 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-kai-main"},
      {"title": "交接数据 · samples / sing", "file": "data/atlas_layers.json"},
      {"title": "袁彬航 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-binhang-main"},
      {"title": "交接数据 · samples / gpu", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "sing", "text": "材料记载 SING Cloud 创办人将管理校园共享 GPU 集群的经验用于企业私有集群。", "sourceIndices": [0, 1, 2]},
      {"projectId": "gpu", "text": "异构 GPU 课题研究不同型号的 GPU 如何共同训练和运行大模型。", "sourceIndices": [0, 3, 4]}
    ]
  },
  {
    id: "app-software-quality",
    kind: "application",
    title: "软件测试与验证",
    shortTitle: "软件测试与验证",
    subtitle: "检查程序是否正确，定位造成软件错误的修改。",
    projectIds: ["castle", "program"],
    directionIds: ["05", "16"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 3 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "3"},
      {"title": "张成志 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-cheung-main"},
      {"title": "交接数据 · samples / castle", "file": "data/atlas_layers.json"},
      {"title": "《HKUST-CSE 研究脉络》· 第 6 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "6"},
      {"title": "Lionel Parreaux · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-parreaux-main"},
      {"title": "交接数据 · samples / program", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "castle", "text": "CASTLE 团队研究自动化软件测试和从版本历史发现致错修改。", "sourceIndices": [0, 1, 2]},
      {"projectId": "program", "text": "可组合程序与正确性检查课题研究如何检验程序是否正确。", "sourceIndices": [3, 4, 5]}
    ]
  },
  {
    id: "app-private-analysis",
    kind: "application",
    title: "数据保密与验证",
    shortTitle: "数据保密与验证",
    subtitle: "在保护原始数据的条件下分析数据或核验计算结果。",
    projectIds: ["privacy", "verify", "sql"],
    directionIds: ["03", "06"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 2 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "2"},
      {"title": "王帅 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-shuai-main"},
      {"title": "交接数据 · samples / privacy", "file": "data/atlas_layers.json"},
      {"title": "Dimitris Papadopoulos · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-dipapado-main"},
      {"title": "交接数据 · samples / verify", "file": "data/atlas_layers.json"},
      {"title": "《HKUST-CSE 研究脉络》· 第 3 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "3"},
      {"title": "易珂 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-keyi-main"},
      {"title": "交接数据 · samples / sql", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "privacy", "text": "密察科技条目记载团队研究如何在保护原始数据的前提下完成分析。", "sourceIndices": [0, 1, 2]},
      {"projectId": "verify", "text": "可验证计算课题研究如何在不公开原始数据的情况下核验结果。", "sourceIndices": [0, 3, 4]},
      {"projectId": "sql", "text": "SQL 优化与增量计算原型条目中另记有差分隐私研究。", "sourceIndices": [5, 6, 7]}
    ]
  },
  {
    id: "app-ai-evaluation",
    kind: "application",
    title: "AI 任务评测与纠错",
    shortTitle: "AI 任务评测与纠错",
    subtitle: "检验智能体完成任务的情况，以及用户如何纠正生成式 AI 对任务的理解。",
    projectIds: ["tool", "human"],
    directionIds: ["04", "07"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 2–3 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "2–3"},
      {"title": "何俊贤 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-junxian-main"},
      {"title": "交接数据 · samples / tool", "file": "data/atlas_layers.json"},
      {"title": "《HKUST-CSE 研究脉络》· 第 4 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "4"},
      {"title": "袁林萍 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-linping-main"},
      {"title": "屈华民 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-huamin-main"},
      {"title": "交接数据 · samples / human", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "tool", "text": "Toolathlon 用多个软件的操作记录检验智能体是否完成整项任务。", "sourceIndices": [0, 1, 2]},
      {"projectId": "human", "text": "人机交互条目收录了用户纠正生成式 AI 对任务理解的研究。", "sourceIndices": [3, 4, 5, 6]}
    ]
  },
  {
    id: "app-extreme-weather",
    kind: "application",
    title: "极端天气分析与预报",
    shortTitle: "极端天气分析与预报",
    subtitle: "追踪暴雨水汽，研究季风与极端天气的联系，以及数周尺度的天气风险。",
    projectIds: ["rain", "monsoon", "weather"],
    directionIds: ["18"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 6 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "6"},
      {"title": "陆萌茜 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-mengqian-main"},
      {"title": "交接数据 · samples / rain", "file": "data/atlas_layers.json"},
      {"title": "交接数据 · samples / monsoon", "file": "data/atlas_layers.json"},
      {"title": "交接数据 · samples / weather", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "rain", "text": "暴雨水汽来源追踪课题研究形成暴雨的水汽来自哪里。", "sourceIndices": [0, 1, 2]},
      {"projectId": "monsoon", "text": "东亚季风与极端天气课题研究两者之间的联系。", "sourceIndices": [0, 1, 3]},
      {"projectId": "weather", "text": "数周尺度降雨与高温预报研究提前数周可预报哪些降雨和高温风险。", "sourceIndices": [0, 1, 4]}
    ]
  },
  {
    id: "app-photovoltaics",
    kind: "application",
    title: "光伏器件与组件",
    shortTitle: "光伏器件与组件",
    subtitle: "研究太阳能电池的稳定性和大面积组件的效率。",
    projectIds: ["solar", "module"],
    directionIds: ["20"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 7 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "7"},
      {"title": "周圆圆 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-yuanyuan-main"},
      {"title": "交接数据 · samples / solar", "file": "data/atlas_layers.json"},
      {"title": "交接数据 · samples / module", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "solar", "text": "太阳能电池衰减机制课题研究薄膜缺陷如何影响电池稳定性。", "sourceIndices": [0, 1, 2]},
      {"projectId": "module", "text": "大面积组件效率保持课题研究从实验室小样品放大到大面积组件时怎样保持效率。", "sourceIndices": [0, 1, 3]}
    ]
  },
  {
    id: "app-financial-markets",
    kind: "application",
    title: "交易风险与资产定价",
    shortTitle: "交易风险与资产定价",
    subtitle: "分析交易行为与证券价格的关系，或研究交易环节的风险控制。",
    projectIds: ["fire", "trade", "fx", "agora"],
    directionIds: ["19", "03"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 6 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "6"},
      {"title": "楼栋 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-donglou-main"},
      {"title": "交接数据 · samples / fire", "file": "data/atlas_layers.json"},
      {"title": "交接数据 · samples / trade", "file": "data/atlas_layers.json"},
      {"title": "交接数据 · samples / fx", "file": "data/atlas_layers.json"},
      {"title": "《HKUST-CSE 研究脉络》· 第 2 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "2"},
      {"title": "王帅 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-shuai-main"},
      {"title": "交接数据 · samples / agora", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "fire", "text": "被迫卖出与股债定价课题研究持仓和交易行为对股票与债券价格的影响。", "sourceIndices": [0, 1, 2]},
      {"projectId": "trade", "text": "集中交易与资产价格课题分析投资者集中交易与资产价格变化之间的关系。", "sourceIndices": [0, 1, 3]},
      {"projectId": "fx", "text": "汇率对冲与价格影响课题研究对冲行为怎样影响证券价格。", "sourceIndices": [0, 1, 4]},
      {"projectId": "agora", "text": "材料记载 Agora OS 团队正在寻找试点，拟检验金融智能体执行交易时的风险控制。", "sourceIndices": [5, 6, 7]}
    ]
  },
  {
    id: "app-weak-signal-sensing",
    kind: "application",
    title: "生理与材料感知",
    shortTitle: "生理与材料感知",
    subtitle: "研究怎样用微弱信号观测生理或材料特征。",
    projectIds: ["sense"],
    directionIds: ["08"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 4 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "4"},
      {"title": "张黔 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-qianzh-main"},
      {"title": "交接数据 · samples / sense", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "sense", "text": "微弱信号生理与材料感知课题涉及用声音、反射信号或光谱观测生理和材料特征。", "sourceIndices": [0, 1, 2]}
    ]
  },
  {
    id: "app-scene-modeling",
    kind: "application",
    title: "空间场景建模",
    shortTitle: "空间场景建模",
    subtitle: "用空间关系理解场景，或用有限图像重建场景、生成新视角。",
    projectIds: ["space", "3d"],
    directionIds: ["06", "13"],
    sources: [
      {"title": "《HKUST-CSE 研究脉络》· 第 3 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "3"},
      {"title": "周晓方 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-zxf-main"},
      {"title": "交接数据 · samples / space", "file": "data/atlas_layers.json"},
      {"title": "《HKUST-CSE 研究脉络》· 第 1 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "1"},
      {"title": "权龙 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-quan-main"},
      {"title": "徐旦 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-danxu-main"},
      {"title": "《HKUST-CSE 研究脉络》· 第 5 页", "file": "HKUST-CSE 研究脉络.pdf", "page": "5"},
      {"title": "辛达德 · 研究脉络", "url": "https://yehongxu1.github.io/hkust-cse-research-atlas/#page-psander-main"},
      {"title": "交接数据 · samples / 3d", "file": "data/atlas_layers.json"}
    ],
    evidence: [
      {"projectId": "space", "text": "地点、时间与空间关系建模课题研究通过相对位置等信息理解场景。", "sourceIndices": [0, 1, 2]},
      {"projectId": "3d", "text": "三维重建与新视角生成条目研究从有限图像或动态场景恢复三维信息并合成新视角。", "sourceIndices": [3, 4, 5, 6, 7, 8]}
    ]
  }
];
