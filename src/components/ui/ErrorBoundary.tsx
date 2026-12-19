import React from 'react';
import { TRANSLATIONS } from '../../i18n/translations';
import { Language } from '../../types/domain';
import { isDynamicImportError, recoverFromStaleChunk } from '../../utils/lazyWithRetry';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    if (isDynamicImportError(error) && recoverFromStaleChunk()) {
      return;
    }
    console.error('LOFT BAR UI rendering error:', error);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const lang: Language = document.documentElement.lang === 'en' ? 'en' : 'th';
      const copy = TRANSLATIONS[lang].errorBoundary;
      return (
        <div className="min-h-screen bg-[#07080B] text-[#F4F1EA] flex items-center justify-center px-6">
          <div className="max-w-md w-full rounded-2xl bg-[#0F1117] border border-white/10 p-8 text-center">
            <p className="font-display text-lg font-semibold text-[#E5A93C]">LOFT BAR</p>
            <h1 className="mt-3 font-display text-2xl font-semibold text-[#F4F1EA]">
              {copy.title}
            </h1>
            <p className="mt-2 text-sm text-[#B7B3A8]">{copy.description}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-xl bg-[#E5A93C] text-[#07080B] text-sm font-semibold hover:bg-[#F4C15D] transition-colors cursor-pointer"
            >
              {copy.reload}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
