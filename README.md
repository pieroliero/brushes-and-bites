# Nancy Real’s Brushes & Bites

[**Open the website ↗**](https://pieroliero.github.io/brushes-and-bites/)

This is the editable static website for Nancy Real’s museum tours, writing and recipe archive. The starting version is the December 2026 V7 design.

## Preview locally

Open a terminal at the repository root. Run the following command and open [the local homepage](http://localhost:8080/) in your browser.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

GitHub Pages serves the root directory of the main branch. The site also works from a domain root. There is no build step.

## Finding the content

- `app.js` renders the pages and contains the art writing, Getty program links, tour request link and selected Instagram reels.
- `data.js` holds the 360 posts and 23 legacy pages from The Kitchen Buzzz.
- `style.css` contains the layout, colors and responsive styles.
- `photos/` contains the archive photographs, `cards/` contains recipe thumbnails and `art/` contains new artwork and reel covers.
- The HTML files include the shared navigation, page titles and footer. Existing post paths are preserved.

Instagram videos open on Instagram. The displayed view counts are a December 2026 snapshot. Tour requests go directly to Art Muse LA.

## Backups

This repository holds the redesigned static site. Keep the original WordPress database, uploads and export in a separate private backup. They are outside this project.
