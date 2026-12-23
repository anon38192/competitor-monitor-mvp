import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compare} from './monitor.mjs'
const load=n=>JSON.parse(readFileSync('samples/'+n+'.json'))
const a=load('yesterday'), b=load('today')
test('same variant, difference, stock and absence',()=>{
 const r=compare(a,b)
 assert.deepEqual(r.map(i=>i.state),['drop','out','missing','same'])
 assert.equal(r[0].delta,-300)
 assert.equal(r[2].after,null)
})
test('offline never means sold out',()=>assert.ok(compare(a,{...b,available:false,items:[]}).every(x=>x.state==='offline'&&x.delta===null)))
test('order and replay',()=>assert.deepEqual(compare(a,b),compare(a,{...b,items:b.items.toReversed()})))
test('invalid or unsafe snapshots',()=>{
 for(const change of [{currency:'USD'},{vendor:'Другой'},{day:a.day},{day:'2026-02-30'},{available:false},{items:[]},{items:b.items.concat(b.items[0])}])assert.throws(()=>compare(a,{...b,...change}))
 for(const bad of [{price:-3},{price:NaN},{price:'1200'},{name:'Иное'},{variant:'14 Вт'},{stock:'нет'},{sku:'=SUM()'}])assert.throws(()=>compare(a,{...b,items:[{...b.items[0],...bad}]}))
})
test('no deal on sold out item',()=>{
 const c=structuredClone(b);c.items[0].stock=false
 assert.equal(compare(a,c)[0].state,'out')
})
test('new SKU has no comparison',()=>assert.equal(compare(a,{...b,items:[{...b.items[0],sku:'XX'}]}).at(-1).state,'new'))
