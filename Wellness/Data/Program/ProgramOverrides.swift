import Foundation

/// Program edits made in the app, stored in UserDefaults under `storageKey` so views can
/// observe them with `@AppStorage` and refresh when you change a rep range.
enum ProgramOverrides {
    static let storageKey = "programOverrides"

    static func load(from defaults: UserDefaults = .standard) -> [String: ExerciseSettings] {
        decode(defaults.data(forKey: storageKey))
    }

    static func decode(_ data: Data?) -> [String: ExerciseSettings] {
        guard let data, let value = try? JSONDecoder().decode([String: ExerciseSettings].self, from: data) else { return [:] }
        return value
    }

    static func save(_ overrides: [String: ExerciseSettings], to defaults: UserDefaults = .standard) {
        let trimmed = overrides.filter { !$0.value.isEmpty }
        defaults.set(trimmed.isEmpty ? nil : try? JSONEncoder().encode(trimmed), forKey: storageKey)
    }

    static func apply(to exercises: [ExerciseDefinition], overrides: [String: ExerciseSettings] = load()) -> [ExerciseDefinition] {
        exercises.map { apply(overrides[$0.id], to: $0) }
    }

    static func apply(_ settings: ExerciseSettings?, to exercise: ExerciseDefinition) -> ExerciseDefinition {
        guard let settings else { return exercise }
        var result = exercise
        result.defaultSets = settings.sets ?? exercise.defaultSets
        result.repRangeMin = settings.repMin ?? exercise.repRangeMin
        result.repRangeMax = max(settings.repMax ?? exercise.repRangeMax, result.repRangeMin)
        result.weightIncrement = settings.increment ?? exercise.weightIncrement
        result.restOverride = settings.restSeconds
        return result
    }
}
