"""The lifetime and reuse policy are independent of storage and payload encoding."""
from dataclasses import dataclass


@dataclass(frozen=True)
class LinkPolicy:
    lifetime_seconds: int
    single_use: bool


_policies = {
    "family": LinkPolicy(24 * 60 * 60, single_use=False),
    "resume": LinkPolicy(30 * 60, single_use=True),
}


def link_policy(kind):
    if not isinstance(kind, str) or kind not in _policies:
        raise ValueError("invalid link kind")
    return _policies[kind]
