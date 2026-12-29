import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'

export function sourceId() {
  const hash=createHash('sha256')
  const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{encoding:'utf8'}).split('\0')
  for(const file of files.sort()) {
    if(!file||file.endsWith('.md')||!existsSync(file)) continue
    const data=readFileSync(file)
    hash.update(file+'\0'+data.length+'\0')
    hash.update(data)
  }
  return hash.digest('hex')
}
