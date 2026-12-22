# Taking the Christmas event out

The event switches itself off at the end of 5 January 2027 (`ENDS` in `gifts.ts`), so there is no rush. Removing the code also stops
gift links from opening and unopened Christmas boxes from showing, so ask the owner first.

**Keep `src/engine/christmas.ts`** and the `...CHRISTMAS` line, `set`, `boxOf` and `BoxId` in `src/engine/items.ts`.
Those are the nine items: without them, everyone loses what they won.

1. Delete the folder `src/christmas/` and `public/og-gift.jpg`. Keep `public/gift.html` (old links then land on the home page) but delete its two image tags.
2. Run `grep -rn XMAS src` and undo each marked line:
   - `main.tsx`: delete the marked lines. Then `npm uninstall @fontsource/special-elite`.
   - `App.tsx`: delete the marked lines and the four screens; `afterReward` becomes `() => setScreen('home')`; drop `onSendBack`. On `test`, also the "Test · Christmas box" button.
   - `screens/Rewards.tsx`, `screens/Modals.tsx`: delete the marked lines and each `xmas ? … :` choice, keeping the everyday side.
   - `components/BlindBox.tsx`, `components/RewardCard.tsx`: same, back to the everyday art.
   - `state.ts`, `cloud.ts`: delete the marked lines (old saves with these fields are harmless; `knownBox` tidies unopened Christmas boxes).
   - `engine/items.ts`: delete the `christmas` entry in `BOXES` and change its type from `Record<BoxId, …>` to `Record<string, …>`.
3. Remove "Christmas gifts" from `public/privacy.html`, and the Christmas sections in `README.md` and `CLAUDE.md`.
4. `npm run build`, then check the wardrobe still shows Christmas items for someone who owns them.

These steps were tried on a copy of the app on 22 December 2026: it built, and a player with Christmas items and an unopened Christmas box kept everything.
