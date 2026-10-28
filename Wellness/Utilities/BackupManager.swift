import Foundation
import SwiftData

/// Writes a daily JSON backup to the app's Documents/Backups folder, which shows up in
/// the Files app under On My iPhone › Wellness. Keeps the newest `keepCount` files.
enum BackupManager {
    static let keepCount = 7

    static var folder: URL {
        URL.documentsDirectory.appending(path: "Backups", directoryHint: .isDirectory)
    }

    static func writeBackup(context: ModelContext, now: Date = .now) {
        do {
            let snapshot = try DataExportManager.snapshot(context: context)
            guard !snapshot.workoutSessions.isEmpty || !snapshot.wellnessEntries.isEmpty
                    || !(snapshot.diaryEntries ?? []).isEmpty
                    || !(snapshot.medicationDoses ?? []).isEmpty else { return }
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let name = "ppl-backup-\(now.formatted(.iso8601.year().month().day())).json"
            try DataExportManager.encode(snapshot).write(to: folder.appending(path: name), options: .atomic)
            try prune()
        } catch {
            // A missed backup isn't worth interrupting you for; the next one will try again.
        }
    }

    private static func prune() throws {
        let files = try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
            .filter { $0.lastPathComponent.hasPrefix("ppl-backup-") }
            .sorted { $0.lastPathComponent > $1.lastPathComponent }
        for old in files.dropFirst(keepCount) {
            try FileManager.default.removeItem(at: old)
        }
    }
}
