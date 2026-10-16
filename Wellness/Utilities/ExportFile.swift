import CoreTransferable
import Foundation
import UniformTypeIdentifiers

/// A snapshot of all data, shared as a dated .json file through `ShareLink`.
struct ExportFile: Transferable {
    let export: ExportData

    var filename: String {
        "ppl-wellness-\(export.exportDate.formatted(.iso8601.year().month().day())).json"
    }

    static var transferRepresentation: some TransferRepresentation {
        DataRepresentation(exportedContentType: .json) { file in
            try DataExportManager.encode(file.export)
        }
        .suggestedFileName { $0.filename }
    }
}
