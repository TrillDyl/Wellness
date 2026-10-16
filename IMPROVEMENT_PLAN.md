# Improvement Plan

## Status — all items addressed (2026-10-16)

| # | Item | Outcome |
|---|---|---|
| 1–4 | Discard confirmation, drafts, checked-only saves, edit/delete history | Done (32865fc) |
| 5 | Duplicate imports | Done: skips IDs already present (and weigh-ins on days already logged); tested |
| 6 | Targets only from same day type | Done: `ExerciseHistory` finds the latest log of each exercise across all sessions |
| 7 | Set count copied from last session | Done: program's set count wins; extra rows repeat the last set's target |
| 8 | Never lowering weight | Done: 2+ reps under the range drops one step |
| 9, 14 | Machine weight steps | Done: weight step editable per exercise in Program |
| 10 | Same-day ordering | Done: sorted by finish time (`sortDate`) |
| 11 | Tests | Done: `WellnessTests` target, 22 Swift Testing tests (engine, history, overrides, drafts, import, PRs) |
| 12 | Edit program in app | Done: sets, rep range, weight step, rest per exercise (Program › tap an exercise) |
| 13 | Reminder settings | Done: on/off + time in Program; skips days already logged |
| 15 | iCloud sync | **Not possible on a free Apple ID team.** Replaced with automatic daily JSON backups in Files › On My iPhone › Wellness › Backups (last 7 kept) |
| 16 | Notification taps | Done: rest alert reopens the workout, weigh-in alert opens Stats |
| 17 | Dead code | Done |
| 18 | Three bodyweight charts | Done: one `BodyweightTrendChart`; axis fits the data instead of starting at 0. History's duplicate progression chart removed (Stats › Strength covers it) |
| 19 | PR recomputation | Done: one pass for the whole list |
| 20 | Unfiltered queries | Done: checklist/recovery query only today |
| 21 | UIKit leftovers | Done: `ShareLink` export, `.sensoryFeedback` haptics, no UIKit imports left |
| 22 | Swift 6 | Done: app and tests build in Swift 6 mode with no warnings |
| 23 | One type per file | Done |
| 24 | Previews | Done: in-memory sample data + previews for the main screens |
| 25 | VoiceOver | Done: steppers read as "Set 1 weight", "Increase set 1 weight", etc. |
| 26 | Keyboard Done | Was worse than suspected: **no** Done button showed on iOS 26. Replaced with an app-drawn Done button above the number pad |

---

## Original review

Review of all 39 Swift files (~3,400 lines) plus the real data copied from the phone on 2026-10-16.
Ordered by impact. **P1 = bugs that lose or corrupt data, P2 = bugs that give wrong targets, P3 = missing features worth having, P4 = code health.**

---

## P1 — Data safety

### 1. Cancel (X) mid-workout throws everything away, with no warning
`ActiveWorkoutView.swift:76`. One mis-tap on the X loses every set logged so far.
**Fix:** ask "Discard workout?" when any set is checked or edited.

### 2. In-progress workout lives only in memory
All set data is `@State` in `ActiveWorkoutView`. If iOS kills the app while it's in the background (common during a long rest or a phone call), the whole workout is gone.
**Fix:** save a draft `WorkoutSession` (with `completedAt == nil`) as you go, and resume it on the next launch.

### 3. Finished workouts save sets you never did
`finishWorkout()` (`ActiveWorkoutView.swift:185`) saves every row, checked or not, including 0 lb placeholders. Your phone has **12 sets logged at 0 lb**, and the Kelso shrug history is all 0–5 lb. Those rows then feed the overload engine.
**Fix:** save only checked sets (or ask when some are unchecked), and never save 0 lb sets for weighted lifts.

### 4. Duplicate sessions, and no way to delete or edit one
Your phone has **two push sessions on July 20**, 25 minutes apart. Nothing guards against double-saving, and History has no delete or edit.
**Fix:** swipe-to-delete and an edit mode in History / Session Detail; disable Finish after the first tap.

