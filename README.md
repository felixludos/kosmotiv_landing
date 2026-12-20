# Kosmotiv Labs

A static, interactive teaser for the lab. Each study pairs a research theme with an animated particle surface. GitHub Pages serves `docs` on `main` without a build step.

Open [the site](https://kosmotiv.ai/) or run `python3 -m http.server 8080 --bind 127.0.0.1 --directory docs` and visit [localhost](http://127.0.0.1:8080/).

Edit [questions.js](docs/questions.js) to change the titles and subtitles or add a question. Each entry in a study’s `questions` list creates a spark. Give it a short theme (`name`), a headline (`question`) and a concrete situation (`example`). Keep the list small so the targets stay distinct on phones. The first three positions per study are art-directed in [studies.js](docs/studies.js).

Check these interactions after editing.

- One wheel gesture, vertical swipe or Page Down moves one study. Reverse with Page Up or a swipe down. Check all three resting forms and their captions.
- Drag sideways to rotate. Tab to the sculpture and use the left and right arrow keys to rotate by keyboard.
- Hover or focus a spark to see its theme. Tap the sculpture away from the sparks to show all themes. A click within 40 CSS pixels of a spark (44 for touch) selects the nearest one. The surface keeps moving while the card stays in place. Dismiss with Escape, the close button or a tap outside.
- Resize the stage without resizing the window. Verify that all three forms stay centered and the orange sparks stay on their strands.
- Check narrow screens and reduced motion in About. Reduced motion keeps studies still and skips the transition.

Manrope and Instrument Serif are served locally. Their SIL Open Font Licenses are in [docs/fonts](docs/fonts).

The current design uses a light palette. The canvas reads the ink and accent variables from the inline styles in [index.html](docs/index.html) at load. Keep the layout and palette in the HTML so a missing stylesheet cannot leave an unstyled 300 × 150 canvas. For a future dark theme, refresh those colors when the theme changes, adapt the Field mark and browser theme color, and check particle density and card contrast on both backgrounds.
