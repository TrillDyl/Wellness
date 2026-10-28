import Foundation

struct RecoveryItem: Identifiable {
    let id: String
    let name: String
    let detail: String

    static let items: [RecoveryItem] = [
        // Daily finisher: Tone and Tighten's 7-minute posture routine (youtu.be/s5I4X2MOyb8),
        // plus wall angels and child's pose.
        RecoveryItem(id: "rec-chintuck", name: "Chin Tucks", detail: "10 reps, 3s hold"),
        RecoveryItem(id: "rec-thoracic", name: "Thoracic Extension", detail: "10 slow reps"),
        RecoveryItem(id: "rec-doorway", name: "Doorway Stretch", detail: "2×30s"),
        RecoveryItem(id: "rec-hipflexor", name: "Hip Flexor Stretch", detail: "30s per side"),
        RecoveryItem(id: "rec-catcow", name: "Cat-Cow", detail: "10 slow reps"),
        RecoveryItem(id: "rec-birddog", name: "Bird Dogs", detail: "10 per side"),
        RecoveryItem(id: "rec-wallangel", name: "Wall Angels", detail: "10 slow reps"),
        RecoveryItem(id: "rec-childpose", name: "Child's Pose", detail: "60s"),
    ]
}
