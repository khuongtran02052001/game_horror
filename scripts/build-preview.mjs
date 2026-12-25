import {build} from 'esbuild';
import {copyFile} from 'node:fs/promises';
await build({entryPoints:['src/scare-preview.ts'],bundle:true,minify:true,format:'esm',target:'chrome130',outfile:'dist/scare-preview.js'});
for(const f of ['scare-preview.html','scare-preview.css'])await copyFile(f,'dist/'+f);
