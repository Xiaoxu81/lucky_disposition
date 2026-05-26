import PSD from 'psd';
import fs from 'fs';

const psd = PSD.fromFile('design/流程页面.psd');
psd.parse();

const tree = psd.tree();
const descendants = tree.descendants();

// Find test page related layers
console.log('=== All layer names containing "测" or "4" or "题" ===');
for (const d of descendants) {
  const name = d.name || '';
  if (name.includes('测') || name.includes('试') || name.includes('题') || 
      name.includes('4') || name.includes('选项') || name.includes('A') || 
      name.includes('B') || name.includes('C') || name.includes('D') ||
      name.includes('option') || name.includes('Option') || name.includes('OPTION')) {
    console.log(`- "${name}" (type=${d.type}, visible=${d.layer?.visible}, parent=${d.parent?.name})`);
  }
}

// Find by parent group names
console.log('\n=== Looking for test page group ===');
for (const d of descendants) {
  if (d.type === 'group') {
    const name = d.name || '';
    if (name.includes('测') || name.includes('试') || name.includes('题') || name.includes('4')) {
      console.log(`\nGroup: "${name}"`);
      const children = d.descendants ? d.descendants() : [];
      for (const c of children) {
        console.log(`  - "${c.name}" (type=${c.type}, visible=${c.layer?.visible})`);
      }
    }
  }
}

// Let's just print all group names
console.log('\n=== All groups ===');
for (const d of descendants) {
  if (d.type === 'group') {
    console.log(`- "${d.name}"`);
  }
}
