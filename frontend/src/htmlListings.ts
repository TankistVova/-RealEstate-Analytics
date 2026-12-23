import {parse,type DefaultTreeAdapterMap} from 'parse5'
import {parseListing} from './listings.ts'
type Node=DefaultTreeAdapterMap['node']
function attr(n:Node,key:string){
 return 'attrs' in n ? n.attrs.find(a=>a.name===key)?.value||'':''
}
const skip=new Set(['head','script','noscript','style','svg','iframe','template','footer','nav','aside','form'])
function walk(root:Node,visit:(el:Node)=>boolean){
 const stack=[root]
 while(stack.length){
  const n=stack.pop()!
  if(skip.has(n.nodeName)||visit(n))continue
  if('childNodes' in n)for(let i=n.childNodes.length-1;i>=0;i--)stack.push(n.childNodes[i])
 }
}
export function htmlListings(html:string){
 const doc=parse(html)
 const cards:Node[]=[]
 walk(doc,n=>{
  if(attr(n,'data-marker')==='item'||['offercontainer','offercard','linkareawrapper'].includes(attr(n,'data-name').toLowerCase())||attr(n,'itemtype').endsWith('/Offer')){
   cards.push(n);return true
  }
  return false
 })
 if(!cards.length)walk(doc,n=>{if(n.nodeName==='article'){cards.push(n);return true}return false})
 const results=[]
 for(const root of cards.length?cards:[doc]){
  const parts:string[]=[]
  let href='',price=''
  walk(root,n=>{
   if('value' in n)parts.push(n.value)
   if(attr(n,'itemprop')==='price')price=attr(n,'content')
   const address=attr(n,'href')
   if(!href&&/^https?:\/\/(?:[\w-]+\.)*(?:avito|cian)\.ru\//i.test(address))href=address
   return false
  })
  const raw=parts.join(' ').replace(/\s+/g,' ')
  const row=parseListing(raw+' '+href)
  if(!row.price&&/^\d{6,10}$/.test(price))row.price=price
  if(!row.area||!row.rooms||(!cards.length&&!row.price))continue
  if(attr(root,'data-marker')==='item')row.source='Авито'
  else if(attr(root,'data-name'))row.source='Циан'
  else if(!href)row.source='HTML'
  results.push(row)
 }
 return results
}
