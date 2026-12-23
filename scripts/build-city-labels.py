"""Index GeoNames Han-script aliases by canonical city ID."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
labels = [{} for _ in range(128)]
for path in sorted((root / 'han-data').glob('??.json')):
    for ident, name, region, country, lat, lon, aliases in json.loads(path.read_text()):
        # Prefer administrative names for Chinese places when available.
        alias = min(aliases, key=lambda text: (country == 'CN' and not text.endswith('市'), len(text), text))
        labels[ident % 128][ident] = alias
output = root / 'city-labels'
output.mkdir(exist_ok=True)
for shard, values in enumerate(labels):
    (output / f'{shard:02x}.json').write_text(json.dumps(values, ensure_ascii=False, separators=(',', ':')))
