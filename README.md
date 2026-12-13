# Wohnen · Schädler

Static property listings for https://wohnen.schaedler.rocks/.

## Edit the Lindenbaum exposé

- `lindenbaum/expose.json` contains the listing information, image assignments, captions and crop positions. Photo paths refer to original JPEGs in `lindenbaum/images/`.
- `lindenbaum/rundgang.json` holds the apartment model and guided route. `lindenbaum/rundgang.html` places the tour in the web listing and sets its initial view. The build bundles the tour renderer and controls from the Studio checkout.
- To change the tour, import `lindenbaum/rundgang.json` into the [floor planner](https://tools.malaber.de/floor-planner/), choose **Rundgang** and open the POI editor. Export the model back to that file. Unnamed points steer through doors. Each named POI stores the camera direction and a signed pan in degrees. The build checks that the route is clear both with and without furniture. The last unnamed waypoint repeats the opening coordinates for a wide living-room view after the hall. If the opening view changes, refresh the fallback image and its cache key in `rundgang.html`.
- Print and web layout, gallery behavior and the favicon come from [Exposé Studio](https://tools.malaber.de/expose/) in [Malaber/tools](https://github.com/Malaber/tools/tree/main/expose). For shared renderer or layout changes, update the generator commit pinned in the Pages workflow.
- With Node.js 24 and Python installed, run `python -m pip install Pillow==11.3.0`, then `python scripts/build.py --studio /path/to/tools`. To match GitHub Actions, check out the generator commit pinned in `.github/workflows/pages.yml`. Serve the result using `python -m http.server --directory dist 8000`.
- To edit with the browser UI, append `--portable-json /tmp/lindenbaum.json` to the build command and import that JSON into Studio. The portable copy embeds the optimized photos. Save changes to the corresponding fields in the repository JSON.
- Add other listings as root-level folders containing `expose.json` and an `images/` directory. The overview lists them by folder name and uses the first one's photo and facts for link previews.

## Pages deployment

GitHub Actions builds PRs and deploys `main` to GitHub Pages. The build optimizes photos without EXIF metadata and publishes the HTML, optimized assets and static Open Graph metadata. The repository holds the source JSON and original pictures. The root overview and listing have distinct canonical URLs and can reuse the same preview JPEG.

In Settings → Pages, use GitHub Actions as the source, set the custom domain to `wohnen.schaedler.rocks`, and enable HTTPS. The DNS CNAME for `wohnen` points to `malaber.github.io.`.
