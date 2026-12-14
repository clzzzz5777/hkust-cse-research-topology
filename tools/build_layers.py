"""Compile the handoff atlas and reviewed editorial metadata using only the standard library."""
import json
import re
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve()
ROOT = HERE.parents[2] / 'dist' / 'layers' if (HERE.parents[2] / 'dist' / 'layers' / 'data').is_dir() else HERE.parents[1]
DATA = ROOT / 'data'
REVIEWED = '2026-12-03'
PROJECT_REVIEWS = {'aero': '2026-12-14'}
PDF = 'HKUST-CSE 研究脉络.pdf'
WEB = 'https://yehongxu1.github.io/hkust-cse-research-atlas/'

# Editing these explicit choices controls the visible representatives. Order has no evaluative meaning.
DOMAIN_PICKS = {
    'ai': ('陈浩 何俊贤', 'mstar tool'), 'data': ('周晓方 易珂', 'gem sql'),
    'compute': ('陈凯 张成志', 'sing castle'), 'robot': ('张福民 辛达德', 'reef 3d'),
    'trust': ('王帅 袁林萍', 'privacy human'), 'climate': ('陆萌茜', 'rain'),
    'materials': ('周圆圆', 'defect'), 'finance': ('楼栋', 'fire'),
}
DIRECTION_PICKS = {
    '01': ('陈浩 陈启峰', 'mstar smart', '从影像提取信息并理解场景'),
    '02': ('陈凯 李默','sing iot','共享算力集群与互联设备'),
    '03': ('王帅', 'privacy agora','保护原始数据并核验计算结果'),
    '04': ('何俊贤 宋阳秋', 'tool','从语言中抽取知识、核查智能体任务'),
    '05': ('张成志', 'castle','测试、翻译和检查软件'),
    '06': ('周晓方 易珂', 'gem sql','检索相似对象、优化查询与更新'),
    '07': ('袁林萍 屈华民', 'human','让人看懂并纠正机器分析'),
    '08': ('张黔', 'sense','用移动设备测量微弱信号'),
    '09': ('郑绍荣', 'trajectory','在误差可控时压缩运动轨迹'),
    '10': ('丁存生', 'coding','分析编码的纠错能力与冗余'),
    '11': ('张子函', 'learn','在试错受限时学习决策'),
    '12': ('林方真', 'plan','把仓库订单与机器人路线共同规划'),
    '13': ('辛达德', '3d','借助少量图像合成新的观察视角'),
    '14': ('郭毅可', 'video','控制生成声音的情绪与内容'),
    '15': ('李朝鉴', 'edge','在算力与能耗受限时完成计算'),
    '16': (['Lionel Parreaux'], 'program','检查程序行为并降低运行开销'),
    '17': ('张福民', 'reef fint','飞行与水下自主系统'),
    '18': ('陆萌茜', 'rain weather','追踪水汽并预测降雨与高温'),
    '19': ('楼栋', 'fire trade','分析交易行为与资产价格'),
    '20': ('周圆圆', 'defect solar','从薄膜缺陷追踪器件性能变化'),
}

