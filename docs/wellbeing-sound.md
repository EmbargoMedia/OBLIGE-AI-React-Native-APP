# LUNE AI wellbeing sound

## Pages and navigation

The AI웰빙사운드 tab is now a nested Expo Router Stack rather than a single long screen. The existing sound route moves to `app/(tabs)/sound/index.tsx`; the original main home tab remains unchanged.

- `/sound`: short overview with favorite collections at the top and two destinations: mood/AI recommendation and the collection library. Current playback remains accessible through the mini-player.
- `/sound/mood`: six actual feelings, the optional selected collection, and the AI recommendation action. No player settings or collection grid crowd this page.
- `/sound/collections`: favorites at the top and the six resort collection cards. Hearts save/remove favorites; tapping the rest of a card opens its detail page without changing the current AI selection.
- `/sound/collection?id=...`: the collection overview, actual track list, favorite control, individual/whole-collection playback, and a secondary action to use this collection for AI recommendations. Invalid IDs show a visible recovery action.
- `/sound/recommendations`: AI loading/error/retry and the three recommended recordings with their reasons. Navigation away does not silently fabricate results or reset the shared selection.
- `/sound/player`: existing timer ring, transport, repeat, timeline, timer presets, volume presets, and license/source links. The stack supplies one back header; the old duplicate back button is hidden. Existing player artwork, layout, and control styling are retained. The existing status line reports the final fade without adding another panel.

Oblige's shared logo, black-violet background, gold accents, and bottom navigation remain visible across all sound pages. Pressing the bottom sound tab navigates to the sound overview. Back navigation does not stop audio. WellbeingProvider and WellbeingLibraryProvider are mounted in `app/_layout.tsx` and share playback, favorite changes, mood selection, selected collection, recommendations, and loading state across these routes. UI components access providers through consumer hooks only.

## Favorites: local persistence

Favorites are real, device-local data, not a backend mock. `services/wellbeingFavoritesService.ts` stores validated collection IDs in AsyncStorage at `oblige.wellbeing.favoriteCollections.v1`. Only allowed IDs are restored, and duplicates are removed; no audio, images, account data, or health information is stored. This is device persistence, not cross-device account synchronization. Removing app data clears favorites.

`useWellbeingFavorites` restores the list once at provider initialization. Controls remain disabled until restoration completes, avoiding overwriting unread stored data. Toggling updates the shared list immediately, serializes a save, and rolls back with a visible error if storage fails. Saving controls are temporarily disabled to prevent concurrent writes. Loading failures offer retry; pages share the same optimistic state. Favorites appear at the top of both the sound overview and collection library. Detail and grid heart actions update those rails without a refresh.

## Timer and final 10-second fade

`services/wellbeingTimerService.ts` computes effective volume as:

```
effectiveVolume = selectedBaseVolume * clamp(remainingActiveMilliseconds / 10000, 0, 1)
```

A null timer uses full selected base volume. More than 10 seconds remaining has gain 1; 10 seconds to zero reduces gain linearly to zero. The selected UI volume remains 0.2, 0.35, or 0.5 and is never overwritten by the fade. Actual device/headphone loudness is independent.

The timer samples every 250 ms and counts only active, non-buffering playback. Pausing or buffering freezes both remaining time and fade gain; resuming continues from the frozen point. A paused track skip preserves its paused state. Track changes within an ongoing session preserve the remaining timer and effective gain. Starting a new queue starts a new timer.

Changing a timer preset restarts the selected duration and immediately restores base gain, including while paused. Selecting continuous playback cancels the fade and restores base gain. Changing the volume during a fade changes the base volume and applies the current fade multiplier. At expiry, effective volume reaches zero and playback is paused. Restarting a completed session restores the configured duration and base volume before playback resumes.

Audio files load paused, already at the current effective volume, preventing a full-volume burst during a late-session skip. All volume, looping, and play/pause writes are serialized and read the latest desired settings at execution. Old queued fade writes cannot permanently override a new timer or resume action. Old/unloaded sound operations are ignored using the sound identity and operation generation. Audio interruptions invalidate cached transport state so the next user play action can resume correctly. App inactivity pauses playback and the timer; background and lock-screen playback are not promised. Intervals, subscriptions, request controllers, and sound objects are cleaned up.

