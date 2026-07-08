import Foundation

enum DayType: String, CaseIterable, Identifiable, Codable {
    case push, pull, legs, recovery, rest

    var id: String { rawValue }

    var displayName: String {
        rawValue.capitalized
    }

    var icon: String {
        switch self {
        case .push: "💪"
        case .pull: "🔗"
        case .legs: "🦵"
        case .recovery: "🧘"
        case .rest: "😴"
        }
    }

    var description: String {
        switch self {
        case .push: "Chest, Shoulders, Triceps"
        case .pull: "Back, Traps, Biceps"
        case .legs: "Quads, Hams, Glutes, Calves, Abs"
        case .recovery: "Mobility, Cardio, Stretching"
        case .rest: "Full rest - recover and grow"
        }
    }

    static func scheduled(for weekday: Int) -> DayType {
        switch weekday {
        case 2: .push
        case 3: .pull
        case 4: .legs
        case 5: .push
        case 6: .pull
        case 7: .recovery
        case 1: .rest
        default: .rest
        }
    }

    static func scheduledToday() -> DayType {
        let weekday = Calendar.current.component(.weekday, from: Date())
        return scheduled(for: weekday)
    }

    var scheduleLabel: String {
        switch self {
        case .push: "P"
        case .pull: "P"
        case .legs: "L"
        case .recovery: "R"
        case .rest: "R"
        }
    }
}

struct ExerciseDefinition: Identifiable {
    let id: String
    let name: String
    let category: DayType
    let defaultSets: Int
    let repRangeMin: Int
    let repRangeMax: Int
    let weightIncrement: Double
    let notes: String

    var repRangeText: String {
        "\(defaultSets)×\(repRangeMin)-\(repRangeMax)"
    }
}

enum ExerciseCatalog {
    static let push: [ExerciseDefinition] = [
        ExerciseDefinition(id: "pec-deck", name: "Pec Deck / Cable Fly", category: .push, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 2.5, notes: "Sternocostal chest"),
        ExerciseDefinition(id: "lat-raise", name: "Lateral Raise", category: .push, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 2.5, notes: "Side delts"),
        ExerciseDefinition(id: "inc-press", name: "Incline Tucked Press", category: .push, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "Upper chest + anterior delt"),
        ExerciseDefinition(id: "uh-tri", name: "Underhead Tricep Ext", category: .push, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 2.5, notes: "Lateral/medial heads"),
        ExerciseDefinition(id: "oh-tri", name: "Overhead Tricep Ext", category: .push, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 2.5, notes: "Long head"),
        ExerciseDefinition(id: "sh-press", name: "Shoulder Press", category: .push, defaultSets: 2, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "Anterior + side delt"),
    ]

    static let pull: [ExerciseDefinition] = [
        ExerciseDefinition(id: "lat-pd", name: "Lat Pulldown (Frontal)", category: .pull, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "Lats — shoulder adduction"),
        ExerciseDefinition(id: "kelso", name: "Kelso Shrug / CS Row", category: .pull, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "Mid/upper traps"),
        ExerciseDefinition(id: "lat-row", name: "Lat Row (Sagittal)", category: .pull, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "Lats — shoulder extension"),
        ExerciseDefinition(id: "up-shrug", name: "Upright Smith Shrug", category: .pull, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "Upper traps"),
        ExerciseDefinition(id: "rev-pec", name: "Reverse Pec Deck", category: .pull, defaultSets: 2, repRangeMin: 5, repRangeMax: 10, weightIncrement: 2.5, notes: "Rear delts"),
        ExerciseDefinition(id: "preacher", name: "Preacher Curl", category: .pull, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 2.5, notes: "Biceps brachii"),
        ExerciseDefinition(id: "hammer", name: "Neutral Grip Curl", category: .pull, defaultSets: 2, repRangeMin: 5, repRangeMax: 10, weightIncrement: 2.5, notes: "Brachialis"),
        ExerciseDefinition(id: "rev-curl", name: "Reverse Curl", category: .pull, defaultSets: 2, repRangeMin: 5, repRangeMax: 10, weightIncrement: 2.5, notes: "Brachioradialis"),
    ]

    static let legs: [ExerciseDefinition] = [
        ExerciseDefinition(id: "ham-curl", name: "Seated Hamstring Curl", category: .legs, defaultSets: 4, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "Hamstrings at length"),
        ExerciseDefinition(id: "leg-ext", name: "Leg Extension", category: .legs, defaultSets: 4, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "All quad heads"),
        ExerciseDefinition(id: "hip-thrust", name: "Hip Thrust", category: .legs, defaultSets: 4, repRangeMin: 5, repRangeMax: 10, weightIncrement: 10, notes: "Glutes shortened"),
        ExerciseDefinition(id: "sldl", name: "SLDL / RDL", category: .legs, defaultSets: 3, repRangeMin: 5, repRangeMax: 7, weightIncrement: 5, notes: "Hams + erectors + glutes"),
        ExerciseDefinition(id: "hack-squat", name: "Hack Squat / Leg Press", category: .legs, defaultSets: 3, repRangeMin: 5, repRangeMax: 7, weightIncrement: 10, notes: "Compound quad/glute"),
        ExerciseDefinition(id: "adductor", name: "Adductor Machine", category: .legs, defaultSets: 3, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "Inner thigh"),
        ExerciseDefinition(id: "calf", name: "Calf Raise (Straight Leg)", category: .legs, defaultSets: 4, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "Gastroc — bottom half ROM"),
        ExerciseDefinition(id: "abs", name: "Ab Machine / Cable Crunch", category: .legs, defaultSets: 3, repRangeMin: 8, repRangeMax: 12, weightIncrement: 2.5, notes: "Rectus abdominis"),
    ]

    static func exercises(for dayType: DayType) -> [ExerciseDefinition] {
        switch dayType {
        case .push: push
        case .pull: pull
        case .legs: legs
        case .recovery, .rest: []
        }
    }

    static let allExercises: [ExerciseDefinition] = push + pull + legs

    static func exercise(byId id: String) -> ExerciseDefinition? {
        allExercises.first { $0.id == id }
    }
}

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
