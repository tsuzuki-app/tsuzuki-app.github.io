# Tsuzuki website

Source for the [Tsuzuki website](https://tsuzuki-app.github.io/). The [desktop app](https://github.com/tsuzuki-app/tsuzuki) lives in a separate repository; please report app bugs in its [issue tracker](https://github.com/tsuzuki-app/tsuzuki/issues).

- [`index.html`](index.html): English landing page. The other seven languages live in their own directories.
- [`site.js`](site.js): language navigation, download behavior, and analytics.
- [`ANALYTICS.md`](ANALYTICS.md): analytics setup and event definitions.

The eight HTML pages are served as-is by GitHub Pages. To preview navigation and the demos locally, run `python3 -m http.server 8000` in this directory and open `http://localhost:8000/`. No build step is required.
