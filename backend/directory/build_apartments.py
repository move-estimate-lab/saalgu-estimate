"""Build a Korean residential address suggestion file using only the standard library.

Download the CSV from https://www.data.go.kr/data/15106861/fileData.do.
Run python3 build_apartments.py apartments.csv apartments.jsonl.
The output is a dated list of candidates, not address verification.
"""
import argparse
import csv
from collections import Counter
import html
import json
from pathlib import Path
import re
import unicodedata

NAME_FIELDS = ('단지명_도로명주소', '단지명_공시가격', '단지명_건축물대장')
GENERIC = {'아파트','연립','연립주택','다세대','다세대주택','공동주택','빌라','주택','다가구주택',
           '없음','무명','미상','미기재','단독주택','해당없음','건물명없음','null','nan'}
# The assessment table folds the city and its non-autonomous district together.
CITY_PREFIXES = ('수원','성남','고양','부천','안산','안양','용인','전주','창원','천안','청주','포항')
ROAD = re.compile(r'[^\s]+(?:길|로|거리) (?:지하 )?[1-9]\d*(?:-\d+)?')

def clean(text):
    return ' '.join(unicodedata.normalize('NFC', html.unescape(text or '')).replace('\u200b','').split())

def key(text):
    return text.replace(' ','').casefold()

def named(text):
    token = key(text)
    return token not in GENERIC and bool(re.search('[가-힣a-z]', token)) and '<' not in text and '>' not in text

def address_parts(lot, road):
    if not ROAD.fullmatch(road):
        return None
    parts = lot.split()
    if len(parts) < 2:
        return None
    province = parts.pop(0)
    prefix = [province]
    if province != '세종특별자치시':
        district = parts.pop(0)
        if not district.endswith(('시','군','구')):
            return None
        if province.endswith('도') and district.endswith('구'):
            city = next((s for s in CITY_PREFIXES if district.startswith(s)), None)
            if not city:
                return None
            prefix.append(city + '시')
            district = district[len(city):]
        prefix.append(district)
    if parts and parts[0].endswith(('읍','면')):
        prefix.append(parts.pop(0))
    if not parts or not re.fullmatch('[가-힣0-9.·,]+', parts[0]):
        return None
    return ' '.join(prefix + [road]), parts[0]

def build(source, output):
    stats = Counter()
    by_place = {}
    with source.open(encoding='cp949', newline='') as stream:
        rows = csv.DictReader(stream)
        if not {'주소','도로명주소',*NAME_FIELDS}.issubset(rows.fieldnames or []):
            raise ValueError('Unexpected CSV schema')
        for row in rows:
            stats['rows'] += 1
            address = address_parts(clean(row['주소']), clean(row['도로명주소']))
            if not address:
                stats['incomplete_address'] += 1
                continue
            names = [n for n in map(clean, (row[k] for k in NAME_FIELDS)) if named(n)]
            if not names:
                stats['no_distinct_name'] += 1
                continue
            street, dong = address
            entry = by_place.setdefault((key(street), key(names[0])), (street, dong, {}))
            if entry[1] != dong:
                stats['conflicting_dong'] += 1
            for name in names:
                entry[2].setdefault(key(name), name)
    if not by_place:
        raise ValueError('No usable records')
    with output.open('w', encoding='utf-8', newline='\n') as stream:
        for street, dong, names in by_place.values():
            title, *aliases = names.values()
            stream.write(json.dumps([title, street, dong, aliases],ensure_ascii=False,separators=(',',':'))+'\n')
    stats['candidates'] = len(by_place)
    stats['merged'] = stats['rows'] - stats['incomplete_address'] - stats['no_distinct_name'] - len(by_place)
    print(dict(stats), output.stat().st_size, 'bytes')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    args = parser.parse_args()
    build(args.source,args.output)
