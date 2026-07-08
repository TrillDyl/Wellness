import Foundation
import SwiftData

@Model
final class WellnessEntry {
    var id: UUID
    var date: Date
    var sleep: Double
    var bodyweight: Double
    var water: Double
    var energy: Int
    var mood: Int

    init(date: Date, sleep: Double, bodyweight: Double, water: Double, energy: Int, mood: Int) {
        self.id = UUID()
        self.date = Calendar.current.startOfDay(for: date)
        self.sleep = sleep
        self.bodyweight = bodyweight
        self.water = water
        self.energy = energy
        self.mood = mood
    }
}
