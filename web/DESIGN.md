# Wellness web: design direction

The app began as a native iOS app and is now an installable web app used on an iPhone. This
revamp makes it feel like a polished, modern web product: sleek, calm, quick, and fluid. It should
not be a copy of iOS widgets.

## The feel

- **A calm dark canvas.** The background is near-black with a faint light from above. Content sits on
  lifted surfaces (`--surface-1/2/3`), each with a 1px hairline border and a soft shadow. Use depth and
  spacing for hierarchy, not boxes inside boxes.
- **Colour means something.** Each training day has a colour (`--push`, `--pull`, `--legs`,
  `--recovery`, `--rest`), and status has `--success`, `--warning` and `--accent`. Use them for meaning
  and identity, never decoration. Use soft tints for backgrounds, such as
  `color-mix(in srgb, var(--pull) 14%, transparent)`. At most one strong colour per card.
- **Confident numbers.** Weights, reps, streaks and countdowns are the content, so show them big, in the
  rounded tabular `.number` face, with units smaller and quieter (`157.8` big, `lb` small and secondary).
- **One hero per screen.** Each screen has a single most important thing. Make it obvious, and keep
  everything else quieter.
- **Type.** Use the scale in `tokens.css` (`--text-*`). Headlines are bold with tight tracking.
  Eyebrow labels (`.eyebrow`) are small uppercase with wide tracking. Body text is 15px. Secondary text
  uses `--text-secondary`, and tertiary uses `--text-tertiary`.
- **Space.** Use the 4px grid (`--space-*`). Cards are `--gutter` from the screen edge, and rows breathe.

## Fluid motion

- Everything tappable responds when pressed, by scaling slightly (`.pressable`, or the built-in press on
  `.button`, `.chip-button`, `.icon-button` and `.banner`).
- State changes animate: checks pop, progress fills ease, things expand and collapse smoothly, and a
  changed number can tick. Use the tokens: `--ease-spring` for movement, `--ease-out` for colour and
  opacity, and `--dur-fast` / `--dur` / `--dur-slow`.
- Screens rise in card by card (handled in `base.css`), and overlays slide up. Don't fight these.
- Animate only `transform` and `opacity`, plus colours where needed. Never animate layout properties
  in a loop.
- Reduced motion is handled globally in `base.css`. Don't add motion that only works by being slow.

## Rules

- **Tokens only.** No raw hex or rgb values for things a token names, and no magic pixel values when a
  `--space-*` value fits.
- **Touch first.** Tap targets are at least 44px. Put primary actions where a thumb reaches them.
- **Accessibility.** Keep or improve every accessible name, label and role. Visible focus comes from
  `base.css`. Text contrast is at least 4.5:1 for body text.
- **Preact 11** does not add `px` to numeric inline styles. Write `` `${n}px` ``.
- **Don't** use neon glows, rainbow gradients, emoji as icons, heavy drop shadows, or text that is
  centred everywhere. Avoid busy borders inside cards; use hairlines (`--hairline`) sparingly.
- **Icons** come from `src/icons.tsx` (`<Icon name="..." size={n} />`). Use the existing names;
  don't add a new icon set.
- **Charts** follow the dataviz rules already in `LineChart`: a single series, no legend, a 2px line, a
  hairline grid, and a crosshair with a tooltip. Restyle them; don't change what they show.

## Files

- `src/styles/tokens.css`: every design value. **Shared, read-only for screens.**
- `src/styles/base.css`: reset, type, cards, buttons, rows, steppers, switches, sheets, overlays, the
  tab bar, and motion. **Shared, read-only for screens.**
- `src/styles/<area>.css`: each area's own styles (home, workout, history, stats, diary, program).
- Look at the app with sample data at `http://localhost:<port>/?seed&tab=<home|workout|stats|history|diary>`
  on the dev server. `?seed` replaces the device's data, in dev only.
- Screenshot at iPhone size with `node scripts/shot.mjs --url "<url>" --out <file.png> [--eval "<js>"] [--full]`.
