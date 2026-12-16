/* Shared catalogue and search index. Editorial groupings live alongside the original IDs. */
(() => {
  'use strict';
  const atlas=window.LAYER_ATLAS, taxonomy=window.ATLAS_TAXONOMY;
  if(!atlas || !taxonomy || !Array.isArray(window.ATLAS_APPLICATIONS)) return;

  const groups=[], sections=[], byDirection=new Map();
  for(const raw of taxonomy.groups){
    const aliases=[...(raw.aliases||[])];
    if(raw.id==='disc-ai') aliases.push('AI','ML');
    const group={...raw,aliases,kind:'discipline',disciplineId:raw.id,sections:[],directionIds:[],subtitle:raw.description||''};
    groups.push(group);
    for(const rawSection of raw.sections){
      const section={color:group.color,...rawSection,kind:'section',disciplineId:group.id,subtitle:rawSection.description||''};
      sections.push(section);
      group.sections.push(section);
      group.directionIds.push(...section.directionIds);
      for(const id of section.directionIds) byDirection.set(id,{group,section});
    }
  }
  const entries=[...groups,...sections,...atlas.nodes,...window.ATLAS_APPLICATIONS];
  const records=new Map(entries.map(n=>[n.id,n]));
  const sourceDirections=new Map((taxonomy.sourceDirections||[]).map(d=>[d.id,d]));
  const names=n=>[n.title,n.shortTitle,n.nameCn,n.nameEn,n.english,...(n.aliases||[])];

  // All related-name matches resolve to an explicit edge, an application's cited outputs,
  // or a direction's recorded classification. Text similarity never creates a graph edge.
  const adjacent=new Map();
  function connect(a,b,label){
    if(!adjacent.has(a)) adjacent.set(a,[]);
    adjacent.get(a).push({node:records.get(b),label});
  }
  for(const edge of atlas.relations){
    if(edge.type==='person-project'){
      connect(edge.from,edge.to,'相关成果');connect(edge.to,edge.from,edge.label||'相关人员');
    }else if(edge.type==='indexed-person'){
      connect(edge.from,edge.to,'方向收录教师');
    }else if(edge.type==='primary' || edge.type==='secondary'){
      connect(edge.from,edge.to,edge.type==='primary'?'方向收录成果':'交叉方向成果');
    }
  }
  for(const app of window.ATLAS_APPLICATIONS){
    for(const id of app.projectIds){
      connect(app.id,id,'场景依据');connect(id,app.id,'应用场景');
    }
  }

  const studentResearch='学生团队科研 · 评测工具';
  const projectWords=new Map([
    ['学生团队项目',['学生项目','学生创业线索','student project']],
    [studentResearch,['学生科研','学生团队科研','评测工具','student research']],
    ['毕业生创办企业',['校友企业','毕业生企业','校友创业','产业','alumni company']],
    ['团队前成员创办企业',['前成员企业','团队衍生企业','产业','spin-off']],
    ['企业案例',['企业','产业','company']],
    ['研究论文 · 图索引',['论文','研究成果','paper']],
    ['系统研究论文与开源代码',['论文','开源','研究成果','open source']],
    ['研究原型',['原型','prototype']]
  ]);

  const plain=value=>String(value??'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  const joined=value=>plain(value).replace(/[^\p{L}\p{N}]+/gu,'');
  function makeField(value,weight,label){
    if(!value) return null;
    const raw=String(value).trim(), text=joined(raw);
    if(!text) return null;
    return {raw,text,weight,label,words:plain(raw).match(/[a-z0-9]+/g)||[]};
  }

  function indexed(node){
    const fields=[], seen=new Set();
    function add(values,weight,label){
      for(const value of Array.isArray(values)?values:[values]){
        const f=makeField(value,weight,label);
        if(!f) continue;
        const key=f.weight+'|'+f.label+'|'+f.text;
        if(!seen.has(key)){fields.push(f);seen.add(key);}
      }
    }
    add(node.title,0,'名称');
    if(node.kind==='person'){
      const phonetic={'person-mengqian-lu':['陆梦倩','陆梦茜'],'person-lei-chen':['陈磊']};
      if(phonetic[node.id])add(phonetic[node.id],15,'近音匹配，姓名请核对');
      for(const item of window.TransferData?.patents||[]){
        if(item.personId===node.id) add([item.title,item.id,item.sameFamily,item.application],1,'关联专利');
      }
    }
    add(names(node).slice(1),2,'别名');
    if(node.kind==='person' && node.nameEn){
      const parts=node.nameEn.trim().split(/\s+/);
      if(parts.length>=2) add([parts.at(-1),...parts.slice(0,-1)].join(' '),2,'英文姓名');
    }
    const sourceDir=sourceDirections.get(node.id);
    if(sourceDir) add([sourceDir.english,...(sourceDir.aliases||[])],2,'方向译名');
    const faculty=taxonomy.facultyTopics?.[node.id];
    if(faculty){
      add(faculty.keywords||[],2,node.local?'本机研究主题':'原站研究主题');
      add(faculty.summary,5,node.local?'本机研究简介':'原站研究简介');
    }
    add([node.category,node.identity,node.subtitle,node.description],4,'条目资料');
    if(node.kind==='project'){
      add(projectWords.get(node.category)||[],3,'成果类型');
      const scenario=window.MarketAtlas.forProject(node.id);
      if(scenario)add([scenario.scene,scenario.sector],2,'潜在应用');
      for(const article of window.MarketAtlas.papersFor(node.id))add(article.title,5,'研究论文');
    }
    if(node.kind==='direction')add(window.MarketAtlas.sceneForDirection(node.id),5,'可能应用');
    if(node.kind==='person'||node.kind==='project'){
      for(const fact of window.MarketAtlas.factsFor(node.id)){
        add([fact.org,fact.title,...window.MarketAtlas.companyNames(fact.org)],3,fact.kind==='role'?'企业经历':'关联资料');
      }
      for(const record of window.MarketAtlas.piFor(node.id)){
        add([record.org,record.title,record.originalTitle,...window.MarketAtlas.companyNames(record.org)],4,'主持项目');
      }
      add(window.MarketAtlas.tags(node.id),4,'收录依据');
    }
    add([node.summary,node.institution,node.affiliation,node.team,node.stage],7,'条目资料');

    for(const dirId of node.directionIds||[]){
      const dir=records.get(dirId), path=byDirection.get(dirId);
      if(dir && dir!==node){
        const original=sourceDirections.get(dirId);
        add([...names(dir),original?.english,...(original?.aliases||[])],10,'关联方向 · '+dir.title);
      }
      if(path && node.kind!=='discipline' && node.kind!=='domain'){
        if(path.group!==node) add(names(path.group),11,'学科 · '+path.group.title);
        if(path.section!==node) add(names(path.section),11,'技术分支 · '+path.section.title);
      }
    }
    for(const ref of adjacent.get(node.id)||[]){
      if(ref.node) add(names(ref.node),12,ref.label+' · '+ref.node.title);
    }
    return {node,fields};
  }
  const rows=entries.map(indexed);
  function rank(term,field){
    if(field.text===term) return field.weight;
    // Match Latin terms at a word boundary. For example GEM must not match “management”.
    if(/^[a-z0-9]+$/.test(term)){
      if(field.words.includes(term)) return field.weight+1;
      if(term.length>2 && (field.text.startsWith(term)||field.words.some(w=>w.startsWith(term)))) return field.weight+2;
      return Infinity;
    }
    return field.text.startsWith(term)?field.weight+1:field.text.includes(term)?field.weight+2:Infinity;
  }
  function match(terms,whole,row){
    let score=0, reason='', weakest=-1;
    for(const term of terms){
      let best=Infinity,chosen;
      for(const field of row.fields){
        const r=rank(term,field);
        if(r<best){best=r;chosen=field;if(r===0) break;}
      }
      if(!chosen) return null;
      score+=best;
      if(best>weakest){weakest=best;reason=chosen.label.includes(' · ')?chosen.label:chosen.label+' · '+chosen.raw;}
    }
    if(row.fields[0]?.text===whole){score=-2;reason='';}
    else if(row.fields.some(f=>f.weight===2 && f.text===whole)) score=-1;
    return {node:row.node,reason,score};
  }
  const toSet=x=>x==null?null:new Set(typeof x==='string'?[x]:x);
  function search(query='',options={}){
    const kinds=toSet(options.kinds),ids=toSet(options.ids);
    const terms=plain(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const whole=joined(query),result=[];
    for(const row of rows){
      if(ids&&!ids.has(row.node.id)) continue;
      if(kinds?!kinds.has(row.node.kind):row.node.kind==='domain') continue;
      const hit=terms.length?match(terms,whole,row):{node:row.node,reason:'',score:0};
      if(hit) result.push(hit);
    }
    return result.sort((a,b)=>a.score-b.score).map(({node,reason})=>({node,reason}));
  }

  window.AtlasIndex={entries,records,groups,sections,byDirection,search};
})();
