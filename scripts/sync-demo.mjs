import {copyFile,mkdir} from 'node:fs/promises';
await mkdir(new URL('../docs/lib/',import.meta.url),{recursive:true});
for(const name of ['coverage.mjs','ledger.mjs','upstream-gate.mjs'])await copyFile(new URL('../src/'+name,import.meta.url),new URL('../docs/lib/'+name,import.meta.url));
console.log('Copied selected samples into the static demo. Run the public audit to check parity.');
