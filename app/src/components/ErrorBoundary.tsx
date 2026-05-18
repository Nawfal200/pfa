import { Component, type ErrorInfo, type ReactNode } from 'react';
import i18n from '../i18n';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      // Offline / Network Error
      if (this.state.error?.message.includes('Load failed') || this.state.error?.message.includes('Network request failed')) {
        return (
          <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 text-center p-4">
            <div className="bg-white p-8 rounded-lg shadow-xl max-w-md w-full">
              <span className="text-4xl mb-4 block"></span>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">{i18n.t('errorBoundary.network.title')}</h1>
              <p className="text-gray-600 mb-6">
                {i18n.t('errorBoundary.network.text')}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-dark transition-colors"
                style={{ backgroundColor: '#432927' }}
              >
                {i18n.t('errorBoundary.actions.retry')}
              </button>
            </div>
          </div>
        );
      }

      // Generic Error
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
          <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full text-center">
            <span className="text-4xl mb-4 block"></span>
            <h1 className="text-2xl font-bold text-red-600 mb-4">{i18n.t('errorBoundary.generic.title')}</h1>
            <p className="text-gray-600 mb-6">
              {this.state.error?.message || i18n.t('errorBoundary.generic.text')}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-gray-800 text-white rounded hover:bg-gray-700 transition"
            >
              {i18n.t('errorBoundary.actions.reload')}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
