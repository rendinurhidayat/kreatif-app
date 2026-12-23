import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { escapeText, workbook, type Grid } from './xlsx';

export async function exportReport(format: 'pdf' | 'xlsx', name: string, rows: Grid) {
  if (format === 'xlsx') {
    const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const bytes = workbook(rows);
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: mimeType }));
      a.download = name + '.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      return;
    }
    const file = new File(Paths.cache, name + '.xlsx');
    file.create({ overwrite: true });
    await file.write(bytes);
    await Sharing.shareAsync(file.uri, { mimeType, UTI: 'org.openxmlformats.spreadsheetml.sheet' });
    return;
  }
  const html = `<!doctype html><html lang="id"><meta charset="utf-8"><title>${escapeText(name)}</title>
    <style>@page{margin:16mm}body{font:12px sans-serif;color:#101414}h1{border-top:6px solid #ff5e23;padding-top:16px}
    table{width:100%;border-collapse:collapse}tr{break-inside:avoid}td{padding:8px;border-bottom:1px solid #ddd;overflow-wrap:anywhere}
    tr:first-child,tr:nth-child(2),tr:nth-child(4){background:#eee;font-weight:bold}td.num{text-align:right;white-space:nowrap}</style>
    <h1>STUDIO 8 / Laporan</h1><table>${rows.map(row => '<tr>' + row.map(v => typeof v === 'number'
      ? '<td class="num">' + v.toLocaleString('id-ID') + '</td>' : '<td>' + escapeText(v) + '</td>').join('') + '</tr>').join('')}</table></html>`;
  if (Platform.OS === 'web') {
    const win = window.open('', '_blank');
    if (!win) throw new Error('Izinkan pop-up untuk mencetak PDF.');
    win.document.write(html);
    win.document.close();
    win.print();
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: name });
}
