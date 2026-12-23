import {useQuery} from '@tanstack/react-query'
import {api} from '../api/client'
import type {Property} from '../types'
import {htmlListings} from '../htmlListings'
import {useState} from 'react'
import {compare,parseListing,type Listing} from '../listings'
import {PageHead,money} from '../components/shared'

export default function Clippings(){
 return import.meta.env.VITE_SAMPLE?<Sample/>:<Weekly/>
}
function Sample(){
 const [page,setPage]=useState(1)
 const [city,setCity]=useState('')
 const {data,error}=useQuery({queryKey:['sample',page,city],queryFn:()=>api<{items:Property[],total:number}>('/properties?status=active&page_size=30&page='+page+(city?'&city='+encodeURIComponent(city):''))})
 return <><PageHead title="Каталог квартир" description="Вторичный рынок жилья"/><div className="pagination"><select value={city} onChange={e=>{setCity(e.target.value);setPage(1)}}><option value="">Все города</option>{['Ростов-на-Дону','Таганрог','Краснодар'].map(c=><option key={c}>{c}</option>)}</select><span>Всего объектов {data?.total}</span><button disabled={page===1} onClick={()=>setPage(page-1)}>Назад</button>{page}<button disabled={!data||page*30>=data.total} onClick={()=>setPage(page+1)}>Далее</button></div>{error&&<p>Ошибка загрузки</p>}<div className="table-wrap"><table><thead><tr><th>Город</th><th>Адрес</th><th>Комнаты</th><th>Площадь</th><th>Этаж</th><th>Цена</th></tr></thead><tbody>{data?.items.map(p=><tr key={p.id}><td>{p.city}</td><td>{p.address}</td><td>{p.rooms||'Студия'}</td><td>{p.total_area} м²</td><td>{p.floor}/{p.floors_total}</td><td>{money(p.price_rub)}</td></tr>)}</tbody></table></div></>
}
function Weekly(){
 const [city,setCity]=useState('Ростов-на-Дону')
 const [page,setPage]=useState(1)
 const {data,error,isPending}=useQuery({queryKey:['weekly',city,page],queryFn:()=>api<{items:Property[];total:number}>('/properties?status=active&page_size=30&city='+encodeURIComponent(city)+'&page='+page)})
 const [message,notify]=useState(''), [busy,setBusy]=useState(false)
 async function files(input:HTMLInputElement){
  const docs=Array.from(input.files||[])
  input.value=''
  if(!docs.length)return
  if(docs.length>10||docs.some(f=>!/[.]html?$/i.test(f.name)||f.size>8*1024*1024)){
   notify('Выберите до 10 файлов HTML, каждый до 8 МБ.');return
  }
  setBusy(true)
  try{
   const added:Listing[]=[]
   let empty=0
   for(const file of docs){
    const cards=htmlListings(await file.text())
    if(!cards.length)empty++
    added.push(...cards)
   }
   if(rows.length+added.length>100){notify('Найдено слишком много карточек. Добавьте меньше файлов, лимит 100 строк.');return}
   setRows([...rows,...added]);confirm(false)
   notify('Добавлено карточек: '+added.length+'. '+(empty?'Файлов без распознанных карточек: '+empty+'. Попробуйте вставить текст.':'Проверьте данные в таблице.'))
  }catch{notify('Не удалось прочитать HTML. Вставьте текст вручную.')}
  finally{setBusy(false)}
 }
 const [raw,setRaw]=useState(''),[rows,setRows]=useState<Listing[]>([])
 const [size,area]=useState(55),[k,rooms]=useState(2)
 const [checked,confirm]=useState(false)
 const {status,n,median}=compare(rows,size,k)
 const parts=raw.trim().split(/\r?\n\s*---+\s*\r?\n/).filter(Boolean)
 function edit(i:number,field:string,v:string|boolean){
  setRows(rows.map((r,j)=>i===j?{...r,[field]:v}:r));confirm(false)
 }
 return <><PageHead title="Свежие объявления" description="Просмотрите объявления из поиска или добавьте свои карточки для отдельного сравнения."/>
 <section className="card clips"><h3>Предложения из базы</h3>
 <label>Город<select value={city} onChange={e=>{setCity(e.target.value);setPage(1)}}><option>Ростов-на-Дону</option><option>Таганрог</option></select></label>
 {isPending?'Загрузка…':error?'Не удалось получить выборку':data&&<>
 <p>В нашей выборке по городу {data.total} объявлений. В расчёте участвуют только они. Доступность проверяйте у источника. <a target="_blank" rel="noreferrer" href={city==="Таганрог"?"https://rostov.cian.ru/kupit-kvartiru-vtorichka-rostovskaya-oblast-taganrog/":"https://rostov.cian.ru/kupit-kvartiru-vtorichka/"}>Все объявления на Циане ↗</a></p>
 <div className="table-wrap"><table><thead><tr>{['Адрес','Комнат','Площадь','Этаж','Цена','Обнаружено','Источник'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>
 {data.items.map(a=><tr key={a.id}><td style={{whiteSpace:'normal'}}>{a.address}</td><td>{a.rooms}</td><td>{a.total_area} м²</td><td>{a.floor}/{a.floors_total}</td><td>{money(a.price_rub)}</td><td>{a.listing_date}</td><td>{a.source_url?.startsWith('https://')&&<a href={a.source_url} target="_blank" rel="noreferrer">Циан</a>}</td></tr>)}</tbody></table></div>
 {page>1&&<button onClick={()=>setPage(page-1)}>Назад</button>}{page*30<data.total&&<button onClick={()=>setPage(page+1)}>Далее</button>}</>}</section>
 <section className="card clips"><h3>Сохранённые страницы Авито и Циана</h3>
 <p>Откройте сохранённую страницу с карточками в формате HTML или вставьте текст ниже. Используйте данные, которые вам разрешено обрабатывать.</p>
 <label>До 10 файлов по 8 МБ, кодировка UTF-8<input disabled={busy} type="file" multiple accept=".html,.htm" onChange={e=>void files(e.currentTarget)}/></label>
 <div role="status">{busy?'Читаем файлы…':message}</div>
 <h3>Вставить текст</h3>
 <p>Выберите квартиры в одном районе за один период. Скопируйте заголовок с площадью, этажом и ценой без телефонов и имён. Ссылка необязательна. Разделяйте карточки строкой из трёх дефисов.</p>
 <textarea aria-label="Текст объявлений" rows={6} value={raw} maxLength={100000} onChange={e=>setRaw(e.target.value)} placeholder={'2-к. квартира, 55 м², 5/9 эт.\\n6 500 000 ₽\\n---\\n2-комн. квартира, 53 м², 4/9 этаж\\n6 300 000 ₽'.replaceAll('\\n','\n')}/>
 <button className="primary" disabled={busy||!parts.length||parts.length+rows.length>100} onClick={()=>{setRows([...rows,...parts.map(parseListing)]);setRaw('');confirm(false)}}>Добавить в сравнение</button>
 <small>До 100 карточек. Обработка только в браузере. При выходе из раздела данные исчезнут.</small></section>
 {rows.length>0&&<section className="card clips"><h3>Проверьте распознанные значения</h3>
 <div className="form-grid"><label>Площадь объекта, м²<input type="number" step="0.1" value={size||''} onChange={e=>area(+e.target.value)}/></label><label>Комнат<input type="number" value={k||''} onChange={e=>rooms(+e.target.value)}/></label></div>
 <div className="table-wrap"><table><thead><tr>{['Вкл.','Источник','Цена, ₽','м²','Комнат','Этаж','Этажей','Отбор'].map(t=><th key={t}>{t}</th>)}</tr></thead>
 <tbody>{rows.map((r,i)=><tr key={i}><td><input aria-label={'Учитывать '+(i+1)} type="checkbox" checked={r.enabled} onChange={e=>edit(i,'enabled',e.target.checked)}/></td><td>{r.source} №{i+1}</td>
 {(['price','area','rooms','floor','levels'] as const).map(f=><td key={f}><input type="number" step="any" aria-label={f+' '+(i+1)} style={{width:f==='price'?128:78}} value={r[f]} onChange={e=>edit(i,f,e.target.value)}/></td>)}<td>{status[i]}</td></tr>)}</tbody></table></div>
 <label><input type="checkbox" checked={checked} onChange={e=>confirm(e.target.checked)}/> Проверил цены, район, даты и исключил повторные публикации</label>
 <p>Подходят {n} из {rows.length}. Нужны минимум три квартиры с тем же числом комнат и площадью в пределах ±25 %. Проверьте возможные дубли по исходным карточкам.</p>
 {checked&&median!==null&&<div className="notice"><h2>{money(Math.round(median*size/1000)*1000)}</h2>Медиана {money(Math.round(median))}/м² × {size} м². Ориентир без поправок на тип дома, этаж и ремонт.</div>}
 <button className="text-button" onClick={()=>{setRows([]);confirm(false);notify('')}}>Очистить сравнение</button></section>}</>
}
