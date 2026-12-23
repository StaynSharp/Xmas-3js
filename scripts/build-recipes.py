"""Offline build. python3 scripts/build-recipes.py cities500.zip land-50m.json
Requires numpy/scipy. GeoNames cities500 CC BY 4.0 https://download.geonames.org/export/dump/
Natural Earth via https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-50m.json (public domain).
"""
import json, pathlib, sys, zipfile
import numpy as np
from scipy.spatial import cKDTree

root = pathlib.Path(__file__).resolve().parents[1]
out = root / 'recipe-data'
out.mkdir(exist_ok=True)
places = {}
for shard in sorted((root/'cities-data').glob('??.json')):
    for ident, name, region, country, lat, lon, aliases in json.loads(shard.read_text()):
        places[ident] = (lat, lon)
pop = {}
with zipfile.ZipFile(sys.argv[1]) as archive, archive.open('cities500.txt') as stream:
    for line in stream:
        fields = line.split(b'\t')
        pop[int(fields[0])] = int(fields[14] or 0)
ids = sorted(places)
lat, lon = np.array([places[i] for i in ids]).T
people = np.array([pop[i] for i in ids])
land = json.loads(pathlib.Path(sys.argv[2]).read_text())
transform = land['transform']
def sphere(latitude, longitude):
    a, b = np.radians(latitude), np.radians(longitude)
    return 6371 * np.column_stack((np.cos(a)*np.cos(b), np.cos(a)*np.sin(b), np.sin(a)))
# Densify long coast edges to avoid false inland readings on straight shores.
edges = []
for arc in land['arcs']:
    points = np.cumsum(arc, axis=0) * transform['scale'] + transform['translate']
    count = np.maximum(1, np.ceil(np.max(abs(np.diff(points, axis=0)),axis=1)/.02).astype(int))
    index = np.repeat(np.arange(len(count)), count)
    f = (np.arange(len(index)) - np.repeat(np.cumsum(count)-count,count))/count[index]
    edges.append(points[index] + (points[index+1]-points[index])*f[:,None])
coast = np.concatenate(edges)
xyz = sphere(lat,lon)
chord = cKDTree(sphere(coast[:,1],coast[:,0])).query(xyz)[0]
km = np.rint(12742*np.arcsin(chord/12742)).astype(int)
# Project up to 32 nearest settlements onto nine east/west bins, faded with range.
tree = cKDTree(xyz)
shards = [[] for _ in range(128)]
for start in range(0, len(ids), 4096):
    sl = slice(start, start+4096)
    dist, ix = tree.query(xyz[sl], k=32)
    dx = ((lon[ix]-lon[sl,None]+180)%360-180)*111*np.cos(np.radians(lat[sl,None]))
    strength = np.log1p(people[ix]) * np.exp(-dist/12) * (dist < 30)
    grid = np.zeros((len(ix), 9))
    np.add.at(grid, (np.arange(len(ix))[:,None], np.clip(np.rint(dx/4).astype(int)+4,0,8)), strength)
    grid = np.log1p(grid)
    grid = np.rint(grid / np.maximum(1,grid.max(axis=1,keepdims=True)) * 15).astype(int)
    for j,row in enumerate(grid):
        i = j+start
        bucket = (int(np.floor(lat[i]))*31+int(np.floor(lon[i])))%128
        shards[bucket].append([ids[i],float(lat[i]),float(lon[i]),int(people[i]),int(km[i]),''.join(format(x,'x') for x in row)])
for i,rows in enumerate(shards):
    (out/f'{i:02x}.json').write_text(json.dumps(rows,separators=(',',':')))
print(len(ids), 'cities',len(shards),'shards',sum(p.stat().st_size for p in out.glob('??.json')),'bytes')
