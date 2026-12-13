"""Choose the address provider and adapt its results before applying search policy."""
from .dto.address import address_row, place_row, query_input
from .providers import kakao_local
from .services.address_search import unique_locations


def search(payload):
    query, page = query_input(payload)
    if not kakao_local.configured():
        return {"provider": "postcode"}
    if not query:
        return {"provider": "local", "places": [], "more": False}
    try:
        addresses = kakao_local.search("address", query, page)
        places = kakao_local.search("keyword", query, page)
    except RuntimeError:
        return {"provider": "postcode"}
    rows = [address_row(doc) for doc in addresses["documents"]]
    rows.extend(place_row(doc) for doc in places["documents"])
    return {
        "provider": "local",
        "places": unique_locations(rows),
        "more": page < 45 and not (addresses["meta"].get("is_end") and places["meta"].get("is_end")),
    }
