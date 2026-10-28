import Foundation
import SwiftData
import Testing
@testable import Wellness

@MainActor
struct DataImportTests {
    private func makeContext() throws -> ModelContext {
        let container = try ModelContainer(
            for: WorkoutSession.self, ExerciseLog.self, SetLog.self, WellnessEntry.self, DailyTaskCompletion.self, DiaryEntry.self, MedicationDose.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        return ModelContext(container)
    }

    private func sampleExport() throws -> Data {
        let day = Calendar.current.startOfDay(for: Date(timeIntervalSince1970: 1_800_000_000))
        let export = ExportData(
            exportDate: day,
            workoutSessions: [
                ExportWorkoutSession(id: UUID(), date: day, dayType: "push", completedAt: day, exercises: [
                    ExportExerciseLog(id: UUID(), exerciseId: "flat-bench", order: 0, sets: [
                        ExportSetLog(id: UUID(), setNumber: 1, weight: 185, reps: 5),
                    ]),
                ]),
            ],
            wellnessEntries: [
                ExportWellnessEntry(id: UUID(), date: day, sleep: 0, bodyweight: 159, water: 0, energy: 0, mood: 0),
            ],
            dailyTaskCompletions: [ExportDailyTask(id: UUID(), date: day, taskId: "workout")]
        )
        return try DataExportManager.encode(export)
    }

    @Test func importingTheSameFileTwiceAddsNothingTheSecondTime() throws {
        let context = try makeContext()
        let data = try sampleExport()

        let first = try DataExportManager.importData(data, context: context)
        #expect(first == .init(newSessions: 1, skippedSessions: 0, newWeighIns: 1, skippedWeighIns: 0))

        let second = try DataExportManager.importData(data, context: context)
        #expect(second == .init(newSessions: 0, skippedSessions: 1, newWeighIns: 0, skippedWeighIns: 1))

        #expect(try context.fetchCount(FetchDescriptor<WorkoutSession>()) == 1)
        #expect(try context.fetchCount(FetchDescriptor<SetLog>()) == 1)
        #expect(try context.fetchCount(FetchDescriptor<WellnessEntry>()) == 1)
        #expect(try context.fetchCount(FetchDescriptor<DailyTaskCompletion>()) == 1)
    }

    @Test func exportRoundTripsThroughImport() throws {
        let source = try makeContext()
        try DataExportManager.importData(try sampleExport(), context: source)
        let exported = try DataExportManager.exportData(context: source)

        let target = try makeContext()
        let result = try DataExportManager.importData(exported, context: target)
        #expect(result.newSessions == 1)
        let set = try #require(try target.fetch(FetchDescriptor<SetLog>()).first)
        #expect(set.weight == 185 && set.reps == 5)
    }

    @Test func diaryNotesRoundTripAndKeepOnePerDay() throws {
        let day = Calendar.current.startOfDay(for: Date(timeIntervalSince1970: 1_800_000_000))
        let source = try makeContext()
        source.insert(DiaryEntry(date: day, text: "Felt strong on bench", photo: Data([1, 2, 3])))
        let exported = try DataExportManager.exportData(context: source)

        let target = try makeContext()
        target.insert(DiaryEntry(date: day, text: "Already here"))
        let result = try DataExportManager.importData(exported, context: target)
        #expect(result.newNotes == 0)
        #expect(try target.fetch(FetchDescriptor<DiaryEntry>()).map(\.text) == ["Already here"])

        let empty = try makeContext()
        #expect(try DataExportManager.importData(exported, context: empty).newNotes == 1)
        let restored = try #require(try empty.fetch(FetchDescriptor<DiaryEntry>()).first)
        #expect(restored.text == "Felt strong on bench")
        #expect(restored.photo == Data([1, 2, 3]))
    }
}
