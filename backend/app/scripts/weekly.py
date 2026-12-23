"""Receive a dated, verified JSON selection over stdin. No access to portals."""
import hashlib
import json
import re
import sys
from datetime import date, datetime, timedelta, timezone
from urllib.parse import urlparse
from sqlalchemy import delete, select
from app.db.session import SessionLocal
from app.models.entities import Property

SOURCE = 'Циан · дата обнаружения'
OLD = ['Daniilak · Kaggle · 04/2021', 'Синтетические демонстрационные данные']

def clean(row, day):
    city = row['city']
    if city not in ('Ростов-на-Дону', 'Таганрог'):
        raise ValueError('city')
    link = row['url']
    url = urlparse(link)
    if (url.scheme != 'https' or url.netloc not in ('rostov.cian.ru','www.cian.ru','cian.ru')
        or not re.fullmatch(r'/(sale/flat/[0-9]+|kupit-[a-z0-9-]*vtorichka[a-z0-9-]*)/',url.path)
        or url.query or url.fragment):
        raise ValueError('url')
    address = ' '.join(row['address'].split())
    if not 5 <= len(address) <= 220 or re.search(r'[<>@]|\d{7}|https?://',address):
        raise ValueError('address')
    rooms, floor, levels, price, area = (row[k] for k in ('rooms','floor','levels','price','area'))
    if (any(type(x) is not int for x in (rooms,floor,levels,price))
        or type(area) not in (int,float) or not (1<=rooms<=10 and 1<=floor<=levels<=150
        and 10<=area<=500 and 300000<=price<=1e9 and 5000<=price/area<=1e6)):
        raise ValueError('parameters')
    district = re.search(r'р-н ([^,]+)',address)
    identity = '|'.join(map(str,[city,address.casefold(),rooms,float(area),floor,levels]))
    return dict(city=city,district=district[1] if district else 'Не указан',
                address=address,rooms=rooms,total_area=area,floor=floor,floors_total=levels,
                building_type='unknown',condition='unknown',price_rub=price,listing_date=day,
                external_id=hashlib.sha256(identity.encode()).hexdigest(),source_name=SOURCE,
                source_url=link,status='active')

def update(db, payload):
    day = date.fromisoformat(payload['observed'])
    today = datetime.now(timezone(timedelta(hours=3))).date()
    if not today-timedelta(days=7)<=day<=today or not 1<=len(payload['rows'])<=500:
        raise ValueError('invalid date or batch size')
    entries = [clean(r,day) for r in payload['rows']]
    indexed = {p.external_id:p for p in db.scalars(select(Property).where(Property.source_name==SOURCE))}
    direct = {p.source_url:p for p in indexed.values() if '/sale/flat/' in p.source_url}
    if any(p.listing_date>day for p in indexed.values()):
        raise ValueError('older batch')
    db.execute(delete(Property).where(Property.source_name.in_(OLD)))
    db.execute(delete(Property).where(Property.source_name==SOURCE,Property.listing_date<day-timedelta(days=29)))
    for fields in entries:
        uid = fields['external_id']
        url = fields['source_url']
        p = indexed.get(uid) or direct.get(url)
        if p is None or p.listing_date < day-timedelta(days=29):
            p = Property(**fields)
            db.add(p)
        else:
            for k,v in fields.items():
                setattr(p,k,v)
        indexed[uid]=p
        if '/sale/flat/' in url:
            direct[url]=p
    db.commit()

if __name__=='__main__':
    with SessionLocal() as db:
        update(db,json.load(sys.stdin))
        for city in ('Ростов-на-Дону','Таганрог'):
            print(city,len(list(db.scalars(select(Property.id).where(Property.source_name==SOURCE,Property.city==city)))))
