import { Component } from 'react';
import { useLocation } from 'react-router-dom';
import { ErrorState } from './StateViews.jsx';

class ErrorBoundaryInner extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  handleRetry = () => {
    this.setState({ error: null });
    if (typeof this.props.onRetry === 'function') {
      this.props.onRetry();
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '24px 16px', maxWidth: '720px', margin: '0 auto' }}>
          <ErrorState
            title="Unable to load this page"
            description={
              this.state.error?.message ||
              'A rendering or module loading error occurred. Try reloading the page.'
            }
            onRetry={this.handleRetry}
          />
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Catch lazy route import and render errors so the app displays a recoverable error view instead of a blank screen.
 * @param {{ children: import('react').ReactNode, onRetry?: () => void }} props
 */
export function RouteErrorBoundary({ children, onRetry }) {
  const location = useLocation();
  return (
    <ErrorBoundaryInner resetKey={location.pathname} onRetry={onRetry}>
      {children}
    </ErrorBoundaryInner>
  );
}
