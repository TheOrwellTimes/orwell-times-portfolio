// Adapted source-only UIKit illustration, not a native runnable app.
import UIKit

enum LoadingState {
    case loading, loaded(String), partial(String), unavailable
}

final class LoadingStateView: UIStackView {
    private let spinner = UIActivityIndicatorView(style: .medium)
    private let message = UILabel()

    override init(frame: CGRect) {
        super.init(frame: frame)
        axis = .vertical
        spacing = 8
        message.numberOfLines = 0
        message.accessibilityTraits = .staticText
        addArrangedSubview(spinner)
        addArrangedSubview(message)
        render(.loading)
    }

    required init(coder: NSCoder) { fatalError("Use init(frame:)") }

    // UI callers render on the main thread; no detail requests are launched here.
    func render(_ state: LoadingState) {
        spinner.stopAnimating()
        spinner.isHidden = true
        switch state {
        case .loading:
            spinner.isHidden = false
            spinner.startAnimating()
            message.text = "Loading summary..."
        case .loaded(let summary): message.text = summary
        case .partial(let summary): message.text = summary + "\nCoverage is incomplete."
        case .unavailable: message.text = "Summary unavailable. Missing data is not zero."
        }
    }
}
