import {useState} from 'react'
import {useQuery} from '@tanstack/react-query'
import {MapContainer,TileLayer,CircleMarker,Popup} from 'react-leaflet'
import {api} from '../api/client'
import type {Property} from '../types'
import {PageHead,FilterBar,queryString,ErrorBox,Loading,money,type Filters} from '../components/shared'

type Flat=Property & {precision?:'street'|'house'}
type Group={point:[number,number],street:boolean,flats:Flat[]}

async function loadMap(filters:Filters){
 const flats:Flat[]=[]
 for(let page=1;;page++){
  const result=await api<{items:Flat[],total:number}>('/properties?status=active&page_size=200&page='+page+'&'+queryString(filters))
  flats.push(...result.items)
  if(!result.items.length||flats.length>=result.total) break
 }
 const groups=new Map<string,Group>()
 let houses=0,streets=0
 for(const flat of flats){
  if(flat.latitude==null||flat.longitude==null) continue
  const street=flat.precision==='street'
  if(street) streets++
  else houses++
  const key=[flat.latitude,flat.longitude,street].join(',')
  if(!groups.has(key)) groups.set(key,{point:[flat.latitude,flat.longitude],street,flats:[]})
  groups.get(key)!.flats.push(flat)
 }
 return {groups:Array.from(groups.values()),houses,streets,total:flats.length}
}

export default function MapPage(){
 const [filters,setFilters]=useState<Filters>({city:'Таганрог'})
 const {data,error,isPending}=useQuery({queryKey:['map',filters],queryFn:()=>loadMap(filters)})
 return <>
  <PageHead title="Карта недвижимости" description="Нажмите на точку, чтобы посмотреть квартиры и цены."/>
  <FilterBar value={filters} onChange={setFilters}/>
  <ErrorBox error={error}/>{isPending&&<Loading/>}
  {data&&<>
   <div className="map-note" style={{fontSize:14}}>
    <b style={{color:'#157468'}}>● По дому — {data.houses}</b>　<b style={{color:'#ac5914'}}>● Примерно по улице — {data.streets}</b>　Без координат — {data.total-data.houses-data.streets}
   </div>
   {!data.groups.length?<div className="empty">По этим фильтрам нет квартир с координатами</div>:
   <section className="map-card">
    <MapContainer key={queryString(filters)} bounds={data.groups.map(g=>g.point)} boundsOptions={{padding:[30,30],maxZoom:16}} style={{height:570,width:'100%'}}>
     <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/>
     {data.groups.map(g=><CircleMarker key={g.point.join(',')+g.street} center={g.point} radius={g.flats.length>1?11:7}
       pathOptions={{color:'#fff',weight:2,fillColor:g.street?'#d17321':'#20776f',fillOpacity:.94}}>
       <Popup maxHeight={290} minWidth={235}>
        <b>{g.street?'Ориентир на улице · дом не найден':'По адресу'} · {g.flats.length}</b>
        {g.flats.map(p=><div key={p.id} className="map-popup" style={{paddingTop:12}}>
         <strong>{money(p.price_rub)}</strong>
         <p>{p.city}, {p.address}</p>
         <p>{p.rooms?p.rooms+' комн.':'Студия'} · {p.total_area} м² · этаж {p.floor}/{p.floors_total}</p>
         <span>{money(p.price_rub/p.total_area)} / м²</span>
        </div>)}
       </Popup>
     </CircleMarker>)}
    </MapContainer>
   </section>}
  </>}
 </>
}
