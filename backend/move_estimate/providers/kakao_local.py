"""The personal estimate server is the only holder of the Kakao Local REST key."""
import json
import os
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


def configured():
    return bool(os.environ.get("MOVE_ESTIMATE_KAKAO_REST_KEY", "").strip())


def search(kind, query, page):
    url = "https://dapi.kakao.com/v2/local/search/" + kind + ".json?" + urlencode(
        {"query": query, "page": page, "size": 10}
    )
    request = Request(url, headers={
        "Authorization": "KakaoAK " + os.environ["MOVE_ESTIMATE_KAKAO_REST_KEY"].strip()
    })
    try:
        with urlopen(request, timeout=3) as response:
            result = json.load(response)
        if not isinstance(result.get("documents"), list) or not isinstance(result.get("meta"), dict):
            raise ValueError()
    except (HTTPError, URLError, TimeoutError, OSError, ValueError, AttributeError) as error:
        raise RuntimeError("address search unavailable") from error
    return result
