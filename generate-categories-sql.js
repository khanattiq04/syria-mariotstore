// Reads MCP tool-result JSON and outputs INSERT SQL for Hostinger import.
const fs = require('fs');

const inputPath = process.argv[2];
const outputPath = process.argv[3] || 'D:\\MARIOT\\categories-import.sql';

const raw = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const rows = JSON.parse(raw[0].text);

function esc(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return v.toString();
  const s = String(v)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `'${s}'`;
}

const cols = ['id','name','slug','image_url','banner_url','description','description_ar','is_active','parent_id','type','brand_names','name_ar','level','order_index'];

const out = [];
out.push('-- Categories import for live Hostinger DB');
out.push(`-- Generated from local mariot_b2b - ${rows.length} rows`);
out.push('');
out.push('SET FOREIGN_KEY_CHECKS=0;');
out.push('TRUNCATE TABLE `categories`;');
out.push('');

for (const r of rows) {
  const vals = cols.map(c => esc(r[c])).join(', ');
  out.push(`INSERT INTO \`categories\` (${cols.map(c=>'`'+c+'`').join(', ')}) VALUES (${vals});`);
}

out.push('');
out.push('SET FOREIGN_KEY_CHECKS=1;');

const counts = rows.reduce((a,r)=>{a[r.type]=(a[r.type]||0)+1;return a;},{});
out.push('');
out.push(`-- main_category: ${counts.main_category||0}`);
out.push(`-- sub_category: ${counts.sub_category||0}`);
out.push(`-- sub_sub_category: ${counts.sub_sub_category||0}`);

fs.writeFileSync(outputPath, out.join('\n'), 'utf8');
console.log(`Wrote ${rows.length} INSERTs to ${outputPath}`);
console.log(`Size: ${(fs.statSync(outputPath).size/1024).toFixed(1)} KB`);
