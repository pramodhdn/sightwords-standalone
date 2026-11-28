# Sight Words (standalone): runs entirely in the browser

Calm, distraction-free sight-word flashcards. There is no server: it is a static web app, and the words, photos, recordings, progress and settings are stored in the browser (IndexedDB) on the device you use. Each device has its own data; move it between devices with a backup file.

## What it does

**Several students.** Each student has their own word list, pictures, settings and progress. The home screen asks *Who's practicing?*, then offers two activities:
- **Sight Words**: flashcards. Per student, the teacher chooses the card types: **word only** and/or **word + picture**.
- **Match**: a picture and three words; the student taps the word that goes with the picture. Only the first try is scored.

Progress is recorded separately for each of the three ways (word only · word + picture · match). Only word-only reading earns the ⭐ "learned" star; the other two are stepping stones.

**Claude + Pixabay (optional).** On the teachers **Claude** tab, paste your own Anthropic key (and a Pixabay key for pictures). Then describe the student (age, level, interests) and Claude suggests a word list to review and add; for pictures, Claude searches Pixabay and chooses one clear picture per word. Keys are stored only in this browser and the requests go straight from the browser to Anthropic and Pixabay.

**Flashcards**
- One big **Start** button. Each session has a fixed number of words, and "3 of 10" at the top shows how much is left.
- One large word per card, with two big buttons: **I know it** and **Practice more**.
- Pictures are optional. By default the card shows only the word, and he taps to see the picture.
- Calm design: soft colors, no sounds, timers, flashing or confetti. It follows the iOS **Reduce Motion** setting.
- **Back** undoes the last answer after a mis-tap.
- An "All done!" screen that lists newly learned words.

**For you (press and hold "Teacher" for 2.5 seconds)**
- **Students:** add, rename or remove a student. Pick a student at the top of the teachers screen; the other tabs apply to that student.
- **Claude:** describe the student and let Claude suggest words.
- **Words:** add one word, or paste a list. Add a photo from the library or the camera. Tap a word to edit it, pause it, mark it learned or delete it.
- **Progress:** words learned, practicing and paused, recently learned words, and the words that need the most practice.
- **Settings:** 5 color themes (including dark), lowercase or UPPERCASE, font, word size, picture behavior, words per session, shuffle, review mixing, and how many "I know it" in a row count as learned (default 3).

## Word sets (no API key needed)

Ready-made lists live in `sets/` (one JSON file each: animals, food, colors, sight words and more; most words have an emoji picture). On the **Sets** tab a teacher taps a set to add it for the chosen student. The student can also tap **Word sets** on the home screen to switch sets on or off (switching off only pauses, nothing is deleted).

To make your own: **Sets → Import sets**, paste text like `# Farm 🚜` then one `word 🙂` per line (or JSON, or choose a file). The dialog includes a prompt to paste into the Claude app so Claude writes the sets for you. Imported sets are stored in the browser.

## Levels (1 to 1000)

Every student has a level: 1 is starting to read letters, 1000 is reading comprehensive paragraphs fluently. A teacher sets it (Teacher → Words → Change level, or pick the band that fits), and the app suggests the sets that fit and offers to move the student up by 10 when almost all the words being practiced are learned. Every set has a level, and a set file can say `"level": 240` (or end its `#` line with `level 240` when importing text). Ready-made sets cover letters, short words, sight words, picture words and sentences; paragraph-level reading is not built yet.

**Read along (1 to 10)**: in Teacher → Settings → Teaching support, how long the app waits before it reads the word back as a hint: 1 is at once, 10 is after 10 seconds.

## Supported teaching (settings per student)

Built around practices from the NCAEP evidence-based list and research on sight-word instruction (time-delay prompting, errorless teaching, reinforcement, visual supports):

- **Supported teaching** (on by default): a new word is shown with its picture and spoken; next it is shown alone and, after a short pause, the picture and voice appear as a hint; after three on their own the hint goes away. A wrong answer shows the answer straight away. In Match a new picture starts with one word, then two, then three. Three misses in a row end the session kindly. Hinted answers never count as reading alone.
- **Reading aloud**: speaker button on cards, words spoken in Match. Uses the device voice (works offline); a teacher can record their own voice for any word.
- **Calm and routine**: quiet mode, a brief star (or favorite picture) after right answers, a "First … Then …" screen, a daily-sessions goal, extra-large buttons.
- **Carry-over**: vary the look of words, "Look for a … today", seen-in-real-life counts, notes, printable picture cards, conversation starters per set.
- **Access**: one-switch scanning (any key or tap picks the lit answer); no answer ever needs speech.
- **Reports**: Progress → Print a progress report (sessions, independence, words learned) for teachers or an IEP meeting.

## Run it

It is plain HTML, CSS and JavaScript. Any static host works, or run it locally:

```bash
python3 -m http.server 8090   # then open http://localhost:8090
```

Opening `index.html` directly from disk also works, except for offline mode (browsers only allow service workers on `https://` or `localhost`).

**Put it online:** publish this folder with GitHub Pages, Netlify, Cloudflare Pages or similar. On an iPad or iPhone, open the address in Safari and choose **Share → Add to Home Screen**; after the first load the app works offline.

## Your data

Everything is stored in this browser, on this device. Clearing the site's data (or using a private window) removes it.

- **Teacher → Students → Export backup** saves one JSON file with all students, words, pictures, recordings and progress. API keys are not included.
- **Import backup** restores such a file on any device (it replaces what is there). It also accepts the `data/db.json` from the older Mac-mini version of the app; pictures and recordings from that version are not carried over.
- The app asks the browser to keep its storage from being cleaned up automatically, but export a backup now and then.

## Word sets

Built-in sets live in `sets/*.json`. After adding or editing one, rebuild the bundle the app reads:

```bash
node scripts/build-sets.js   # writes sets-data.js
```

## Files

| File | What |
|---|---|
| `index.html`, `app.js`, `app.css` | The app |
| `backend.js` | What the Mac-mini server did, now in the browser: validation, progress, sets, pictures and recordings in IndexedDB, and the optional Claude and Pixabay calls |
| `sets/`, `sets-data.js` | Word sets and the bundle generated from them |
| `sw.js`, `manifest.webmanifest` | Offline support and home-screen install |
