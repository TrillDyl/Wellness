import Foundation
import SwiftData
import Testing
@testable import Wellness

struct DoseScheduleTests {
    private let calendar = Calendar.current
    private let monday = Calendar.current.date(from: DateComponents(year: 2026, month: 10, day: 26, hour: 20))!

    private func day(_ offset: Int, from date: Date) -> Date {
        calendar.date(byAdding: .day, value: offset, to: date)!
    }

    @Test func nothingToCountFromBeforeTheFirstDose() {
        #expect(DoseSchedule.status(lastDose: nil, today: monday) == .notStarted)
    }

    @Test func countsDownSevenDaysFromTheDose() {
        #expect(DoseSchedule.status(lastDose: monday, today: monday) == .dueIn(days: 7))
        #expect(DoseSchedule.status(lastDose: monday, today: day(4, from: monday)) == .dueIn(days: 3))
        // Time of day doesn't matter, only the calendar day.
        let earlyNextMorning = calendar.startOfDay(for: day(1, from: monday))
        #expect(DoseSchedule.status(lastDose: monday, today: earlyNextMorning) == .dueIn(days: 6))
    }

    @Test func dueOnTheSeventhDayThenOverdue() {
        #expect(DoseSchedule.status(lastDose: monday, today: day(7, from: monday)) == .dueToday)
        #expect(DoseSchedule.status(lastDose: monday, today: day(8, from: monday)) == .overdue(days: 1))
        #expect(DoseSchedule.status(lastDose: monday, today: day(10, from: monday)) == .overdue(days: 3))
    }

    @Test func aLateDoseRestartsTheCountdownFromTheDayItWasMarked() {
        let lateDose = day(9, from: monday)
        #expect(DoseSchedule.nextDue(after: lateDose) == calendar.startOfDay(for: day(16, from: monday)))
        #expect(DoseSchedule.status(lastDose: lateDose, today: lateDose) == .dueIn(days: 7))
    }

    @MainActor
    @Test func dosesSurviveExportAndImportOncePerDay() throws {
        func makeContext() throws -> ModelContext {
            let container = try ModelContainer(
                for: WorkoutSession.self, ExerciseLog.self, SetLog.self, WellnessEntry.self, DailyTaskCompletion.self, DiaryEntry.self, MedicationDose.self,
                configurations: ModelConfiguration(isStoredInMemoryOnly: true)
            )
            return ModelContext(container)
        }
        let source = try makeContext()
        source.insert(MedicationDose(date: monday))
        source.insert(MedicationDose(date: day(7, from: monday)))
        let data = try DataExportManager.exportData(context: source)

        let target = try makeContext()
        target.insert(MedicationDose(date: monday))
        let result = try DataExportManager.importData(data, context: target)

        #expect(result.newDoses == 1)
        #expect(try target.fetchCount(FetchDescriptor<MedicationDose>()) == 2)
    }
}
