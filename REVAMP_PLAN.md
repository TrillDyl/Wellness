# Wellness App Revamp Plan

## Skills (in `.claude/skills/`)
- swiftui-pro, swiftdata-pro (twostraws)
- swiftui-ui-patterns, swiftui-liquid-glass, swiftui-view-refactor (Dimillian)

## Phase 1 — Program (`Data/ExerciseDefinitions.swift`)
Heavier rep ranges; avoid 10-12 unless needed.

**Push**
| Exercise | Old | New |
|---|---|---|
| Barbell Flat Bench | 3×5-8 | 3×4-6 |
| Pec Deck / Cable Fly | 2×5-10 | 2×6-8 |
| Incline Tucked Press | 2×5-10 | 2×5-8 |
| Lateral Raise | 3×8-12 | 3×6-10 |
| Underhead Tricep Ext → **Cable Tricep Pushdown** | 2×8-12 | 2×6-8 |
| Overhead Tricep Ext | 2×8-12 | 2×6-10 |

**Pull**
| Exercise | Old | New |
|---|---|---|
| Lat Pulldown | 3×5-10 | 3×5-8 |
| Chest Supported Row | 3×5-10 | 3×5-8 |
| Kelso Shrug → **Smith Machine Shrug** (new id) | 2×5-10 | 3×6-8 |
| Reverse Pec Deck | 2×8-12 | 2×8-10 |
| Preacher Curl | 2×5-10 | 2×6-8 |
| Hammer Curl | 2×8-12 | 2×6-10 |

**Legs** (big 3 first)
| Exercise | Old | New |
|---|---|---|
| Hack Squat / Leg Press → **Leg Press** (keeps id) | 3×5-8 | 3×5-8 |
| Leg Extension | 3×8-12 | 3×6-10 |
| Seated Hamstring Curl | 3×8-12 | 3×6-10 |
| SLDL / RDL | 2×5-8 | 2×5-8 |
| Hip Thrust | 2×8-12 | 2×6-8 |
| Calf Raise | 3×8-12 | 3×6-10 |
| ~~Adductor Machine~~ | 2×8-12 | removed |

## Phase 2 — Foundation
- Deployment target → iOS 26
- Design tokens: typography scale (rounded numerals), colors, spacing
- SF Symbols replace emoji day icons

## Phase 3 — Screens
- Home: hero Today card + Start, refined week strip
- Active workout: larger set rows, last-session context, **rest timer** (2–4 min defaults for heavy compounds)
- Stats: per-lift estimated 1RM / PR chart (Swift Charts)
- History / Program: restyle to match

## Phase 4 — Polish
- Liquid Glass tab bar, toolbars, glass buttons
- Haptics, transitions, Dynamic Type / VoiceOver pass
- Build + run on simulator, screenshot each screen
