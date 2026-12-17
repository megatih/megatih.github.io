# megatih.github.io

My projects, explorations and interests. A Jekyll blog with its own theme, built and hosted by GitHub Pages at <https://megatih.github.io>.

## Write a post

Add a Markdown file to `_posts` named `YYYY-MM-DD-some-title.md`, then push it to `master`. GitHub builds the site in about a minute.

```yaml
---
title: "The full title, used by search engines"
subtitle: "One line under the title"
tags: [swift, ios]

# Everything below is optional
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

## Where things are

| | |
|---|---|
| `_config.yml` | site name, footer links, filter buttons, comments |
| `_data/projects.yml` | the "play, install, explore" cards |
| `_data/topics.yml` | official logos for posters |
| `aboutme.html` | the about page |
| `assets/css/site.css` | colours, type and layout |
| `assets/js/site.js` | search, saved posts, resume reading, comfort settings |
| `assets/games`, `cityblock` | the games and the 3D city block, separate from the theme |
| `my-prayer-times` | app page, privacy policy and support. The App Store links to these, so keep their addresses. |

## Preview on a computer

```bash
bundle install
bundle exec jekyll serve
```

## Credits

The blog began on [Beautiful Jekyll](https://beautifuljekyll.com) by Dean Attali (MIT, see `LICENSE`), and the RSS feed template still comes from it. Topic logos are from [Simple Icons](https://simpleicons.org). The Lazarus icon is from the [Lazarus project](https://www.lazarus-ide.org).
