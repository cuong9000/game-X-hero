"""Extract original coordinates and W3E ground indices for the campaign."""
import sys, re, json, struct, zipfile, csv
from pathlib import Path

archive = zipfile.ZipFile(sys.argv[1])
def read(name):
    return archive.read(next(p for p in archive.namelist() if p.endswith('/'+name)))

script = read('war3map.j').decode('utf8',errors='replace')
points = {}
for code,x,y in re.findall(r"CreateUnit\(p,'(unpl|uzg1|ndt2|Nmag|hcas)',([-.\d]+),([-.\d]+),",script):
    points.setdefault(code,[]).append([float(x),float(y)])
assert [len(points[k]) for k in ('unpl','uzg1','ndt2','Nmag','hcas')]==[8,24,2,1,1]
regions = {r['variable'][7:]:[float(r[k]) for k in ('left','bottom','right','top')]
           for r in csv.DictReader(read('map_script_regions.csv').decode('utf-8-sig').splitlines())}
data=read('war3map.w3e')
assert data[:4]==b'W3E!'
i=13
for _ in range(2):
    i+=4+4*struct.unpack_from('<I',data,i)[0]
width,height,x,y=struct.unpack_from('<IIff',data,i)
tiles=data[i+16:]
assert len(tiles)==width*height*7
world=dict(points=points,regions=regions,width=width,height=height,x=x,y=y,
           tiles=''.join(format(v&15,'x') for v in tiles[4::7]))
Path('src/world-data.json').write_text(json.dumps(world,separators=(',',':')),encoding='utf8')
print(width,height,list(regions))
