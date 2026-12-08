import {copyFile,mkdir,readdir} from 'node:fs/promises';
// Add an independent entry. Never replace the existing Board landing or assets.
await mkdir('assets',{recursive:true});
for(const name of await readdir('dist-kyowon/assets')){
  if(!name.startsWith('kyowon-'))throw new Error('Unexpected asset outside Kyowon namespace: '+name);
  await copyFile('dist-kyowon/assets/'+name,'assets/'+name);
}
await copyFile('dist-kyowon/kyowon.html','kyowon.html');
await copyFile('app/public/kyowon/kyowon-mark.svg','kyowon-mark.svg');
await copyFile('app/public/kyowon/LICENSE-NotoSansKR.txt','LICENSE-NotoSansKR.txt');
console.log('Added kyowon.html and Kyowon assets. Existing index.html and Board data are unchanged.');
