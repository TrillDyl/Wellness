import Foundation

struct DailyTask: Identifiable {
    let id: String
    let label: String
    /// SF Symbol name
    let icon: String
}

enum DailyTaskList {
    static func tasks(for dayType: DayType) -> [DailyTask] {
        switch dayType {
        case .push:
            return workoutTasks(type: "push")
        case .pull:
            return workoutTasks(type: "pull")
        case .legs:
            return workoutTasks(type: "legs")
        case .recovery:
            return recoveryTasks
        case .rest:
            return restTasks
        }
    }

    private static func workoutTasks(type: String) -> [DailyTask] {
        [
            DailyTask(id: "workout", label: "Complete \(type) workout", icon: "dumbbell.fill"),
            DailyTask(id: "walk", label: "Walk 15-20 min (post-meal ideal)", icon: "figure.walk"),
            DailyTask(id: "water", label: "Hit daily water target", icon: "drop.fill"),
            DailyTask(id: "checkin", label: "Log wellness check-in", icon: "chart.bar.fill"),
        ]
    }

    private static let recoveryTasks: [DailyTask] = [
        DailyTask(id: "mobility", label: "Mobility routine (15 min)", icon: "figure.flexibility"),
        DailyTask(id: "zone2", label: "Zone 2 cardio (30-45 min)", icon: "heart.fill"),
        DailyTask(id: "hiit", label: "HIIT finisher (optional)", icon: "flame.fill"),
        DailyTask(id: "walk", label: "Walk 15-20 min (post-meal ideal)", icon: "figure.walk"),
        DailyTask(id: "water", label: "Hit daily water target", icon: "drop.fill"),
        DailyTask(id: "checkin", label: "Log wellness check-in", icon: "chart.bar.fill"),
    ]

    private static let restTasks: [DailyTask] = [
        DailyTask(id: "stretch", label: "Light stretching / foam roll", icon: "figure.cooldown"),
        DailyTask(id: "walk", label: "Walk 15-20 min (post-meal ideal)", icon: "figure.walk"),
        DailyTask(id: "water", label: "Hit daily water target", icon: "drop.fill"),
        DailyTask(id: "checkin", label: "Log wellness check-in", icon: "chart.bar.fill"),
    ]
}
