import {createRequire} from 'node:module';import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const require=createRequire('/home/claude/mm-smart-erp/package.json');const {build}=require('esbuild');
const common={bundle:true,minify:true,format:'iife',platform:'browser',target:'es2020',jsx:'automatic',nodePaths:['/home/claude/mm-smart-erp/node_modules'],define:{'process.env.NODE_ENV':'"production"'},loader:{'.mjs':'js'},logLevel:'warning',outdir:'/tmp/smv/build',absWorkingDir:'<ERP-Checkout mit beiden Einstiegsdateien in app/>'};
await build({...common,entryPoints:{einstellungen:'app/belege-einstellungen-entry.tsx',briefpapier:'app/belege-briefpapier-entry.tsx'}});
writeFileSync('out/belege/einstellungen.js',readFileSync('build/einstellungen.js'));
writeFileSync('out/belege/briefpapier.js',readFileSync('tree/app/vorlagen-data.js','utf8')+'\n'+readFileSync('build/briefpapier.js','utf8'));
console.log('css:',existsSync('build/einstellungen.css'));
