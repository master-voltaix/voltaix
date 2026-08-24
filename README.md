# Voltaix Media — Holding Company Website

Static site. No build step, no dependencies. Open `index.html` or serve the folder.

```bash
python -m http.server 4173
```

## Structure

```
index.html              all markup, one page
assets/css/styles.css   design system + all sections (numbered blocks)
assets/js/main.js       nav, globe canvas, reveals, counters, form
assets/favicon.svg
```

## Sections

| # | Section | Ground |
|---|---------|--------|
| — | Hero — rotating wireframe globe, animated word rotator | dark |
| 01 | About — story, 2017 → 2022 → today timeline, founder quote | dark |
| 02 | What we do — five verticals | light |
| 03 | Numbers — group fact sheet | dark |
| 04 | Contact — split panel + form | split |

## Design tokens

All in `:root` at the top of `styles.css`. The ones you'll actually touch:

- `--volt: #ff3d14` — the single accent. Used sparingly on purpose.
- `--shell: 2100px` — max content width.
- `--ink` / `--paper` — the two grounds.
- Type: **Archivo** (variable width axis, `font-variation-settings: "wdth"`) + **IBM Plex Mono** for all meta labels.

## Wiring up the contact form

The form currently validates and shows a local success message. To make it actually send,
add an action to the `<form>` in `index.html` (~line 300):

```html
<form class="form" id="contact-form" action="https://formspree.io/f/YOUR_ID" method="POST" novalidate>
```

`main.js` detects the `action` attribute and lets the browser post natively — validation still runs first.

## Before launch

- [ ] Replace `info@voltaixmedia.com` and `partnerships@voltaixmedia.com` with real addresses
- [ ] Wire the form endpoint (above)
- [ ] Add an OG share image (`og:image` meta is not set yet)
- [ ] Swap `assets/favicon.svg` for the final logo mark

## Notes

- The hero globe is drawn on `<canvas>`; it pauses when scrolled off-screen and when the tab is hidden.
- The rotator words in `main.js` must stay short — a longer token wraps the headline and makes the block jump.
- `prefers-reduced-motion` is fully respected: animation stops, counters jump to final values.
