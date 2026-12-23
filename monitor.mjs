import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {render} from './render.mjs'

function requireValid(ok){
 if(!ok)throw Error('Проверьте источник, дату, валюту, артикул и вариант. Сравнение остановлено.')
}
const field=s=>typeof s==='string'&&/^[A-Za-zА-Яа-яЁё0-9][A-Za-zА-Яа-яЁё0-9 .-]{0,39}$/u.test(s)&&s.trim()===s
function index(s){
 requireValid(field(s.vendor)&&s.currency==='RUB'&&typeof s.available==='boolean')
 requireValid(typeof s.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(s.day)&&new Date(s.day).toISOString().startsWith(s.day))
 requireValid(typeof s.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d\+03:00$/.test(s.time))
 requireValid(Array.isArray(s.items)&&s.items.length<=100&&s.available===(s.items.length>0))
 const map=new Map()
 for(const item of s.items){
  const {sku,name,variant,price,stock}=item
  requireValid(typeof sku==='string'&&/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(sku)&&!map.has(sku))
  requireValid(field(name)&&field(variant)&&Number.isSafeInteger(price)&&price>0&&price<=1e9&&typeof stock==='boolean')
  map.set(sku,{sku,name,variant,price,stock})
 }
 return map
}
export function compare(a,b){
 const old=index(a), now=index(b)
 requireValid(a.vendor===b.vendor&&a.available&&Date.parse(b.day)-Date.parse(a.day)===86400000)
 const keys=[...old.keys(),...[...now.keys()].filter(k=>!old.has(k)).sort()]
 return keys.map(sku=>{
  const before=old.get(sku)||null, after=now.get(sku)||null
  if(before&&after)requireValid(before.name===after.name&&before.variant===after.variant)
  const delta=before&&after?after.price-before.price:null
  const state=!b.available?'offline':!after?'missing':!before?'new':!after.stock?'out':
   !before.stock?'back':delta<0?'drop':delta>0?'rise':'same'
  return {sku,before,after,delta,state}
 })
}
const hash=buf=>createHash('sha256').update(buf).digest('hex')
if(import.meta.main){
 try{
  const args=process.argv.slice(2)
  requireValid(args.length===0||args.length===2)
  const inputs=(args.length?args:['samples/yesterday.json','samples/today.json']).map(p=>readFileSync(p))
  const [a,b]=inputs.map(buf=>JSON.parse(buf.toString('utf8').replace(/^\uFEFF/,'')))
  const rows=compare(a,b)
  const sources=[a,b].map(({vendor,currency,day,time,available},i)=>({vendor,currency,day,time,available,sha256:hash(inputs[i])}))
  const audit={synthetic:true,sources,rows}
  const {html,csv}=render(audit)
  mkdirSync('report',{recursive:true})
  for(const [name,data] of Object.entries({'changes.csv':csv,'audit.json':JSON.stringify(audit,null,2)+'\n','index.html':html})){
   writeFileSync('report/'+name,data)
  }
  console.log('report/index.html · '+rows.length+' SKU · '+rows.filter(x=>x.state==='drop').length+' снижений')
 }catch{
  console.error('Проверка не пройдена. Проверьте файлы, даты, валюту и варианты. Не используйте старый отчёт.')
  process.exitCode=1
 }
}