### 5. Importing the same file twice duplicates everything
`DataExportManager.importData` inserts every record without checking whether its ID already exists.
**Fix:** skip records whose ID is already in the store, and report "X new, Y skipped".

---

## P2 — Overload engine correctness (`ProgressiveOverloadEngine.swift`, `ActiveWorkoutView.swift:24-31`)

### 6. Targets come only from the last session of that day type
If you skip an exercise once, the next session treats it as brand new ("find your working weight") even though older history exists.
**Fix:** find the most recent log *for that exercise* across all sessions.

### 7. Set count copies the last session, not the program
The engine uses last time's number of sets. Add one extra set once and it sticks forever; change the program from 2→3 sets and it never takes effect.
**Fix:** use `defaultSets`, carrying the last set's target into any extra rows.

### 8. Falling below the range never lowers the weight
Pec deck 137.5×4 on a 6–8 range just targets 137.5×5. Under the heavier ranges this will happen more often after an estimated-max jump.
**Fix:** if reps land 2+ below the bottom of the range, drop one increment (or recompute from the estimated max).

### 9. Weight increments don't match your machines
Lat pulldown history is 121/126/131/143/148, which is not a 5 lb stack, so a target like 153 may not exist.
**Fix:** let each exercise store its own increment (editable in the app), or round targets to weights you've actually used before.

### 10. Same-day sessions sort in random order
`WorkoutSession.date` is start-of-day, so two sessions on one day tie, and "last session" can pick the wrong one.
**Fix:** sort by `completedAt` (fall back to `date`).

---

## P3 — Features worth adding

11. **Tests for the engine.** It's pure logic and the most important code in the app, with zero tests. Add a Swift Testing target covering: hit the top of the range, overshoot (estimated-max jump), fall below the range, first session, and set-count changes.
12. **Edit the program in the app.** Rep ranges, sets, increments and exercise swaps are hard-coded in `ExerciseDefinitions.swift`, so every tweak means a rebuild.
13. **Weigh-in reminder settings.** Pick the time or turn it off, and skip the reminder on days you've already logged.
14. **Plate / stack-aware rounding** (see item 9).
15. **iCloud sync (CloudKit)** so a lost phone doesn't mean lost history. Needs the models' properties to be optional or have defaults, which also helps with #2.
16. **Tap the notification to go to the right screen**: the rest alert reopens the workout, the weigh-in alert opens Stats.

---

## P4 — Code health

17. **Dead code:** `BodyweightChartView.swift` is never used; `OverloadStatus.color` is never read; `extension DayType: Hashable {}` (`WorkoutView.swift:127`) is redundant.
18. **Three different bodyweight charts** (Home, Stats, History). Keep one shared chart component.
19. **History recomputes PRs inside each row**, scanning every session for every row. Fine at 23 sessions, slow at several hundred. Compute once per render.
20. **Unfiltered `@Query`s**: `DailyChecklistView` and `RecoveryView` load every checklist completion ever, then filter in memory. Use a `#Predicate` for today.
21. **UIKit leftovers**: `ShareSheet` → `ShareLink`; `HapticManager` → `.sensoryFeedback`; `DateFormatter` in export → `.formatted()`.
22. **Swift 5 language mode.** Move to Swift 6 for compile-time concurrency checks (the project already defaults to MainActor isolation).
23. **Several types per file** (`ExerciseDefinitions.swift` has 4, `ProgressiveOverloadEngine.swift` has 5). Split one type per file.
24. **No `#Preview`s anywhere.** Add previews with an in-memory model container for the main screens.
25. **Accessibility:** stepper text fields read as "0, text field" in VoiceOver. Label them "Set 1 weight" / "Set 1 reps".
26. **Check keyboard Done buttons:** each stepper adds its own keyboard toolbar item; with ~30 fields on screen SwiftUI can show duplicate Done buttons. Test this on the device.

---

## Suggested order
1. **P1 #1–#4** in one pass (workout safety). It's the biggest risk to your real data.
2. **P2 #6, #7, #10** plus **#11 tests** together, so the engine changes have tests behind them.
3. **#5, #8, #9** next.
4. P3 features as wanted; P4 cleanup alongside whatever touches those files.
