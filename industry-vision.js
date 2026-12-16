/* Additional evidence around the original 52 people. A collaboration has one
   record across all investigators. Only explicit project matches carry a project id.
   Dates are publication, project start or role start dates, as detailed below. */
(() => {
  const research = 'https://researchportal.hkust.edu.hk/en/';
  const crf = 'https://www.ugc.edu.hk/eng/rgc/funding_opport/crf/funded%20research/25-26.html';
  const weiCV = 'https://cse.hkust.edu.hk/~weiwa/cv/CV_Wei.pdf';
  const chiCV = 'https://cse.hkust.edu.hk/~cktang/bio-sketch-review.htm';
  const boBio = 'https://cse.hkust.edu.hk/admin/people/faculty/profile/bli';
  const quanRelease = 'https://money.udn.com/money/story/123828/9919721';
  const award = 'https://seng.hkust.edu.hk/news/20251215/hkust-engineering-teams-achieved-remarkable-success-hkict-awards-2025';
  const wangInterview = 'https://seng.hkust.edu.hk/news/20261120/how-prof-wang-shuai-found-his-way-ai-security';

  window.IndustryVision = [
    {
      person:'person-jiaya-jia', kind:'role', org:'思谋科技 SmartMore',
      title:'创始人、董事长', date:'2026-01-22',
      detail:'港科大工学院在安永企业家奖公告中列明贾佳亚的职务。公司将计算机视觉用于工业生产。',
      source:'港科大工学院', url:'https://seng.hkust.edu.hk/news/20260122/prof-jia-jiaya-named-ey-entrepreneur-year-2025'
    },
    {
      person:'person-jiaya-jia', kind:'news', org:'思谋科技 SmartMore',
      title:'工业智能体进入汽车和高铁生产场景', date:'2026-11-08',
      detail:'新华社采访贾佳亚，报道思谋的工业智能体已应用于汽车、高铁列车和精密工业。',
      source:'新华社 · 香港科学园专访', url:'https://www.xinhuanet.com/20261108/c340bd3afcd54d96a1f2b82abd5076c4/c.html'
    },
    {
      person:'person-jiaya-jia', kind:'news', org:'思谋科技 SmartMore',
      title:'港交所披露上市申请相关公告', date:'2026-03-16',
      detail:'SmartMore Inc. 公告列贾佳亚为董事会主席及执行董事。申请在公告当日尚未获批，后续挂牌情况待核。',
      source:'港交所披露易 · 整体协调人委任公告', url:'https://www1.hkexnews.hk/app/sehk/2026/108311/documents/sehk26031600295_c.pdf'
    },
    {
      person:'person-jiaya-jia', kind:'role', org:'腾讯优图实验室',
      title:'曾任杰出科学家、实验室执行总监', date:'2017',
      detail:'贾佳亚在 2018 年的履历中记载，2017 年 5 月起担任腾讯杰出科学家及优图实验室执行总监。',
      source:'贾佳亚 · 香港中文大学时期履历', url:'https://www.cse.cuhk.edu.hk/leojia/cv.pdf#page=1'
    },
    {
      person:'person-long-quan', kind:'role', org:'Altizure',
      title:'三维重建公司联合创始人', date:'2015',
      detail:'据创业团队发布的履历，权龙与学生方天、姚遥等于 2015 年共同创办 Altizure，2020 年公司被苹果收购。',
      source:'美通社 · 经济日报转载', url:quanRelease
    },
    {
      person:'person-long-quan', kind:'role', org:'Apple',
      title:'曾任空间智能方向首席科学家', date:'2020',
      detail:'团队披露，权龙于 2020 年随 Altizure 团队加入苹果，参与 ARKit、Vision Pro 和 Object Capture 研发。',
      source:'美通社 · 经济日报转载', url:quanRelease
    },
    {
      person:'person-long-quan', kind:'role', org:'格秩科技 Envision AI',
      title:'空间与物理 AI 公司创始人', date:'2026-12-04',
      detail:'团队对外公布权龙再度创业，研发能够结合空间信息与物理推理的基础模型。',
      source:'美通社 · 经济日报转载', url:quanRelease
    },
    {
      person:'person-long-quan', kind:'news', org:'格秩科技 Envision AI',
      title:'权龙团队公布空间物理模型研发计划', date:'2026-12-04',
      detail:'企业新闻稿披露新团队及技术方向，产品交付与客户验证情况待补充。',
      source:'美通社 · 企业新闻稿', url:quanRelease
    },
    {
      person:'person-yinghao-xu', kind:'role', org:'Robbyant',
      title:'研究科学家（Staff Research Scientist）', date:'2025',
      detail:'徐英豪个人主页列明 2025 年 6 月起的企业职务，研究世界模型与具身智能。',
      source:'徐英豪 · 个人主页', url:'https://justimyhxu.github.io/'
    },
    {
      person:'person-yinghao-xu', kind:'grant', org:'香港研资局 · Early Career Scheme',
      title:'用视频生成模型控制通用机器人', date:'2026-09-30',
      detail:'徐英豪主持，项目期至 2029 年 9 月，资助金额待补充。',
      source:'港科大科研门户 · 徐英豪', url:research+'persons/yinghao-xu/'
    },
    {
      person:'person-hao-chen', project:'smart', kind:'news', org:'港科大 SmartLab',
      title:'SmartPath 开展多中心前瞻性验证', date:'2025-10-22',
      detail:'陈浩团队披露与香港及内地医院验证病理工作流程，并列举南方医院的多癌种研究。',
      source:'港科大 SmartLab · 项目发布', url:'https://smartx.cse.ust.hk/2025/10/22/smartpath/'
    },
    {
      person:'person-hao-chen', project:'smart', kind:'news', org:'香港创新科技署 · RAISe+',
      title:'精准肿瘤计算病理平台获推荐资助', date:'2026-04-20',
      detail:'陈浩团队的全栈大模型病理平台入选第三轮「产学研 1+ 计划」推荐名单，单项拨款待核。',
      source:'港科大化学与生物工程学系', url:'https://cbe.hkust.edu.hk/news/cbe-members-shine-latest-raise-funding-round'
    },
    {
      person:'person-sai-kit-yeung', kind:'news', org:'港科大海洋智能中心',
      title:'AI4Coral 启动珊瑚监测与分析研究', date:'2026-11-18',
      detail:'杨世杰与阿卜杜拉国王科技大学团队共同领导项目，计划在水下及陆上苗圃测试自动化监测。',
      source:'香港科技大学 · 新闻', url:'https://hkust.edu.hk/zh-hans/news/hkust-establishes-center-marine-intelligence-and-partners-kaust-launch-inaugural-ai4coral'
    },
    {
      person:'person-sai-kit-yeung', kind:'grant', org:'香港环境及自然保育基金',
      title:'基于 AI 视频分析的珊瑚礁监测预警系统', date:'2026-02-01',
      detail:'杨世杰主持，项目期至 2028 年 7 月。公开项目页列明基金及研究团队，金额待补充。',
      source:'港科大科研门户 · 项目记录', url:research+'projects/environment-and-conservation-fund-coral-reef-monitoring-and-alert/'
    },
    {
      person:'person-qifeng-chen', kind:'collab', org:'Adobe',
      title:'视觉智能基础研究', date:'2023-09-01',
      detail:'陈启峰主持，港科大项目清单列 Adobe Systems Incorporated 为支持机构，项目期至 2033 年底。',
      source:'港科大科研门户 · 陈启峰', url:research+'persons/qifeng-chen/'
    },
    {
      person:'person-qifeng-chen', kind:'collab', org:'UQI',
      title:'计算机视觉和具身智能研究', date:'2026-07-01',
      detail:'陈启峰主持，校方项目清单列 UQI 为支持机构，项目期至 2027 年 6 月。',
      source:'港科大科研门户 · 陈启峰', url:research+'persons/qifeng-chen/'
    },
    {
      person:'person-yi-r-fung', people:['person-qifeng-chen'], kind:'collab', org:'微众银行 WeBank',
      title:'结合语言和视觉数据的反诈检测', date:'2025-12-18',
      detail:'冯一人主持、陈启峰共同主持。项目期至 2027 年 12 月，校方列微众银行为支持机构。',
      source:'港科大科研门户 · 陈启峰', url:research+'persons/qifeng-chen/',
      teamUrl:research+'projects/anti-scam-detection-via-language-and-visual-data-analysis/'
    },
    {
      person:'person-qifeng-chen', people:['person-junxian-he'], kind:'grant', org:'香港研资局 · 协作研究金',
      title:'DeepSparseCT 术中三维 CT 重建', date:'2026-06-01',
      detail:'C6088-25YF 由李小萌主持，陈启峰、何俊贤等共同主持。金额为港科大和港中大合作课题的整体建议资助。',
      amount:4500000, currency:'HKD', scope:'整项建议资助额', proposed:true,
      source:'香港研资局 · C6088-25YF', url:crf, teamUrl:research+'projects/deepsparsect-an-ultra-sparse-x-ray-driven-foundation-model-for-in/'
    },
    {
      person:'person-dan-xu', kind:'collab', org:'华为',
      title:'面向自动驾驶的四维场景重建', date:'2024-07-01',
      detail:'徐旦主持。项目清单分别列出原课题和 2025 年启动的第二期，按同一研究课题合并计数。',
      source:'港科大科研门户 · 徐旦', url:research+'persons/dan-xu/'
    },
    {
      person:'person-dan-xu', kind:'collab', org:'Sensible Lab Limited',
      title:'用可编辑三维场景和实时渲染制作视频', date:'2025-01-01',
      detail:'徐旦主持，项目清单同时列出香港创新科技署与 Sensible Lab，项目期至 2026 年底。',
      source:'港科大科研门户 · 徐旦', url:research+'persons/dan-xu/'
    },
    {
      person:'person-dan-xu', kind:'collab', org:'Westwell Holdings (Hong Kong)',
      title:'多层停车场同步定位与建图', date:'2025-01-01',
      detail:'徐旦主持，课题面向车辆在多层车库中的定位和地图构建，项目期至 2027 年 1 月。',
      source:'港科大科研门户 · 徐旦', url:research+'persons/dan-xu/'
    },
    {
      person:'person-long-chen', kind:'collab', org:'Fortune Ever Global Limited',
      title:'用图像生成增强多模态推理与理解', date:'2025-12-17',
      detail:'陈隆主持，校方列出为期一年的企业支持研究课题，计划期至 2026 年 12 月。',
      source:'港科大科研门户 · 陈隆', url:research+'persons/long-chen/'
    },
    {
      person:'person-long-chen', kind:'collab', org:'Hangzhou Rutone Technology',
      title:'高效稳健的多模态理解与生成', date:'2025-09-01',
      detail:'陈隆主持，课题聚焦多种输入下的模型理解和内容生成，项目期至 2027 年 8 月。',
      source:'港科大科研门户 · 陈隆', url:research+'persons/long-chen/'
    },
    {
      person:'person-chi-keung-tang', kind:'role', org:'微软亚洲研究院',
      title:'曾任视觉计算组访问研究员', date:'2007',
      detail:'邓智强的履历列出 2007 年 9 月至 2008 年 1 月的访问研究经历。',
      source:'港科大计算机系 · 邓智强履历', url:chiCV
    },
    {
      person:'person-chi-keung-tang', kind:'grant', org:'Google Faculty Award',
      title:'从未标定照片进行三维重建', date:'',
      detail:'邓智强履历将本人列为负责人，载明资助 64,000 美元，年份待补充。',
      amount:64000, currency:'USD', scope:'单项资助额',
      source:'港科大计算机系 · 邓智强履历', url:chiCV
    },
    {
      person:'person-kai-chen', kind:'collab', org:'浪潮',
      title:'港科大与浪潮联合实验室', date:'2024-05-28',
      detail:'陈凯主持项目，校方列其为港科大与浪潮云联合实验室主任，研究计划至 2028 年 5 月。',
      source:'港科大科研门户 · 陈凯', url:research+'persons/kai-chen/',
      teamUrl:research+'projects/hkust-inspur-joint-laboratory-project/'
    },
    {
      person:'person-xiaofang-zhou', people:['person-kai-chen','person-binhang-yuan','person-song-guo'],
      kind:'collab', org:'沐曦 MetaX',
      title:'港科大与沐曦先进人工智能计算联合实验室', date:'2024-04-15',
      detail:'周晓方主持，陈凯、袁彬航、郭嵩等参与。按一个联合实验室项目登记，计划至 2029 年 4 月。',
      source:'港科大科研门户 · 联合实验室', url:research+'projects/hkust-metax-joint-laboratory-for-advanced-ai-computing/'
    },
    {
      person:'person-binhang-yuan', kind:'grant', org:'香港研资局 · Early Career Scheme',
      title:'用分散的算力训练开放基础模型', date:'2024-07-01',
      detail:'袁彬航主持，研究怎样利用分散在不同位置的算力。项目期至 2027 年 6 月，金额待补充。',
      source:'港科大科研门户 · 袁彬航', url:research+'persons/binhang-yuan/'
    },
    {
      person:'person-mo-li', project:'aero', kind:'news', org:'港科大工学院',
      title:'AeroRelief 亮相日内瓦国际发明展', date:'2026-03-31',
      detail:'李默团队展示无人机急救系统，面向偏远行山径和离岛的急救物资配送。',
      source:'港科大工学院 · 日内瓦发明展', url:'https://seng.hkust.edu.hk/news/20260331/hkust-innovations-shine-international-exhibition-inventions-geneva'
    },
    {
      person:'person-mo-li', project:'aero', kind:'news', org:'港科大工学院',
      title:'CNN 报道 AeroRelief 空中急救方案', date:'2025-11-25',
      detail:'校方介绍学生和研究人员开发的短信定位及智能调度系统，记录 CNN《Tech for Good》专题报道。',
      source:'港科大工学院 · 项目报道', url:'https://seng.hkust.edu.hk/news/20251125/uav-based-emergency-rescue-system-delivers-vital-medical-aid-remote-areas'
    },
    {
      person:'person-mo-li', people:['person-qian-zhang'], kind:'grant', org:'香港研资局 · 协作研究金',
      title:'面向大规模物联网的联邦式低功耗广域网', date:'2026-06-30',
      detail:'李默主持、张黔等共同主持，港科大、城大、理大参与。金额为三年合作项目的建议资助总额。',
      amount:6900000, currency:'HKD', scope:'整项建议资助额', proposed:true,
      source:'香港研资局 · C6086-25GF', url:crf, teamUrl:research+'persons/mo-li/'
    },
    {
      person:'person-xiaomin-ouyang', kind:'collab', org:'华为',
      title:'移动设备复杂感知与个性化反馈', date:'2024-10-15',
      detail:'欧阳小敏主持，项目研究如何用基础模型为移动设备提供个性化反馈，校方列明计划期至 2026 年 10 月。',
      source:'港科大科研门户 · 欧阳小敏', url:research+'persons/xiaomin-ouyang/'
    },
    {
      person:'person-song-guo', kind:'grant', org:'香港研资局 · 协作研究金',
      title:'Web3 隐私基础设施设计', date:'2026-06-01',
      detail:'郭嵩为共同负责人，理大牵头，港中大与港科大参加。金额为整项建议资助，各校分配待核。',
      amount:5700000, currency:'HKD', scope:'整项建议资助额', proposed:true,
      source:'香港研资局 · C5097-25GF', url:crf, teamUrl:research+'persons/song-guo/'
    },
    {
      person:'person-bo-li', kind:'role', org:'IBM',
      title:'曾任职于网络系统事业部', date:'1993',
      detail:'李波在加入港科大前于 1993 至 1996 年任职于 IBM 美国北卡罗来纳州的网络系统事业部。',
      source:'港科大计算机系 · 李波履历', url:boBio
    },
    {
      person:'person-bo-li', kind:'role', org:'微软亚洲研究院',
      title:'曾任兼职研究员', date:'1999',
      detail:'校方履历列出李波在 1999 至 2005 年担任兼职研究员的经历。',
      source:'港科大计算机系 · 李波履历', url:boBio
    },
    {
      person:'person-bo-li', kind:'role', org:'ChinaCache',
      title:'曾任技术顾问', date:'2007',
      detail:'李波于 2007 至 2008 年为 ChinaCache 提供技术顾问服务。',
      source:'港科大计算机系 · 李波履历', url:boBio
    },
    {
      person:'person-bo-li', kind:'grant', org:'香港研资局 · 协作研究金',
      title:'AI 数据中心浸没式冷却与碳排估算', date:'2026-06-30',
      detail:'李波为共同负责人，港科大与理大参与。金额为三年项目的建议资助总额。',
      amount:5600000, currency:'HKD', scope:'整项建议资助额', proposed:true,
      source:'香港研资局 · C5020-25GF', url:crf,
      teamUrl:research+'projects/sustainable-ai-datacenter-with-immersion-cooling-and-generalized--2/'
    },
    {
      person:'person-brahim-bensaou', kind:'grant', org:'港科大 High Impact Area Grant',
      title:'无线多媒体网络', date:'2002',
      detail:'彭卲邦参与 2002 至 2004 年的 Wireless Multimedia Networks 团队研究。历史清单仅列货币符号，暂不计入分币种金额。',
      source:'港科大计算机系 · 课题资助清单', url:'https://cse.hkust.edu.hk/~hamdi/rfc.html'
    },
    {
      person:'person-wei-wang', kind:'collab', org:'华为',
      title:'大语言模型分布式推理加速二期', date:'2025-11-30',
      detail:'王威主持，研究跨计算节点加速大模型推理。校方列明二期研究至 2027 年 11 月。',
      source:'港科大科研门户 · 王威', url:research+'persons/wei-wang/'
    },
    {
      person:'person-wei-wang', kind:'collab', org:'微众银行 WeBank',
      title:'大规模联邦学习的系统、安全与应用', date:'2019',
      detail:'王威履历列明其为项目负责人和协调人，2019 至 2021 年由微众银行合作研究计划支持。',
      amount:1638051, currency:'HKD', scope:'合作研究计划整项金额',
      source:'王威 · 研究经费 G4', url:weiCV+'#page=10'
    },
    {
      person:'person-wei-wang', kind:'grant', org:'香港研资局 · 优配研究金',
      title:'深度推荐模型的 GPU 分离式服务', date:'2025-01-01',
      detail:'王威主持，项目编号 16217124，研究周期为 2025 至 2027 年。金额来自负责人公布的资助清单。',
      amount:1038967, currency:'HKD', scope:'整项资助额',
      source:'王威 · 研究经费 G19', url:weiCV+'#page=9'
    },
    {
      person:'person-wei-wang', people:['person-bo-li','person-shuai-wang'], kind:'grant', org:'香港研资局 · 协作研究金',
      title:'GPU 云平台的高效隐私推理', date:'2024-06-01',
      detail:'王威协调，李波、王帅等共同主持。C6015-23GF 的金额采用王威履历所列 2024 至 2027 年整项经费。',
      amount:7533852, currency:'HKD', scope:'整项资助额',
      source:'王威 · 研究经费 G17', url:weiCV+'#page=9', teamUrl:research+'persons/shuai-wang/'
    },
    {
      person:'person-shuai-wang', project:'privacy', kind:'role', org:'密察科技 CipherInsight',
      title:'联合创始人', date:'2024',
      detail:'港科大工学院专访记载，王帅与其博士生于 2024 年共同创办密察科技，开发金融数据隐私保护与 AI 安全技术。',
      source:'港科大工学院 · 王帅专访', url:wangInterview
    },
    {
      person:'person-shuai-wang', project:'privacy', kind:'news', org:'密察科技 CipherInsight',
      title:'校方披露密察科技与汇丰等机构合作', date:'2026-11-20',
      detail:'院方专访提到汇丰等合作机构。合作范围、合同金额与回款进度仍需向团队确认。',
      source:'港科大工学院 · 王帅专访', url:wangInterview
    },
    {
      person:'person-shuai-wang', project:'agora', kind:'news', org:'港科大计算机系',
      title:'王帅在研究与技术论坛介绍 Agora OS', date:'2026-04-15',
      detail:'演示文稿展示交易智能体的风险管理及执行框架，并征集试点伙伴。项目职务与试点结果待核。',
      source:'港科大研究与技术论坛 · 王帅演示文稿',
      url:'https://cse.hkust.edu.hk/event/RTF2026/slides/WANG_Shuai.pdf',
      teamUrl:'https://cse.hkust.edu.hk/event/RTF2026/'
    },
    {
      person:'person-shuai-wang', project:'privacy', kind:'news', org:'密察科技 CipherInsight',
      title:'隐私计算技术获香港金融科技组铜奖', date:'2025-12-15',
      detail:'2025 年香港资讯及通讯科技奖表彰该企业面向数据密集计算的隐私保护技术。',
      source:'港科大工学院 · 香港资讯及通讯科技奖', url:award
    },
    {
      person:'person-shuai-wang', people:['person-bo-li','person-wei-wang'], kind:'collab', org:'Qianxin International',
      title:'AC-Xray 工业大模型可靠性评估平台', date:'2026-05-01',
      detail:'王帅主持，李波、王威等共同主持。校方列出创新科技署及 Qianxin International，项目期至 2028 年 4 月。',
      source:'港科大科研门户 · 王帅', url:research+'persons/shuai-wang/',
      teamUrl:research+'projects/ac-xray-a-platform-for-dependability-assessment-of-large-language-4/'
    },
    {
      person:'person-shuai-wang', kind:'collab', org:'微众银行 WeBank',
      title:'区块链金融的实时风险监控与防御', date:'2025-12-18',
      detail:'王帅主持多智能体金融风险研究，项目期至 2027 年 6 月。与 Agora OS 的对应关系待核。',
      source:'港科大科研门户 · 王帅', url:research+'persons/shuai-wang/',
      teamUrl:research+'projects/multi-agent-system-for-real-time-risk-monitoring-and-defense-in-b/'
    },
    {
      person:'person-shuai-wang', people:['person-bo-li','person-xiaofang-zhou'], kind:'grant', org:'香港研资局 · 研究影响基金',
      title:'ZKDI 金融和 Web3 零知识数据分析', date:'2026-04-15',
      detail:'王帅主持，李波、周晓方等共同主持。金额仅为研资局承担的 70% 预算，另有 30% 配套要求。',
      amount:3145100, currency:'HKD', scope:'研资局资助预算',
      source:'香港研资局 · R6005-25', url:'https://www.ugc.edu.hk/eng/rgc/funding_opport/rif/funded%20research/rif2526.html',
      teamUrl:research+'projects/zkdi-a-zero-knowledge-proof-based-data-intelligence-system-for-fi-2/'
    },
    {
      person:'person-shuai-wang', people:['person-bo-li','person-wei-wang','person-yangqiu-song','person-shing-chi-cheung','person-xiaofang-zhou'],
      kind:'grant', org:'香港研资局 · 协作研究金',
      title:'可信大语言模型应用全流程研究', date:'2026-04-15',
      detail:'王帅主持，港科大、岭南大学与港中大参与。金额为三年合作项目建议资助总额。',
      amount:6900000, currency:'HKD', scope:'整项建议资助额', proposed:true,
      source:'香港研资局 · C6004-25GF', url:crf,
      teamUrl:research+'projects/building-trustworthy-large-language-model-llm-integrated-applicat/'
    },
    {
      person:'person-dimitris-papadopoulos', kind:'grant', org:'Sui Foundation',
      title:'可验证时间锁及其在区块链中的应用', date:'2025-01-01',
      detail:'Dimitris Papadopoulos 主持基金会支持的密码学研究，项目期至 2029 年底，金额待补充。',
      source:'港科大科研门户 · 项目清单', url:research+'persons/dimitris-papadopoulos/'
    },
    {
      person:'person-dimitris-papadopoulos', kind:'grant', org:'Ethereum Foundation',
      title:'以太坊区块构建者的可提取价值研究', date:'2024-12-01',
      detail:'Dimitris Papadopoulos 主持项目，研究公平的区块构建机制，校方列明计划期至 2026 年 11 月。',
      source:'港科大科研门户 · 项目清单', url:research+'persons/dimitris-papadopoulos/'
    },
    {
      person:'person-mingxun-zhou', kind:'role', org:'NTT Research',
      title:'曾任密码学与信息安全实验室研究实习生', date:'2022',
      detail:'周铭洵在 2022 年 6 至 8 月参与隐匿算法设计，当时仍在攻读博士学位。',
      source:'周铭洵 · 个人履历', url:'https://wuwuz.github.io/Mingxun_Zhou_CV.pdf#page=1'
    },
    {
      person:'person-mingxun-zhou', kind:'grant', org:'香港研资局 · Early Career Scheme',
      title:'以隐私检索为核心的安全客户端计算', date:'2026-09-01',
      detail:'周铭洵主持，计划期至 2029 年 8 月，校方列明青年学者计划资助，具体金额待补充。',
      source:'港科大科研门户 · 周铭洵', url:research+'persons/mingxun-zhou/'
    }
  ];
})();
