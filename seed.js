/* Two independent populations. The public section never reads the local project store. */
(() => {
  'use strict';
  function publicGroups() {
    const {entries}=window.AtlasIndex, m=window.MarketAtlas;
    const teachers=entries.filter(n=>!n.local&&n.kind==='person');
    const works=entries.filter(n=>!n.local&&n.kind==='project');
    const linked=new Set(works.flatMap(n=>n.personIds));
    const flag=(n,t)=>m.tags(n.id).includes(t);
    const prototypes=works.filter(n=>flag(n,'工具原型'));
    // Public participation evidence says nothing about current enrolment or round.
    const studentWork=prototypes.filter(n=>n.category.includes('学生团队')&&
      window.TransferData.results.some(r=>r.id===n.id&&/师生共同参与|学生团队/.test(r.checks[0])));
    return [
      {label:'教师的产业经历',base:teachers,unit:'位',rows:[
        ['关联精选成果',teachers.filter(n=>linked.has(n.id)),'可追溯到本页收录的课题或成果'],
        ['主持企业合作课题',teachers.filter(n=>m.piFor(n.id).some(f=>f.enterprise)),'含共同主持，课题注明企业资助或合作方'],
        ['有企业任职经历',teachers.filter(n=>flag(n,'企业任职')),'按收录的任职记录统计，创办、咨询和实习另计'],
        ['曾创办企业',teachers.filter(n=>m.founders.has(n.id)),'含联合创办，按教师去重']
      ]},
      {label:'种子项目的早期线索',base:works,unit:'组',rows:[
        ['有工具或原型',prototypes,'可查看工具、原型或系统实现的公开记录'],
        ['有学生参与的工具或原型',studentWork,'同时有学生参与和工具或原型记录，学籍及融资轮次待核'],
        ['公开征集试点',works.filter(n=>flag(n,'寻找试点')),'曾公开征集试点伙伴，当前需求待核'],
        ['已入选试点',works.filter(n=>flag(n,'试点入选')),'已公布入选记录，测试结果和订单另行核实']
      ]}
    ];
  }
  function counts(rows) {
    const active=rows.filter(d=>d.stage!=='已归档'&&['待决策','拟投'].includes(d.decision));
    const seed=active.filter(d=>d.seedRound==='种子轮'&&d.seedSource);
    const student=d=>d.studentStatus==='已确认港科大学生'&&d.studentEvidence;
    const verified=d=>d.validationStatus==='已验证'&&(d.evidence||d.evidenceUrl);
    const trial=d=>d.trialLevel==='已有外部试用反馈'&&d.trialSource;
    const groups=[
      ['在跟项目',active],
      ['已核实种子轮',seed],
      ['已核实学生身份',seed.filter(student)],
      ['已验证技术',seed.filter(verified)],
      ['有外部试用反馈',seed.filter(trial)],
      ['三项依据齐备',seed.filter(d=>student(d)&&verified(d)&&trial(d))]
    ];
    return {groups,unknown:active.filter(d=>!d.seedRound||d.seedRound==='待核验').length};
  }
  function anonymous(rows) {
    const {groups,unknown}=counts(rows);
    return {values:groups.map(([label,items])=>[label,items.length]),unknown};
  }
  window.SeedResearch=Object.freeze({publicGroups,counts,anonymous});
})();
