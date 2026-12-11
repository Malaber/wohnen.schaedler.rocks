from pathlib import Path
import shutil
from PIL import Image, ImageOps, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
if dist.exists():
    shutil.rmtree(dist)
dist.mkdir()
for name in ("index.html", "CNAME", ".nojekyll"):
    shutil.copy2(root / name, dist / name)
for listing in sorted(root.iterdir()):
    if not listing.is_dir() or not (listing / "index.html").is_file() or listing == dist:
        continue
    target = dist / listing.name
    shutil.copytree(listing, target)
    for path in (target / "images").glob("*.jpg"):
        with Image.open(path) as source:
            image = ImageOps.exif_transpose(source).convert("RGB")
            image.thumbnail((1800, 1800), Image.Resampling.LANCZOS)
            image.save(path, quality=87, optimize=True, progressive=True)
    if listing.name == "lindenbaum":
        cover = target / "images" / "wohnzimmer-balkon.jpg"
        with Image.open(cover) as image:
            photo = ImageOps.fit(image.convert("RGB"), (1200, 430), Image.Resampling.LANCZOS, centering=(.5,.57))
        card = Image.new("RGB", (1200,630), "#383838")
        card.paste(photo, (0,0))
        draw = ImageDraw.Draw(card)
        font_dir = Path("/usr/share/fonts/truetype/dejavu")
        bold = font_dir / "DejaVuSans-Bold.ttf"
        regular = font_dir / "DejaVuSans.ttf"
        draw.rectangle((0,430,1199,437), fill="#efc326")
        draw.text((40,454), "Neubauwohnung am Lindenbaum", font=ImageFont.truetype(str(bold),40), fill="white")
        draw.text((40,508), "68 m²  •  2 Zimmer  •  1.300 € kalt", font=ImageFont.truetype(str(bold),35), fill="#efc326")
        draw.text((40,563), "Balkon  •  Einbauküche  •  Aufzug  •  Stellplatz mit Strom", font=ImageFont.truetype(str(regular),25), fill="white")
        card.save(target / "images" / "social-preview.jpg", quality=91, optimize=True)
        assert len(list((target / "images").glob("*.jpg"))) == 14
        assert (target / "images" / "qr-code.svg").is_file()
print("Static site built in dist/")
