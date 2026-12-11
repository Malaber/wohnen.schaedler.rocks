import argparse
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"


def prepare_photos(source, target, project):
    (target / "images").mkdir(parents=True)
    for path in set(project["photos"].values()):
        if not re.fullmatch(r"images/[a-z0-9][a-z0-9-]*\.jpg", path):
            raise ValueError(f"Invalid photo path in {source.name}: {path}")
        with Image.open(source / path) as original:
            image = ImageOps.exif_transpose(original).convert("RGB")
            image.thumbnail((1800, 1800), Image.Resampling.LANCZOS)
            image.save(target / path, quality=87, optimize=True, progressive=True)

    with Image.open(target / project["photos"]["cover"]) as cover:
        preview = ImageOps.fit(cover, (1200, 630), Image.Resampling.LANCZOS, centering=(0.5, 0.57))
        temporary = target / "images" / "social-preview.jpg"
        preview.save(temporary, quality=86, optimize=True)
    digest = hashlib.sha256(temporary.read_bytes()).hexdigest()[:10]
    preview_path = temporary.with_name(f"social-preview-{digest}.jpg")
    shutil.copyfile(temporary, preview_path)
    return preview_path.relative_to(target).as_posix()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--studio", type=Path, default=ROOT / ".expose-studio")
    parser.add_argument("--portable-json", type=Path, help="Write an importable JSON with the first listing's photos embedded.")
    args = parser.parse_args()
    studio = args.studio.resolve()
    if not (studio / "expose" / "website.js").is_file():
        parser.error(f"Exposé Studio checkout missing at {studio}. Pass --studio with its path.")

    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    for name in ("CNAME", ".nojekyll"):
        shutil.copy2(ROOT / name, DIST / name)

    previews = {}
    for config in sorted(ROOT.glob("*/expose.json")):
        project = json.loads(config.read_text(encoding="utf-8"))
        slug = config.parent.name
        previews[slug] = prepare_photos(config.parent, DIST / slug, project)

    command = ["node", str(ROOT / "scripts" / "render.mjs"), str(studio), json.dumps(previews)]
    if args.portable_json:
        command.append(str(args.portable_json.resolve()))
    subprocess.run(command, cwd=ROOT, check=True)
    print("Static site built in dist/")


if __name__ == "__main__":
    main()
