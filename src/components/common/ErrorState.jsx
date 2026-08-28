import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button';

export const ErrorState = ({
  title = 'Unable to load data',
  message = 'A temporary network error occurred while connecting to the healthcare service.',
  onRetry,
  retryLabel = 'Try Again',
  className = ''
}) => {
  return (
    <div className={`p-8 rounded-2xl bg-red-50/60 border border-red-200 text-center flex flex-col items-center justify-center ${className}`}>
      <div className="w-14 h-14 rounded-2xl bg-red-100 border border-red-200 flex items-center justify-center text-red-600 mb-4 shadow-sm">
        <AlertCircle className="w-7 h-7" />
      </div>
      <h3 className="text-lg font-bold text-red-950 mb-1">{title}</h3>
      <p className="text-sm text-red-800/80 max-w-md mb-6 leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <Button
          variant="danger"
          size="md"
          onClick={onRetry}
          icon={RefreshCw}
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
};

export default ErrorState;

