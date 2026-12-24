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

## Pictures
Each dish can use a drawing or the owner's own picture, such as a square poster from MeiGen.
Pictures are never cropped in the big view. **Copy AI picture prompt** on a dish gives ready text to paste into the picture maker.

## Customer feedback
1. A customer taps **Rate your food**, gives stars per dish and sends it on WhatsApp.
2. The owner taps the link in that message. The feedback opens in the kitchen as waiting.
3. The owner chooses **Post**, **Keep private** or **Delete**, and can reply to posted ones.

Posted reviews go out with the next menu link, and with the menu file for the main website.
Private feedback still counts in the star average, so the rating stays honest. Deleted feedback does not count.
Feedback is kept on the owner's phone.

## Changing the website for everyone
In the kitchen, tap **Send menu file** and commit the file here as `menu-today.json`.
Photos, shop details and the WhatsApp number are inside it.

## The look
Controls are things from a curry kitchen: gas stove knobs choose the meal, a masala box filters dishes,
a pressure cooker counts people, and a shop shutter closes the page. In the kitchen, each dish has its own gas knob.

## Files
- `index.html`, `assets/app.js`, `assets/style.css`: shop and kitchen
- `assets/pots.js`: the dish drawings
- `assets/data.js`: sample menu. Do not edit it after launch, because shared links depend on it.
- `menu-today.json`: the menu the website shows

## Not secured yet
Anyone can open the kitchen, but they only change their own phone, never the website.
Next step: a small server that checks a password and saves the menu for everyone.
