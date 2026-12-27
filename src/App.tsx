import { snapshotProvider } from '@/data';
import { BattlePage } from '@/pages/BattlePage';

export default function App() {
  return <BattlePage provider={snapshotProvider} />;
}
