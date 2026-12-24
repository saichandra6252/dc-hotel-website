# DC Hotel & Resort website

Static HTML, CSS and JavaScript. No build step. Deploy this folder to Vercel.

## Before launch

1. **Requests:** set `HOTEL_WHATSAPP` at the top of `script.js`. Until then the forms tell guests nothing was sent.
2. **Domain:** replace `YOUR-DOMAIN.com` in `index.html`, `privacy.html`, `robots.txt` and `sitemap.xml`.
3. **Contact details:** replace the phone (`+91 40 2345 6789` and `+914023456789`) and the email (`reservations@dchotel.example`) in `index.html` and `privacy.html`.
4. **Address:** the site has none. Add it to the footer and to the hotel schema in `index.html`, and put the city in the page title.
5. **Hotel to confirm:** room rates, guest limits, restaurant hours and seatings, which rooms include transfers, and the claims "28 villas", "42m heated pool" and "24/7 butler".
6. **Tax:** the estimate adds 18% GST to the room only. Ask a CA about the extras.
7. **Photos:** replace the stock photos.
8. **Privacy policy:** `privacy.html` is a draft. Have a lawyer check it against the DPDP Act, including how long records are kept.
9. **Go live:** remove "Illustrative hospitality concept." from the footer, then delete the `noindex` line in `index.html` and `privacy.html`. Google will not list the site until that line is gone.

## Upkeep

- **Prices:** edit `data-rate` and `data-inr` in `index.html`, plus the rupee text beside them.
- **Dollar rate:** update `USD_RATE` in `script.js` monthly. Bills are in rupees.
- **Button contrast:** set `--gold-btn: #86682F` in `styles.css` for accessible gold buttons.

Never insert guest input with `innerHTML`. Use `textContent`.
