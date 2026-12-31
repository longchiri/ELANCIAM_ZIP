/* ELANCIA_M el-v14 — 수집 체크리스트 엑셀(.xlsx) 읽기·쓰기 + CSV/TSV 읽기 (브라우저 안에서만 동작 · 서버 전송 0 · 외부 라이브러리 0)
 * 읽기: ZIP 중앙 디렉터리(저장 0 · deflate 8) → DecompressionStream('deflate-raw') → DOMParser로 workbook·sharedStrings·시트 XML 파싱
 * 쓰기: 시트(요약 · 완료 체크리스트)를 담은 .xlsx(ZIP 저장 방식)를 직접 만들어 다운로드용 Blob으로 돌려준다 */
(function () {
  'use strict';
  const enc = new TextEncoder(); const dec = new TextDecoder('utf-8');
  const u16 = (b, o) => b[o] | (b[o + 1] << 8);
  const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

  // ════════════════════ ZIP 읽기 ════════════════════
  function inflateRaw(u8) {
    if (typeof DecompressionStream !== 'function') return Promise.reject(new Error('이 브라우저는 압축 해제를 지원하지 않아요'));
    const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Response(stream).arrayBuffer().then((b) => new Uint8Array(b));
  }
  function unzip(ab) {
    const b = new Uint8Array(ab); let eocd = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 65558); i--) if (u32(b, i) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error('xlsx(ZIP) 파일 형식이 아니에요'));
    const total = u16(b, eocd + 10); let p = u32(b, eocd + 16); const ent = {};
    for (let n = 0; n < total; n++) {
      if (u32(b, p) !== 0x02014b50) break;
      const method = u16(b, p + 10), csize = u32(b, p + 20), nlen = u16(b, p + 28), elen = u16(b, p + 30), clen = u16(b, p + 32), lho = u32(b, p + 42);
      const name = dec.decode(b.subarray(p + 46, p + 46 + nlen)); p += 46 + nlen + elen + clen;
      const ds = lho + 30 + u16(b, lho + 26) + u16(b, lho + 28);
      ent[name] = { method, raw: b.subarray(ds, ds + csize) };
    }
    return {
      async text(name) {
        const f = ent[name]; if (!f) return null;
        const data = f.method === 0 ? f.raw : f.method === 8 ? await inflateRaw(f.raw) : null;
        if (!data) throw new Error('지원하지 않는 압축 방식이에요');
        return dec.decode(data);
      }
    };
  }

  // ════════════════════ 시트 XML → 행 배열 ════════════════════
  const parseXml = (s) => new DOMParser().parseFromString(s, 'application/xml');
  function colIdx(ref) { let n = 0; for (let i = 0; i < ref.length; i++) { const c = ref.charCodeAt(i); if (c < 65 || c > 90) break; n = n * 26 + (c - 64); } return n - 1; }
  function cellText(c, shared) {
    const t = c.getAttribute('t');
    if (t === 'inlineStr') { const is = c.getElementsByTagName('is')[0]; return is ? is.textContent : ''; }
    const v = c.getElementsByTagName('v')[0]; const raw = v ? v.textContent : '';
    if (t === 's') return shared[+raw] != null ? shared[+raw] : '';
    return raw;
  }
  function rowsFromSheet(xml, shared) {
    const doc = parseXml(xml); const out = [];
    const rs = doc.getElementsByTagName('row');
    for (let i = 0; i < rs.length; i++) {
      const row = []; const cs = rs[i].getElementsByTagName('c');
      for (let j = 0; j < cs.length; j++) {
        const c = cs[j]; const ref = c.getAttribute('r') || ''; const ci = ref ? colIdx(ref) : j;
        row[ci] = cellText(c, shared).trim();
      }
      out.push(row);
    }
    return out;
  }
  async function parseXlsx(ab) {
    const z = await unzip(ab);
    const wb = parseXml(await z.text('xl/workbook.xml'));
    const relDoc = parseXml(await z.text('xl/_rels/workbook.xml.rels'));
    const rels = {};
    [...relDoc.getElementsByTagName('Relationship')].forEach((r) => { rels[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const sheets = [...wb.getElementsByTagName('sheet')].map((s) => ({ name: s.getAttribute('name'), target: rels[s.getAttribute('r:id')] }));
    const ssXml = await z.text('xl/sharedStrings.xml'); const shared = [];
    if (ssXml) [...parseXml(ssXml).getElementsByTagName('si')].forEach((si) => shared.push(si.textContent));
    const out = [];
    for (const s of sheets) {
      const t = String(s.target || '').replace(/^\//, ''); const path = t.indexOf('xl/') === 0 ? t : 'xl/' + t;
      const xml = await z.text(path); if (!xml) continue;
      out.push({ name: s.name, rows: rowsFromSheet(xml, shared) });
    }
    return out;
  }

  // ════════════════════ CSV · TSV ════════════════════
  function parseDelimited(text, delim) {
    const rows = []; let row = []; let cur = ''; let q = false;
    const s = String(text).replace(/^\uFEFF/, '');
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (q) { if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cur.trim()); cur = ''; }
      else if (ch === '\n') { row.push(cur.trim()); rows.push(row); row = []; cur = ''; }
      else if (ch !== '\r') cur += ch;
    }
    if (cur.length || row.length) { row.push(cur.trim()); rows.push(row); }
    return rows;
  }
  async function parseFile(file) {
    const name = String(file.name || '').toLowerCase();
    if (name.endsWith('.csv') || name.endsWith('.tsv')) {
      const text = await file.text(); const head = text.split('\n')[0] || '';
      const delim = name.endsWith('.tsv') ? '\t' : ((head.split('\t').length > head.split(',').length) ? '\t' : ',');
      return [{ name: file.name, rows: parseDelimited(text, delim) }];
    }
    return parseXlsx(await file.arrayBuffer());
  }

  // ════════════════════ ZIP 쓰기 (저장 방식 0) + .xlsx 생성 ════════════════════
  const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function zipStore(files) {
    const chunks = []; const central = []; let off = 0;
    const w16 = (a, v) => a.push(v & 255, (v >>> 8) & 255);
    const w32 = (a, v) => a.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255);
    files.forEach((f) => {
      const name = enc.encode(f.name); const crc = crc32(f.data); const size = f.data.length;
      const lh = []; w32(lh, 0x04034b50); w16(lh, 20); w16(lh, 0x0800); w16(lh, 0); w16(lh, 0); w16(lh, 0x0021); w32(lh, crc); w32(lh, size); w32(lh, size); w16(lh, name.length); w16(lh, 0);
      const lhb = new Uint8Array(lh); chunks.push(lhb, name, f.data);
      const cd = []; w32(cd, 0x02014b50); w16(cd, 20); w16(cd, 20); w16(cd, 0x0800); w16(cd, 0); w16(cd, 0); w16(cd, 0x0021); w32(cd, crc); w32(cd, size); w32(cd, size); w16(cd, name.length); w16(cd, 0); w16(cd, 0); w16(cd, 0); w16(cd, 0); w32(cd, 0); w32(cd, off);
      central.push(new Uint8Array(cd), name);
      off += lhb.length + name.length + size;
    });
    let cdSize = 0; central.forEach((c) => { cdSize += c.length; });
    const eo = []; w32(eo, 0x06054b50); w16(eo, 0); w16(eo, 0); w16(eo, files.length); w16(eo, files.length); w32(eo, cdSize); w32(eo, off); w16(eo, 0);
    const parts = chunks.concat(central, [new Uint8Array(eo)]);
    return new Blob(parts, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const xmlEsc = (s) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const colRef = (i) => { let s = ''; let n = i + 1; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
  function sheetXml(rows) {
    const body = rows.map((r, ri) => `<row r="${ri + 1}">` + (r || []).map((v, ci) => {
      const ref = colRef(ci) + (ri + 1);
      if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
      if (v == null || v === '') return '';
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
    }).join('') + '</row>').join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
  }
  function buildXlsx(sheets) {
    const files = [];
    const add = (name, text) => files.push({ name, data: enc.encode(text) });
    const overrides = sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('');
    add('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${overrides}</Types>`);
    add('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    add('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
    add('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
    add('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs></styleSheet>`);
    sheets.forEach((s, i) => add(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s.rows || [])));
    return zipStore(files);
  }

  window.EL_COLLXLSX = { parseFile, parseXlsx, parseDelimited, buildXlsx };
})();
