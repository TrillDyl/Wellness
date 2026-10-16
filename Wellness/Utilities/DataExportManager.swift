import Foundation
import SwiftData

enum DataExportManager {
    static func exportData(context: ModelContext) throws -> Data {
        let sessionsDescriptor = FetchDescriptor<WorkoutSession>(sortBy: [SortDescriptor(\.date)])
        let sessions = try context.fetch(sessionsDescriptor)

        let wellnessDescriptor = FetchDescriptor<WellnessEntry>(sortBy: [SortDescriptor(\.date)])
        let wellness = try context.fetch(wellnessDescriptor)

        let tasksDescriptor = FetchDescriptor<DailyTaskCompletion>(sortBy: [SortDescriptor(\.date)])
        let tasks = try context.fetch(tasksDescriptor)

        let exportSessions = sessions.map { session in
            ExportWorkoutSession(
                id: session.id,
                date: session.date,
                dayType: session.dayType,
                completedAt: session.completedAt,
                exercises: session.exercises.sorted { $0.order < $1.order }.map { log in
                    ExportExerciseLog(
                        id: log.id,
                        exerciseId: log.exerciseId,
                        order: log.order,
                        sets: log.sortedSets.map { set in
                            ExportSetLog(
                                id: set.id,
                                setNumber: set.setNumber,
                                weight: set.weight,
                                reps: set.reps
                            )
                        }
                    )
                }
            )
        }

        let exportWellness = wellness.map { entry in
            ExportWellnessEntry(
                id: entry.id,
                date: entry.date,
                sleep: entry.sleep,
                bodyweight: entry.bodyweight,
                water: entry.water,
                energy: entry.energy,
                mood: entry.mood
            )
        }

        let exportTasks = tasks.map { task in
            ExportDailyTask(id: task.id, date: task.date, taskId: task.taskId)
        }

        let exportData = ExportData(
            exportDate: Date(),
            workoutSessions: exportSessions,
            wellnessEntries: exportWellness,
            dailyTaskCompletions: exportTasks
        )

        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        return try encoder.encode(exportData)
    }

    static func importData(_ data: Data, context: ModelContext) throws -> (sessions: Int, wellness: Int) {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        let imported = try decoder.decode(ExportData.self, from: data)

        for exportSession in imported.workoutSessions {
            let session = WorkoutSession(date: exportSession.date, dayType: exportSession.dayType)
            session.id = exportSession.id
            session.completedAt = exportSession.completedAt

            for exportLog in exportSession.exercises {
                let log = ExerciseLog(exerciseId: exportLog.exerciseId, order: exportLog.order)
                log.id = exportLog.id

                for exportSet in exportLog.sets {
                    let setLog = SetLog(setNumber: exportSet.setNumber, weight: exportSet.weight, reps: exportSet.reps)
                    setLog.id = exportSet.id
                    log.sets.append(setLog)
                }

                session.exercises.append(log)
            }

            context.insert(session)
        }

        for exportEntry in imported.wellnessEntries {
            let entry = WellnessEntry(
                date: exportEntry.date,
                bodyweight: exportEntry.bodyweight,
                sleep: exportEntry.sleep,
                water: exportEntry.water,
                energy: exportEntry.energy,
                mood: exportEntry.mood
            )
            entry.id = exportEntry.id
            context.insert(entry)
        }

        for exportTask in imported.dailyTaskCompletions {
            let task = DailyTaskCompletion(date: exportTask.date, taskId: exportTask.taskId)
            task.id = exportTask.id
            context.insert(task)
        }

        return (sessions: imported.workoutSessions.count, wellness: imported.wellnessEntries.count)
    }

    static func resetAllData(context: ModelContext) throws {
        try context.delete(model: WorkoutSession.self)
        try context.delete(model: ExerciseLog.self)
        try context.delete(model: SetLog.self)
        try context.delete(model: WellnessEntry.self)
        try context.delete(model: DailyTaskCompletion.self)
    }
}
