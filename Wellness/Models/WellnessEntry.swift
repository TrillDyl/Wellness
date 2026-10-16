import Foundation
import SwiftData

@Model
final class WellnessEntry {
    var id: UUID
    var date: Date
    // sleep, water, energy and mood are no longer tracked; kept so existing
    // stores and exports load without a migration.
    var sleep: Double
    var bodyweight: Double
    var water: Double
    var energy: Int
    var mood: Int

    init(date: Date, bodyweight: Double, sleep: Double = 0, water: Double = 0, energy: Int = 0, mood: Int = 0) {
        self.id = UUID()
        self.date = Calendar.current.startOfDay(for: date)
        self.sleep = sleep
        self.bodyweight = bodyweight
        self.water = water
        self.energy = energy
        self.mood = mood
    }
}
