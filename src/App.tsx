import { ErrorBoundary } from '@/components/ui';
import { snapshotProvider } from '@/data';
import { BattlePage } from '@/pages/BattlePage';

export default function App() {
  return (
    <ErrorBoundary>
      <BattlePage provider={snapshotProvider} />
    </ErrorBoundary>
  );
}
