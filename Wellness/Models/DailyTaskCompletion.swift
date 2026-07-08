import Foundation
import SwiftData

@Model
final class DailyTaskCompletion {
    var id: UUID
    var date: Date
    var taskId: String

    init(date: Date, taskId: String) {
        self.id = UUID()
        self.date = Calendar.current.startOfDay(for: date)
        self.taskId = taskId
    }
}
