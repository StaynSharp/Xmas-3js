"""Generate Han-script search aliases from the same GeoNames archive as cities-data."""
from pathlib import Path
from zipfile import ZipFile
import json, re, sys
root = Path(__file__).resolve().parents[1]
out = root / 'han-data'
out.mkdir(exist_ok=True)
places = {}
for path in (root / 'cities-data').glob('??.json'):
    for row in json.loads(path.read_text()):
        places[row[0]] = row[:6]
groups = [[] for _ in range(128)]
seen = 0
with ZipFile(sys.argv[1]) as archive, archive.open('cities500.txt') as stream:
    for raw in stream:
        fields = raw.decode().split('\t')
        ident = int(fields[0])
        if ident not in places:
            continue
        keys = sorted({key for key in fields[3].split(',') if re.fullmatch('[一-鿿]{2,18}',key)})
        if not keys:
            continue
        seen += 1
        for shard in {(ord(key[0])*31+ord(key[1]))%128 for key in keys}:
            groups[shard].append((int(fields[14] or '0'), places[ident]+[keys]))
for i,group in enumerate(groups):
    rows=[r for _,r in sorted(group,reverse=True)]
    (out/f'{i:02x}.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
print('GeoNames IDs with Han-script search aliases',seen)
