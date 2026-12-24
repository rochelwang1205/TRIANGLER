import { Component, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';

// 導覽列在 ErrorBoundary 外面，從那裡換頁時也要離開錯誤畫面
function ResetOnNavigate({ onReset }) {
  const { key } = useLocation();
  const failedKey = useRef(key);

  useEffect(() => {
    if (key !== failedKey.current) onReset();
  }, [key, onReset]);

  return null;
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <main className="error-boundary">
          <ResetOnNavigate onReset={this.handleReset} />
          <div className="container text-center">
            <h1 className="page-title">發生錯誤</h1>
            <p className="error-boundary__message">頁面載入時發生問題，請稍後再試。</p>
            <Link to="/" className="btn-yellow">
              返回首頁
            </Link>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
