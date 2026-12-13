import hmac

from ..errors import BookingPriceChanged


def validate_consents(record):
    if not all(record["consents"].get(key) is True for key in ("partner", "contact")):
        raise ValueError()
    if record.get("photos") and record.get("photoConsent") is not True:
        raise ValueError()


def validate_booking(record, quote):
    if "bookingAmount" not in record:
        return
    amount = record["bookingAmount"]
    if (type(amount) is not int or amount <= 0 or record.get("call") is not False
            or quote.get("fixedAmount") != amount):
        raise BookingPriceChanged("booking price is no longer available")


def require_owner(saved_hash, supplied_hash):
    if not saved_hash or not hmac.compare_digest(saved_hash, supplied_hash):
        raise PermissionError()


def correct_contact(record, phone):
    if record["phone"] == phone:
        return record
    return dict(record, phone=phone, verification="none", demoVerified=False)
