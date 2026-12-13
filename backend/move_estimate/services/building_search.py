"""Normalisation and ranking for the local public directory. No network or database access."""
import re
import unicodedata


def compact(text):
    return re.sub(r"[^가-힣a-z0-9]", "", unicodedata.normalize("NFKC", text).lower())


def name_key(text):
    key = compact(text)
    return key.removesuffix("아파트") or key


def road_key(text):
    # 16, 16-14 and 1614 are three different premises. Only the district
    # filter and name index may drop punctuation.
    road = re.sub(r"\s+", "", unicodedata.normalize("NFKC", text)).lower()
    match = re.fullmatch(r"(.+(?:[로길]|거리))([0-9]+(?:-[0-9]+)?)", road)
    return compact(match[1]) + match[2] if match else None


def index_entry(row):
    name, address, dong, aliases, civic = row
    main = name_key(name)
    names = {main, *(name_key(alias) for alias in aliases)}
    terms = [(term, term == main) for term in sorted(names) if len(term) >= 2]
    street = " ".join(address.split()[-2:])
    return (name, address, dong, compact(address + dong), civic), road_key(street), terms


def patterns(query):
    """Each candidate contains an exact street key or a name prefix and its area filters."""
    words = query.split()
    if not words or len(words) > 8:
        return [], []
    roads = []
    for start in range(len(words)):
        road = road_key("".join(words[start:]))
        if road:
            roads.append((road, tuple(map(compact, words[:start]))))
    if roads:
        return roads, []
    names = [(name_key(query), ())]
    for split in range(1, len(words)):
        names.extend([
            (name_key("".join(words[split:])), tuple(map(compact, words[:split]))),
            (name_key("".join(words[:split])), tuple(map(compact, words[split:]))),
        ])
    whole = compact(query)
    for split in range(2, len(whole) - 1):
        if whole[split - 1] in "시군구동읍면리":
            names.append((name_key(whole[split:]), (whole[:split],)))
    usable = [(name, areas) for name, areas in names
              if len(name) >= 2 and name not in ("아파트", "빌라", "주택", "오피스텔")]
    return [], list(dict.fromkeys(usable))


def closest_matches(candidates):
    matches = {}
    for location, term, alias, main in candidates:
        score = (alias != term, -len(term), len(alias), -main, location[1])
        if location not in matches or score < matches[location]:
            matches[location] = score
    return sorted(matches, key=matches.get)[:4]
