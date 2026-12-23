# Kosmotiv Labs

A static, interactive teaser for the lab. Each study pairs a research theme with an animated particle surface. GitHub Pages serves `docs` on `main` without a build step.

Open [the site](https://kosmotiv.ai/) or run `python3 -m http.server 8080 --bind 127.0.0.1 --directory docs` and visit [localhost](http://127.0.0.1:8080/).

Edit [questions.js](docs/questions.js) to change the titles and subtitles or add a question. Each entry in a study’s `questions` list creates a spark. Give it an accessible theme name (`name`) and one short open question (`question`). Keep the list small so the targets stay distinct on phones. The first three positions per study are art-directed in [studies.js](docs/studies.js).

Check these interactions after editing.

- Leave the page idle. Black glints should visit all three stars in shuffled rounds without consecutive repeats, with a new glint every 1.6–2.5 seconds. Ray length and spin should vary slightly. Hover over one star and check that the others still twinkle. Revealing all stars, opening a question or reducing motion should silence the glints.
- One wheel gesture, vertical swipe or Page Down moves one theme. Reverse with Page Up or a swipe down. Check that Agency wraps to Structure and back. The red point on the ring should travel one stop in the same direction. Click the Theme ring to advance.
- On touch, start sideways and then drag up and down without lifting. The sculpture should rotate on both axes and stay on the same theme. Lift and swipe vertically to change themes. With a mouse, drag in any direction. Tab to the sculpture and use the left and right arrow keys to rotate by keyboard.
- Move the pointer across a strand. The orange should follow it. Approach the hidden star to make it sparkle. Click or tap the lab name to toggle all the stars. No floating labels should appear.
- Tap “Theme”, the theme title or its subtitle to toggle a list of the current questions. Only the questions should fade in, to the right of the caption or above it on narrow screens. Check that the sculpture, title and ring keep their size and position throughout. The ring still cycles themes with the list open. Escape and a tap outside dismiss the list.
- Hover over each question to see the matching orange strand and star ease in. Move between questions to check the crossfade, then move away to check the fade out. Reduced motion skips the fades. The questions are plain text. Clicking or tapping them should leave the list open and the sculpture moving.
- A click within 40 CSS pixels of a spark (44 for touch) selects the nearest one. Particles gather into a question, hold for eight seconds and return to the moving surface. Escape, a click away or a study change sends the particles back early, even during assembly. Selecting another star lets the first question dissolve before the next one forms. Keyboard focus also reveals a star and its strand. Enter or Space selects it.
- [lettering.js](docs/lettering.js) samples the rendered words and pairs each particle with a moving point on the selected orange strand. Check the orange text over the densest folds. It stays at the selection while the form moves underneath. In reduced motion the text appears immediately and stays until dismissed.
- Resize the stage without resizing the window. Verify that all three forms stay centered and the stars stay on their strands.
- Check narrow screens and reduced motion in About. Reduced motion keeps studies still and skips the transition.

Manrope and Instrument Serif are served locally. Their SIL Open Font Licenses are in [docs/fonts](docs/fonts).

The current design uses a light palette. The canvas reads the ink and accent variables from the inline styles in [index.html](docs/index.html) at load. Keep the layout and palette in the HTML so a missing stylesheet cannot leave an unstyled 300 × 150 canvas. For a future dark theme, refresh those colors when the theme changes, adapt the Field mark and browser theme color, and check particle density and card contrast on both backgrounds.
