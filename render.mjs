const labels={drop:'Цена снизилась',rise:'Цена выросла',out:'Нет в наличии',missing:'Нет в выгрузке',offline:'Источник недоступен',same:'Без изменений',new:'Новый товар',back:'Снова в наличии'}
const stock=i=>!i?'Наличие неизвестно':i.stock?'В наличии':'Нет в наличии'
const rub=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽'
const day=s=>s.day.split('-').reverse().join('.')+' · '+s.time.slice(0,5)
const link=(url,label,data)=>'<a download="'+url+'" href="data:application/octet-stream;base64,'+Buffer.from(data).toString('base64')+'">'+label+'</a>'
export function render({sources:[a,b],rows}){
 const csv=['Источник;Было МСК;Стало МСК;SKU;Товар;Вариант;Цена вчера RUB;Цена сегодня RUB;Изменение RUB;Вчера;Сегодня;Результат']
 const items=rows.map(({sku,before:x,after:y,state,delta})=>{
  const i=x||y
  csv.push([a.vendor,day(a),day(b),sku,i.name,i.variant,x?.price,y?.price,delta,stock(x),stock(y),labels[state]].join(';'))
  return '<section><b>'+sku+' · '+i.name+' · '+i.variant+'</b><br>'+labels[state]+' · '+(y?rub(y.price):'наличие неизвестно')+(y?' · '+stock(y):'')+'</section>'
 })
 const drops=rows.filter(r=>r.state==='drop').sort((x,y)=>x.delta-y.delta||x.sku.localeCompare(y.sku))
 const hit=drops[0]
 const point=(s,i,title)=>'<div><small>'+title+'</small><strong>'+rub(i.price)+'</strong>'+stock(i)+'<small>'+day(s)+'</small></div>'
 const hero=hit?'<p>'+hit.before.name+' · '+hit.before.variant+' · '+hit.sku+'</p><h1>Цена ниже на '+rub(-hit.delta)+'</h1><article>'+point(a,hit.before,'Вчера')+'<span>→</span>'+point(b,hit.after,'Сегодня')+'</article>':
  '<h1>'+(b.available?'Нет подтверждённых снижений':'Источник недоступен')+'</h1><p>В наличии в оба дня: '+rows.filter(r=>r.before?.stock&&r.after?.stock).length+'</p>'
 const trace=hit?'<b>Совпал артикул '+hit.sku+'</b><p>Вариант «'+hit.after.variant+'» совпал. Товар есть в оба дня.</p><strong>'+rub(hit.before.price)+' − '+rub(hit.after.price)+' = '+rub(-hit.delta)+'</strong>':'<p>Снижение учитывается только для одного варианта в наличии в оба дня.</p>'
 const csvData='\uFEFF'+csv.join('\n')+'\n'
 const html='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Сверка цен</title><style>'+css+'</style><main>'+
 '<header>Сверка цен <small>Учебные данные</small></header><small>Источник: '+a.vendor+' · МСК</small>'+hero+
 '<details id="why"><summary>Как проверили цену</summary>'+trace+'<p>Наши цены не менялись. Уведомления не отправлялись.</p></details>'+
 '<details id="list"><summary>Все товары · '+rows.length+'</summary>'+items.join('')+'</details>'+
 '<footer>'+link('changes.csv','Таблица CSV',csvData)+link('audit.json','Журнал JSON',JSON.stringify({synthetic:true,sources:[a,b],rows},null,2)+'\n')+'</footer>'+(hit?'':'<small>'+day(a)+' → '+day(b)+'</small>')+'</main></html>'
 return {html,csv:csvData}
}
const css=`
*{box-sizing:border-box}
body{margin:0;background:#eef1f7;font:16px/1.42 "Segoe UI",sans-serif;color:#172843}
main{margin:auto;width:min(100%,520px);padding:0 20px 24px;background:white;min-height:100vh}
header,footer,article{display:flex;align-items:center;justify-content:space-between}
header{font-size:21px;font-weight:700;padding:18px 0;border-bottom:2px solid #193362;margin-bottom:22px}
small{display:block;color:#53617a;font-size:14px;font-weight:400}
h1{font-size:clamp(25px,7.1vw,34px);line-height:1.18;color:#096645;letter-spacing:-.7px;margin:4px 0 18px}
p{margin:12px 0 4px;overflow-wrap:anywhere}
article{background:#eef3fd;padding:16px 12px;margin-bottom:22px;font-size:14px}
article small{font-size:13px}
article small:last-child{margin-top:7px;font-size:12px}
article strong{font-size:26px;letter-spacing:-1px;display:block;margin:3px 0}
article div:last-child{color:#096645}
span{font-size:23px}
details{border-top:1px solid #d8dfed;overflow-wrap:anywhere}
summary,a{font-weight:600;color:#214d9c;cursor:pointer}
summary{padding:15px 0}
details strong{display:block;font-size:20px;margin:12px 0}
details p:last-child{font-size:14px;color:#53617a;margin-bottom:18px}
section{padding:8px 0;font-size:15px}
footer{border-top:1px solid #d8dfed;padding:20px 0;font-size:15px}
@media(min-width:550px){main{margin:5vh auto;min-height:600px;padding:0 36px 36px}}
@media(max-width:380px){main{padding:0 12px 20px}article strong{font-size:22px}article{padding:14px 8px}}
`
