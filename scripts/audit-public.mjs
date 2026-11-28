import {readFile,readdir} from 'node:fs/promises';
import {relative,join,basename,extname} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=new URL('../',import.meta.url).pathname;
const entries=await readdir(root,{recursive:true,withFileTypes:true});
const findings=[],files=[];
const patterns=[
 ['private key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
 ['provider token',/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|AIza[A-Za-z0-9_-]{30,}|(?:AKIA|ASIA)[A-Z0-9]{16}|(?:sk_live_|sk-proj-|xox[baprs]-)[A-Za-z0-9_-]{16,})\b/g],
 ['personal machine path',/(?:\/Users\/[^\s/]+|\/home\/[^\s/]+|[A-Z]:\\Users\\[^\s\\]+)/g],
 ['email address',/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi],
 ['phone-like contact',/\b(?:\+?\d{1,3}[ .-])?\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/g],
 ['IPv4 address',/\b(?:\d{1,3}\.){3}\d{1,3}\b/g]
];
for(const entry of entries){
 if(!entry.isFile())continue;
 const file=relative(root,join(entry.parentPath||entry.path,entry.name));
 if(file.split('/').some(part=>['.git','node_modules','coverage'].includes(part)))continue;
 files.push(file);
 if(/^\.env(?:\.|$)/.test(basename(file))||/\.(?:jks|pem|key|p12|keystore|mobileprovision|apk|aab|ipa|pdf|docx|zip)$/i.test(file))findings.push(file+': forbidden file type');
 const bytes=await readFile(root+file);
 if(extname(file)==='.png'){
  if(bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')findings.push(file+': invalid PNG');
  for(let offset=8;offset+12<=bytes.length;){
   const length=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8);
   if(['tEXt','iTXt','zTXt','eXIf'].includes(type))findings.push(file+': unexpected PNG metadata '+type);
   offset+=length+12;
  }
  continue;
 }
 if(bytes.includes(0)){findings.push(file+': unexpected binary file');continue;}
 const text=bytes.toString('utf8');
 for(const [kind,pattern]of patterns)for(const match of text.matchAll(pattern)){
  if(kind==='email address'&&match[0].endsWith('@users.noreply.github.com'))continue;
  if(kind==='IPv4 address'&&match[0]==='127.0.0.1')continue;
  findings.push(file+': '+kind+' at line '+(text.slice(0,match.index).split('\n').length));
 }
}
for(const name of ['coverage.mjs','ledger.mjs','upstream-gate.mjs'])if(!Buffer.from(await readFile(root+'src/'+name)).equals(await readFile(root+'docs/lib/'+name)))findings.push('Static demo module differs from selected source: '+name);
try{
 const authors=execFileSync('git',['log','--all','--format=%ae'],{cwd:root,stdio:['ignore','pipe','ignore']}).toString().trim().split('\n');
 if(authors.some(email=>email&&!email.endsWith('@users.noreply.github.com')))findings.push('Git history includes a non-noreply author email');
}catch{}
if(findings.length){console.error(findings.join('\n'));process.exitCode=1;}
else console.log('PASS: '+files.length+' public files reviewed; no scanner findings, no unexpected image metadata, demo/source parity confirmed.');
