"""Fail unless every screenshot has the exact pixel size its store slot needs."""
import struct, sys, pathlib
want = {"ios-6.9": (1320, 2868), "ios-6.5": (1284, 2778), "ipad-13": (2064, 2752), "play-phone": (1080, 1920)}
root = pathlib.Path(sys.argv[1]); bad = 0; n = 0
for d, size in want.items():
    files = sorted((root / d).glob("*.png"))
    if not files: print(f"{d}: no screenshots"); bad += 1
    for f in files:
        w, h = struct.unpack(">II", f.read_bytes()[16:24]); n += 1
        if (w, h) != size: print(f"{f}: {w}x{h}, want {size[0]}x{size[1]}"); bad += 1
fg = root / "play-feature-graphic.png"
if fg.exists():
    w, h = struct.unpack(">II", fg.read_bytes()[16:24])
    if (w, h) != (1024, 500): print(f"{fg}: {w}x{h}, want 1024x500"); bad += 1
print(f"{n} screenshots checked, {bad} problems"); sys.exit(1 if bad else 0)
