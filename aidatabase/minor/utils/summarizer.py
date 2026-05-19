def prioritize_files(files):
    priority = []

    for f in files:
        name = f["name"].lower()

        if "readme" in name:
            priority.insert(0, f)
        elif "package.json" in name or "requirements.txt" in name:
            priority.insert(1, f)
        elif "app" in name or "main" in name:
            priority.append(f)
        else:
            priority.append(f)

    return priority[:15]  # limit