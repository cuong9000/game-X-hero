"""Cross-check generated hero/ability mappings against the supplied v1.0 Excel catalog."""
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
from zipfile import ZipFile

book = ZipFile(sys.argv[1])
ts = (Path(__file__).resolve().parents[1]/'src/hero-catalog.ts').read_text(encoding='utf8')
def data(name):
    return json.loads(re.search('export const '+name+r'=(.*?) as const;',ts,re.S)[1])

def sheet(n):
    rows = ET.fromstring(book.read('xl/worksheets/sheet%d.xml'%n)).findall('.//{*}row')
    return [[''.join(c.itertext()) for c in row] for row in rows[6:]]

heroes,skills,manual = data('catalog'),data('spells'),data('manual')
assert len(heroes)==len(sheet(2))==30
for row in sheet(2):
    hero=heroes[row[1]]
    assert (hero['name'],hero['proper'])==(row[2],row[3]), row[:6]
    assert (row[5]=='Có')==(row[1] in manual),row[:6]
assert len(manual)==27
print('PASS 30 English names and proper names, 27 manual selection models')
slots=0
for row in sheet(4):
    if row[2]!='heroAbilList':
        continue
    code=heroes[row[0]]['slots'][int(row[3])-1]
    assert code==row[4] and skills[code]['name']==row[5],row
    slots+=1
assert slots==150
print('PASS 150 ability names, IDs and slot positions')
grants=sheet(8)
for hero,entry in heroes.items():
    for code in entry['level20']:
        assert any(row[0]==hero and row[3]=='UnitAddAbilityBJ' and row[4]==code and row[5]==skills[code]['name']
                   for row in grants),(hero,code,skills[code]['name'])
print('PASS all recorded level-20 additions against Cap_20')
