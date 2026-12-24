# Curry Pot

Website for a daily curry point. Plain HTML, CSS and JavaScript, no build step.
Live at https://legaleagles.github.io/CurryPot/ (GitHub Pages, `main` branch, root).

## For the shop owner
Open `https://legaleagles.github.io/CurryPot/#kitchen`. No password and no GitHub token.

1. Set each pot: full, half, last few, finished or not cooking today. Set the price.
2. Tap a dish to change its photo, drawing, name, rating, portion and spice.
3. Tap **Send today's menu**. Send the link to customers, or put the picture on WhatsApp status.

Changes are saved on that phone only. The link carries the dishes, prices and times.
It does not carry the owner's own photos or WhatsApp number.

## Changing the website for everyone
In the kitchen, tap **Send menu file** and commit the file here as `menu-today.json`.
Photos, shop details and the WhatsApp number are inside it.

## Files
- `index.html`, `assets/app.js`, `assets/style.css`: shop and kitchen
- `assets/pots.js`: the dish drawings
- `assets/data.js`: sample menu. Do not edit it after launch, because shared links depend on it.
- `menu-today.json`: the menu the website shows

## Not secured yet
Anyone can open the kitchen, but they only change their own phone, never the website.
Next step: a small server that checks a password and saves the menu for everyone.
