import Foundation

enum ExerciseCatalog {
    // MARK: Defaults

    static let defaultPush: [ExerciseDefinition] = [
        ExerciseDefinition(id: "flat-bench", name: "Barbell Flat Bench", category: .push, defaultSets: 3, repRangeMin: 4, repRangeMax: 6, weightIncrement: 5, notes: "Sternocostal chest — compound"),
        ExerciseDefinition(id: "pec-deck", name: "Pec Deck / Cable Fly", category: .push, defaultSets: 2, repRangeMin: 6, repRangeMax: 8, weightIncrement: 2.5, notes: "Chest isolation — adduction"),
        ExerciseDefinition(id: "inc-press", name: "Incline Tucked Press", category: .push, defaultSets: 2, repRangeMin: 5, repRangeMax: 8, weightIncrement: 5, notes: "Clavicular chest — flexion"),
        ExerciseDefinition(id: "lat-raise", name: "Lateral Raise", category: .push, defaultSets: 3, repRangeMin: 6, repRangeMax: 10, weightIncrement: 2.5, notes: "Side delts — stable variation"),
        ExerciseDefinition(id: "pushdown", name: "Cable Tricep Pushdown", category: .push, defaultSets: 2, repRangeMin: 6, repRangeMax: 8, weightIncrement: 2.5, notes: "Lateral/medial heads — load heavy"),
        ExerciseDefinition(id: "oh-tri", name: "Overhead Tricep Ext", category: .push, defaultSets: 2, repRangeMin: 6, repRangeMax: 10, weightIncrement: 2.5, notes: "Long head — biarticular"),
    ]

    static let defaultPull: [ExerciseDefinition] = [
        ExerciseDefinition(id: "lat-pd", name: "Lat Pulldown (Frontal)", category: .pull, defaultSets: 3, repRangeMin: 5, repRangeMax: 8, weightIncrement: 5, notes: "Lats — shoulder adduction"),
        ExerciseDefinition(id: "lat-row", name: "Chest Supported Row", category: .pull, defaultSets: 3, repRangeMin: 5, repRangeMax: 8, weightIncrement: 5, notes: "Lats — shoulder extension"),
        ExerciseDefinition(id: "smith-shrug", name: "Smith Machine Shrug", category: .pull, defaultSets: 3, repRangeMin: 6, repRangeMax: 8, weightIncrement: 10, notes: "Upper traps — pause at the top"),
        ExerciseDefinition(id: "rev-pec", name: "Reverse Pec Deck", category: .pull, defaultSets: 2, repRangeMin: 8, repRangeMax: 10, weightIncrement: 2.5, notes: "Rear delts"),
        ExerciseDefinition(id: "preacher", name: "Preacher Curl", category: .pull, defaultSets: 2, repRangeMin: 6, repRangeMax: 8, weightIncrement: 2.5, notes: "Biceps brachii — supinated"),
        ExerciseDefinition(id: "hammer", name: "Hammer / Neutral Curl", category: .pull, defaultSets: 2, repRangeMin: 6, repRangeMax: 10, weightIncrement: 2.5, notes: "Brachialis — neutral grip"),
    ]

    static let defaultLegs: [ExerciseDefinition] = [
        ExerciseDefinition(id: "hack-squat", name: "Leg Press", category: .legs, defaultSets: 3, repRangeMin: 5, repRangeMax: 8, weightIncrement: 10, notes: "Quads — big 3"),
        ExerciseDefinition(id: "leg-ext", name: "Leg Extension", category: .legs, defaultSets: 3, repRangeMin: 6, repRangeMax: 10, weightIncrement: 5, notes: "Quads — rectus femoris, big 3"),
        ExerciseDefinition(id: "ham-curl", name: "Seated Hamstring Curl", category: .legs, defaultSets: 3, repRangeMin: 6, repRangeMax: 10, weightIncrement: 5, notes: "Hamstrings — knee flexion, big 3"),
        ExerciseDefinition(id: "sldl", name: "SLDL / RDL", category: .legs, defaultSets: 2, repRangeMin: 5, repRangeMax: 8, weightIncrement: 5, notes: "Hams + erectors — hip extension"),
        ExerciseDefinition(id: "hip-thrust", name: "Hip Thrust", category: .legs, defaultSets: 2, repRangeMin: 6, repRangeMax: 8, weightIncrement: 10, notes: "Glutes — shortened position"),
        ExerciseDefinition(id: "calf", name: "Calf Raise (Straight Leg)", category: .legs, defaultSets: 3, repRangeMin: 6, repRangeMax: 10, weightIncrement: 5, notes: "Gastroc — emphasize bottom ROM"),
    ]

    // MARK: Program with your edits applied

    static var push: [ExerciseDefinition] { ProgramOverrides.apply(to: defaultPush) }
    static var pull: [ExerciseDefinition] { ProgramOverrides.apply(to: defaultPull) }
    static var legs: [ExerciseDefinition] { ProgramOverrides.apply(to: defaultLegs) }

    static func exercises(for dayType: DayType) -> [ExerciseDefinition] {
        switch dayType {
        case .push: push
        case .pull: pull
        case .legs: legs
        case .recovery, .rest: []
        }
    }

    static var allExercises: [ExerciseDefinition] { push + pull + legs }

    static func defaultExercise(byId id: String) -> ExerciseDefinition? {
        (defaultPush + defaultPull + defaultLegs).first { $0.id == id }
    }

    /// No longer programmed, but kept so logged history still resolves names.
    static let retired: [ExerciseDefinition] = [
        ExerciseDefinition(id: "kelso", name: "Kelso Shrug / CS Row", category: .pull, defaultSets: 2, repRangeMin: 5, repRangeMax: 10, weightIncrement: 5, notes: "Retired"),
        ExerciseDefinition(id: "uh-tri", name: "Underhead Tricep Ext", category: .push, defaultSets: 2, repRangeMin: 8, repRangeMax: 12, weightIncrement: 2.5, notes: "Retired"),
        ExerciseDefinition(id: "adductor", name: "Adductor Machine", category: .legs, defaultSets: 2, repRangeMin: 8, repRangeMax: 12, weightIncrement: 5, notes: "Retired"),
    ]

    static func exercise(byId id: String) -> ExerciseDefinition? {
        allExercises.first { $0.id == id } ?? retired.first { $0.id == id }
    }
}
