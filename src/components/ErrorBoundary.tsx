import React from 'react';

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
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tidak terduga.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled application error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F2F5F9] p-6">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <h1 className="font-display text-xl font-bold text-[#16325B]">
              Terjadi Gangguan Aplikasi
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Data lokal Anda tetap aman. Silakan muat ulang halaman untuk
              melanjutkan.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer rounded-lg bg-[#16325B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4276]"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