# A role is entered only if the sample text, cited PDF, or primary record supports it.
# Multiple papers/projects under the same broad topic represent related strands, not necessarily a joint team.
PROJECT_ROLES = {
    'mstar': {'陈浩':'论文作者'}, 'tool': {'何俊贤':'学生团队关联条目'},
    'smart': {'陈浩':'研究资料条目'}, 'learn': {'张子函':'相关研究人员'},
    'video': {'陈启峰':'可控视频相关研究','郭毅可':'情绪音频相关研究'},
    'plan': {'林方真':'相关研究人员'}, 'gem': {'周晓方':'论文作者'},
    'sql': {'易珂':'团队原型关联条目'}, 'kg': {'陈雷':'异构信息整合相关研究','宋阳秋':'知识图谱相关研究'},
    'space': {'周晓方':'相关研究人员'}, 'sing': {'陈凯':'创办者的博士培养关联'},
    'gpu': {'袁彬航':'相关研究人员'}, 'castle': {'张成志':'团队研究关联条目'},
    'program': {'Lionel Parreaux':'相关研究人员'}, 'edge': {'李朝鉴':'相关研究人员'},
    'iot': {'李默':'原团队关联条目'}, 'fint': {}, 'aero': {'李默':'项目牵头人'},
    '3d': {'权龙':'三维重建相关研究','徐旦':'动态场景与新视角相关研究','辛达德':'图形学与新视角相关研究'},
    'reef': {'张福民':'相关研究人员'}, 'sense': {'张黔':'相关研究人员'},
    'privacy': {'王帅':'共同创办人'}, 'agora': {'王帅':'来源提及'},
    'verify': {'Dimitris Papadopoulos':'相关研究人员'},
    'human': {'袁林萍':'AI 纠错相关研究','屈华民':'分析过程可视化相关研究'},
    **{k:{'陆萌茜':'相关研究人员'} for k in ['rain','monsoon','weather']},
    **{k:{'周圆圆':'相关研究人员'} for k in ['defect','solar','module']},
    **{k:{'楼栋':'相关研究人员'} for k in ['fire','trade','fx']},
    'trajectory': {'郑绍荣':'相关研究人员'}, 'coding': {'丁存生':'相关研究人员'},
}
# Choose one person's illustrative record explicitly where more than one role exists.
PERSON_FEATURED = {'陈浩':'mstar','周晓方':'gem','李默':'aero','王帅':'privacy','陆萌茜':'rain',
                   '周圆圆':'defect','楼栋':'fire'}
