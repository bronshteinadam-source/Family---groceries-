# Family Groceries

One shared weekly grocery list for the whole family — free for everyone,
no app store, no subscriptions.

Built for a family of six who shop once a week:

- **Baseline list, always there.** Your usual groceries (milk, eggs, bread…)
  are shown as checkboxes. Tap one and it's on this week's list; tap again
  to take it off. The baseline is editable and shared.
- **Add anything else.** One-off items ("birthday candles") go in the add box.
- **No duplicates, ever.** If two people add the same thing it shows once —
  matching ignores capitals, spacing and punctuation, and knows common
  Hebrew/English pairs (חלב = milk, ביצים = eggs, עגבניות = tomatoes…).
  Adding a duplicate flashes the existing item and says "Already on the list".
- **Live sync.** Everyone sees changes instantly on their own phone.
- **Check off while shopping**, with quantities (×2) and who added each item.
- **New week** button clears the week; the baseline stays ready.
- **Installable PWA** with an offline shell for supermarket dead zones.
  Hebrew item names render right-to-left correctly (`dir="auto"`).

Plain HTML/CSS/JS, no build step, no frameworks. Backend is Firebase
Realtime Database + Google sign-in on the free **Spark** plan (no credit
card; a family uses a tiny fraction of the free quota).

## Screenshots

<!-- TODO: add screenshots, e.g. docs/screenshot-week.png -->
_Screenshots coming soon._

## Try it in 10 seconds (Demo mode)

Open `index.html` in any browser (or serve the folder:
`python3 -m http.server`). With the placeholder config the app runs in
**Demo mode**: fully working on one device via `localStorage`, badged
"Demo". Add your Firebase config to switch to shared **Live** mode.

## Setup for your family (about 10 minutes, $0)

1. **Create a Firebase project** at
   [console.firebase.google.com](https://console.firebase.google.com) —
   Spark plan, no payment card.
2. **Authentication → Sign-in method → enable Google.**
3. **Realtime Database → Create database** (locked mode is fine).
4. **Publish the security rules:** open `database.rules.json`, replace
   `you@example.com` with the owner's Google email, then paste the file into
   Realtime Database → Rules → Publish. Only the owner and invited members
   can read or write; item shape and lengths are validated.
5. **Invite the family:** in Realtime Database → Data, create
   `access/members` with one child per family member: key = their Google
   email with `.` replaced by `,` (e.g. `mom,example@gmail,com`), value
   `true`. (The owner doesn't need an entry.)
6. **Connect the app:** Project settings → Your apps → Web (`</>`) → register
   the app → copy the config values into `firebase-config.js`, and put the
   six family emails in `ALLOWED_EMAILS`.
7. **Deploy** — either:
   - Firebase Hosting: `npm i -g firebase-tools`, `firebase login`,
     `firebase use --add`, `firebase deploy` → you get
     `https://YOUR_PROJECT.web.app`, or
   - GitHub Pages: push this repo, Settings → Pages → deploy from `main`.
     (Add your Pages domain under Authentication → Settings → Authorized
     domains so Google sign-in works there.)

## How the family installs it

Send everyone the link (WhatsApp works). Each person opens it, signs in
with Google once, then:

- **Android/Chrome:** menu (⋮) → *Add to Home screen* / *Install app*.
- **iPhone/Safari:** Share → *Add to Home Screen*.

From then on it opens like a normal app, with its own icon.

## Privacy

Your list lives in **your own** Firebase project. Only the allowlisted
Google accounts can read or write it (enforced by `database.rules.json`,
not by hiding the config — Firebase web config values are public
identifiers). No analytics, no ads, no third-party trackers. Demo mode
never leaves the device.

## Development

```bash
node test/logic.test.js     # dedupe / normalization / synonym tests
python3 -m http.server      # serve locally, open http://localhost:8000
```

Pure logic (normalization, synonyms, dedupe) lives in `js/logic.js` and is
shared by the browser app and the Node tests. `js/store.js` abstracts
Demo (localStorage) vs Live (Firebase) storage behind one API.

## Roadmap

- [ ] Screenshots + Hebrew UI toggle
- [ ] Categories / store-aisle ordering
- [ ] "Usual quantity" per baseline item
- [ ] Copy list to WhatsApp as text
- [ ] Price / store notes per item

## License

[MIT](LICENSE) © 2026 Adam Bronshtein. Fork it, plug in your own free
Firebase project, and run it for your family.
