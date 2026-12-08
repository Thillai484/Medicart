import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="auth-callback-page">
          <div className="auth-callback-card">
            <h1 className="auth-form-title" style={{ textAlign: 'center' }}>
              Something went wrong.
            </h1>
            <p className="auth-form-sub" style={{ textAlign: 'center' }}>
              An unexpected error occurred. Please reload the page.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={() => window.location.reload()}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
