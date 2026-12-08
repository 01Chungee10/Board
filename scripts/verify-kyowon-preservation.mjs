import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const manifest=JSON.parse(await readFile('docs/kyowon/legacy-source-manifest.json','utf8'));
for(const [path,expected] of Object.entries(manifest.files)){
  const current=createHash('sha256').update(await readFile(path)).digest('hex');
  assert.equal(current,expected,'Original Board file changed: '+path);
}
const migration=await readFile('supabase/migrations/20261209010000_kyowon_hrd_board.sql','utf8');
const sql=migration.replace(/--.*$/gm,'');
assert(!/\b(?:public|private)\.meeting_/i.test(sql),'Migration must not address the existing Board tables.');
assert(!/\b(?:drop|truncate)\b/i.test(sql),'Migration must be additive.');
for(const table of ['rooms','questions','replies','reactions']){
  assert(sql.includes('alter table public.kyowon_hrd_'+table+' enable row level security;'));
}
assert(!/grant[^;]*(?:update|delete)[^;]*on public\.kyowon_hrd_(?:questions|replies)/i.test(sql));
const api=await readFile('app/src/kyowon/api.js','utf8');
assert(!api.includes(".from('meeting_"),'New client must not use old Board tables.');
console.log(JSON.stringify({result:'PASS',original_files_preserved:Object.keys(manifest.files).length,baseline_commit:manifest.baseline_commit,additive_schema:'kyowon_hrd_* and kyowon_private',database_execution:'not performed by this check'}));
