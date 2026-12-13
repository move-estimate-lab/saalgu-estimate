import re, json, hashlib


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


def mobile(value):
    digits = checked_text(value).strip().replace(" ", "").replace("-", "")
    if not re.fullmatch("010[0-9]{8}", digits):
        raise ValueError()
    return digits


def checked_text(x, limit=200):
    if not isinstance(x, str) or len(x) > limit:
        raise ValueError()
    return x


def json_dump(x):
    return json.dumps(x, ensure_ascii=False, allow_nan=False)
