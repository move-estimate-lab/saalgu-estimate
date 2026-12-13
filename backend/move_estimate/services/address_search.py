def unique_locations(rows):
    """Keep road-address results first and preserve distinct places in the same building."""
    result = []
    seen = set()
    for row in rows:
        identity = (row["name"], row["road"], row["lot"])
        if not (row["road"] or row["lot"]) or identity in seen:
            continue
        seen.add(identity)
        result.append(row)
    return result
