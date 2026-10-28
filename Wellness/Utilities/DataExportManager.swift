import Foundation
import SwiftData

enum DataExportManager {
    struct ImportResult: Equatable {
        var newSessions = 0
        var skippedSessions = 0
        var newWeighIns = 0
        var skippedWeighIns = 0
        var newNotes = 0
        var newDoses = 0

        var summary: String {
            var parts = ["Imported \(newSessions) workout\(newSessions == 1 ? "" : "s") and \(newWeighIns) weigh-in\(newWeighIns == 1 ? "" : "s")."]
            if newNotes > 0 {
                parts.append("Added \(newNotes) diary note\(newNotes == 1 ? "" : "s").")
            }
            if newDoses > 0 {
                parts.append("Added \(newDoses) \(DoseSchedule.name) dose\(newDoses == 1 ? "" : "s").")
            }
            if skippedSessions + skippedWeighIns > 0 {
                parts.append("Skipped \(skippedSessions + skippedWeighIns) already in the app.")
            }
            return parts.joined(separator: " ")
        }
    }

    // MARK: Export

    static func snapshot(context: ModelContext) throws -> ExportData {
        let sessions = try context.fetch(FetchDescriptor<WorkoutSession>(sortBy: [SortDescriptor(\.date)]))
        let wellness = try context.fetch(FetchDescriptor<WellnessEntry>(sortBy: [SortDescriptor(\.date)]))
        let tasks = try context.fetch(FetchDescriptor<DailyTaskCompletion>(sortBy: [SortDescriptor(\.date)]))
        let diary = try context.fetch(FetchDescriptor<DiaryEntry>(sortBy: [SortDescriptor(\.date)]))
        let doses = try context.fetch(FetchDescriptor<MedicationDose>(sortBy: [SortDescriptor(\.date)]))

        return ExportData(
            exportDate: .now,
            workoutSessions: sessions.map { session in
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
                            sets: log.sortedSets.map { ExportSetLog(id: $0.id, setNumber: $0.setNumber, weight: $0.weight, reps: $0.reps) }
                        )
                    }
                )
            },
            wellnessEntries: wellness.map {
                ExportWellnessEntry(id: $0.id, date: $0.date, sleep: $0.sleep, bodyweight: $0.bodyweight,
                                    water: $0.water, energy: $0.energy, mood: $0.mood)
            },
            dailyTaskCompletions: tasks.map { ExportDailyTask(id: $0.id, date: $0.date, taskId: $0.taskId) },
            programOverrides: ProgramOverrides.load(),
            diaryEntries: diary.map { ExportDiaryEntry(id: $0.id, date: $0.date, text: $0.text, updatedAt: $0.updatedAt, photo: $0.photo) },
            medicationDoses: doses.map { ExportMedicationDose(id: $0.id, date: $0.date, loggedAt: $0.loggedAt) }
        )
    }

    nonisolated static func encode(_ export: ExportData) throws -> Data {
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        return try encoder.encode(export)
    }

    static func exportData(context: ModelContext) throws -> Data {
        try encode(snapshot(context: context))
    }

    // MARK: Import

    /// Adds records from an export, skipping anything already in the app (matched by ID,
    /// or by date for weigh-ins), so importing the same file twice changes nothing.
    @discardableResult
    static func importData(_ data: Data, context: ModelContext) throws -> ImportResult {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        let imported = try decoder.decode(ExportData.self, from: data)
        var result = ImportResult()

        let existingSessions = Set(try context.fetch(FetchDescriptor<WorkoutSession>()).map(\.id))
        for exportSession in imported.workoutSessions {
            guard !existingSessions.contains(exportSession.id) else {
                result.skippedSessions += 1
                continue
            }
            let session = WorkoutSession(date: exportSession.date, dayType: exportSession.dayType)
            session.id = exportSession.id
            session.completedAt = exportSession.completedAt
            for exportLog in exportSession.exercises {
                let log = ExerciseLog(exerciseId: exportLog.exerciseId, order: exportLog.order)
                log.id = exportLog.id
                for exportSet in exportLog.sets {
                    let set = SetLog(setNumber: exportSet.setNumber, weight: exportSet.weight, reps: exportSet.reps)
                    set.id = exportSet.id
                    log.sets.append(set)
                }
                session.exercises.append(log)
            }
            context.insert(session)
            result.newSessions += 1
        }

        let existingWellness = try context.fetch(FetchDescriptor<WellnessEntry>())
        var wellnessIDs = Set(existingWellness.map(\.id))
        var wellnessDays = Set(existingWellness.map(\.date))
        for exportEntry in imported.wellnessEntries {
            let day = Calendar.current.startOfDay(for: exportEntry.date)
            guard !wellnessIDs.contains(exportEntry.id), !wellnessDays.contains(day) else {
                result.skippedWeighIns += 1
                continue
            }
            let entry = WellnessEntry(date: exportEntry.date, bodyweight: exportEntry.bodyweight, sleep: exportEntry.sleep,
                                      water: exportEntry.water, energy: exportEntry.energy, mood: exportEntry.mood)
            entry.id = exportEntry.id
            context.insert(entry)
            wellnessIDs.insert(entry.id)
            wellnessDays.insert(day)
            result.newWeighIns += 1
        }

        let existingTasks = try context.fetch(FetchDescriptor<DailyTaskCompletion>())
        var taskKeys = Set(existingTasks.map { "\($0.date.timeIntervalSince1970)|\($0.taskId)" })
        for exportTask in imported.dailyTaskCompletions {
            let task = DailyTaskCompletion(date: exportTask.date, taskId: exportTask.taskId)
            let key = "\(task.date.timeIntervalSince1970)|\(task.taskId)"
            guard taskKeys.insert(key).inserted else { continue }
            task.id = exportTask.id
            context.insert(task)
        }

        // One note per day: a day that already has a note here keeps it.
        let existingDiary = try context.fetch(FetchDescriptor<DiaryEntry>())
        var diaryIDs = Set(existingDiary.map(\.id))
        var diaryDays = Set(existingDiary.map(\.date))
        for exportNote in imported.diaryEntries ?? [] {
            let day = Calendar.current.startOfDay(for: exportNote.date)
            guard !diaryIDs.contains(exportNote.id), !diaryDays.contains(day) else { continue }
            let note = DiaryEntry(date: exportNote.date, text: exportNote.text, photo: exportNote.photo)
            note.id = exportNote.id
            note.updatedAt = exportNote.updatedAt
            context.insert(note)
            diaryIDs.insert(note.id)
            diaryDays.insert(day)
            result.newNotes += 1
        }

        // One dose per day, same as logging in the app.
        let existingDoses = try context.fetch(FetchDescriptor<MedicationDose>())
        var doseIDs = Set(existingDoses.map(\.id))
        var doseDays = Set(existingDoses.map(\.date))
        for exportDose in imported.medicationDoses ?? [] {
            let day = Calendar.current.startOfDay(for: exportDose.date)
            guard !doseIDs.contains(exportDose.id), !doseDays.contains(day) else { continue }
            let dose = MedicationDose(date: exportDose.date)
            dose.id = exportDose.id
            dose.loggedAt = exportDose.loggedAt
            context.insert(dose)
            doseIDs.insert(dose.id)
            doseDays.insert(day)
            result.newDoses += 1
        }

        // Program edits on this device win; the import only fills in exercises you haven't edited.
        if let incoming = imported.programOverrides, !incoming.isEmpty {
            ProgramOverrides.save(ProgramOverrides.load().merging(incoming) { local, _ in local })
        }

        return result
    }

    static func resetAllData(context: ModelContext) throws {
        try context.delete(model: WorkoutSession.self)
        try context.delete(model: ExerciseLog.self)
        try context.delete(model: SetLog.self)
        try context.delete(model: WellnessEntry.self)
        try context.delete(model: DailyTaskCompletion.self)
        try context.delete(model: DiaryEntry.self)
        try context.delete(model: MedicationDose.self)
    }
}
