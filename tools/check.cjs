const {chromium}=require('playwright')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {execFileSync,spawnSync}=require('node:child_process')
const read=p=>fs.readFileSync(p,'utf8')
const capture=process.argv.includes('--capture')
async function main(){
 const run=()=>execFileSync(process.execPath,['monitor.mjs','samples/yesterday.json','samples/today.json'])
 run()
 const audit=read('report/audit.json')
 assert.equal(JSON.parse(audit).rows.filter(x=>x.state==='drop').length,1)
 run()
 assert.equal(read('report/audit.json'),audit)
 assert.equal(spawnSync(process.execPath,['monitor.mjs','samples/today.json','samples/yesterday.json']).status,1)
 assert.equal(read('report/audit.json'),audit)
 fs.mkdirSync('work',{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:390,height:710}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL('report/index.html').href)
  assert.match(await page.innerText('h1'),/300 ₽/)
  const frames=[]
  const shot=async n=>{
   if(capture)frames.push(await page.screenshot({path:'proof/'+n+'.png'}))
  }
  await shot('price')
  await page.press('#why summary','Enter')
  assert.match(await page.innerText('#why'),/1 500 ₽ − 1 200 ₽ = 300 ₽/)
  await shot('trace')
  await page.press('#why summary','Enter')
  await page.click('#list summary')
  for(const width of [360,390,1280]){
   await page.setViewportSize({width,height:740})
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   assert.match(await page.innerText('#list'),/Нет в выгрузке · наличие неизвестно/)
   assert.match(await page.innerText('#list'),/Нет в наличии/)
  }
  for(const name of ['changes.csv','audit.json']){
   const [file]=await Promise.all([page.waitForEvent('download'),page.click('a[download="'+name+'"]')])
   await file.saveAs('work/'+name)
   assert.equal(read('work/'+name),read('report/'+name))
   if(capture)fs.copyFileSync('work/'+name,'proof/'+name)
  }
  assert.deepEqual(errors,[])
  if(capture){
   const sharp=require('sharp')
   await sharp(frames,{join:{animated:true}}).gif({delay:[5000,6000],loop:0}).toFile('proof/price.gif')
   const m=await sharp('proof/price.gif',{animated:true}).metadata()
   assert.deepEqual(m.delay,[5000,6000])
   const decoded=await Promise.all([0,1].map(page=>sharp('proof/price.gif',{page}).png().toBuffer()))
   await sharp(decoded,{join:{across:2,shim:5}}).png().toFile('work/frames.png')
  }
  console.log('PASS: CLI replay, invalid dates, Chrome report, keyboard trace, 360/390/1280, CSV and JSON downloads')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