PROJECT_DETAILS = {
    'mstar': ('研究成果 · 病理模型', '成果已发表于 Nature Communications', '结合病理切片和配套的多模态资料，训练整张切片级别的病理基础模型。'),
    'tool': ('学生团队科研 · 评测工具', '材料记载已用于模型评测', '核对多个软件中的操作记录，判断智能体是否完成整项任务。'),
    'smart': ('数字病理工具与问诊研究', '材料已记录工具开发', 'SmartPath 用于数字病理。SmartCare 研究从问诊对话整理病历，也开发医生问诊练习工具。'),
    'learn': ('研究课题', '待核验', '研究试错和策略更新次数都很少时，怎样学习可靠的决策规则。'),
    'video': ('相关研究主题', '待核验', '汇集可控视频编辑与指定情绪的音频生成两类研究。'),
    'plan': ('研究课题', '待核验', '在分派仓库订单时，同时考虑机器人为执行订单需要行走的路线。'),
    'gem': ('研究论文 · 图索引', '论文页面注明获 SIGMOD 2026 录用', '直接在向量集合上建立可导航的图索引，提高多向量相似检索效率。'),
    'sql': ('研究原型', '材料记载已有团队原型', '研究 SQL 查询优化、增量统计和差分隐私，并用团队原型检验方法。'),
    'kg': ('相关研究主题', '待核验', '将异构数据整合与文本知识图谱研究并列，关注信息怎样组织成可核对、可查询的知识。'),
    'space': ('研究课题', '待核验', '通过地点、时间和相对位置建模，帮助空间模型理解场景。'),
    'sing': ('毕业生创办企业', '材料记载已创办', '创办人 Kaiqiang Xu 将校园共享 GPU 集群的经验用于企业私有集群。'),
    'gpu': ('研究课题', '待核验', '研究不同型号 GPU 协同训练和运行大模型，以及大模型处理气象数据时的可靠性。'),
    'castle': ('研究团队与课题', '材料记载团队已开展研究', 'CASTLE 团队研究自动化测试、跨语言代码翻译，以及从软件版本历史定位致错修改。'),
    'program': ('研究课题', '待核验', '研究可组合程序的表达方式，检验程序是否正确，并降低运行开销。'),
    'edge': ('研究课题', '待核验', '研究视觉和机器人系统如何在显存、算力与能量受限时完成任务。'),
    'iot': ('团队前成员创办企业', '材料记载已创办', '李默团队前成员创办的企业案例，具体产品与本期资料的关联仍待补充。'),
    'fint': ('系统研究论文与开源代码', '论文发表于 IEEE T-RO，已有公开代码', '研究无人机如何在狭窄隧道内感知环境并自主飞行。'),
    'aero': ('学生团队项目', '入选香港首批低空经济监管沙盒试点', '通过短信定位郊野求助者，根据求助内容推荐急救器材，并调度无人机送达。'),
    '3d': ('相关研究主题', '待核验', '在有限图像或动态场景中恢复三维信息，并合成从其他位置或时刻看到的画面。'),
    'reef': ('研究课题', '待核验', '研究水下机器人怎样在礁区持续观测海洋环境。'),
    'sense': ('研究课题', '待核验', '利用声音、反射信号或光谱等弱信号，观测生理和材料特征。'),
    'privacy': ('企业案例', '材料记载已共同创办', '王帅与他指导的博士毕业生共同创办企业，研究在保护原始数据的前提下完成分析。'),
    'agora': ('方案线索', '材料记载正在寻找试点', '团队正在寻找试点，拟检验金融智能体执行交易时的风险控制方式。'),
    'verify': ('研究课题', '待核验', '研究不公开原始数据时，怎样以可承受的计算和存储成本核验结果。'),
    'human': ('相关研究主题', '待核验', '汇集用户纠正生成式 AI 任务理解，以及借助可视化回溯分析步骤两类研究。'),
    'rain': ('研究课题','待核验','追踪形成暴雨的水汽来自哪里，研究水汽输送与降雨过程的联系。'),
    'monsoon': ('研究课题','待核验','研究东亚季风与极端天气的联系。'),
    'weather': ('研究课题','待核验','研究提前数周能够预测哪些降雨和高温风险。'),
    'defect': ('研究课题','待核验','研究钙钛矿薄膜的微观缺陷及其与器件性能的关系。'),
    'solar': ('研究课题','待核验','研究薄膜中的缺陷如何影响太阳能电池的稳定性与衰减。'),
    'module': ('研究课题','待核验','研究从实验室小样品放大到大面积组件时，怎样保持效率。'),
    'fire': ('研究课题','待核验','从实际持仓与交易出发，研究被迫卖出怎样影响股票和债券价格。'),
    'trade': ('研究课题','待核验','分析投资者集中交易与资产价格变化之间的关系。'),
    'fx': ('研究课题','待核验','研究汇率对冲行为怎样影响证券价格。'),
    'trajectory': ('研究课题','待核验','以较少的计算比较和压缩运动轨迹，同时给出可证明的误差范围。'),
    'coding': ('研究课题','待核验','在给定数据长度与冗余的条件下，分析纠错码所能保证的纠错能力。'),
}
TEAMS = {
    'mstar':'陈浩等论文作者', 'tool':'Toolathlon 学生团队', 'smart':'EmergingX（SmartPath）；SmartCare 研究条目',
    'gem':'Yao Tian、Zhoujin Tian、Xi Zhao、Ruiyuan Zhang、Xiaofang Zhou',
    'sing':'Kaiqiang Xu（创办者，陈凯博士毕业生）', 'iot':'李默团队前成员（创办者，姓名待补充）',
    'aero':'李默教授与 CSE、ISD 学生及研究人员', 'fint':'沈劭劼等论文作者（项目组署名 Shaojie Shen）',
    'castle':'CASTLE 研究团队', 'agora':'Agora OS 团队', 'privacy':'王帅与其博士毕业生（共同创办人）',
}
ROLE_SCOPE = {'aero':'港科大工程学院确认，李默教授牵头 AeroRelief，CSE 和 ISD 的学生及研究人员参与。2026 年 3 月 15 日，该项目获第 51 届日内瓦国际发明展评审团嘉许金奖。',
    'agora':'王帅的材料条目提及试点线索；其具体项目角色待核验。',
    'sing':'由 Kaiqiang Xu 创办；陈凯记录的是对创办者的博士培养关系。',
    'iot':'材料指出创办者为李默团队的前成员，个人姓名和李默在企业中的角色待核验。',
    'fint':'作者见论文与项目代码库；沈劭劼不在本期 52 条方向人员索引中。',
    'video':'视频与音频分别源自两位研究人员的条目，协作关系待核验。',
    '3d':'三位研究人员分别涉及这一主题，协作关系待核验。',
    'kg':'两位研究人员的相关课题合并展示，协作关系待核验。',
    'human':'两位研究人员的研究主题合并展示，协作关系待核验。',
}
PUBLIC_PRIMARY = {
    'mstar': [('PubMed · 论文与作者','https://pubmed.ncbi.nlm.nih.gov/41387679/')],
    'fint': [('IEEE · 系统论文','https://doi.org/10.1109/TRO.2025.3548525')],
    'aero': [
        ('港科大工程学院 · 项目牵头人、团队与试点',
         'https://seng.hkust.edu.hk/news/20251125/uav-based-emergency-rescue-system-delivers-vital-medical-aid-remote-areas'),
        ('港科大研究门户 · 第 51 届日内瓦国际发明展获奖记录',
         'https://researchportal.hkust.edu.hk/en/prizes/aerorelief-autonomous-uav-first-responder-system/'),
    ],
}

