import pytest
from pathlib import Path
from sqlalchemy.orm import sessionmaker

from app.scripts import snapshot
from app.services import geography

DATA = Path(__file__).resolve().parents[2] / "sample-data" / "apartments_600.csv"


@pytest.mark.skipif(not DATA.is_file() or not geography.INDEX_FILE.is_file(), reason="Local dataset not installed")
def test_demo_round_trip(monkeypatch, db, client, auth):
    monkeypatch.setenv("REALTY_SAMPLE", "1")
    monkeypatch.setattr(snapshot, "SessionLocal", sessionmaker(bind=db.get_bind()))
    for _ in range(2):
        with DATA.open(encoding="utf-8-sig", newline="") as stream:
            assert snapshot.load(stream) == 600

    headers = auth()
    for city in ("Таганрог", "Краснодар", "Ростов-на-Дону"):
        page = client.get("/api/v1/properties", params={"city": city, "page_size": 200},
                          headers=headers).json()
        assert page["total"] == len(page["items"]) == 200
        assert all(p["precision"] in ("house", "street") for p in page["items"])

    target = dict(city="Таганрог", district="Центральный", rooms=2, total_area=55,
                  floor=5, floors_total=9, building_type="brick", condition="good")
    response = client.post("/api/v1/valuations", json=target, headers=headers)
    assert response.status_code in (200, 201), response.text
    result = response.json()["result_data"]
    assert result["estimated_price"] == 5_842_000
    assert len(result["analogs"]) == 10
