# LongFocus

Focus to earn blind boxes. Dress up Biscuit, your little pixel dachshund.

A study timer as a web app: pick how long you'll study, keep Biscuit company in a cosy pixel-art room while the timer runs, and finish to open a blind box with a new hat, outfit, fur colour or room.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

**Testing tip:** add `?fast` to the address (for example `http://localhost:5173/?fast`) and every study minute lasts one second, so a 25-minute session ends in 25 seconds.

Progress is saved in the browser (localStorage), so there are no accounts yet.

## How it fits together

| Folder | What's inside |
| --- | --- |
| `src/engine/biscuit.js` | Biscuit's layered sprite engine: body, head, ear, eyes, legs and tail are separate parts, so any fur, clothing or accessory moves with him. 9 animations (Idle, Tail wag, Pet, Head tilt, Scratch, Studying, Sit, Stretch & yawn, Sleep). |
| `src/engine/items.ts` | Every collectable: 9 accessories, 9 clothing items, 10 fur colours and 4 backgrounds (Plain White plus 3 rooms), with rarities, odds and the blind box roll. |
| `src/scenes/*.js` | The three animated backgrounds (The Grand Library, Window Seat at Twilight, Cherry Blossom Bus Stop). Each draws a 480 x 300 pixel picture scaled 3x, plus lights. Room pictures and thumbnails are embedded in `src/scenes/images.ts`. |
| `src/components/` | Canvas components: live Biscuit, item art, gift icons, and the full-screen scene stage. |
| `src/screens/` | Home and onboarding, Customize, Series & odds, Pre-study setup, the Study Room, the reward flow (You did it, box opening, reveal card), and the Study log (`StudyLog.tsx`: a receipt printed by a little printer, with Week / Month / All time, a bar chart, a monthly paw-stamp card and every session). |
| `src/components/BlindBox.tsx`, `RewardCard.tsx` | The 3D blind box and the reward card, built from art exported from the Figma file (`src/assets/box/`). |
| `src/state.ts` | The saved state: owned items, what Biscuit is wearing, goals, the running session, any unopened box and the study history (each session's length, box, item, subject, and whether it was ended early). |

### Rules from the designs
- Study length decides the box: **25 min → Accessory, 50 → Clothing, 60 → Fur colour, 120 → Background**.
- Odds per item: **Regular 16%, Rare 7%, Super Rare 5%, Secret 1%**. Items you already own are skipped, so every box is new. The Background series currently has two rooms, so they share 50 / 50.
- New players start with the Black & Tan fur on the Plain White background, and already own The Grand Library to switch to.
- Series & odds open only from **See full list** in the pre-study setup.
- Biscuit always sits on the shared seat line: drawn at 10 screen pixels per sprite pixel from (500, 340) on the 1440 x 900 stage, so every background must put its seat there.

### Christmas event (until 5 January)
- Every finished session also earns a **Christmas Blind Box** (`state.xmasBoxes`) to keep or gift. Its nine items are in `src/engine/christmas.ts` (`set: 'christmas'`), drawn only from the Christmas box.
- Gifting (`src/christmas/gifts.ts`, `Christmas.tsx`): a gift is only a link, `/gift#<code>`. Names, note and study minutes are inside the code, after the `#`, so they never reach a server and there is no database table. Anyone with the link can open it, once per browser.
- `src/christmas/Letter.tsx` + `christmas.css`: the letter, moved along by "phases" (drift, open, rise, write, fold, tuck, close, pour, press, lift, sealed; reading adds front and crack).
- `public/gift.html` holds the chat preview (`og-gift.jpg`) and passes the code to the app. `src/christmas/picture.ts` draws the 1080 x 1920 Stories picture.
- The end date is `ENDS` in `src/christmas/gifts.ts`. After it the event switches itself off: no new boxes, snow or notes, but boxes already earned and gifts already sent still open.
- **Taking the code out:** follow `src/christmas/REMOVE.md`. Everything lives in `src/christmas/`; the few lines elsewhere are marked `XMAS`.

### Music and room sounds
- `src/audio.ts` plays each scene's song plus its room sounds (Web Audio). Files live in `public/audio/`: `<scene>_song.mp3`, `<scene>_bed.mp3` (a 90 s loop with 2 s of wrap-around tail, overlap-looped so it never clicks) and timed sounds such as `busstop_train.mp3` that play exactly when the scene shows the train or the vending machine visitor.
- Songs: Midnight Stacks (library, "Lofi Midnight Club" by Alex Morgan), Last Bus Blossoms (bus stop, "Lofi Cocktail Bar" by Alex Morgan), Golden Hour Window (twilight, "Beautiful Lofi" by ZephiraMusic). Plain colour rooms are quiet.
- Library room sounds use two recordings: "Page Flip 1" (oxidvideos) and "Writing with Pencil" (soumages).
- When a session finishes, `levelup.mp3` ("Level Up" by Universfield) plays, lined up on the audio clock with the timer's end so it's on time even in a background tab.
- Rule for room sounds: never louder than the music (bed about 15-17 dB under it; no moment within 8 dB of it).
- The Background pop-up has two toggles: ♪ music and ≋ room sounds (saved in `state.sound`).

### Adding a background
1. Make the scene module in `src/scenes/` exporting `create()` (see the existing three), and add any pre-rendered room picture to `src/scenes/images.ts`.
2. Add a loader in `src/components/SceneStage.tsx` and an item in `src/engine/items.ts` (series `background`).
3. Add a thumbnail for the pickers to `THUMBS` in `src/scenes/images.ts`.

## Deploying
The live site is **https://longfocus.vercel.app** (Vercel builds every push to `main`).
The old GitHub Pages address now only redirects there, carrying over any progress saved on it (`.github/workflows/deploy.yml` publishes `redirect/`).

## Testing
Run `npm run dev` for the local test tools: "Test · Finish now", "Test · Show tips again", and `?fast` (each study minute lasts one second). They never appear on the live site.

## Figma to-do (paused: Figma's Starter plan limit on assistant edits)

- Study room screens (04, 04b–04e, 05): move Biscuit, the timer and the Pause/End buttons to match the app. The app is the reference: Biscuit sits where he does in the scenes, at the same size.
- Check the pet bubble placement on "04e · Study Room – First visit".
- Study room top bar: the timer button now reads "◷ Timer" (not "50 min"), and the first-visit tip reads "customise your study session here", sitting under all three buttons with a pointer to each (and a thin outline on the three buttons).
- Background popover: show every scene; ones not won yet are greyed with a lock badge, and tapping one shows a dark tooltip ("Finish a 120-min session to win it from a Background Blind Box"). Label reads "Scenes 1 of 3". New players own only The Grand Library (plus the free plain colours).
- Background pop-up header: ♪ music and ≋ room-sound toggle buttons next to the ×, plus a "now playing" line (e.g. "♪ Last Bus Blossoms · with room sounds"); a dashed lilac note "Stay tuned, more backgrounds coming real soon!" here, in pre-study (120 min) and in the Background odds list.
- Add the account screens: home "Save your progress" + PS, sign-in pop-up with the wiggling Accessory box, welcome gift pop-up, profile menu, delete-account confirm, and the save nudge under the reward card.
- Add section "08 · Phone (390 × 844)" with 12 screens built from the Design System page components: home, onboarding 1 and 2, pre-study sheet, study room (first visit), timer sheet, background sheet, goals sheet, You did it, box opening, reveal, customize sheet.
