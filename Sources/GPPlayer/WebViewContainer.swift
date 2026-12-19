import SwiftUI
import WebKit

struct WebViewContainer: UIViewRepresentable {
    var onReady: (Coordinator) -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator()
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(LocalSchemeHandler(), forURLScheme: "gpapp")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.scrollView.bounces = false
        context.coordinator.webView = webView

        if let url = URL(string: "gpapp://localhost/index.html") {
            webView.load(URLRequest(url: url))
        }

        DispatchQueue.main.async {
            onReady(context.coordinator)
        }

        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject {
        var webView: WKWebView?

        func loadGPFile(data: Data, fileName: String) {
            let base64 = data.base64EncodedString()
            let escapedName = fileName
                .replacingOccurrences(of: "\\", with: "\\\\")
                .replacingOccurrences(of: "'", with: "\\'")
            let js = "window.loadGPFileFromNative && window.loadGPFileFromNative('\(base64)', '\(escapedName)');"
            webView?.evaluateJavaScript(js, completionHandler: nil)
        }
    }
}
