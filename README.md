# megatih.github.io

My projects, explorations and interests. A Jekyll blog with its own theme, built and hosted by GitHub Pages at <https://megatih.github.io>.

## Write a post

Add a Markdown file to `_posts` named `YYYY-MM-DD-some-title.md`, then push it to `master`. GitHub builds the site in about a minute.

```yaml
---
title: "The full article title"
subtitle: "One line under the title"
tags: [swift, ios]

# Everything below is optional
description: "One sentence about what the reader will learn or try."
share-title: "An alternative title for search results and shared links"
# last_modified_at: 2026-12-28     # Only when you make a substantial update
short-title: "A shorter title"     # the big lowercase one on the page
section: guides                    # games, apps or guides: the filter buttons
world: mint                        # lavender rose pink periwinkle orchid mint butter peach sky
topic: swift                       # draws a poster with the official logo, see _data/topics.yml
cover-img: /assets/img/photo.jpg   # or use a photo or screenshot as the picture
share-img: /assets/img/share.jpg   # the picture shown when the post is shared
---
```

With none of the optional lines, a post uses its cover image on lavender, or a poster with the "m" if it has no picture.

More control, when you want it: `poster` (a picture to use instead of `cover-img`), `poster-pos` (which part to keep in view, such as `"70% 50%"`), `framed: true` (a coloured mat around a photo), `thumb` (a small version for lists), `blurb` (the home page line) and `cta` (the button, such as `read and play`).

## Add to the portfolio

Put a picture in the folder of its category and push. It appears at `/portfolio/` on its own.

| Folder | Filter button |
|---|---|
| `assets/img/portfolio/ai` | ai images |
| `assets/img/portfolio/3d` | 3d renders |
| `assets/img/portfolio/apps` | apps and games |

- jpg, png, webp, avif and gif all work. Keep each picture under about 8 MB.
- Newest first: name files like `2026-12-21-neon-harbour.webp` and the title becomes "neon harbour".
- Captions, the tool you used, an AI prompt (with a copy button), a link to a post and wide tiles are optional. Add them by file name in `_data/portfolio.yml`.
- For a faster grid, run `python3 tools/portfolio_thumbs.py` before you push (it needs `pip install Pillow`). It makes small copies in a `thumbs` folder, and the viewer still shows your originals.
- Link straight to a picture with `/portfolio/#its-file-name`, or to a category with `/portfolio/#ai`.

## Where things are

| | |
|---|---|
| `_config.yml` | site name, footer links, filter buttons, comments |
| `_data/projects.yml` | the "play, install, explore" cards |
| `_data/topics.yml` | official logos for posters |
| `aboutme.html` | the about page |
| `portfolio.html`, `_data/portfolio.yml` | the portfolio page and its categories and captions |
| `assets/css/site.css` | colours, type and layout |
| `assets/js/site.js` | search, saved posts, resume reading, comfort settings |
| `assets/js/portfolio.js` | the portfolio grid and picture viewer |
| `assets/games`, `cityblock` | the games and the 3D city block, separate from the theme |
| `my-prayer-times` | app page, privacy policy and support. The App Store links to these, so keep their addresses. |

## Preview on a computer

```bash
bundle install
bundle exec jekyll serve
```

## Search visibility

The theme writes the canonical URL, social cards and structured data. Jekyll
generates `/sitemap.xml` and `/robots.txt` on each build. Keep the public
HTML verification codes in `webmaster_verifications` in `_config.yml` after
Google or Bing verifies the site. Use the content value only, never a password
or API key. Empty values are skipped.

After a production build, run `bundle exec ruby tools/check-seo.rb` to check
the generated pages and sitemap.

## Credits

The blog began on [Beautiful Jekyll](https://beautifuljekyll.com) by Dean Attali (MIT, see `LICENSE`), and the RSS feed template still comes from it. Topic logos are from [Simple Icons](https://simpleicons.org). The Lazarus icon is from the [Lazarus project](https://www.lazarus-ide.org).
