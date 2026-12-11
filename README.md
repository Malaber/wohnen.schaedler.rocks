# Wohnen · Schädler

Static property listings for https://wohnen.schaedler.rocks/.

- `lindenbaum/`: property listing, original photos, print stylesheet and interactive photo gallery.
- `scripts/build.py`: copies listings into `dist/`, optimizes photos without EXIF metadata and creates the messenger preview from the actual cover photo. Original photo blobs remain unchanged in Git.
- GitHub Actions builds PRs and deploys `main` only. In Settings → Pages select GitHub Actions and set custom domain `wohnen.schaedler.rocks`. DNS CNAME `wohnen` → `malaber.github.io.`. Enable HTTPS after certificate issuance.
- Local preview: `python -m pip install Pillow==11.3.0 && python scripts/build.py && python -m http.server --directory dist 8000` (DejaVu fonts required, available on Ubuntu runners).
- Add further listings as root-level folders with an `index.html`; add a link on the root overview.

Before advertising: add confirmed contact details and any required energy certificate details. Costs not yet supplied are explicitly marked open. Photos show the completion stage; kitchen installation is not pictured. No invented floor plan.
