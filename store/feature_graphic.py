"""Draw the 1024x500 Google Play feature graphic from store/brand.json and the app icon."""
import json, pathlib, sys
from PIL import Image, ImageDraw, ImageFont
here = pathlib.Path(__file__).parent; b = json.loads((here / "brand.json").read_text())
out = sys.argv[1] if len(sys.argv) > 1 else str(here / "play-feature-graphic.png")
def font(size, bold):
    for p in (["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"] if bold else ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]):
        if pathlib.Path(p).exists(): return ImageFont.truetype(p, size)
    return ImageFont.load_default(size)
im = Image.new("RGB", (1024, 500), tuple(b["bg"])); d = ImageDraw.Draw(im)
icon = Image.open(here.parent / b["icon"]).convert("RGBA").resize((260, 260), Image.LANCZOS)
mask = Image.new("L", (260, 260), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, 259, 259], 58, fill=255)
im.paste(icon, (64, 120), mask)
d.text((370, 150), b["name"], font=font(58, True), fill=(255, 255, 255))
y = 236
for line in b["tagline"]:
    d.text((372, y), line, font=font(30, False), fill=tuple(b["fg"])); y += 44
d.rectangle([372, 130, 372 + 64, 136], fill=tuple(b["accent"]))
im.save(out); print("feature graphic", out)
