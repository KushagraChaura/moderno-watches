# MODERNO — Design-Led Timepieces

A multi-page static website showcasing a fictional design-led watch brand. Built with plain HTML, CSS, and vanilla JavaScript — no build step or dependencies.

## Pages

- `index.html` — Home (hero, value strip, categories, featured watches, brand teaser, newsletter)
- `shop.html` — Full collection with occasion + series filters and a comparison table
- `product.html` — Single product detail page (driven by `?id=`)
- `about.html` — Brand story and stats
- `contact.html` — Contact details and form

## Project structure

```
moderno-watches/
├── index.html
├── shop.html
├── product.html
├── about.html
├── contact.html
└── assets/
    ├── styles.css   # All shared styling
    ├── products.js  # Product catalogue (single source of truth)
    └── app.js       # Shared nav/footer/cart/modal injection + logic
```

## Features

- Shared navigation, footer, cart drawer, and quick-view modal injected on every page via `app.js`
- Product data lives in one array (`products.js`) and feeds every grid, the compare table, and product pages
- Shopping cart with quantity controls and totals, persisted across pages via `localStorage`
- Filter watches by occasion (Casual / Formal / Sport / Dress) and series
- Responsive layout with a mobile hamburger menu
- No dependencies — open any `.html` file directly in a browser

## Running locally

Just open `index.html` in your browser, or serve the folder with any static server:

```bash
npx serve .
```
