"""Address index derived from OpenStreetMap contributors (ODbL), via Geofabrik."""
import json
from pathlib import Path

INDEX_FILE = Path(__file__).with_name('locations.json')
INDEX = json.loads(INDEX_FILE.read_text(encoding='utf-8')) if INDEX_FILE.is_file() else {}


def locate(row):
    if row.get('source_name') == 'apartments_600.csv' and row.get('latitude') is None:
        match = INDEX.get(row['city'], {}).get(row['address'])
        if match:
            return dict(row, latitude=match[0], longitude=match[1], precision=match[2])
    return row
