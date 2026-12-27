def visible(items):
    return [item for item in items if item.get("active", True)]
