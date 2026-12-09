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
      [["domains","domain_count","domain"],"领域"], [["directions","direction_count","direction"],"方向"],
      [["samples","projects","sample_count","project_count","works"],"组成果 / 课题"],
      [["people","persons","people_count","person_count"],"条人员记录"]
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
    ctx.fillStyle = style.backgroundColor;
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

  function textBlock(ctx, part, base) {
    const r = relativeRect(part,base), s = getComputedStyle(part);
    if (r.w < 1 || r.h < 1 || s.display === "none" || s.visibility === "hidden") return;
    const px = parseFloat(s.fontSize) || 12;
    const padL = parseFloat(s.paddingLeft) || 0, padR = parseFloat(s.paddingRight) || 0;
    const contentW = r.w - padL - padR;
    font(ctx,px,s.fontWeight,s.fontFamily || fontStack);
    if ("letterSpacing" in ctx) ctx.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing;
    let x = r.x+padL;
    if (s.textAlign === "center") {ctx.textAlign="center";x+=contentW/2;}
    else if (s.textAlign === "right" || s.textAlign === "end") {ctx.textAlign="right";x+=contentW;}
    const text = (part.innerText || part.textContent || "").trim();
    const lh = parseFloat(s.lineHeight) || px * 1.25;
    const maxLines = s.whiteSpace === "nowrap" ? 1 : Math.max(1,Math.round(r.h/lh));
    let output = [text];
    if (maxLines > 1) {
      output = [];
      let row = "";
      for (const ch of Array.from(text.replace(/\s+/gu," "))) {
        if (row && ctx.measureText(row+ch).width > contentW && output.length < maxLines-1) {
          output.push(row);row="";
        }
        row+=ch;
      }
      if (row) output.push(row);
    }
    const top = r.y + (r.h - (output.length - 1)*lh)/2;
    ctx.save();
    ctx.beginPath();ctx.rect(r.x-1,r.y-1,r.w+2,r.h+2);ctx.clip();
    ctx.fillStyle=s.color;
    output.forEach((str,i)=>ctx.fillText(fitText(ctx,str,contentW+0.6),x,top+i*lh));
    ctx.restore();
  }

  function annotations(ctx, labels, base) {
    const nodes = labels?.querySelectorAll ? labels.querySelectorAll(".node-tag,.layer-note,.orbit-title") : Array.from(labels || []);
    for (const node of nodes) {
      const r=relativeRect(node,base), s=getComputedStyle(node), a=opacity(node,document.body);
      if (a < 0.025 || !r.w || !r.h || r.x > base.width || r.x+r.w < 0 || r.y > base.height || r.y+r.h < 0) continue;
      ctx.save();ctx.globalAlpha=a;
      box(ctx,r,s);
      const parts=Array.from(node.querySelectorAll(".tag-title,.tag-line,.hub-name,.hub-subtitle"));
      if (parts.length) {
        for (const part of parts) textBlock(ctx,part,base);
      } else textBlock(ctx,node,base);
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
    const kind=record.typeLabel||record.projectType||record.identity;
    write(kind,12,"#c6bbdc",550,2);
    if(record.kind==="person") {
      section("英文名",record.englishName||record.english||record.nameEn);
      section("所属机构",record.institution||"待核验");
    } else {
      section("研究内容",record.technicalSubtitle||record.subtitle||record.summary);
    }
    for(const group of panel.querySelectorAll(".record-section")){
      const roles=Array.from(group.querySelectorAll("details > summary"),el=>el.textContent.trim()).filter(Boolean);
      if(roles.length) section(group.querySelector("h3")?.textContent || "已记录关联",roles.join("、"));
    }
    section("材料原文",record.sourceText);
    if(record.relatedPeopleText) section("原始人员记录",record.relatedPeopleText);
    if(record.kind==="project")section("成果阶段",record.stage||"待核验");
    const linked=(record.sources||[]).map(s=>{
      if(typeof s==="string") return s;
      const name=s.title||s.fileName||s.url||"";
      return s.page == null || !s.page || /第\s*[^·]{1,8}页/u.test(name) ? name : name+" · 第 "+s.page+" 页";
    }).filter(Boolean);
    if(linked.length) section("资料来源",linked.join("；"));
    ctx.restore();
  }

  function paintLegend(ctx, w, y) {
    const items=[["研究方向","#a891dc"],["研究人员","#82b8e9"],["应用场景","#56cabd"],["课题与成果","#b4a5e7"],["学生项目","#f2c77c"]];
    const shortNames=["方向","人员","应用","成果","学生项目"],compact=w<510;
    const left=compact?12:22;
    font(ctx,11,500);
    let x=left;
    for (let i=0; i<items.length; i++) {
      const [label,color]=items[i],name=compact?shortNames[i]:label;
      ctx.fillStyle=color;
      ctx.beginPath();
      if (i>=3) {
        ctx.moveTo(x+4,y-5);ctx.lineTo(x+8,y);ctx.lineTo(x+4,y+5);ctx.lineTo(x,y);ctx.closePath();
      } else {
        ctx.arc(x+4,y,i===0?4:3,0,2*Math.PI);
      }
      if(i===2){ctx.strokeStyle=color;ctx.stroke();}else ctx.fill();
      ctx.fillStyle="#c4cede";ctx.fillText(name,x+13,y);
      x+=ctx.measureText(name).width+(compact?23:32);
    }
    const notice="实线为资料记载的关系 · 虚线为跨方向归类";
    if (w-x > ctx.measureText(notice).width+32) {
      ctx.textAlign="right";ctx.fillStyle="#98a8be";ctx.fillText(notice,w-22,y);ctx.textAlign="left";
    }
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
    const w=base.width,h=base.height,compact=w<720;
    const detail=label(options.detail).replace(/\s+/gu," ").slice(0,220);
    const header=compact?76:72, footer=detail?64:42;
    const density=Math.max(2,Math.min(3.5,2800/w));
    const out=document.createElement("canvas");
    out.width=Math.round(w*density);out.height=Math.round((h+header+footer)*density);
    const ctx=out.getContext("2d",{alpha:false});
    if (!ctx) throw new Error("此浏览器未能建立图像画布，请重试。");
    ctx.scale(out.width/w,out.height/(h+header+footer));
    ctx.fillStyle="#0b101b";ctx.fillRect(0,0,w,h+header+footer);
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

    const title=label(options.title) || "香港科技大学 CSE 研究脉络拓扑图";
    const path=label(options.path) || "全景总览", counts=countLabel(options.counts);
    font(ctx,compact?17:22,650);
    ctx.fillStyle="#f1f4fa";ctx.fillText(fitText(ctx,title,w-44),22,25);
    font(ctx,compact?10:12,450);
    ctx.fillStyle="#a9b9cf";
    let room=w-44;
    if (!compact && counts) {
      const countW=ctx.measureText(counts).width;
      if(countW < w*.45) {
        ctx.textAlign="right";ctx.fillText(counts,w-22,53);ctx.textAlign="left";room-=countW+26;
      }
    }
    ctx.fillText(fitText(ctx,path,room),22,compact?46:53);
    if (compact && counts) ctx.fillText(fitText(ctx,counts,w-44),22,63);
    ctx.fillStyle="#253449";ctx.fillRect(0,header-1,w,1);ctx.fillRect(0,header+h,w,1);
    let ly=header+h+21;
    if(detail) {
      font(ctx,12,500);ctx.fillStyle="#dce5f2";
      ctx.fillText(fitText(ctx,"当前选择  "+detail,w-44),22,ly);ly+=24;
    }
    paintLegend(ctx,w,ly);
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
