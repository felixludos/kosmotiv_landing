# Kosmotiv Labs

A static, interactive teaser for the lab. Each study pairs a research question with a form drawn in real time on a 2D canvas. The shapes are illustrations.

Open [the site](https://felixludos.github.io/kosmotiv_landing/) or run `python3 -m http.server 8080 --bind 127.0.0.1 --directory docs` and visit [localhost](http://127.0.0.1:8080/). There is no build step. GitHub Pages serves the `docs` directory on `main`.

Scroll, swipe vertically or use Page Down and Page Up to move between studies. Drag horizontally or focus the canvas and use the left and right arrow keys to rotate it. The small red points follow the contours. From the initial angle, some briefly form a K about seven seconds after loading and every 22 seconds thereafter.

Check all three captions in both directions, vertical touch scrolling over the artwork, and Escape to dismiss About. With reduced motion enabled in the browser or the About panel, the page changes studies without spinning or playing the ambient animation.

Manrope and Instrument Serif are served locally. Their SIL Open Font Licenses are in [docs/fonts](docs/fonts).
