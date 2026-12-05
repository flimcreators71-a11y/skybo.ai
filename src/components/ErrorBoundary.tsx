import { Component, ErrorInfo, ReactNode } from 'react';
import { SkyboLogo } from './SkyboLogo';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'Something went wrong while rendering Skybo.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) readable = parsed.error;
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#000000] text-white flex items-center justify-center px-6">
          <div className="max-w-[520px] w-full bg-[#181818] border border-[#313131] rounded-2xl p-8 text-center">
            <div className="flex justify-center mb-4">
              <SkyboLogo className="w-8 h-8 text-white" />
            </div>
            <h1 className="heading-4 text-white mb-3">Unable to complete action</h1>
            <p className="body-6 text-[#B9B9B9] mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 rounded-lg bg-white text-black button-sm cursor-pointer hover:opacity-90"
            >
              Return to workspace
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
