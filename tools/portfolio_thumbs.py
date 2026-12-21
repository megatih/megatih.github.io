#!/usr/bin/env python3
"""Make small copies of portfolio pictures so the grid loads fast.

For every picture in assets/img/portfolio/<folder>/ this writes
assets/img/portfolio/<folder>/thumbs/<name>.webp, 900 pixels wide at most.
The grid uses the small copy and the viewer still shows your original.
Pictures that already have an up-to-date small copy are skipped, and small
copies whose original is gone are removed.

    pip install Pillow
    python3 tools/portfolio_thumbs.py

It also warns about originals over 8 MB, which load slowly in the viewer.
"""
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("This needs Pillow. Install it with: pip install Pillow")

ROOT = Path(__file__).resolve().parent.parent / "assets" / "img" / "portfolio"
KINDS = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"}
WIDTH = 900
BIG = 8 * 1024 * 1024


def main():
    if not ROOT.is_dir():
        sys.exit(f"No portfolio folder at {ROOT}")
    made = kept = gone = 0
    for folder in sorted(p for p in ROOT.iterdir() if p.is_dir()):
        thumbs = folder / "thumbs"
        originals = {}
        for pic in sorted(folder.iterdir()):
            if pic.is_file() and pic.suffix.lower() in KINDS:
                originals[pic.stem] = pic
        for stem, pic in originals.items():
            if pic.stat().st_size > BIG:
                print(f"  big: {pic.relative_to(ROOT)} is {pic.stat().st_size / 1048576:.1f} MB")
            out = thumbs / f"{stem}.webp"
            if out.exists() and out.stat().st_mtime >= pic.stat().st_mtime:
                kept += 1
                continue
            thumbs.mkdir(exist_ok=True)
            with Image.open(pic) as im:
                im = ImageOps.exif_transpose(im)
                im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
                if im.width > WIDTH:
                    im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
                im.save(out, "WEBP", quality=82, method=6)
            made += 1
            print(f"  made: {out.relative_to(ROOT)}")
        if thumbs.is_dir():
            for t in thumbs.glob("*.webp"):
                if t.stem not in originals:
                    t.unlink()
                    gone += 1
                    print(f"  removed: {t.relative_to(ROOT)}")
    print(f"Done: {made} made, {kept} already up to date, {gone} removed.")


if __name__ == "__main__":
    main()