def read(filename):
    return json.loads((DATA / filename).read_text())


def uniq(items):
    seen = set()
    result = []
    for item in items:
        key = json.dumps(item, ensure_ascii=False, sort_keys=True)
        if key not in seen:
            seen.add(key)
            result.append(item)
    return result


def source(title, url=None, file=None, page=None, checked_at=REVIEWED):
    item = {'title': title, 'checkedAt': checked_at}
    if url:
        item['url'] = url
    if file:
        item['fileName'] = file
    if page is not None:
        item['page'] = str(page)
    return item


def pdf(page):
    return source(f'《HKUST-CSE 研究脉络》· 第 {page} 页', file=PDF, page=page)


def collect_pages(pages):
    return str(pages[0]) if len(pages) == 1 else '–'.join(str(p) for p in (min(pages), max(pages)))


def brief_data_ref(identifier, section):
    return source(f'交接数据 · {section} / {identifier}', file='atlas_layers.json')


def node(identifier, kind, title, domain_id, direction_ids, **fields):
    return dict({'id': identifier, 'kind': kind, 'title': title, 'shortTitle': title,
                 'subtitle': '', 'summary': '', 'domainId': domain_id, 'directionIds': direction_ids,
                 'representativePersonIds': [], 'representativeProjectIds': [],
                 'sources': [], 'status': 'stated_in_source', 'verificationStatus': 'stated_in_source',
                 'category': '', 'stage': '待核验', 'lastChecked': REVIEWED, 'checkedAt': REVIEWED,
                 'aliases': [], 'personIds': [], 'projectIds': []}, **fields)


