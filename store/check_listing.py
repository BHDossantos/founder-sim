"""Check the store listing text against Apple's and Google's limits and a few banned phrases."""
import pathlib, sys
root = pathlib.Path(__file__).parent / "fastlane" / "metadata"
limits = {"name.txt": 30, "subtitle.txt": 30, "promotional_text.txt": 170, "description.txt": 4000,
          "keywords.txt": 100, "release_notes.txt": 4000,
          "title.txt": 30, "short_description.txt": 80, "full_description.txt": 4000}
# Other companies' names in keywords break App Store guideline 2.3.7.
trademarks = ["idealista", "fotocasa", "zillow", "habitaclia"]
banned = ["unlock", "elevate", "game-changer", "seamless", "leverage", "delve", "revolutionize"]
bad = 0; n = 0
for f in sorted(root.rglob("*.txt")):
    lim = limits.get(f.name)
    if lim is None: continue
    t = f.read_text(encoding="utf-8").strip(); n += 1
    if not t: print(f"{f}: empty"); bad += 1
    if len(t) > lim: print(f"{f}: {len(t)} chars, limit {lim}"); bad += 1
    if f.name == "keywords.txt" and ", " in t: print(f"{f}: no spaces after commas"); bad += 1
    if f.name == "keywords.txt":
        for tm in trademarks:
            if tm in t.lower(): print(f"{f}: names another company ('{tm}')"); bad += 1
    for b in banned:
        if b in t.lower(): print(f"{f}: uses '{b}'"); bad += 1
print(f"{n} listing files checked, {bad} problems"); sys.exit(1 if bad else 0)
