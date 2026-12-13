"""Failures shared between application use cases and their transports."""


class BookingPriceChanged(ValueError):
    """The quoted rate cannot be booked at the supplied amount."""


class StorageUnavailable(RuntimeError):
    """The temporary store or public address index could not be read or updated."""
