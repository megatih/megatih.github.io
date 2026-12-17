# Project Context: Megat's Website (Jekyll)

## Project Overview
This project is a personal static website for **Megat Iskandar Hashim Bin Ismail**, hosted on GitHub Pages (`megatih.github.io`). It is built using [Jekyll](https://jekyllrb.com/) with its own custom theme, which lives in this repository. See `README.md` for the post settings.

The site features a blog, an "About Me" section, and links to various social media profiles.

## Building and Running

### Prerequisites
*   Ruby
*   Bundler

### Commands
*   **Install Dependencies:**
    ```bash
    bundle install
    ```
*   **Run Local Server:**
    ```bash
    bundle exec jekyll serve
    ```
    The site will be available at `http://localhost:4000`.

## Development Conventions

### Content Management
*   **Blog Posts:**
    *   Located in `_posts/`.
    *   Filename format: `YYYY-MM-DD-title.md` (e.g., `2025-10-29-setting-up-ubuntu.md`).
    *   **Front Matter:** Must include `title`, `subtitle`, and `tags`. Optional: `short-title`, `section`, `world`, `topic`, `poster`.
*   **Pages:**
    *   Located in the root directory (e.g., `aboutme.html`).
    *   **Front Matter:** Must include `layout: page` and `title`.

### Configuration
*   **Main Config:** `_config.yml` controls the site name, footer links, filter sections and comments.
*   **Theme:** Styles are in `assets/css/site.css` and behaviour is in `assets/js/site.js`.

### Assets
*   **Images:** Store in `assets/img/`.
*   **CSS/JS:** Located in `assets/css/` and `assets/js/`.

### Key Directories
*   `_layouts/`: HTML templates (`base`, `home`, `post`, `page`).
*   `_includes/`: Reusable HTML snippets (e.g., `header.html`, `footer.html`, `art.html`).
*   `_data/`: `projects.yml` (home page showcase) and `topics.yml` (official logos for posters).
