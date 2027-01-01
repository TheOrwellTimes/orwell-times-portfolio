import {classifyCoverage} from './lib/coverage.mjs';
import {parseMinor,summarizeLedger} from './lib/ledger.mjs';
import {createUpstreamGate} from './lib/upstream-gate.mjs';

const byId=id=>document.getElementById(id);
const money=minor=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(minor/100);
const pages=Array.from(document.querySelectorAll('[data-page]'));
const versions=Array.from(document.querySelectorAll('[data-version]'));
const descriptions={
 party:{
  original:'The voting lookup followed the Power Map in one long page.',
  redesign:byId('view-note').textContent,
 },
 newspeak:{
  original:'Reading controls, filters and the saved library shared one long feed.',
  redesign:'I separated the live feed, daily briefs, followed sources and saved stories so readers can go straight to their library.',
 },
 room101:{
  original:'The broadcast player sat below a row of navigation, help and policy links.',
  redesign:'I moved secondary links into a menu and gave the broadcast player more space below the eye masthead.',
 }
};
const labels={original:'Original (dark)',light:'Light redesign',dark:'Dark redesign'};
let page=pages.find(button=>button.getAttribute('aria-pressed')==='true');
let version='light';

function showDesign(){
 const key=page.dataset.page;
 const path='assets/redesign/'+key+'-'+version+'.png';
 const title=page.textContent+' / '+labels[version];
 for(const button of pages)button.setAttribute('aria-pressed',String(button===page));
 for(const button of versions)button.setAttribute('aria-pressed',String(button.dataset.version===version));
 byId('preview').alt=title+' screenshot';
 byId('preview').src=byId('full-size').href=path;
 byId('view-label').textContent=title+'.';
 byId('view-note').textContent=descriptions[key][version==='original'?'original':'redesign'];
}
for(const button of pages)button.addEventListener('click',()=>{
 page=button;
 showDesign();
});
for(const button of versions)button.addEventListener('click',()=>{
 version=button.dataset.version;
 showDesign();
});
for(const group of document.querySelectorAll('#redesign [role="group"]'))group.hidden=false;

byId('theme').addEventListener('click',event=>{
 const dark=document.documentElement.dataset.theme!=='dark';
 document.documentElement.dataset.theme=dark?'dark':'light';
 event.currentTarget.textContent=dark?'Light theme':'Dark theme';
 if(version!=='original'){
  version=document.documentElement.dataset.theme;
  showDesign();
 }
});

function updateCoverage(){
 const row={id:'fixture-1',recipientId:'C00000001',cycle:2026,amountMinor:1200,memo:false};
 const cases={
  'partial-empty':{rows:[],complete:false},
  'complete-empty':{rows:[],complete:true},
  positive:{rows:[row,{...row},{...row,id:'fixture-memo',amountMinor:99900,memo:true}],complete:false},
  mismatch:{rows:[{...row,recipientId:'C00000002'},{...row,id:'fixture-old',cycle:2024}],complete:true}
 };
 const selected=cases[byId('coverage-case').value];
 const input={...selected,expectedRecipient:'C00000001',cycle:2026};
 const result=classifyCoverage(input);
 byId('coverage-status').textContent=({reported:'Positive evidence observed','none-reported':'Completed query, none reported',unknown:'Unknown coverage'})[result.status];
 byId('coverage-value').textContent=result.totalMinor===null?'Not established':money(result.totalMinor);
 byId('coverage-explanation').textContent=result.status==='reported'?'One exact-match, non-memo entry is included. The duplicate and memo are excluded. This is an observed amount, not a full-cycle total.':result.status==='none-reported'?'This complete synthetic query returned no positive records. That is not a claim of no other support or funding.':'Incomplete, mismatched or wrong-period evidence does not establish absence.';
 byId('coverage-count').textContent=result.included+' verified non-memo '+(result.included===1?'entry':'entries');
 byId('coverage-input').textContent=JSON.stringify(input,null,2);
}
byId('coverage-case').addEventListener('change',updateCoverage);updateCoverage();

let clock=0,sourceCalls=0;
let gate=createUpstreamGate({now:()=>clock,cooldownMs:1000});
function showSource(title,message,cooldown=false){
 byId('source-status').textContent=title;
 byId('source-message').textContent=message;
 byId('source-count').textContent=sourceCalls+' simulated source '+(sourceCalls===1?'call':'calls')+' / no network requests';
 byId('retry').disabled=byId('advance').disabled=!cooldown;
}
byId('healthy').addEventListener('click',async()=>{
 clock=0;sourceCalls=0;gate=createUpstreamGate({now:()=>clock,cooldownMs:1000});
 await gate.run(()=>{sourceCalls++;return new Response('{}');});
 showSource('Ready','The synthetic response succeeded. Try a quota-exhausted response.');
});
byId('limited').addEventListener('click',async()=>{
 clock=0;sourceCalls=0;gate=createUpstreamGate({now:()=>clock,cooldownMs:1000});
 try{await gate.run(()=>{sourceCalls++;return new Response(null,{status:429,headers:{'Retry-After':'60'}});});}
 catch{showSource('Shared cooldown','The source requested 60 seconds. The example summary stays visible; absence is not inferred.',true);}
});
byId('retry').addEventListener('click',async()=>{
 try{await gate.run(()=>{sourceCalls++;return new Response('{}');});}
 catch{showSource('Retry blocked locally','The gate blocked the request before the source callback ran. The source-call count did not increase.',true);}
});
byId('advance').addEventListener('click',async()=>{
 clock+=60000;
 await gate.run(()=>{sourceCalls++;return new Response('{}');});
 showSource('Recovered','The synthetic clock advanced past the cooldown. The next request was allowed.');
});

function updateLedger(){
 try{
  const monthlyMinor=parseMinor(byId('monthly').value),months=Number(byId('months').value);
  if(monthlyMinor===0||monthlyMinor>100000000)throw Error('Use a positive synthetic amount up to 1,000,000.00.');
  const reports=Array.from({length:months},(_,index)=>({id:'period-'+index,minor:monthlyMinor,currency:'USD',reversed:byId('reverse').checked&&index===months-1}));
  const result=summarizeLedger({monthlyMinor,reports});
  byId('completed').textContent=money(result.completedMinor);byId('annualized').textContent=money(result.annualizedMinor);
  byId('month-count').textContent=String(months);byId('ledger-error').textContent='';
 }catch{byId('completed').textContent=byId('annualized').textContent='Not calculated';byId('ledger-error').textContent='Enter a positive synthetic USD amount with at most two decimal places (maximum 1,000,000.00).';}
}
for(const id of ['monthly','months','reverse'])byId(id).addEventListener('input',updateLedger);
updateLedger();
