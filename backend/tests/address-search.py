"""Provider contract checks with synthetic fixtures only."""
from unittest.mock import patch
from move_estimate.application import api

road = "서울 가상로 1"
lot = "서울 가상동 1"
with patch.dict("os.environ", {"MOVE_ESTIMATE_KAKAO_REST_KEY": ""}):
    assert api("address-search", {"query": "가상"}) == {"provider": "postcode"}
with patch.dict("os.environ", {"MOVE_ESTIMATE_KAKAO_REST_KEY": "fixture-only"}):
    assert api("address-search", {"query": ""})["provider"] == "local"
    addresses = {"meta": {"is_end": True}, "documents": [
        {"road_address": {"address_name": road, "building_name": "가상빌딩"}, "address": {"address_name": lot}}
    ]}
    place = {"place_name": "가상빌딩", "address_name": lot, "road_address_name": road, "id": "1"}
    places = {"meta": {"is_end": False}, "documents": [place, dict(place, place_name="가상상점")]}
    with patch("move_estimate.providers.kakao_local.search", side_effect=[addresses, places]) as search:
        reply = api("address-search", {"query": " 가상 ", "page": 2})
        assert [call.args for call in search.call_args_list] == [("address", "가상", 2), ("keyword", "가상", 2)]
        assert [p["name"] for p in reply["places"]] == ["가상빌딩", "가상상점"]
        assert reply["places"][1] == {"name": "가상상점", "road": road, "lot": lot, "id": "1"}
        assert reply["more"] is True
    with patch("move_estimate.providers.kakao_local.search", side_effect=RuntimeError):
        assert api("address-search", {"query": "가상"})["provider"] == "postcode"
for bad in ({"query": "" ,"page": 0}, {"query": "a" * 101}, {"query": ["a"]}):
    try:
        api("address-search", bad)
    except ValueError:
        pass
    else:
        raise AssertionError("invalid input accepted")
print("PASS local provider contract, deduplication, no-key and provider-error fallback")
