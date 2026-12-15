/* Generate an editable Word document in the browser, including in the offline bundle. */
(() => {
  'use strict';

  const encoder = new TextEncoder();
  const namespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const relNamespace = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  function escapeText(value) {
    return String(value ?? '')
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/gu, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function paragraph(value, style = 'Normal', align = 'left') {
    const text = escapeText(value).replace(/\r\n?|\n/g, '</w:t><w:br/><w:t xml:space="preserve">');
    return '<w:p><w:pPr><w:pStyle w:val="' + style + '"/><w:jc w:val="' + align + '"/></w:pPr>' +
      '<w:r><w:t xml:space="preserve">' + text + '</w:t></w:r></w:p>';
  }

  function styles() {
    const base = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="微软雅黑" w:cs="Arial"/>';
    const specs = [
      ['Normal', 'Normal', 21, '23344C', false, '<w:wordWrap w:val="0"/><w:spacing w:after="100" w:line="310" w:lineRule="auto"/>'],
      ['Scope', 'Document scope', 18, '506889', true, '<w:keepNext/><w:spacing w:after="80"/>'],
      ['Title', 'Title', 36, '132C51', true, '<w:keepNext/><w:spacing w:after="180"/>'],
      ['Heading1', 'heading 1', 26, '154F96', true,
        '<w:keepNext/><w:spacing w:before="240" w:after="110"/><w:outlineLvl w:val="0"/>'],
      ['HeaderCell', 'Column heading', 18, 'FFFFFF', true, ''],
      ['Field', 'Field label', 20, '204A7D', true, ''],
      ['Value', 'Field value', 20, '23344C', false, ''],
      ['Score', 'Score detail', 18, '23344C', false, '']
    ];
    const definitions = specs.map(([id, name, size, color, bold, spacing]) => {
      const normal = id === 'Normal';
      return '<w:style w:type="paragraph" w:styleId="' + id + '"' + (normal ? ' w:default="1"' : '') + '>' +
        '<w:name w:val="' + name + '"/>' + (normal ? '' : '<w:basedOn w:val="Normal"/>') +
        '<w:pPr>' + (spacing || '<w:spacing w:after="0" w:line="280" w:lineRule="auto"/>') +
        '</w:pPr><w:rPr>' + base + (bold ? '<w:b/>' : '') + '<w:color w:val="' + color + '"/>' +
        '<w:sz w:val="' + size + '"/><w:lang w:val="en-US" w:eastAsia="zh-CN"/></w:rPr></w:style>';
    });
    return declaration + '<w:styles xmlns:w="' + namespace + '">' + definitions.join('') + '</w:styles>';
  }

  function table(rows, columns) {
    // The grid fills the 10,000 twips between the page margins.
    const scoring = columns?.length === 7;
    const widths = scoring ? [1040, 1500, 690, 2560, 650, 940, 2620] : [2100, 7900];
    const grid = widths.map(width => '<w:gridCol w:w="' + width + '"/>').join('');
    const borders = ['top','left','bottom','right','insideH','insideV'].map(side =>
      '<w:' + side + ' w:val="single" w:sz="4" w:color="D7E1EF"/>').join('');
    const margins = ['top','left','bottom','right'].map(side =>
      '<w:' + side + ' w:w="' + (scoring ? 80 : 115) + '" w:type="dxa"/>').join('');
    const content = columns?.length ? [columns, ...rows] : rows;
    const body = content.map((row, index) => {
      const header = columns?.length && index === 0;
      const cells = widths.map((width, i) => {
        const label = !scoring && i === 0;
        const style = header ? 'HeaderCell' : label ? 'Field' : scoring ? 'Score' : 'Value';
        const fill = header ? '234672' : label ? 'EDF4FC' : index % 2 ? 'FFFFFF' : 'F7F9FC';
        const align = scoring && [2, 4, 5].includes(i) ? 'right' : 'left';
        return '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' +
          '<w:shd w:val="clear" w:fill="' + fill + '"/><w:vAlign w:val="center"/></w:tcPr>' +
          paragraph(row[i], style, align) + '</w:tc>';
      });
      const keep = row.every(value => String(value ?? '').length < (scoring ? 240 : 700));
      return '<w:tr><w:trPr>' + (keep ? '<w:cantSplit/>' : '') + (header ? '<w:tblHeader/>' : '') +
        '</w:trPr>' + cells.join('') + '</w:tr>';
    });
    return '<w:tbl><w:tblPr><w:tblW w:w="10000" w:type="dxa"/><w:tblBorders>' + borders +
      '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar>' + margins + '</w:tblCellMar>' +
      '</w:tblPr><w:tblGrid>' + grid + '</w:tblGrid>' + body.join('') + '</w:tbl>';
  }

  function documentXml(title, blocks) {
    const body = [paragraph('HKUST CSE　/　内部投研资料', 'Scope'), paragraph(title + '　项目调研表', 'Title')];
    for (const {heading, paragraph: text, rows, columns} of blocks) {
      if (heading) body.push(paragraph(heading, 'Heading1'));
      if (text) body.push(paragraph(text));
      if (rows?.length) body.push(table(rows, columns));
    }
    body.push('<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>' +
      '<w:pgMar w:top="1040" w:right="953" w:bottom="1040" w:left="953" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr>');
    return declaration + '<w:document xmlns:w="' + namespace + '"><w:body>' + body.join('') + '</w:body></w:document>';
  }

  function relationship(kind, target) {
    return declaration + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="' + relNamespace + '/' + kind + '" Target="' + target + '"/></Relationships>';
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  // A DOCX is a ZIP archive. STORE uses identical compressed and uncompressed sizes.
  function archive(files) {
    const entries = [], directory = [];
    let offset = 0, directorySize = 0;
    for (const [path, xml] of Object.entries(files)) {
      const name = encoder.encode(path);
      const bytes = encoder.encode(xml);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(12, 33, true); // DOS date, 1980-01-01
      local.setUint32(14, crc32(bytes), true);
      local.setUint32(18, bytes.length, true);
      local.setUint32(22, bytes.length, true);
      local.setUint16(26, name.length, true);
      entries.push(local, name, bytes);

      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(4, 20, true);
      new Uint8Array(entry.buffer, 6, 26).set(new Uint8Array(local.buffer, 4));
      entry.setUint32(42, offset, true);
      directory.push(entry, name);
      offset += local.byteLength + name.length + bytes.length;
      directorySize += entry.byteLength + name.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    const count = Object.keys(files).length;
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, count, true);
    end.setUint16(10, count, true);
    end.setUint32(12, directorySize, true);
    end.setUint32(16, offset, true);
    return new Blob([...entries, ...directory, end], {type:mime});
  }

  function download(title, blocks) {
    const name = String(title || '项目').trim();
    const file = archive({
      '[Content_Types].xml': declaration + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/word/document.xml" ContentType="' + mime + '.main+xml"/>' +
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
      '_rels/.rels': relationship('officeDocument', 'word/document.xml'),
      'word/document.xml': documentXml(name, blocks),
      'word/_rels/document.xml.rels': relationship('styles', 'styles.xml'),
      'word/styles.xml': styles()
    });
    const a = document.createElement('a');
    a.download = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 64) + '_项目调研表.docx';
    a.href = URL.createObjectURL(file);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  window.MemoDocx = {download};
})();
