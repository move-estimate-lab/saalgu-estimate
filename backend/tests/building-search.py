"""Only synthetic source rows. No SDK, credentials, network calls or real customer details."""
import gzip
import json
import os
from pathlib import Path
import sqlite3
import sys
from tempfile import TemporaryDirectory
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

with TemporaryDirectory() as folder:
    os.environ["QUOTE_DATA"] = folder
    from move_estimate import directory
    from move_estimate.application import api

    apartments = Path(folder) / "homes.jsonl.gz"
    civic = Path(folder) / "offices.jsonl"
    with gzip.open(apartments, "wt", encoding="utf-8") as src:
        for number in ("16", "16-14", "1614"):
            print(json.dumps(["가상주택" + number, "가상구 연습로36길 " + number, "가상동", ["살구빌라"]]), file=src)
        print(json.dumps(["다른주택", "테스트구 연습로36길 16-14", "다른동", []]), file=src)
        print(json.dumps(["거리주택", "가상구 테스트거리 34-16", "다른동", []]), file=src)
    civic.write_text(json.dumps(["가상구청", "가상구 테스트로 11", "", []]))
    # Existing indexes with the previous layout must also be rebuilt.
    with sqlite3.connect(directory.INDEX) as connection:
        connection.execute("CREATE TABLE buildings(old TEXT)")
    connection.close()
    with patch.object(directory, "SOURCE", apartments), patch.object(directory, "CIVIC", civic):
        directory.build()
        initial = directory.INDEX.stat().st_mtime_ns
        directory.build()
        assert initial == directory.INDEX.stat().st_mtime_ns
        directory.INDEX.write_bytes(b"damaged temporary index")
        directory.build()

    for number in ("16", "16-14", "1614"):
        street = "가상구 연습로36길 " + number
        result = api("buildings", {"query": street})
        assert len(result) == 1 and result[0]["address"] == street
    assert not directory.search("연습로36길 16-1")
    assert not directory.search("연습로36길 1")
    assert len(directory.search("연습로36길１６－１４")) == 2
    assert len(directory.search("가상구 살구빌라")) == 3
    assert directory.search("테스트거리 34-16")[0]["name"] == "거리주택"
    assert directory.search("가상구청")[0]["source"] == "civic"
    assert not directory.search(" ") and not directory.search("아파트")
print("PASS exact street sub-numbers, district filters, alias and civic provenance, existing-index upgrade")
