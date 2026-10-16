import Foundation

struct RecoveryItem: Identifiable {
    let id: String
    let name: String
    let detail: String

    static let items: [RecoveryItem] = [
        RecoveryItem(id: "rec-catcow", name: "Cat-Cow", detail: "10 slow reps"),
        RecoveryItem(id: "rec-hip", name: "90/90 Hip Switches", detail: "10 per side"),
        RecoveryItem(id: "rec-squat", name: "Deep Squat Hold", detail: "2×30s"),
        RecoveryItem(id: "rec-thread", name: "Thread the Needle", detail: "8 per side"),
        RecoveryItem(id: "rec-ankle", name: "Ankle Wall Stretch", detail: "30s per side"),
        RecoveryItem(id: "rec-pullapart", name: "Band Pull-Aparts", detail: "20 reps"),
        RecoveryItem(id: "rec-dislocate", name: "Band Dislocates", detail: "15 reps"),
        RecoveryItem(id: "rec-wrist", name: "Wrist Stretches", detail: "20s each"),
        RecoveryItem(id: "rec-foam", name: "Foam Roll", detail: "Quads, calves, lats, back"),
        RecoveryItem(id: "rec-zone2", name: "Zone 2 Cardio", detail: "30-45 min easy pace"),
        RecoveryItem(id: "rec-hiit", name: "HIIT (Optional)", detail: "30s hard / 90s easy ×6-8"),
    ]
}
