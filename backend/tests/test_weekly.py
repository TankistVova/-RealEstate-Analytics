import datetime as dt
import pytest
from app.scripts.weekly import update
from tests.test_valuation import TARGET

def test_weekly(db,client,auth,monkeypatch):
    monkeypatch.setenv('REALTY_WEEKLY','1')
    headers=auth()
    day=dt.datetime.now(dt.timezone(dt.timedelta(hours=3))).date()
    rows=[dict(city='Таганрог',address=f'Тестовая, {i}',url=f'https://rostov.cian.ru/sale/flat/{i}/',price=3200000+i*50000,rooms=2,area=50+i,floor=2,levels=5) for i in range(3)]
    payload=dict(observed=day.isoformat(),rows=rows)
    update(db,payload)
    update(db,payload)
    with pytest.raises(ValueError):
        update(db,dict(payload,observed='2021-04-30'))
    with pytest.raises(ValueError):
        update(db,dict(payload,rows=[]))
    assert client.get('/api/v1/properties',headers=headers).json()['total']==3
    r=client.post('/api/v1/valuations',headers=headers,json=dict(TARGET,city='Таганрог',district='Не указан'))
    assert r.status_code==201
    assert all(x['corrections']['building']==1 for x in r.json()['result_data']['analogs'])
    assert client.get('/api/v1/valuations/'+str(r.json()['id'])+'/report',headers=headers).content.startswith(b'%PDF')
