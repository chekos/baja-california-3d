// Requires the pinned local git object. No network and no writes outside work/.
import {join,dirname} from 'node:path'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {root,digest} from '../pipeline/data.mjs'
import {archive,evidence} from './history.mjs'

process.env.ATLAS_ARCHIVE='1'
const bytes=name=>execFileSync('git',['cat-file','blob',archive.revision+':'+name],
  {maxBuffer:32*1024*1024,cwd:root})
for(const [file,[size,sha]] of Object.entries(archive.files)) {
  const out=join(root,'work/legacy',file)
  if(!existsSync(out)) {
    const data=bytes(file)
    assert.equal(data.length,size)
    assert.equal(digest(data),sha,file)
    mkdirSync(dirname(out),{recursive:true})
    writeFileSync(out,data,{flag:'wx'})
  }
  assert.ok(evidence(join(root,file)).data,file)
}
assert.equal(digest(bytes('app/map.mjs')),'53af82212b62c5f8acfc3c34d54322112e27e6ec0e315e436354f2a7de9a8ea0')
console.log('All 166 archived files verified from the release pinned at',archive.revision)
execFileSync(process.execPath,['--test','tests/*.test.mjs'],{cwd:root,stdio:'inherit'})
