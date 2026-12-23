export function parseListing(raw:string) {
 const text=raw.replace(/[\u00a0\u202f]/g,' ').replace(/[–‑−]/g,'-')
 const area=text.match(/(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:м[²2]|кв\.?\s*м)/i)
 const floors=text.match(/(\d{1,2})\s*(?:\/|из)\s*(\d{1,2})\s*(?:эт|этажей)?/i)
 const rooms=text.match(/(\d{1,2})\s*[- ]?\s*к(?:омн|[. -])/i)
 const prices=[...text.matchAll(/(\d{1,3}(?: \d{3})+|\d{6,10}|\d+(?:[.,]\d+)?)\s*(млн\.?)?\s*(?:₽|руб\.?)(?!\s*(?:\/|за\s+м))/gi)]
 const values=[...new Set(prices.map(m=>Math.round(Number(m[1].replaceAll(' ','').replace(',','.'))*(m[2]?1e6:1))).filter(n=>n>=300000))]
 const link=text.match(/https?:\/\/(?:[\w-]+\.)*(?:avito|cian)\.ru\/[^\s?#]+/i)?.[0]
 return {price:values.length===1?String(values[0]):'',area:area?.[1].replace(',','.')||'',floor:floors?.[1]||'',levels:floors?.[2]||'',rooms:rooms?.[1]||'',source:link?.includes('avito.')?'Авито':link?.includes('cian.')?'Циан':'Текст',link,enabled:true}
}
export type Listing=ReturnType<typeof parseListing>
export function compare(rows:Listing[],size:number,rooms:number){
 const seen=new Set<string>()
 const rates:number[]=[]
 const status=rows.map(r=>{
  if(!r.enabled)return 'Отключено'
  const a=Number(r.area),p=Number(r.price),k=Number(r.rooms)
  if(!(Number.isFinite(a)&&a>0&&a<=1000&&Number.isInteger(p)&&p>=300000&&p<=1e10&&Number.isInteger(k)&&k>0&&k<=20))return 'Проверьте поля'
  if((r.floor||r.levels)&&!(+r.floor>=1&&+r.levels>=+r.floor&&+r.levels<=200))return 'Проверьте этаж'
  if(k!==rooms||Math.abs(a-size)>size*.25)return 'Не подходит'
  const key=[a,p,k,r.floor,r.levels].join(':')
  if(seen.has(key)||(r.link&&seen.has(r.link)))return 'Возможный дубль'
  seen.add(key);if(r.link)seen.add(r.link)
  rates.push(p/a)
  return 'В расчёте'
 })
 rates.sort((a,b)=>a-b)
 const n=rates.length
 return {status,n,median:n>=3?(rates[Math.floor((n-1)/2)]+rates[Math.floor(n/2)])/2:null}
}
