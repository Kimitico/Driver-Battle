import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Card } from './Card';
import { EmptyState } from './EmptyState';

export interface ErrorBoundaryProps {
  children: ReactNode;
  title?: string;
  description?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Reusable React error boundary styled for the Driver Battle F1 design system.
 * Catches unexpected rendering errors without replacing provider/loading states.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught a rendering error:', error, info);
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const {
      title = 'Something Went Wrong',
      description = 'An unexpected error occurred while rendering this view. Try again to recover.',
    } = this.props;

    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6" role="alert">
        <Card surface="card" accent="top-red">
          <EmptyState
            icon={<AlertTriangle className="h-7 w-7" aria-hidden="true" />}
            title={title}
            description={description}
            action={
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-2 rounded-sm border border-f1-red bg-f1-red px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-f1-red-hover"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try Again
              </button>
            }
          />
          {import.meta.env.DEV && this.state.error && (
            <pre className="mt-4 overflow-x-auto rounded-sm border border-f1-border bg-f1-surface p-3 text-left font-mono text-[11px] text-f1-red">
              {this.state.error.message}
            </pre>
          )}
        </Card>
      </div>
    );
  }
}
