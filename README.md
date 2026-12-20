# Kosmotiv Labs

A static, interactive teaser for the lab. Each study pairs a research theme with an animated family of curves. GitHub Pages serves `docs` on `main` without a build step.

Open [the site](https://kosmotiv.ai/) or run `python3 -m http.server 8080 --bind 127.0.0.1 --directory docs` and visit [localhost](http://127.0.0.1:8080/).

Edit [questions.js](docs/questions.js) to change the titles and subtitles or add a question. Each entry in a study’s `questions` list creates a spark. Give it a short theme (`name`), a headline (`question`) and a concrete situation (`example`). Keep the list small so the targets stay distinct on phones. The first three positions per study are art-directed in [studies.js](docs/studies.js).

Check these interactions after editing.

- One wheel gesture, vertical swipe or Page Down moves one study. Reverse with Page Up or a swipe down. Check all three resting forms and their captions.
- Drag sideways to rotate. Tab to the sculpture and use the left and right arrow keys to rotate by keyboard.
- Hover or focus a spark to see its theme. Tap the sculpture to show all themes. Select a spark to open its question, then dismiss with Escape, the close button or a tap outside.
- Check narrow screens and reduced motion in About. Reduced motion keeps studies still and skips the transition.

Manrope and Instrument Serif are served locally. Their SIL Open Font Licenses are in [docs/fonts](docs/fonts).
