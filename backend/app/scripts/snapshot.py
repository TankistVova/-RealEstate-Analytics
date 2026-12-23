import csv
import sys
from datetime import date
from sqlalchemy import delete
from app.db.session import SessionLocal
from app.models.entities import Property

SOURCE = 'apartments_600.csv'


def load(stream):
    items = {}
    for r in csv.DictReader(stream):
        if (r['is_synthetic'],r['data_origin']) not in {('0','source_sample'),('1','synthetic')}:
            raise ValueError(r['id'])
        key = int(r['id'])
        p = Property(city=r['city'], district=r['district'] or 'Не указан',
                     address=r['address'], rooms=int(r['rooms']), total_area=float(r['area_m2']),
                     floor=int(r['floor']), floors_total=int(r['total_floors']),
                     price_rub=float(r['price_rub']), listing_date=date.today(),
                     condition='unknown', building_type='unknown', source_name=SOURCE,
                     source_url=r['source_page'] or None, external_id=f"CSV-{key} {r['data_origin']} {r['date_shown']}".strip())
        if (key in items or not 1 <= p.floor <= p.floors_total or not 0 <= p.rooms <= 20
                or not 0 < p.total_area <= 1000 or not 0 < p.price_rub < 1e12
                or r['market'] != 'secondary'):
            raise ValueError(key)
        items[key] = p
    if not items:
        raise ValueError('Нет данных')
    with SessionLocal.begin() as db:
        db.execute(delete(Property).where(Property.source_name == SOURCE))
        db.add_all(items.values())
    return len(items)


if __name__ == '__main__':
    sys.stdin.reconfigure(encoding='utf-8-sig')
    print(load(sys.stdin))
