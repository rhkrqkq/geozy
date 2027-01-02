import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GeozyBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

// 웹뷰 뒤 배경(당겨서 바운스·화면 전환 시 보이는 곳)을 웹의 --bg와 같은 색으로, 다크 모드도 따라가게
// capacitor.config.ts의 backgroundColor는 한 가지 색만 지정할 수 있어 여기서 설정
final class GeozyBridgeViewController: CAPBridgeViewController {
    private static let background = UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x0b / 255, green: 0x0d / 255, blue: 0x12 / 255, alpha: 1)
            : UIColor(red: 0xf6 / 255, green: 0xf7 / 255, blue: 0xf9 / 255, alpha: 1)
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        view.backgroundColor = Self.background
        webView?.backgroundColor = Self.background
        webView?.scrollView.backgroundColor = Self.background
    }
}
