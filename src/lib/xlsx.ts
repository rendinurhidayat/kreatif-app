export type Grid = (string | number)[][];
export const escapeText = (v: number | string) => String(v)
  .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Small ZIP store writer for a single OOXML worksheet. No external file input.
function archive(entries: Record<string, string>) {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  for (const [path, content] of Object.entries(entries)) {
    const name = enc.encode(path);
    const bytes = enc.encode(content);
    let crc = -1;
    for (const b of bytes) {
      crc ^= b;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    const local = new Uint8Array(30 + name.length);
    const header = new DataView(local.buffer);
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(12, 33, true);
    header.setUint32(14, ~crc, true);
    header.setUint32(18, bytes.length, true);
    header.setUint32(22, bytes.length, true);
    header.setUint16(26, name.length, true);
    local.set(name, 30);
    const central = new Uint8Array(46 + name.length);
    const entry = new DataView(central.buffer);
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    central.set(local.subarray(4, 30), 6);
    entry.setUint32(42, offset, true);
    central.set(name, 46);
    directory.push(central);
    parts.push(local, bytes);
    offset += local.length + bytes.length;
  }
  const end = new Uint8Array(22);
  const footer = new DataView(end.buffer);
  footer.setUint32(0, 0x06054b50, true);
  footer.setUint16(8, directory.length, true);
  footer.setUint16(10, directory.length, true);
  footer.setUint32(12, directory.reduce((n, entry) => n + entry.length, 0), true);
  footer.setUint32(16, offset, true);
  const all = [...parts, ...directory, end];
  const file = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let pos = 0;
  for (const part of all) { file.set(part, pos); pos += part.length; }
  return file;
}

export function workbook(grid: Grid) {
  const ns = 'http://schemas.openxmlformats.org/';
  const office = ns + 'officeDocument/2006/relationships';
  const rel = ns + 'package/2006/relationships';
  const sheet = ns + 'spreadsheetml/2006/main';
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const link = (target: string, kind: string) =>
    `<Relationships xmlns="${rel}"><Relationship Id="rId1" Type="${office}/${kind}" Target="${target}"/></Relationships>`;
  // Explicit strings keep client names beginning with "=" out of formulas.
  const rows = grid.map(row => '<row>' + row.map(cell => typeof cell === 'number'
    ? '<c><v>' + cell + '</v></c>'
    : '<c t="inlineStr"><is><t xml:space="preserve">' + escapeText(cell) + '</t></is></c>'
  ).join('') + '</row>').join('');
  return archive({
    '[Content_Types].xml': `<Types xmlns="${ns}package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="${type}sheet.main+xml"/>
      <Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}worksheet+xml"/></Types>`,
    '_rels/.rels': link('xl/workbook.xml', 'officeDocument'),
    'xl/workbook.xml': `<workbook xmlns="${sheet}" xmlns:r="${office}"><sheets><sheet name="STUDIO 8" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': link('worksheets/sheet1.xml', 'worksheet'),
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${sheet}"><cols><col min="1" max="5" width="26" customWidth="1"/></cols><sheetData>${rows}</sheetData></worksheet>`,
  });
}
