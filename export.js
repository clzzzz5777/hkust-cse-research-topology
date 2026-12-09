/* Compose the live 3D projection and its screen-space annotations into one PNG. */
(() => {
  "use strict";

  const fontStack = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const element = value => typeof value === "string" ? document.querySelector(value) : value;

  function label(value) {
    if (!value) return "";
    if (value instanceof Element) return value.innerText || value.textContent || "";
    if (Array.isArray(value)) return value.map(label).filter(Boolean).join("  ›  ");
    if (typeof value === "string" || typeof value === "number") return String(value);
    return label(value.full_title || value.title || value.name || value.label || value.text || "");
  }

  function countLabel(value) {
    if (value == null) return "";
    if (typeof value !== "object" || Array.isArray(value) || value instanceof Element) return label(value);
    const keys = [
      [["disciplines","discipline_count","discipline"],"个学科大类"], [["sections","section_count","section"],"个技术分支"],
      [["directions","direction_count","direction"],"个原站方向"],
      [["samples","projects","sample_count","project_count","works"],"组成果 / 课题"],
      [["people","persons","people_count","person_count"],"位教师"]
    ];
    return keys.map(([choices, name]) => {
      const key = choices.find(k => Number.isFinite(value[k]));
      return key ? value[key] + " " + name : "";
    }).filter(Boolean).join("    ·    ");
  }

  function fitText(ctx, text, width) {
    const line = String(text || "").replace(/\s+/gu, " ").trim();
    if (width <= 0) return "";
    if (ctx.measureText(line).width <= width) return line;
    const chars = Array.from(line), tail = "…";
    let low = 0, high = chars.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (ctx.measureText(chars.slice(0, mid).join("") + tail).width <= width) low = mid;
      else high = mid - 1;
    }
    return chars.slice(0, low).join("") + tail;
  }

  function font(ctx, size, weight = 400, family = fontStack) {
    ctx.font = weight + " " + size + "px " + family;
    if ("letterSpacing" in ctx) ctx.letterSpacing="0px";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
  }

  function relativeRect(node, base) {
    const r = node.getBoundingClientRect();
    return {x:r.left-base.left,y:r.top-base.top,w:r.width,h:r.height};
  }

  function box(ctx, r, style) {
    if (r.w < 1 || r.h < 1) return;
    const rad = Math.max(0, Math.min(parseFloat(style.borderTopLeftRadius) || 0, r.h / 2, r.w / 2));
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(r.x, r.y, r.w, r.h, rad); else ctx.rect(r.x,r.y,r.w,r.h);
    // The detail drawer uses an opaque CSS gradient; backgroundColor alone is transparent.
    const colors=style.backgroundImage?.startsWith("linear-gradient") && style.backgroundImage.match(/rgba?\([^)]*\)|#[\da-f]{3,8}\b/giu);
    if(colors?.length>1){
      const gradient=ctx.createLinearGradient(r.x,r.y,r.x+r.w*.4,r.y+r.h);
      colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color));
      ctx.fillStyle=gradient;
    }else ctx.fillStyle=style.backgroundColor;
    ctx.fill();
    if (style.borderTopStyle !== "none" && parseFloat(style.borderTopWidth) > 0) {
      ctx.strokeStyle = style.borderTopColor;
      ctx.lineWidth = parseFloat(style.borderTopWidth);
      ctx.stroke();
    }
  }

  function opacity(node, stop) {
    let alpha = 1;
    for (let e = node; e && e !== stop; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none" || s.visibility === "hidden") return 0;
      alpha *= Number(s.opacity);
    }
    return alpha;
  }

  function lines(ctx, svg, base) {
    if (!svg) return;
    for (const el of svg.querySelectorAll("path,polyline,line,circle,polygon")) {
      const m = el.getScreenCTM(), s = getComputedStyle(el);
      const alpha = opacity(el,svg.parentElement);
      if (!m || !alpha) continue;
      let path;
      if (el.tagName.toLowerCase() === "path") path = new Path2D(el.getAttribute("d") || "");
      else {
        path = new Path2D();
        switch(el.tagName.toLowerCase()) {
          case "line":
            path.moveTo(el.x1.baseVal.value,el.y1.baseVal.value);
            path.lineTo(el.x2.baseVal.value,el.y2.baseVal.value); break;
          case "circle":
            path.arc(el.cx.baseVal.value,el.cy.baseVal.value,el.r.baseVal.value,0,2*Math.PI); break;
          default:
            for (let i=0;i<el.points.numberOfItems;i++) {
              const p = el.points.getItem(i);
              if (i) path.lineTo(p.x,p.y); else path.moveTo(p.x,p.y);
            }
            if (el.tagName.toLowerCase()==="polygon") path.closePath();
        }
      }
      ctx.save();
      ctx.transform(m.a,m.b,m.c,m.d,m.e-base.left,m.f-base.top);
      if (s.fill !== "none") {
        ctx.globalAlpha=alpha*Number(s.fillOpacity);ctx.fillStyle=s.fill;ctx.fill(path);
      }
      if (s.stroke !== "none") {
        ctx.globalAlpha=alpha*Number(s.strokeOpacity);ctx.strokeStyle=s.stroke;
        ctx.lineWidth=parseFloat(s.strokeWidth)||1;ctx.lineCap=s.strokeLinecap;ctx.lineJoin=s.strokeLinejoin;
        ctx.setLineDash((s.strokeDasharray.match(/[\d.]+/g)||[]).map(Number));
        ctx.stroke(path);
      }
      ctx.restore();
    }
  }

  // Use the same line boxes and type metrics as the live labels. Canvas metrics
  // can differ by a fraction of a pixel from CSS, especially for Chinese fonts.
  function wrapText(ctx, value, width) {
    const rows=[];
    for(const paragraph of String(value || "").split(/\r?\n/u)){
      let row="";
      for(const token of paragraph.match(/[A-Za-z0-9]+|[^A-Za-z0-9]/gu)||[]){
        if(row && ctx.measureText(row+token).width>width){
          rows.push(row.trimEnd());row="";
        }
        if(!row && !token.trim())continue;
        if(ctx.measureText(token).width<=width){row+=token;continue;}
        for(const ch of token){
          if(row && ctx.measureText(row+ch).width>width){rows.push(row);row="";}
          row+=ch;
        }
      }
      if(row)rows.push(row.trimEnd());
    }
    return rows;
  }

  function textBlock(ctx, part, base) {
    const r=relativeRect(part,base),s=getComputedStyle(part);
    if(r.w<1||r.h<1||s.display==="none"||s.visibility==="hidden")return;
    const px=parseFloat(s.fontSize)||12;
    const l=(parseFloat(s.paddingLeft)||0)+(parseFloat(s.borderLeftWidth)||0);
    const right=(parseFloat(s.paddingRight)||0)+(parseFloat(s.borderRightWidth)||0);
    const width=Math.max(1,r.w-l-right);
    const text=(part.innerText||part.textContent||"").trim();
    if(!text)return;
    ctx.save();
    font(ctx,px,s.fontWeight,s.fontFamily||fontStack);
    if("letterSpacing" in ctx)ctx.letterSpacing=s.letterSpacing==="normal"?"0px":s.letterSpacing;
    const center=s.textAlign==="center",end=s.textAlign==="right"||s.textAlign==="end";
    ctx.textAlign=center?"center":end?"right":"left";
    const x=r.x+l+(center?width/2:end?width:0),lh=parseFloat(s.lineHeight)||px*1.25;
    const single=s.whiteSpace==="nowrap",max=single?1:Math.max(1,Math.round(r.h/lh));
    const rows=single?[text]:wrapText(ctx,text,width+.75);
    const output=rows.slice(0,max);
    if(rows.length>max)output[max-1]=fitText(ctx,rows.slice(max-1).join(""),width);
    if(single && s.textOverflow==="ellipsis" && part.scrollWidth>part.clientWidth+1)output[0]=fitText(ctx,text,width);
    const top=r.y+(r.h-(output.length-1)*lh)/2;
    ctx.fillStyle=s.color;
    output.forEach((row,i)=>ctx.fillText(row,x,top+i*lh,width+.75));
    ctx.restore();
  }

  function annotations(ctx, labels, base) {
    const nodes=labels?.querySelectorAll?labels.querySelectorAll(".node-tag,.layer-note,.orbit-title"):Array.from(labels||[]);
    for(const node of nodes){
      const r=relativeRect(node,base),s=getComputedStyle(node),a=opacity(node,document.body);
      if(a<.025 || !r.w || !r.h || r.x>base.width || r.x+r.w<0 || r.y>base.height || r.y+r.h<0)continue;
      ctx.save();ctx.globalAlpha=a;
      box(ctx,r,s);
      const parts=node.querySelectorAll(".tag-title,.tag-line,.hub-name,.hub-subtitle");
      if(parts.length){for(const part of parts)textBlock(ctx,part,base);}
      else textBlock(ctx,node,base);
      ctx.restore();
    }
    const key=document.getElementById("map-key");
    if(key && opacity(key,document.body)>.025){
      const style=getComputedStyle(key),r=relativeRect(key,base);
      ctx.save();
      box(ctx,r,style);
      for(const part of key.querySelectorAll("#map-key-title,#map-key-text"))textBlock(ctx,part,base);
      ctx.restore();
    }
  }

  function drawDetail(ctx, record, base) {
    const panel=document.getElementById("detail");
    if (!record || typeof record !== "object" || !panel || panel.hidden) return;
    const p=relativeRect(panel,base);
    if (p.w<190 || p.h<74) return;
    ctx.save();
    const style=getComputedStyle(panel);
    box(ctx,p,style);
    const inset=18, left=p.x+inset, avail=p.w-2*inset, last=p.y+p.h-inset;
    let y=p.y+inset;
    ctx.beginPath();ctx.rect(left,p.y+6,avail,p.h-12);ctx.clip();
    function write(text,size,color,weight,max=3) {
      const value=String(text||"").trim();if(!value || y>last)return;
      font(ctx,size,weight);ctx.fillStyle=color;
      let row="",rows=1;
      for (const c of Array.from(value)) {
        if(row && ctx.measureText(row+c).width>avail && rows<max) {
          if(y+size>last)return;
          ctx.fillText(row,left,y+size/2);y+=size*1.45;row="";rows++;
        }
        row+=c;
      }
      if(y+size<=last){ctx.fillText(fitText(ctx,row,avail),left,y+size/2);y+=size*1.45;}
    }
    const section=(key,value)=>{if(!value || y+35>last)return;y+=10;write(key,11,"#a6bbcf",600,1);write(value,13,"#dde6f1",400,3);};
    write(label(document.getElementById("detail-kind")) || "资料",11,"#a6bbcf",600);
    y+=5;write(label(record),20,"#ecf1f8",650);
    const kind=record.category||record.typeLabel||record.projectType||record.identity;
    write(kind,12,"#c6bbdc",550,2);
    if(record.kind==="person") {
      section("研究问题",window.ATLAS_TAXONOMY?.facultyTopics?.[record.id]?.summary||record.summary);
      section("所属机构",record.institution||"待核验");
    }else{
      section("研究内容",record.summary||record.subtitle);
    }
    if(record.kind==="project"){
      section("成果阶段",record.stage||"待核验");
      section("原始人员记录",record.relatedPeopleText||record.team);
      const apps=(window.ATLAS_APPLICATIONS||[]).filter(app=>app.projectIds.includes(record.id));
      if(apps.length)section("有资料依据的应用",apps.map(app=>app.title).join("、"));
    }
    for(const group of panel.querySelectorAll(".record-section")){
      const heading=group.querySelector("h3")?.textContent;
      if(!heading)continue;
      const relations=[...group.querySelectorAll(":scope > details > summary")].map(el=>el.textContent.trim());
      if(relations.length)section(heading,relations.join("、"));
    }
    section("材料原文",record.sourceText);
    ctx.restore();
  }

  // These marks describe the scene's own glyphs; the map itself is drawn by engine.capture.
  const glyphs=[
    ["hub","HKUST-CSE 主星","#ebbc66"],["discipline","学科","#bbb0df"],["section","技术分支","#bbb0df"],
    ["direction","研究方向","#bbb0df"],["person","教授","#82b8e9"],["project","课题与成果","#65d2cb"],
    ["student","学生团队项目","#f2c77c"],["application","应用场景","#9ddbd7"]
  ];
  const relations=[
    ["orbit","同类条目的轨道","#8596ad"],["navigation","学科与方向的分类","#aebcce"],["documented","材料记载的直接关系","#b5c4ce"],
    ["role","人员与成果关系","#d3c3b2"],["applicationLink","成果涉及的应用","#70c8be"],["cross","交叉方向归类","#b6a3d6"]
  ];

  function paintMark(ctx,item,x,y){
    const [type,,color]=item;
    ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.1;
    if(relations.includes(item)){
      if(type==="navigation")ctx.setLineDash([1.6,3]);
      if(type==="cross")ctx.setLineDash([5,3.5]);
      ctx.beginPath();ctx.moveTo(x,y);
      if(type==="orbit")ctx.quadraticCurveTo(x+10,y-6,x+20,y);
      else ctx.lineTo(x+20,y);
      ctx.stroke();
    }else{
      const cx=x+7;
      const radius={hub:4.5,discipline:4.6,section:2.6,direction:3.4,person:2.8,project:3.2,student:4.2,application:2.2}[type];
      if(type==="hub"){
        ctx.save();ctx.translate(cx,y);ctx.rotate(-.14);
        ctx.lineWidth=.6;ctx.strokeStyle="#f2d49c";
        ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(8,0);
        ctx.moveTo(0,-6);ctx.lineTo(0,6);ctx.stroke();ctx.restore();
      }
      const surface=ctx.createLinearGradient(cx-radius,y-radius,cx+radius,y+radius);
      surface.addColorStop(0,type==="hub"?"#fff6cb":"#e7f0ed");surface.addColorStop(.55,color);
      surface.addColorStop(1,type==="hub"?"#be8744":"#485a6c");
      ctx.fillStyle=surface;ctx.beginPath();ctx.arc(cx,y,radius,0,2*Math.PI);ctx.fill();
      if(type==="hub"){
        ctx.strokeStyle="#f8ddb0";ctx.lineWidth=.7;ctx.stroke();
      }else if(type==="discipline"||type==="section"){
        ctx.lineWidth=type==="section"?.7:.9;
        ctx.beginPath();ctx.arc(cx,y,radius+1.8,0,2*Math.PI);ctx.stroke();
      }
      if(type==="student"||type==="application"){
        ctx.lineWidth=type==="student"?1.05:.7;
        ctx.beginPath();ctx.ellipse(cx,y,radius*1.65,radius*.71,-.44,0,2*Math.PI);ctx.stroke();
      }
    }
    ctx.restore();
  }

  function liveText(selector){
    return (document.querySelector(selector)?.textContent||"").replace(/\s+/gu," ").trim();
  }
  function viewLabel(options){
    const trail=[...document.querySelectorAll("#crumbs button")].map(b=>b.textContent.trim()).filter(Boolean);
    const path=trail.join(" › ")||label(options.path)||"星图全景";
    const view=document.querySelector("#browse-root [aria-selected=true]")?.textContent.trim();
    const variant=document.querySelector("#all")?.getAttribute("aria-pressed")==="true"?"完整网络":
      view && view!=="学科"?view+"视图":"";
    const angle=document.querySelector("#top")?.getAttribute("aria-pressed")==="true"?"俯视":"";
    return ["当前视野",path,variant,angle].filter(Boolean).join("  ·  ");
  }

  function visibleFacets(){
    const active=document.querySelector("#browse-root [aria-selected=true]")?.dataset.mode;
    if(active!=="people" && active!=="projects")return "";
    const picked=[...document.querySelectorAll("#browse-root select")].filter(s=>s.value).map(s=>s.selectedOptions[0]?.textContent);
    const section=liveText("#browse-root .browse-scope");if(section)picked.push(section);
    const query=document.getElementById("browse-query")?.value.trim();if(query)picked.unshift("“"+query+"”");
    return picked.length?["当前筛选",...picked,liveText("#browse-count")].filter(Boolean).join(" · "):"";
  }

  function citations(record) {
    const result=[],seen=new Set();
    for(const item of record?.sources||[]){
      const src=typeof item==="string"?{title:item}:item;
      if(!src)continue;
      let name=src.title||src.fileName||src.file||"原始来源";
      if(src.page && !/第\s*[^·]{1,8}页/u.test(name))name+=" · 第 "+src.page+" 页";
      const file=src.fileName||src.file;
      if(file && !name.includes(file))name+=" · "+file;
      const url=src.url||"";
      const key=name+"|"+url;
      if(!seen.has(key)){seen.add(key);result.push({name,url});}
    }
    const bio=window.ATLAS_TAXONOMY?.facultyTopics?.[record?.id];
    if(bio?.url&&!result.some(s=>s.url===bio.url))result.push({name:"研究脉络 · 教师研究条目",url:bio.url});
    // Some evidence belongs to a particular role or direction rather than the record itself.
    // Include the sources already mounted in the live inspector, including closed disclosures.
    const panel=document.getElementById("detail");
    if(record && panel && !panel.hidden){
      for(const line of panel.querySelectorAll(".source-item")){
        const a=line.querySelector("a[href]"),url=a?.href||"";
        const name=(line.textContent||"").replace(/\s*↗\s*$/u,"").trim();
        if(!name || result.some(source=>url?source.url===url:(!source.url && source.name.includes(name))))continue;
        result.push({name,url});
      }
    }
    const original=document.getElementById("direction-source");
    if(original && !original.hidden && original.href && !result.some(source=>source.url===original.href)){
      result.push({name:original.getAttribute("aria-label")||"原始研究方向索引",url:original.href});
    }
    const catalog=window.ATLAS_TAXONOMY?.source;
    if((!record || !result.length) && catalog?.url && !result.some(source=>source.url===catalog.url)){
      result.push({name:"原站目录 · "+catalog.title+(catalog.checkedAt?" / 核对 "+catalog.checkedAt:""),url:catalog.url});
    }
    return result;
  }

  // Measure the title, key and references before allocating the output bitmap.
  // A long selected path or a narrow phone wraps onto separate rows.
  function paperBlock(ctx,w,header,options) {
    const margin=w<510?16:24,width=Math.max(40,w-2*margin),runs=[];
    let y=header?15:14;
    function paragraph(text,size,color,weight=400,leading=size*1.5,family=fontStack) {
      font(ctx,size,weight,family);
      for(const row of wrapText(ctx,text,width)){
        runs.push({text:row,x:margin,y:y+size*.62,size,weight,color,family});y+=leading;
      }
    }
    function keyRows(items){
      let x=margin;
      const size=w<510?11.5:12,step=22;
      font(ctx,size,450);
      for(const item of items){
        const marker=relations.includes(item)?27:21;
        const span=marker+ctx.measureText(item[1]).width;
        if(x>margin && x+span>w-margin){x=margin;y+=step;}
        runs.push({item,x,y:y+step/2});
        runs.push({text:item[1],x:x+marker,y:y+step/2,size,weight:450,color:"#c7d6df"});
        x+=span+17;
      }
      y+=step;
    }
    if(header){
      const heading=document.querySelector(".mast h1");
      paragraph(liveText(".mast-kicker")||"HKUST RESEARCH ATLAS",w<510?9.5:10,"#afc3cc",560,17,
        'ui-monospace,"SFMono-Regular",Consolas,monospace');
      paragraph(liveText(".mast h1")||label(options.title)||"香港科技大学 CSE 研究脉络拓扑图",
        w<510?21:30,"#f1eee5",600,w<510?30:42,heading?getComputedStyle(heading).fontFamily:fontStack);
      paragraph(countLabel(options.counts)||liveText("#scope-stats"),w<510?11.5:12.5,"#b3c2ce");
      y+=3;
      paragraph(viewLabel(options),w<510?12:13,"#e4ccaa",520);
      paragraph(visibleFacets(),w<510?11:12,"#b3c2ce");
    }else{
      paragraph("星图图例",w<510?15:17,"#e3d5b9",600);
      paragraph("由金色主星向外，依次读取学科、研究方向、教授与成果轨道。位置表示分组，连线的含义见下图例。",
        w<510?11.5:12.5,"#b6c8d4");
      y+=5;keyRows(glyphs);keyRows(relations);
      const sources=citations(options.detail);
      if(sources.length){
        y+=12;paragraph("资料来源"+(options.detail?" · "+label(options.detail):""),13,"#e3c899",600);
        for(const [i,src] of sources.entries()){
          paragraph((i+1)+". "+src.name,12,"#d7e0e8",500);
          if(src.url)paragraph(src.url,11,"#a1bbca",400,15);
          y+=3;
        }
      }
    }
    return {height:Math.ceil(y+12),runs};
  }

  function paintBlock(ctx,block,top){
    ctx.save();ctx.translate(0,top);
    for(const run of block.runs){
      if(run.item){paintMark(ctx,run.item,run.x,run.y);continue;}
      font(ctx,run.size,run.weight,run.family || fontStack);ctx.fillStyle=run.color;ctx.fillText(run.text,run.x,run.y);
    }
    ctx.restore();
  }

  async function encodePng(canvas, context) {
    const native = canvas.toBlob && await new Promise(resolve => {
      try { canvas.toBlob(resolve, "image/png"); } catch { resolve(null); }
    });
    if (native && native.size > 0) return native;
    // Some embedded WebKit viewers expose toBlob but have no native image encoder.
    const w=canvas.width,h=canvas.height,stride=1+w*3;
    const rows=new Uint8Array(stride*h),pixels=context.getImageData(0,0,w,h).data;
    let input=0,output=0;
    for(let y=0;y<h;y++) {
      output++; // PNG filter 0
      for(let x=0;x<w;x++) {
        rows[output++]=pixels[input++];rows[output++]=pixels[input++];rows[output++]=pixels[input++];input++;
      }
    }
    let compressed;
    if (typeof CompressionStream === "function") {
      try {
        const stream=new Blob([rows]).stream().pipeThrough(new CompressionStream("deflate"));
        compressed=new Uint8Array(await new Response(stream).arrayBuffer());
      } catch { /* A stored DEFLATE stream is available everywhere. */ }
    }
    if (!compressed) {
      const blocks=Math.ceil(rows.length/65535);
      compressed=new Uint8Array(2+5*blocks+rows.length+4);
      compressed.set([0x78,0x01]);let i=0,pos=2,a=1,b=0;
      while(i<rows.length) {
        const n=Math.min(65535,rows.length-i);
        compressed.set([i+n===rows.length?1:0,n&255,n>>>8,(~n)&255,((~n)>>>8)&255],pos);
        pos+=5;compressed.set(rows.subarray(i,i+n),pos);pos+=n;
        for (let cur=i;cur<i+n;cur++) {a=(a+rows[cur])%65521;b=(b+a)%65521;}
        i+=n;
      }
      new DataView(compressed.buffer).setUint32(pos,((b<<16)|a)>>>0);
    }
    const table=Array.from({length:256},(_,i)=>{
      let crc=i;for(let j=0;j<8;j++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);
      return crc>>>0;
    });
    function chunk(name,data) {
      const header=new Uint8Array(8), tr=new Uint8Array(4);
      new DataView(header.buffer).setUint32(0,data.length);
      for(let i=0;i<4;i++) header[i+4]=name.charCodeAt(i);
      let crc=-1;
      for(let i=4;i<8;i++)crc=(crc>>>8)^table[(crc^header[i])&255];
      for(let i=0;i<data.length;i++)crc=(crc>>>8)^table[(crc^data[i])&255];
      new DataView(tr.buffer).setUint32(0,(crc^-1)>>>0);
      return [header,data,tr];
    }
    const ihdr=new Uint8Array(13),view=new DataView(ihdr.buffer);
    view.setUint32(0,w);view.setUint32(4,h);ihdr.set([8,2,0,0,0],8);
    return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),
      ...chunk("IHDR",ihdr),...chunk("IDAT",compressed),...chunk("IEND",new Uint8Array(0))],{type:"image/png"});
  }

  async function saveAtlasView(options = {}) {
    const source=element(options.canvas), view=element(options.viewport) || source;
    if (!source || !view) throw new Error("当前图谱尚未就绪，请稍后重试导出。");
    const base=view.getBoundingClientRect(), sr=relativeRect(source,base);
    if (!(base.width>0 && base.height>0 && sr.w>0 && sr.h>0)) throw new Error("当前视图尺寸无效，请恢复窗口后重试。");
    const labels=element(options.labels) || document.querySelector("#labels");
    const w=base.width,h=base.height,detail=label(options.detail);
    const out=document.createElement("canvas");
    const ctx=out.getContext("2d",{alpha:false});
    if(!ctx)throw new Error("此浏览器未能建立图像画布，请重试。");
    const headerBlock=paperBlock(ctx,w,true,options),footerBlock=paperBlock(ctx,w,false,options);
    const header=headerBlock.height,pageH=h+header+footerBlock.height;
    const density=Math.min(3.5,Math.max(2,2800/w),Math.sqrt(14000000/(w*pageH)),8192/Math.max(w,pageH));
    out.width=Math.max(1,Math.round(w*density));out.height=Math.max(1,Math.round(pageH*density));
    ctx.scale(out.width/w,out.height/pageH);
    ctx.fillStyle="#090e17";ctx.fillRect(0,0,w,pageH);
    ctx.save();ctx.translate(0,header);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    const targetW=Math.round(sr.w*density), targetH=Math.round(sr.h*density);
    let rendered=options.renderCanvas ? options.renderCanvas(targetW,targetH) : source;
    if (rendered && typeof rendered.then === "function") rendered=await rendered;
    ctx.drawImage(rendered || source,sr.x,sr.y,sr.w,sr.h);
    lines(ctx,document.getElementById("leaders"),base);
    annotations(ctx,labels,base);
    drawDetail(ctx,options.detail,base);
    ctx.restore();

    paintBlock(ctx,headerBlock,0);paintBlock(ctx,footerBlock,header+h);
    ctx.fillStyle="#494741";ctx.fillRect(0,header-1,w,1);ctx.fillRect(0,header+h,w,1);
    const path=label(options.path);
    const blob=await encodePng(out,ctx);
    const component=(detail||path||"全景").replace(/[\\/:*?"<>|\s]+/gu,"-").slice(0,42);
    const filename="HKUST-CSE-"+component+".png";
    if(options.download!==false) {
      const url=URL.createObjectURL(blob), link=document.createElement("a");
      link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    }
    return {blob,filename,width:out.width,height:out.height};
  }
  window.saveAtlasView=saveAtlasView;
})();
