#if DEBUG
import Foundation
import SwiftData

/// In-memory store with a few weeks of push/pull sessions and weigh-ins, for SwiftUI previews.
enum PreviewData {
    @MainActor static let container: ModelContainer = {
        let container = try! ModelContainer(
            for: WorkoutSession.self, ExerciseLog.self, SetLog.self, WellnessEntry.self, DailyTaskCompletion.self, DiaryEntry.self, MedicationDose.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = container.mainContext
        let calendar = Calendar.current
        let today = calendar.startOfDay(for: .now)

        for week in 0..<4 {
            for (dayOffset, dayType) in [(1, DayType.push), (2, .pull)] {
                guard let date = calendar.date(byAdding: .day, value: -(28 - week * 7 - dayOffset), to: today) else { continue }
                let session = WorkoutSession(date: date, dayType: dayType.rawValue)
                session.completedAt = date.addingTimeInterval(3600)
                context.insert(session)
                for (order, exercise) in ExerciseCatalog.exercises(for: dayType).enumerated() {
                    let log = ExerciseLog(exerciseId: exercise.id, order: order)
                    session.exercises.append(log)
                    let base = 40 + Double(order) * 15 + Double(week) * exercise.weightIncrement
                    for set in 1...exercise.defaultSets {
                        log.sets.append(SetLog(setNumber: set, weight: base, reps: exercise.repRangeMin + (week + set) % 3))
                    }
                }
            }
        }

        for day in stride(from: 0, to: 28, by: 3) {
            if let date = calendar.date(byAdding: .day, value: -day, to: today) {
                context.insert(WellnessEntry(date: date, bodyweight: 160 - Double(day) * 0.05))
            }
        }
        return container
    }()

    @MainActor static var latestSession: WorkoutSession {
        try! container.mainContext.fetch(FetchDescriptor<WorkoutSession>(sortBy: [SortDescriptor(\.date, order: .reverse)])).first!
    }
}
#endif
