import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || "Unexpected rendering failure." };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#101510] px-6 text-center text-[#F5F7F0]">
          <div className="energy-panel max-w-md rounded-2xl p-8">
            <h1 className="font-display text-xl font-bold text-[#B7F56A]">
              Interface Recovery Mode
            </h1>
            <p className="mt-2 text-xs text-[#A3AD9F]">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-full bg-[#B7F56A] px-5 py-2 text-xs font-semibold text-[#101510]"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
