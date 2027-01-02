import test from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'

// Only the browser history matters here. Moving through it takes a moment, then popstate fires.
const page=new EventTarget()
let step=0
const go=by=>setTimeout(()=>{step+=by;page.dispatchEvent(new Event('popstate'))})
globalThis.addEventListener=page.addEventListener.bind(page)
globalThis.history={pushState(){step++},go}
const {closeWithBack,leave}=await import('../app/visit.mjs')

function card() {
  const c={open:false,set(open){c.open=open;back(open)}}
  const back=closeWithBack(()=>c.set(false))
  return c
}

test('Back closes one open thing at a time, and new contents add no step',async()=>{
  const info=card(),dialog=card()
  info.set(true);info.set(true);dialog.set(true)
  assert.equal(step,2)
  go(-1);await sleep(9)
  assert.deepEqual([info.open,dialog.open,step],[true,false,1])
  go(-1);await sleep(9)
  assert.deepEqual([info.open,step],[false,0])
})

test('Closing with a button leaves no step behind, also when a dialog reports it later',async()=>{
  const info=card(),dialog=card()
  info.set(true);dialog.set(true)
  info.set(false)
  await Promise.resolve()
  dialog.set(false)
  await sleep(9)
  assert.equal(step,0)
  // From the help dialog to the regional map.
  info.set(true);info.set(false);dialog.set(true)
  await sleep(9)
  assert.deepEqual([dialog.open,step],[true,1])
  go(-1);await sleep(9)
  assert.deepEqual([dialog.open,step],[false,0])
})

test('Another page opens after every step has been given back',async()=>{
  const info=card(),dialog=card()
  let from=null
  info.set(true);dialog.set(true)
  leave(()=>{from=step})
  assert.deepEqual([info.open,dialog.open,from],[false,false,null])
  await sleep(9)
  assert.equal(from,0)
  leave(()=>{from='nothing open'})
  await sleep(9)
  assert.equal(from,'nothing open')
})
