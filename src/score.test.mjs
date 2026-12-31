import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildScore,formatClock,getMidnight} from './score.js'
test('Beijing midnight is UTC 16:00 on New Year’s Eve',()=>{
 assert.equal(getMidnight(),Date.UTC(2026,11,31,16))
 assert.equal(formatClock(3607),'01 : 00 : 07')
 assert.equal(formatClock(10),'00 : 00 : 10')
})
test('firework cues stay inside the bay and precede the letter',()=>{
 const score=buildScore()
 assert.ok(score.length>=50)
 let prev=0
 for (const [at,x,y,kind] of score){
  assert.ok(at>=prev&&at<55)
  assert.ok(x>=0&&x<=1&&y>0&&y<=.765)
  assert.equal(typeof kind,'string')
  prev=at
 }
 assert.equal(score.filter(([at])=>at>=42.29&&at<42.56).length,5)
})
