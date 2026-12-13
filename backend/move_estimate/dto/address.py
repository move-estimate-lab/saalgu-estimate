from ..validation import checked_text


def query_input(payload):
    query = checked_text(payload.get("query"), 100).strip()
    page = payload.get("page", 1)
    if type(page) is not int or not 1 <= page <= 45:
        raise ValueError()
    return query, page


def address_row(document):
    road = document.get("road_address") or {}
    lot = document.get("address") or {}
    return {
        "name": road.get("building_name") or "",
        "road": road.get("address_name") or "",
        "lot": lot.get("address_name") or document.get("address_name") or "",
        "id": "",
    }


def place_row(document):
    return {
        "name": document.get("place_name") or "",
        "road": document.get("road_address_name") or "",
        "lot": document.get("address_name") or "",
        "id": document.get("id") or "",
    }


def directory_row(place):
    name, address, dong, civic = place
    return dict(name=name, address=address, dong=dong, **({"source": "civic"} if civic else {}))
