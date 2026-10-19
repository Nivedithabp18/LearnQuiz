import { AlertCircle } from 'lucide-react';
import EmptyState from './EmptyState';

export default function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <EmptyState
      icon={AlertCircle}
      title={title}
      message={message}
      action={
        onRetry && (
          <button type="button" className="btn-primary" onClick={onRetry}>
            Try again
          </button>
        )
      }
    />
  );
}
