from ..contracts import SUMMARY_PLAN


def staff_summary(row):
    return dict(
        id=row["id"], created=row["created"], status=row["status"], call=bool(row["call"]),
        **({"bookingAmount": row["booking_amount"]} if row["booking_amount"] else {}),
        service=row["type"],
        plan={key: row[key] for key in SUMMARY_PLAN},
    )


def staff_detail(snapshot, invalid_legacy_checks=()):
    # The status and contact come from the same read as the stored intake.
    return dict(snapshot.record, reviewed=snapshot.reviewed, status=snapshot.status,
                consultation=snapshot.consultation,
                **({"invalidLegacyChecks": sorted(invalid_legacy_checks)} if invalid_legacy_checks else {}))
