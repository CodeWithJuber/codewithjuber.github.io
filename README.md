# Juber Shaikh

JuberOS runs in the browser. Opening `index.html` directly uses hash links. Use the
GitHub Pages build to test links such as `/terminal/` and `/lab/visibility/`.
Hikmah Design OS is at `/hikmah-design-os/`.

## Build and preview

With Node and Jekyll available, run the following from the repository root.

```sh
node _tools/sync-pages.cjs
jekyll build --safe
python3 -m http.server 8766 --bind 127.0.0.1 --directory _site
```

After changing the app scripts, styles or page catalog, regenerate and keep
`_data/bundles.json`, the `_views` files and sitemap. The script reads the
asset tags in `index.html`. Pages uses fingerprinted CSS and JavaScript for
the desktop and loads the project and research tools on first use.
The window layout supplies page-specific sharing metadata before JavaScript runs.
Personal views are marked noindex. Notes and folder names never enter generated
pages. The Calendar build timestamp comes from Jekyll's `site.time`.

## Data and interaction

- The first visit offers Recruiter, Client and Developer views. Skip or change
  this choice in Settings → General. Clicking the cat starts a five-stop tour.
  Select the shortcut hint, right-click on desktop or hold an icon on a phone.
- Terminal accepts a fixed set of browser commands. Try `whoami`, `skills`,
  `open research` and `hire`. The shell never executes code or system commands.
- Share a selected point from Math Lab with the link button. In this example
  A(n) counts visible lattice points and ΔA is its change from the previous grid.
  The Mizan letter mapping is an approximate transliteration exercise.
- Open the shield to inspect evidence, implementation files and decisions.
  Try `verify forgekit` in Terminal. The Mizan Research Atlas links three
  example forms to the Quranic Arabic Corpus. Math Lab can turn text into
  a print with a reproducible seed. Only the artwork is saved on request.
- ForgeKit links each number to its public source. A failed request can show
  a dated value from the same query for up to 24 hours. A new UTC day changes
  the PR query. Calendar groups the latest 100 public GitHub events over 28
  days ending on the newest matching event. This sample excludes private work.
  A failed refresh can reuse a dated sample for up to 24 hours.
  Hostlelo's status page requires a customer login.
- Projects fetches the 30 most recently pushed public repositories from the
  [GitHub API](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user).
  Results are cached for 15 minutes. Open `#work/repos` to filter, sort or refresh.
  An unavailable API leaves the last successful results and their timestamp visible.
- The four demos run locally. Edited inputs last until the tab reloads. Mizan
  simulates permissions and Mizan Mind uses arithmetic and keyword rules.
- Notes, folders, favorites, drawings, recent apps, scores and preferences use
  local browser storage. Deleting a folder moves its nested notes and folders
  to Trash for restoration. Emptying Trash is permanent. No device files change.
- Switch between Pop-up and Full page from the title bar or with Alt + Enter.
  Drag the lower-right corner on a wide desktop or focus it and use the arrow
  keys. Double-click the corner or press Home there to reset the size.

## JuberOS settings

Open the sliders in the menu bar or in the full-page or phone toolbar. The
keyboard shortcut is Ctrl + comma (Command + comma on Mac). Search the nine
categories or use the sidebar or the phone category picker. Changes take effect
immediately. Only JuberOS changes, and the browser keeps each device’s choices.

- General controls the layout and startup app. A direct link always wins. The
  last-app option needs recent history. Pausing history switches that startup
  option to Home and hides existing entries until history is enabled again.
- Appearance, Wallpaper and the app controls change the accent, background,
  icons and default window view. Wallpaper uploads are resized locally. Browser
  storage limits apply. Removing an image is separate from restoring defaults.
- Mouse and touch options follow the layout. A game pauses when Settings opens.
  Control game and interface sounds separately. Reduced motion follows the device
  even if the extra JuberOS reduction is off.
- Privacy & data can stop automatic repository requests. The Refresh button in
  Projects still works. Restoring default settings keeps personal data.
  The Privacy inspector tracks active project requests and estimated storage,
  exports notes and drawings as JSON and offers confirmed local deletion.
  The backup can contain private notes, including items in Trash.

## Hosting

`node _tools/response-headers.cjs` prints one Cloudflare response header rule
for the portfolio's HTML routes. It does not publish a rule. Append it to the
zone's existing `http_response_headers_transform` phase, preserving other
rules. Test the homepage, a direct project URL and the existing HTTPS redirect.
The initial HSTS policy covers only the apex host for one day. The deployment
must continue serving HTTPS throughout this period. Confirm the response with
`curl -Is https://jubershaikh.com/work/forgekit/`. The frame restriction only
takes effect as a response header.

## Browser checks

Run `npm ci`, then `npx playwright install chromium` and `npm test` for direct-file
playback. To use an existing Chrome installation, set `CHROME_CHANNEL=chrome`.

For the built site, set `JUBEROS_URL` to the local preview root including the trailing
slash, then run `npm test`. This also exercises failed downloads and retries. To test
WebKit, run `npx playwright install webkit` and set `WEBKIT=1`.
