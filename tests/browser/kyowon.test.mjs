import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import os from 'node:os';
const root=fileURLToPath(new URL('../../',import.meta.url));
const owner=process.env.AGENT_BROWSER_OWNER;
if(!owner)throw new Error('Set AGENT_BROWSER_OWNER to the responsible agent identity.');
const evidence=path.join(root,'docs/qa/kyowon-20261209');
const dev=spawn(process.execPath,[path.join(root,'node_modules/vite/bin/vite.js'),'--config','tests/mock-kyowon-vite.config.mjs','--port','5192','--strictPort'],{cwd:root,stdio:['ignore','pipe','pipe']});
let output='';for(const stream of [dev.stdout,dev.stderr])stream.on('data',part=>{output=(output+part).slice(-4000);});
async function ready(){
  for(let i=0;i<60;i++){
    if(dev.exitCode!==null)throw new Error('Owned test server exited: '+output);
    try{if((await fetch('http://127.0.0.1:5192/Board/kyowon.html')).ok)return;}catch{}
    await new Promise(resolve=>setTimeout(resolve,200));
  }
  throw new Error('Test server did not become ready');
}
try{
  await ready();await mkdir(evidence,{recursive:true});
  const guard=spawn('/usr/bin/python3',['-B','tests/browser/run_guarded_check.py','--harness',path.join(os.homedir(),'AI-Interop/runtime/browser-session-guard/browser_guard.py'),'--owner',owner,'--code-file','tests/browser/kyowon.guard.js'],{cwd:root,stdio:['ignore','pipe','pipe']});
  let stdout='',stderr='';
  guard.stdout.on('data',part=>{stdout+=part;process.stdout.write(part);});
  guard.stderr.on('data',part=>{stderr+=part;process.stderr.write(part);});
  const exit=await new Promise((resolve,reject)=>{guard.once('error',reject);guard.once('exit',resolve);});
  if(exit!==0||!stdout.includes('KYOWON_UI_QA_PASSED')||/^### Error/m.test(stdout))throw new Error('Kyowon browser check failed');
  const receipt=stderr.match(/Browser cleanup verified: ([^\r\n]+)/)?.[1];
  if(!receipt)throw new Error('Missing browser cleanup receipt');
  const state=JSON.parse(await readFile(receipt,'utf8'));
  if(state.state!=='clean'||state.remaining_pids.length!==0)throw new Error('Owned browser cleanup not verified');
  await writeFile(path.join(evidence,'qa-result.json'),JSON.stringify({status:'passed',data:'synthetic test-only records; no production DB writes',checked_at:new Date().toISOString(),widths:[320,390,768,1440],checks:['responsive','search','topic','sort','full-question','reply','reaction','focus-return','QR','draft-restore','failed-submit','new-question','offline-recovery','RTL','640-CSS-pixel zoom equivalent'],browser_cleanup:{state:state.state,remaining_pids:state.remaining_pids}},null,2)+'\n');
  console.log('PASS Kyowon UI checks; owned browser cleanup verified.');
}finally{
  if(dev.exitCode===null){dev.kill('SIGTERM');await Promise.race([new Promise(resolve=>dev.once('exit',resolve)),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Owned Vite process did not stop')),5000).unref())]);}
}
