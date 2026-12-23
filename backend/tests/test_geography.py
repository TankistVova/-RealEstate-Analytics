import pytest
from app.services import geography


def test_location_uses_both_city_and_address(monkeypatch):
    monkeypatch.setattr(geography, 'INDEX', {'Таганрог': {'Чехова, 1': [47.2, 38.9, 'street']}})
    row = dict(city='Таганрог', address='Чехова, 1', source_name='apartments_600.csv')
    result = geography.locate(row)
    assert (result['latitude'], result['longitude'], result['precision']) == (47.2, 38.9, 'street')
    assert 'latitude' not in row
    for changes in (dict(city='Краснодар'), dict(address='Чехова, 2'), dict(source_name='other'),
                    dict(latitude=47.22, longitude=38.95)):
        obj = dict(row, **changes)
        assert geography.locate(obj) == obj


@pytest.mark.skipif(not geography.INDEX_FILE.is_file(), reason="Local dataset not installed")
def test_index_inside_city_bounds():
    bounds = {'Таганрог': (47.16, 38.79, 47.32, 39.02),
              'Краснодар': (44.96, 38.85, 45.18, 39.16),
              'Ростов-на-Дону': (47.14, 39.48, 47.36, 39.88)}
    assert set(geography.INDEX) == set(bounds)
    for city, objects in geography.INDEX.items():
        a, b, c, d = bounds[city]
        assert objects
        for lat, lon, level in objects.values():
            assert a <= lat <= c and b <= lon <= d
            assert level in ('house', 'street')
