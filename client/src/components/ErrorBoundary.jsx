import { Component } from "react";

// Catches render-time errors so the app shows a message instead of a blank
// white screen. Text is intentionally bilingual (no i18n dependency) because
// this must work even if everything else is broken.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("App crashed:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="app">
          <div className="brand">G<span className="hl">AY</span>M</div>
          <div className="card">
            <div className="section-title">Something went wrong · 出错了</div>
            <p className="muted small">
              The app hit an unexpected error. Reloading usually fixes it.<br />
              应用遇到意外错误，刷新一下通常就能解决。
            </p>
            <pre
              className="muted small"
              style={{ whiteSpace: "pre-wrap", overflowX: "auto", opacity: 0.6 }}
            >
              {String(this.state.error?.message || this.state.error)}
            </pre>
            <div className="spacer" />
            <button className="btn-primary" onClick={() => window.location.reload()}>
              Reload · 重新加载
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