## AI and backend

No new AI capability, database migration, or provider keys are required for this update. Existing Gemini `google/gemini-3-flash-preview` ranks three existing recordings based on the actual feeling and optional collection through `wellbeing-recommendations`. The client and server validate IDs against the allowed catalog. Requests are aborted on selection changes; cache keys include feeling and collection. Failed requests show errors and explicit retry rather than fabricated recommendations. The backend remains anonymous to match the login-free interface; no private health information is submitted.

The existing Edge Function and shared catalog must remain deployed together. It uses injected ONSPACE_AI_API_KEY and ONSPACE_AI_BASE_URL with shared CORS handling.

## Audio and artwork

All six recordings are by Chris Zabriskie from Cylinders (2014), licensed CC BY 4.0. Original names, artist attribution, source, and license links remain in the UI. Playback streams existing recordings, not AI-generated music. Filenames and lengths were previously checked against https://archive.org/metadata/Cylinders-15736. External file availability remains dependent on the host. Yoga and Pilates are listening contexts, not exercise instruction; 이명 휴식 is general instrumental music, not a treatment program.

Sources: https://chriszabriskie.com/cylinders/ and https://creativecommons.org/licenses/by/4.0/. The existing six portrait resort images are retained and displayed with expo-image. expo-av is used for audio only.

## Verification checklist

These are manual verification steps, not a claim that device tests have been executed.

### Deterministic gain checks

With selected volume 0.35, verify `getWellbeingEffectiveVolume` returns:
- null or 12000 ms remaining: 0.35
- 10000 ms: 0.35
- 5000 ms: 0.175
- 1000 ms: 0.035
- 0 ms: 0

Changing base volume to 0.5 at 5000 ms must return 0.25. A null timer must then return 0.5. Negative remaining time clamps to zero. Negative/base volumes above 0.5 clamp to the supported range.

### Navigation and persistence

- Check each route in Live Preview and on installed iOS/Android builds; no extra sound tab or duplicate home tab should appear.
- Confirm fixed logo/footer, single back header, scrollable content, and no controls colliding at 320 px width or in landscape.
- Favorite a collection in the grid, navigate to the overview, and confirm it appears immediately at the top.
- Remove it in the favorite rail or detail and verify both rails and grid heart state update immediately.
- Favorite multiple collections, fully reload/close and reopen the app, and confirm restoration and order.
- Test loading and storage failure: retry must be visible and a failed save must roll back; avoid accepting a new toggle before restoration completes.
- Open each collection and play any track or the entire queue. Direct collection playback must not need an AI request.
- Choose a collection for AI, select a feeling, and confirm the result page shows the chosen context and three unique allowed recordings.
- Navigate back during recommendation loading, change selection, and verify old results do not replace new selection.
- Open player from the mini-player, navigate back, and confirm playback and session time remain shared.

### Fade and transport

- Start a timer and verify volume stays at base until the final 10 active seconds, then decreases to silence and pauses at zero.
- Pause midway through the final fade, wait at least 10 wall-clock seconds, then resume. Remaining active time and gain must be unchanged during pause and continue afterward.
- Change the timer during fade to another preset: remaining time resets, base volume returns, and paused playback must remain paused.
- Select continuous playback during fade: fade is cancelled and base volume returns.
- Change base volume during fade: attenuation continues relative to the new base rather than jumping to unattenuated volume.
- Skip a track during fade: no full-volume burst and no timer reset; skip while paused must remain paused.
- Rapidly alternate pause/resume, volume, and timer presets: the last requested settings must win over earlier queued writes.
- Restart after expiry: restore base volume and a fresh duration; do not remain muted.
- Test repeat, buffering, load failure, unavailable-file retry, browser playback restrictions, native audio interruption, and app inactivity separately on iOS and Android.
