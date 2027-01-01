# anthology.

A personal media room for film & TV, books, music, and video games. Everything in the room is drawn in code as actual Three.js 3D geometry, with an optional 16-bit low-resolution presentation, consistent pixel-style interface typography, and a coded SVG fallback; the old reference image is retained in assets only for design reference.

## Start your room

```bash
python3 serve.py
```

Open **http://127.0.0.1:8000**. Click the bookshelf, DVD deck, CD tower, Xbox, or either monitor, or click the collection sticky note beside the Xbox. Click the nearby notepad to add an entry or edit ratings right from the site. The local server writes JSON into the associated content folder and regenerates its index automatically. It binds to loopback only and doesn't commit or push to GitHub.

- Books become individual colored spines on two shelves.
- Films and TV build an inward-angled, irregular vertical pile immediately left of the CD tower; games build a similar pile immediately right of the Xbox. The camera returns to the single centered desk view. All logged items remain available via the monitors. Games use the widescreen monitor; films/TV use the portrait monitor list. Click media for camera focus animations: books and CDs fly onto the green mat, open, and are viewed overhead with editable details on their surfaces; games and films fill their respective monitor screens with an inline list and a Back to Room control.
- Albums fill the physical CD rack. Browse the collection with Previous/Next or arrow keys for the jewel-case flip effect.
- The fixed six-poster collage, slatted wood wall are decorative only. Three illustrated personal memories are clickable; cycle between the pictures, which stay in the fixed 16-bit style. Poster artwork is independently rasterized in each selected room mode; all six posters use the user-provided reference textures to preserve the original figure proportions. Blank spaces remain for future artwork.
- Click the floor-standing orange dome lamp or warm monitor bar to switch each individually, or use Lights in the small sun dial to toggle all fixtures and ambient lighting together. The dial also opens render (16-bit / default 32-bit-inspired / smooth 3D), and screen controls. The sticky note displays live counts and opens overhead for browsing; the logging notebook also opens with a top-down camera transition. Use **Preview** and **Max preview** to test a filled room. The desk has a small woven floor rug, an open Diet Coke can, and slow, intermittent vapor from the coffee mug. Hover over physical items for a warm highlight and title. Preview entries are fictional and never saved.
- Four colored sticky notes stand for To read, To watch, To listen, and To play. Click a note to add future titles, remove them, or prefill a completed-media log. Planned titles stay separate from your completed collection, save in the current browser, and are included in the JSON export/import.
- Use the gear control for year filtering and backup/import/export. Choose a year to view logs from that year, or All time. Entries without dates remain visible under All time.

## Manual entry (optional)

Add one JSON file to `content/books/`, `content/movies/`, `content/music/`, `content/games/`:

```json
{
  "title": "Title",
  "creator": "Author, artist, director or studio",
  "year": 2027,
  "date": "2027-01-01",
  "rating": 4,
  "color": "#17616d",
  "cover": "assets/covers/title.jpg",
  "notes": "My thoughts"
}
```

For plain static hosting, run `python3 scripts/update_indexes.py` before publishing. The original book schema with an `author` is still supported. A missing cover, year or rating is fine. Place your own cover art in assets (or use an allowed HTTPS image link). Don't add media you don't want publicly visible to a public repository.

## Static hosting / cross-device backup

The same page works on GitHub Pages or `python3 -m http.server 8000` without any server. New entries and ratings save to that browser's localStorage (the same browser/origin); they do **not** change the GitHub repo. Export/import a JSON collection to back up or move your entries. Open the local server and import to write those entries into the repository. Existing file entries are merged by category and ID. For multi-device live syncing, a backend/authentication would be a later feature. No cloud service or paid subscription is required.

## Files
- `three-room.js`: perspective 3D renderer, physical furniture, procedural textures, animations and pixel mode.
- `room.js`: fallback interactive SVG geometry and original vector wall art.
- `vendor/`: pinned Three.js r180 modules (MIT) and Pixelify Sans (OFL) via Fontsource; licenses included.
- `script.js`: collection loader, dialogs, year filters, local/browser storage, ratings.
- `style.css`: responsive styling, animations, reduced motion.
- `serve.py`: opt-in local write API.
- `scripts/update_indexes.py`: static manifest generation.

### Private phone and desktop sync (Cloudflare Workers, free plan)

Local development still uses the Python server. Hosted mode uses the same room,
with an authenticated Worker and a separate **private** GitHub data repository.
Build command: `node scripts/build-cloud.mjs`. Deploy command: `npx wrangler deploy`.
Connect the site repository's main branch, disable preview builds, and protect
**all traffic** using Cloudflare Access with an exact email policy.

Set the following Worker runtime variables in the Cloudflare dashboard (not in
Git, and not build variables):
- `OWNER_EMAIL`: exactly the email permitted by the Access policy.
- `CF_ACCESS_TEAM_DOMAIN`: the HTTPS Cloudflare Access team domain
  (for example `https://your-team.cloudflareaccess.com`).
- `CF_ACCESS_AUD`: the Access application's audience tag.
- `GITHUB_REPO`: the private repository's owner/name, e.g. `jfleege/anthology-data`.
- `GITHUB_TOKEN`: **encrypted secret**, a fine-grained GitHub token scoped only
  to the private data repository (Contents read/write). Never paste it in chat
  or put it in browser code, a commit, build logs, or a plaintext setting.

Initialize the private repository (e.g. with README) before first use.
The Worker denies all requests without a valid signed Cloudflare Access token
from the configured team and audience, with the exact owner email. GitHub must
confirm each save before the UI reports success. Concurrent edits use GitHub's
file SHA to retry safely. Export from the local room and import once into the
private hosted room to migrate your entries and lists; no demo entries are saved.
Personal wall and tabletop photo paths `assets/memories/memory-[1-5].jpg` are read only from the
private data repository if you explicitly upload them there. They are excluded
from the public site's build and commits. The GitHub token stays server-side.

Run `node --test cloud/worker.test.mjs` for mock authentication and storage tests.
