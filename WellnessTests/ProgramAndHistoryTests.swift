import Foundation
import SwiftData
import Testing
@testable import Wellness

@MainActor
struct ProgramOverridesTests {
    private let base = ExerciseDefinition(
        id: "flat-bench", name: "Bench", category: .push, defaultSets: 3,
        repRangeMin: 4, repRangeMax: 6, weightIncrement: 5, notes: ""
    )

    @Test func emptySettingsKeepDefaults() {
        #expect(ProgramOverrides.apply(nil, to: base) == base)
        #expect(ProgramOverrides.apply(ExerciseSettings(), to: base).restSeconds == 180)
    }

    @Test func settingsOverrideFields() {
        let edited = ProgramOverrides.apply(ExerciseSettings(sets: 4, repMin: 5, repMax: 8, increment: 2.5, restSeconds: 150), to: base)
        #expect(edited.defaultSets == 4)
        #expect(edited.repRangeMin == 5)
        #expect(edited.repRangeMax == 8)
        #expect(edited.weightIncrement == 2.5)
        #expect(edited.restSeconds == 150)
    }

    @Test func repMaxNeverBelowRepMin() {
        let edited = ProgramOverrides.apply(ExerciseSettings(repMin: 8, repMax: 6), to: base)
        #expect(edited.repRangeMax == 8)
    }

    @Test func roundTripsThroughDefaults() throws {
        let defaults = try #require(UserDefaults(suiteName: "ProgramOverridesTests"))
        defaults.removePersistentDomain(forName: "ProgramOverridesTests")
        ProgramOverrides.save(["flat-bench": ExerciseSettings(sets: 5), "empty": ExerciseSettings()], to: defaults)
        let loaded = ProgramOverrides.load(from: defaults)
        #expect(loaded == ["flat-bench": ExerciseSettings(sets: 5)])
    }
}

@MainActor
struct ExerciseHistoryTests {
    private func makeContainer() throws -> ModelContainer {
        try ModelContainer(
            for: WorkoutSession.self, ExerciseLog.self, SetLog.self, WellnessEntry.self, DailyTaskCompletion.self, DiaryEntry.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
    }

    private func session(_ context: ModelContext, day: String, date: Date, completed: Date, lifts: [String: [(Double, Int)]]) -> WorkoutSession {
        let session = WorkoutSession(date: date, dayType: day)
        session.completedAt = completed
        context.insert(session)
        for (order, (id, sets)) in lifts.sorted(by: { $0.key < $1.key }).enumerated() {
            let log = ExerciseLog(exerciseId: id, order: order)
            session.exercises.append(log)
            for (index, set) in sets.enumerated() {
                log.sets.append(SetLog(setNumber: index + 1, weight: set.0, reps: set.1))
            }
        }
        return session
    }

    @Test func findsExerciseFromOlderSessionWhenSkippedLastTime() throws {
        let container = try makeContainer()
        let context = container.mainContext
        let older = Date(timeIntervalSince1970: 1_000_000)
        let newer = Date(timeIntervalSince1970: 2_000_000)
        let sessions = [
            session(context, day: "pull", date: older, completed: older, lifts: ["hammer": [(35, 8)]]),
            session(context, day: "pull", date: newer, completed: newer, lifts: ["lat-pd": [(150, 6)]]),
        ]
        let history = ExerciseHistory.newestFirst(sessions)
        #expect(ExerciseHistory.lastSets(for: "hammer", in: history) == [LoggedSet(weight: 35, reps: 8)])
        #expect(ExerciseHistory.lastSets(for: "lat-pd", in: history) == [LoggedSet(weight: 150, reps: 6)])
        #expect(ExerciseHistory.lastSets(for: "preacher", in: history) == nil)
    }

    @Test func sameDaySessionsOrderByFinishTime() throws {
        let container = try makeContainer()
        let context = container.mainContext
        let day = Calendar.current.startOfDay(for: .now)
        let first = session(context, day: "push", date: day, completed: day.addingTimeInterval(3600), lifts: ["flat-bench": [(185, 5)]])
        let second = session(context, day: "push", date: day, completed: day.addingTimeInterval(5400), lifts: ["flat-bench": [(190, 4)]])
        let history = ExerciseHistory.newestFirst([first, second])
        #expect(history.first === second)
        #expect(ExerciseHistory.lastSets(for: "flat-bench", in: history) == [LoggedSet(weight: 190, reps: 4)])
    }
}

@MainActor
struct WorkoutDraftTests {
    @Test func roundTripsAndReportsProgress() throws {
        let draft = WorkoutDraft(
            dayType: .pull, startedAt: .now,
            exercises: [.init(exerciseId: "lat-pd", weights: [150], reps: [5], done: [true])],
            restEndDate: nil, restTotal: 180
        )
        let decoded = try #require(WorkoutDraft.decode(draft.encoded()))
        #expect(decoded == draft)
        #expect(decoded.hasProgress)
        #expect(!decoded.isStale)
    }

    @Test func oldDraftsAreStale() {
        let draft = WorkoutDraft(dayType: .push, startedAt: .now.addingTimeInterval(-13 * 3600), exercises: [], restEndDate: nil, restTotal: 120)
        #expect(draft.isStale)
        #expect(!draft.hasProgress)
    }
}

@MainActor
struct WorkoutStatsTests {
    @Test func prCountsMatchPerSessionCalculation() throws {
        let container = try ModelContainer(
            for: WorkoutSession.self, ExerciseLog.self, SetLog.self, WellnessEntry.self, DailyTaskCompletion.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = container.mainContext
        let weights: [Double] = [100, 110, 105, 120]
        let sessions = weights.enumerated().map { index, weight in
            let date = Date(timeIntervalSince1970: Double(index + 1) * 86_400 * 7)
            let session = WorkoutSession(date: date, dayType: "push")
            session.completedAt = date
            context.insert(session)
            let log = ExerciseLog(exerciseId: "flat-bench", order: 0)
            session.exercises.append(log)
            log.sets.append(SetLog(setNumber: 1, weight: weight, reps: 5))
            return session
        }
        let counts = WorkoutStats.prCounts(sessions)
        #expect(sessions.map { counts[$0.id] ?? -1 } == [0, 1, 0, 1])
        for session in sessions {
            #expect(counts[session.id] == WorkoutStats.personalRecords(in: session, history: sessions).count)
        }
    }
}

struct AppExpiryTests {
    @Test func readsExpirationDateFromSignedProfile() throws {
        let plist = """
        <?xml version="1.0" encoding="UTF-8"?>
        <!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
        <plist version="1.0"><dict><key>ExpirationDate</key><date>2026-10-27T21:15:00Z</date></dict></plist>
        """
        // Real profiles wrap the plist in binary signature data on both sides.
        let profile = Data([0x30, 0x82, 0x00, 0xFF]) + Data(plist.utf8) + Data([0xA0, 0x82, 0x01])
        let expected = try Date("2026-10-27T21:15:00Z", strategy: .iso8601)
        #expect(AppExpiry.expirationDate(inProfile: profile) == expected)
        #expect(AppExpiry.expirationDate(inProfile: Data("not a profile".utf8)) == nil)
    }
}
