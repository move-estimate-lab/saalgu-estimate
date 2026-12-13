"""Exercise the estimate and handoff contracts without creating a request or sharing a code."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from move_estimate.dto.estimate import read_conditions
from move_estimate.dto.handoff import read_handoff
from move_estimate.dto.pricing import pricing_facts
from move_estimate.quotes import prepare_estimate


def verify():
    washer = dict(name="세탁기", description="워시타워", count=1,
                  selfDisassembly=True, installationStatus="unsure")
    desk = dict(name="책상", description="책상(1600)", count=1, disassemblyStatus="none")
    base = dict(size="11~20평", type="보관이사", storagePacking="포장이사", date="2099-05-08",
                pickupDate="2099-05-10", pickupTime="오전 9시", deliveryTime="오후 4시 이후",
                inventory=[washer, desk])
    for size, packing in (("11~20평", "포장이사"), ("용달(작은 짐)", "일반이사")):
        data = dict(base, size=size, storagePacking=packing)
        assert read_handoff(dict(consent=True, conditions=data)) == data
        record = prepare_estimate(data)
        assert record.record["inventory"] == [washer, desk]
        assert record.record["pickupTime"] == "오전 9시"
        assert record.record["deliveryTime"] == "오후 4시 이후"
        facts = pricing_facts(data)
        assert facts["pickupTime"] != data["pickupTime"] and facts["deliveryTime"] != data["deliveryTime"]
        assert "분해·설치" in record.quote["pendingCosts"]
        assert "도착지 설치 필요 여부와 비용" in record.quote["missing"]
        assert not any("출발지 분해" in cost for cost in record.quote["missing"])
        edited = prepare_estimate(record.record, stored=True, conditions=dict(data, deliveryTime=""))
        assert edited.record["pickupTime"] == data["pickupTime"] and edited.record["deliveryTime"] == ""
        assert record.record["deliveryTime"] == data["deliveryTime"]
        assert (edited.quote["low"], edited.quote["high"]) == (record.quote["low"], record.quote["high"])
        resolved = prepare_estimate(data, stored=True, conditions=dict(data, inventory=[
            dict(washer, installationStatus="none"), desk]))
        assert "분해·설치" not in resolved.quote["pendingCosts"]
        request = prepare_estimate(dict(data, inventory=[
            dict(name="세탁기", description="워시타워", count=1, install=True, disassemblyStatus="unsure")]))
        assert request.record["inventory"][0]["install"]
        assert any("도착지 설치 비용" in line and "출발지 분해 필요 여부" in line
                   for line in request.quote["missing"])
        day = prepare_estimate(dict(data, type=packing, staff="필요해요"))
        assert "deliveryTime" not in day.record
        assert ("pickupTime" in day.record) == (size == "용달(작은 짐)")
    for invalid in (
        dict(deliveryTime="1"*61),
        dict(deliveryTime=10),
        dict(inventory=[dict(washer, install=True)]),
        dict(inventory=[dict(washer, disassemblyStatus="none")]),
        dict(inventory=[dict(desk, workStatus="none")]),
        dict(inventory=[dict(desk, installationStatus="bad")]),
    ):
        try:
            read_conditions(dict(base, **invalid))
        except ValueError:
            continue
        raise AssertionError(invalid)
    print("Storage pickup and delivery, independent origin and destination work, edit and handoff passed")


if __name__ == "__main__":
    verify()