def make_model():
    raw = read('atlas_layers.json')
    notes = read('people-evidence.json')
    roster = {p['name_cn'] or p['name_en']: 'person-' + re.sub(r'[^a-z0-9]+','-',p['name_en'].lower()).strip('-')
              for d in raw['directions'] for p in d['people']}
    def person_ids(names):
        return [roster[n] for n in (names.split() if isinstance(names, str) else names)]
    by_id = {}
    def add(item):
        assert item['id'] not in by_id, item['id']
        by_id[item['id']] = item
    for d in raw['domains']:
        people, projects = DOMAIN_PICKS[d['id']]
        add(node(d['id'], 'domain', d['title'], d['id'], d['direction_ids'],
                 shortTitle=d['short_title'], subtitle=d['english'], summary='为方便浏览，归集材料中的相关研究方向。',
                 category='展示领域', english=d['english'], color=d['color'], aliases=[d['short_title'],d['english']],
                 representativePersonIds=person_ids(people), representativeProjectIds=projects.split(),
                 sources=[brief_data_ref(d['id'],'domains')]))
    for d in raw['directions']:
        people, projects, summary = DIRECTION_PICKS[d['id']]
        add(node(d['id'], 'direction', d['title'], d['domain_id'], [d['id']], shortTitle=d['short_title'],
                 subtitle=summary, summary=summary, category='材料原始研究方向', mappingNote=d['mapping_basis'],
                 originalTitle=d['full_title'], representativePersonIds=person_ids(people),
                 representativeProjectIds=projects.split(),
                 sources=[pdf(collect_pages(d['source_pages'])),brief_data_ref(d['id'],'directions')]))
        for p in d['people']:
            title = p['name_cn'] or p['name_en']
            note = notes[title]
            assert p['name_en']==note['nameEn'], 'English identity miss'
            role = note.get('officialRole','相关研究人员')
            aff = note.get('officialAffiliation') or note['affiliation'] or '待补充'
            sources = [pdf(note['page']),source('PDF 所列个人主页',note['listedHomepage']),
                       source('研究脉络 · 人员条目',note['source'])]
            reference_backed = bool(note.get('officialRole') and note.get('roleSource'))
            if reference_backed:
                sources.append(source('教职名录或人员档案 · 职称依据',note['roleSource']))
            sources = uniq(sources)
            add(node(roster[title], 'person', title, d['domain_id'], [d['id']],
                     subtitle=role, category=role, summary=note['summary'], nameEn=p['name_en'], nameCn=p['name_cn'],
                     aliases=uniq([n for n in [p['name_cn'],p['name_en']] if n]), sources=sources,
                     affiliation=aff, institution=aff,
                     identityStatus='原文或人员主页载明职称' if reference_backed else '方向索引已收录；具体职称待核验',
                     identity=role if reference_backed else '相关研究人员，具体职称待核验'))
    for s in raw['samples']:
        k = s['id']
        category, stage, summary = PROJECT_DETAILS[k]
        names = PROJECT_ROLES[k]
        reviewed = PROJECT_REVIEWS.get(k, REVIEWED)
        sources = []
        for u in s.get('source_urls', []):
            sources.append(source({'mstar':'Nature Communications · 论文','gem':'arXiv · 论文及录用说明',
                                   'fint':'研究团队 · 论文与代码'}[k],u))
        for name, url in PUBLIC_PRIMARY.get(k, []):
            sources.append(source(name, url, checked_at=reviewed))
        for name in names:
            # mSTAR and GEM are supported by the paper, not by the PDF paragraphs themselves.
            if k not in ['mstar','gem']:
                sources.extend([pdf(notes[name]['page']),source(name+' · 研究脉络', notes[name]['source'], checked_at=reviewed)])
        sources.append(brief_data_ref(k,'samples'))
        status = 'verified' if k in ['mstar','gem','fint','aero'] else 'stated_in_source'
        add(node(k, 'project', s['full_title'],s['domain_id'],[s['primary_direction_id'],*s['secondary_direction_ids']],
                 shortTitle=s['short_title'], subtitle=s['technical_subtitle'], summary=summary, sources=uniq(sources),
                 category=category, stage=stage, primaryDirectionId=s['primary_direction_id'],
                 checkedAt=reviewed, lastChecked=reviewed,
                 secondaryDirectionIds=s['secondary_direction_ids'], relatedPeopleText=s['related_people_text'],
                 sourceText=s['source_text'], sourceRefs=s['source_refs'], mappingNote=s['mapping_note'],
                 team=TEAMS.get(k,''), roleNote=ROLE_SCOPE.get(k,''), status=status,verificationStatus=status,
                 representativePersonIds=person_ids(['权龙','辛达德'] if k=='3d' else list(names)), aliases=uniq([s['short_title'],s['technical_subtitle']])))
    relations = []
    def edge(a,b,typ,label,evidence,sources,status='stated_in_source'):
        assert a in by_id and b in by_id and sources and evidence, (a,b,evidence,sources)
        relations.append({'id':f'{typ}:{a}:{b}','from':a,'to':b,'type':typ,'label':label,'evidence':evidence,
                          'sources':sources,'status':status,'verificationStatus':status})
    for d in raw['directions']:
        edge(d['domain_id'],d['id'],'contains','展示归类',d['mapping_basis'],by_id[d['id']]['sources'])
        for p in d['people']:
            name=p['name_cn'] or p['name_en']
            edge(d['id'],roster[name],'indexed-person','方向人员索引',
                 f'原始资料在“{d["title"]}”下收录 {name}（{p["name_en"]}）。',by_id[roster[name]]['sources'][:2])
    for s in raw['samples']:
        item=by_id[s['id']]
        evi=[brief_data_ref(s['id'],'samples')]
        edge(s['primary_direction_id'],s['id'],'primary','主要技术归类',s['mapping_note'],evi)
        for second in s['secondary_direction_ids']:
            edge(second,s['id'],'secondary','研究内容交叉',s['mapping_note']+' 该条目附有相应的补充研究方向。',evi)
        for name,label in PROJECT_ROLES[s['id']].items():
            edge(roster[name],s['id'],'person-project',label,
                 ROLE_SCOPE.get(s['id'],s['source_text']),item['sources'],item['status'])
    assert len(set(r['id'] for r in relations)) == len(relations)
    for n in by_id.values():
        if n['kind'] in ('domain','direction'):
            relevant=set(n['directionIds'])
            n['personIds']=[r['to'] for r in relations if r['from'] in relevant and r['type']=='indexed-person']
            n['projectIds']=list(dict.fromkeys(r['to'] for r in relations if r['from'] in relevant and r['type']=='primary'))
            n['secondaryProjectIds']=list(dict.fromkeys(r['to'] for r in relations if r['from'] in relevant and r['type']=='secondary' and r['to'] not in n['projectIds']))
        elif n['kind']=='person':
            n['projectIds']=[r['to'] for r in relations if r['from']==n['id'] and r['type']=='person-project']
            if len(n['projectIds'])==1:
                n['representativeProjectIds']=n['projectIds'][:]
            elif n['title'] in PERSON_FEATURED:
                n['representativeProjectIds']=[PERSON_FEATURED[n['title']]]
        elif n['kind']=='project':
            n['personIds']=[r['from'] for r in relations if r['to']==n['id'] and r['type']=='person-project']
        assert set(n['representativePersonIds']) <= set(n['personIds'])
        assert set(n['representativeProjectIds']) <= set(n['projectIds'])
        n['counts']={'people':len(n['personIds']),'projects':len(n['projectIds']), 'directions':len(n['directionIds'])}
    counts=Counter(n['kind'] for n in by_id.values())
    # Preserve exact handoff size; do not silently accept accidental omission, duplicate or expansion.
    assert [counts[k] for k in ('domain','direction','person','project')]==[raw['counts'][key] for key in ('domains','directions','unique_people','samples')]
    # All 66 supplied links must have a semantic equivalent (including the 10 content-only crosses).
    source_pairs={(l['source'],l['target']) for l in raw['links']}
    assert source_pairs=={(r['from'],r['to']) for r in relations if r['type'] in ['contains','primary','secondary']}
    assert not any(r['to']=='fint' and r['type']=='person-project' for r in relations)
    assert [(r['from'],r['label']) for r in relations if r['to']=='aero' and r['type']=='person-project']==[(roster['李默'],'项目牵头人')]
    assert '寻找试点' in by_id['agora']['stage']
    return {'title':'香港科技大学 CSE 研究脉络拓扑图','edition':REVIEWED,'scope':raw['scope_note'],
            'nodes':list(by_id.values()),'relations':relations,
            'stats':{**counts,'domains':counts['domain'],'directions':counts['direction'],'people':counts['person'],
                     'projects':counts['project'],'nodes':len(by_id),'relations':len(relations),
                     'relationTypes':dict(Counter(r['type'] for r in relations))},
            'demo':{'domainId':'ai','directionId':'01','personId':roster['陈浩'],'projectId':'mstar'}}

if __name__ == '__main__':
    graph = make_model()
    (ROOT/'atlas-data.js').write_text('window.LAYER_ATLAS='+json.dumps(graph,ensure_ascii=False,separators=(',',':'))+';\n')
    print(json.dumps(graph['stats'],ensure_ascii=False))
