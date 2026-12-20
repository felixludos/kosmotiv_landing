# Kosmotiv Labs

A static, interactive teaser for the lab. Each study pairs a research question with a form drawn in real time on a 2D canvas. The shapes are illustrations, not experimental data.

Open [the site](https://felixludos.github.io/kosmotiv_landing/) or run `python3 -m http.server 8080 --bind 127.0.0.1 --directory docs` and visit [localhost](http://127.0.0.1:8080/). There is no build step. GitHub Pages serves the `docs` directory on `main`.

Drag or focus the artwork and use the arrow keys to rotate it. The buttons select a study and pause or resume animation. The site starts paused when the browser requests reduced motion. Check the three studies on a phone and desktop and verify dialog dismissal with Escape after edits.

Manrope and Instrument Serif are served locally. Their SIL Open Font Licenses are in [docs/fonts](docs/fonts).
