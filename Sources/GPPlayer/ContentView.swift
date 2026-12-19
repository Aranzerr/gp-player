import SwiftUI

struct ContentView: View {
    @State private var coordinator: WebViewContainer.Coordinator?
    @State private var showingPicker = false

    var body: some View {
        ZStack(alignment: .topTrailing) {
            WebViewContainer { coord in
                self.coordinator = coord
            }
            .ignoresSafeArea()

            Button(action: { showingPicker = true }) {
                Image(systemName: "folder.badge.plus")
                    .font(.system(size: 20, weight: .semibold))
                    .padding(10)
                    .background(.ultraThinMaterial, in: Circle())
            }
            .padding()
        }
        .sheet(isPresented: $showingPicker) {
            DocumentPickerView { url in
                loadFile(at: url)
            }
        }
    }

    private func loadFile(at url: URL) {
        let secured = url.startAccessingSecurityScopedResource()
        defer { if secured { url.stopAccessingSecurityScopedResource() } }
        guard let data = try? Data(contentsOf: url) else { return }
        coordinator?.loadGPFile(data: data, fileName: url.lastPathComponent)
    }
}
