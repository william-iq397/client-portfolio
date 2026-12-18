import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something interrupted this view. Please reload to continue.';
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendly = `Database operation notice (${parsed.operationType}): ${parsed.error}`;
        }
      } catch {
        if (this.state.errorMessage) friendly = this.state.errorMessage;
      }

      return (
        <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex items-center justify-center px-6 py-16">
          <div className="max-w-lg w-full border border-[#171717]/15 bg-[#ECE8DF]/40 p-8 md:p-10">
            <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#6B272B] mb-3">
              Studio Notice
            </p>
            <h1 className="font-serif-editorial text-3xl font-medium tracking-tight mb-4">
              Unable to load this studio view
            </h1>
            <p className="text-sm text-[#6E6C66] leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 text-xs font-medium tracking-wide bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer"
            >
              Return to Portfolio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
