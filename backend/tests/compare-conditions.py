"""Read synthetic browser conditions from stdin. No HTTP endpoints, store, or intake operation."""
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from move_estimate.dto.handoff import read_handoff
from move_estimate.dto.submission import parse_submission
from move_estimate.quotes import calculate, prepare_estimate
from move_estimate.services.intake import validate_consents
from move_estimate.validation import json_dump


def compare(sample):
    record = sample["payload"]
    if record.get("name") != "계약 테스트" or record.get("phone") != "01000000000" or record.get("photos"):
        raise ValueError("Synthetic estimates only")
    command = parse_submission(dict(id="contract-check-without-an-intake", record=record))
    validate_consents(command.record)
    calculated = prepare_estimate(command.record)
    shared = read_handoff(dict(consent=True, conditions=sample["dial"]))
    return {
        "estimate": calculated.record,
        "quote": calculated.quote,
        "preview": calculate(sample["preview"]),
        "dial": shared,
        "dialQuote": calculate(shared),
    }


if __name__ == "__main__":
    assert "move_estimate.storage" not in sys.modules
    for sample in json.load(sys.stdin):
        try:
            print(json_dump(compare(sample)))
        except (RuntimeError, ValueError, AssertionError, TypeError, KeyError) as error:
            print(json_dump({"failure": type(error).__name__}))
