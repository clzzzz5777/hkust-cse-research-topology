/* Editorial application mapping. Each group has one primary landing page.
   A possible customer and a validation question are hypotheses, not a sale. */
(() => {
  'use strict';
  const atlas = window.LAYER_ATLAS.nodes;
  const byId = new Map(atlas.map(record => [record.id, record]));
  const scenes = new Map();
  const sectors = [];
  function sector(title, path, rows) {
    const ids = rows.map(([id]) => id);
    sectors.push({title, path, ids});
    for (const [id, scene, fit] of rows) scenes.set(id, {sector:title, scene, fit});
  }

  sector('低空经济与机器人', 'M3 5l7 7m4 0 7-7M3 19l7-7m4 0 7 7M1 5h5m12 0h5M1 19h5m12 0h5M9 9h6v6H9z', [
    ['aero','无人机急救配送','救援机构能否在救护车抵达前，把急救物资送到求助者手中？'],
    ['plan','智能仓储','仓库同时分派订单和规划路线，能减少多少等待时间？'],
    ['fint','隧道自主巡检','隧道缺少定位信号时，无人机能否安全巡检并返航？'],
    ['reef','水下机器人','海洋监测团队能否延长无人值守的连续观测时间？'],
    ['trajectory','车队轨迹管理','物流平台压缩车辆轨迹后，能把定位误差控制在多大范围？']
  ]);
  sector('人工智能应用', 'M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10C16 12 12 8 12 2ZM19 2v5m-2.5-2.5h5', [
    ['tool','AI 智能体评测','企业采购智能体前，怎样验证它能跨软件完成整项工作？'],
    ['3d','空间智能与数字孪生','数字孪生团队能否用更少的照片重建可交互场景？'],
    ['video','视频与音频生成','内容团队能否局部调整画面或语气，减少整段重做？'],
    ['human','人机协作','分析师能否找到 AI 理解偏差发生的步骤，并快速修正？'],
    ['learn','决策优化','试错成本高的业务，能否用更少的试验选出有效策略？']
  ]);
  sector('医疗与健康', 'M9 4h6v5h6v6h-6v5H9v-5H3V9h6z', [
    ['mstar','数智病理','不同医院的切片与报告能否用于稳定识别病理特征？'],
    ['smart','病理与问诊辅助','医生整理病历所需的时间和漏记情况能否同时减少？'],
    ['sense','非接触健康监测','居家监测设备能否从微弱信号中稳定分辨生理变化？']
  ]);
  sector('算力与芯片', 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3', [
    ['sing','私有算力云','企业如何让多个团队共享 GPU，减少闲置和排队？'],
    ['gpu','异构算力调度','混用不同型号显卡时，能否降低大模型训练和推理成本？'],
    ['edge','端侧 AI','机器人能否在有限的电量和显存下实时完成视觉任务？'],
    ['coding','通信与存储','通信系统需要增加多少冗余才能应对传输错误？'],
    ['iot','物联网','团队面向哪类设备客户？现有资料还缺产品与客户记录。']
  ]);
  sector('数据与软件', 'M3 6C3 1 21 1 21 6S3 11 3 6V18C3 23 21 23 21 18V6M3 12C3 17 21 17 21 12', [
    ['gem','企业知识检索','企业知识库扩大后，能否在保证召回率的同时缩短搜索时间？'],
    ['sql','数据库加速','业务数据频繁更新时，怎样减少重复计算和查询等待？'],
    ['kg','知识图谱','企业能否把分散的文档和数据库整合成可查证的知识库？'],
    ['space','位置与空间服务','地图服务怎样根据相对位置和时间识别用户要找的地点？'],
    ['castle','软件测试与迁移','企业迁移旧系统时，能否更快发现跨语言改写带来的错误？'],
    ['program','开发工具','开发者能否在组合不同模块时提前排除程序错误？']
  ]);
  sector('金融与安全', 'M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5zM8 12l3 3 5-6', [
    ['privacy','隐私计算','金融机构怎样在保护底层数据的同时完成联合分析？'],
    ['agora','金融智能体风控','交易执行前，如何识别智能体越权或超限的风险？'],
    ['verify','数据审计','审计方怎样在看不到原始数据时验证计算结果？'],
    ['fire','流动性风险','资产管理团队怎样识别被迫卖出带来的定价扰动？'],
    ['trade','交易风险管理','集中交易怎样影响市场价格和流动性？'],
    ['fx','外汇风险管理','跨境资产持有人如何衡量对冲交易对市场价格的影响？']
  ]);
  sector('新能源与材料', 'M13 2L4 14h7l-1 8 10-13h-8z', [
    ['module','光伏组件量产','从实验室样品放大到组件后，能保留多少转换效率？'],
    ['solar','光伏寿命评估','组件厂能否提前识别促使电池效率衰减的因素？'],
    ['defect','薄膜质量控制','制造环节能否识别影响器件性能的微观缺陷？']
  ]);
  sector('气候科技', 'M6 17a4 4 0 0 1 0-8 6 6 0 0 1 12 0 4 4 0 0 1 0 8M10 15l-2 5m7-5-2 5', [
    ['weather','能源与农业气象','提前数周的降雨和高温预警，能否改善排产和调度？'],
    ['rain','城市防涝','城市应急部门能否更早识别形成极端暴雨的水汽通道？'],
    ['monsoon','气候风险分析','农业和保险团队怎样识别季风变化带来的区域风险？']
  ]);

  // Direction-level applications mirror the supplied reference and extend it to the four associated fields.
  const directionScenes = [
    '自动驾驶、医疗影像、数字孪生、AIGC','AI 基础设施、边缘计算、低空物流','隐私计算、数据审计、金融风控',
    '智能体评测、RAG、企业知识管理','AI 编程、自动测试、软件迁移','智能检索、知识图谱、图数据库',
    'XR、商业智能、可解释 AI','健康监测、室内定位、端侧视觉','物流调度、位置服务、CAD',
    '通信设备、存储系统、数据安全','因果推断、推荐、决策优化','智能仓储、机器人路径规划',
    '虚拟拍摄、商品三维展示','音视频生成、创作工具、内容质检','机器人芯片、编译优化、端侧推理',
    '开发工具、编程语言基础设施','低空救援、巡检、水下观测','极端天气预警、能源调度',
    '资产定价、外汇风险、交易分析','薄膜质检、光伏组件、器件寿命'
  ];
  const sceneForDirection = id => directionScenes[Number(id)-1] || '';
  const facts = [...window.IndustryVision,...window.IndustryData,...window.IndustryOther];
  const pi = window.PiIndex || [];
  const papers = window.ResearchPapers;
  const includesPerson = (fact,id) => fact.person===id || fact.people?.includes(id);
  const piFor = id => pi.filter(record=>includesPerson(record,id));
  const factsFor = id => facts.filter(record=>includesPerson(record,id) || record.project===id);
  const papersFor = id => papers.filter(p=>p.project===id);
  const grantsFor = id => factsFor(id).filter(f=>f.amount>0);
  const isFounder = f => f.kind==='role' && /创始人|创办/.test(f.title);
  const isEmployment = f => f.kind==='role' && !isFounder(f) && !/咨询|实习|顾问|访问|参与研究/.test(f.title);
  const roles = facts.filter(f=>f.kind==='role');
  const founders = new Set(roles.filter(isFounder).map(f=>f.person));
  const priorRoles = new Set(roles.map(f=>f.person));
  const eligible = f=>f.amount>0 && f.currency==='HKD' && !/^(核准)?项目总额|建议/.test(f.scope);
  const displayedMoney = pi.filter(eligible).sort((a,b)=>b.amount-a.amount);
  const fundingBands=[0,50,100,200,500].map((low,i,breaks)=>{
    const high=breaks[i+1]??Infinity;
    const label=i===0?'<'+high:high===Infinity?'≥'+low:low+'–'+high;
    return {label,items:displayedMoney.filter(f=>f.amount>=low*10000 && f.amount<high*10000)};
  });
  const hkd = displayedMoney.reduce((s,f)=>s+f.amount,0);
  function formatAmount(f) {
    if(!f.amount)return '';
    const unit = ({HKD:'港元',USD:'美元',CNY:'元人民币',RMB:'元人民币',EUR:'欧元'})[f.currency] || f.currency || '';
    return f.amount.toLocaleString('zh-CN')+' '+unit;
  }
  function tags(id) {
    const items=factsFor(id), funded=piFor(id), types=new Set();
    const work=byId.get(id);
    for(const paper of papersFor(id))types.add(paper.direct?'成果论文':'相关论文');
    if(items.some(isFounder))types.add('企业创办');
    if(items.some(isEmployment))types.add('企业任职');
    if(items.some(f=>f.kind==='role'&&!isFounder(f)&&!isEmployment(f)))types.add('实习与咨询等');
    if(items.some(f=>f.kind==='collab')||funded.some(f=>f.enterprise))types.add('企业合作');
    if(items.some(f=>f.kind==='grant'||f.amount>0)||funded.some(f=>f.amount>0))types.add('公开资助');
    if(items.some(f=>f.kind==='news'))types.add('新闻动态');
    if(['tool','smart','sql','fint','aero'].includes(id))types.add('工具原型');
    if(id==='aero')types.add('试点入选');
    if(id==='agora')types.add('寻找试点');
    if(work?.kind==='project' && work.category.includes('企业'))types.add('企业案例');
    return [...types];
  }

  // Sector signals are dated publications. They never establish a project-to-company link.
  const signals=[
    [0,'2026-11-09','港科大与宇树科技签署具身智能合作备忘录','香港科技大学','https://hkust.edu.hk/news/hkust-and-unitree-sign-mou-advance-embodied-ai-and-robotics-collaboration'],
    [0,'2026-09-16','香港低空经济监管沙盒扩大常态化应用范围','香港特区政府','https://www.info.gov.hk/gia/general/202609/16/P2026091600242.htm'],
    [2,'2026-06-15','港科大与 PhoMedics 发布免切片病理成像系统','香港科技大学','https://hkust.edu.hk/news/hkust-develops-worlds-first-ai-slide-free-pathology-imaging-system'],
    [2,'2026-06-26','生成式 AI 辅助病理虚拟染色','港科大工学院','https://seng.hkust.edu.hk/news/20260626/hkust-engineering-researchers-develop-genai-framework-misalignment-resistant-virtual-staining-accelerate-histopathology-workflows'],
    [3,'2026-02-05','港科大和英特尔成立高效智能计算联合实验室','香港科技大学','https://hkust.edu.hk/news/hkust-and-intel-establish-joint-laboratory-focus-high-efficiency-intelligent-computing'],
    [5,'2026-11-03','度小满与港科大发布轩辕 4.5 金融大模型','香港科技大学','https://hkust.edu.hk/zh-hans/news/du-xiaoman-and-hkust-launch-xuanyuan-45-financial-llm-chinese-version-only'],
    [7,'2026-01-28','港科大公布强对流天气 AI 预报进展','香港科技大学','https://hkust.edu.hk/news/hkusts-ai-breakthrough-transforms-storm-forecasting-enabling-earlier-life-saving-warnings']
  ].map(([i,date,title,source,url])=>({sector:sectors[i].title,date,title,source,url}));
  const coverage = {
    'person-jiaya-jia':1,'person-long-quan':1,'person-sai-kit-yeung':0,'person-jiasi-shen':4,
    'person-huamin-qu':0,'person-yike-guo':1
  };
  const newsByURL=new Map(signals.map(f=>[f.url,f]));
  for(const f of facts) {
    if(f.kind!=='news'||!/^2026-\d\d-\d\d$/.test(f.date)||f.date>'2026-12-17')continue;
    const title=scenes.get(f.project)?.sector || sectors[coverage[f.person]]?.title;
    if(title)newsByURL.set(f.url,{...f,sector:title});
  }
  const news=[...newsByURL.values()].sort((a,b)=>b.date.localeCompare(a.date));
  // Search aliases have no effect on counts or on the original spelling cited in a record.
  const aliases=[
    ['华为','Huawei'],['腾讯','Tencent'],['微众银行','WeBank'],['美团','Meituan'],
    ['微软','Microsoft'],['英特尔','Intel'],['谷歌','Google'],['微信','WeChat'],
    ['苹果','Apple'],['度小满','Duxiaoman'],['沐曦','MetaX'],['中国联通','China Unicom'],
    ['阿里巴巴','Alibaba'],['汇丰','HSBC'],['比亚迪','BYD'],['极氪','ZEEKR'],
    ['支付宝','Alipay'],['思谋','SmartMore'],['元戎启行','DeepRoute']
  ];
  function companyNames(org=''){
    const text=org.toLowerCase();
    return aliases.filter(pair=>pair.some(name=>text.includes(name.toLowerCase()))).flat();
  }
  const forProject=id=>scenes.get(id);
  const market={companyNames,forProject,sceneForDirection,sectors,pi,piFor,factsFor,papers,papersFor,grantsFor,
    isFounder,isEmployment,roles,founders,priorRoles,displayedMoney,eligible,hkd,fundingBands,formatAmount,tags,news,
    enterprise:pi.filter(f=>f.enterprise)};
  window.MarketAtlas=market;
})();
