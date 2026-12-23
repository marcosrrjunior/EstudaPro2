import { createRoot } from 'react-dom/client';
import './index.css';
import '@/components/estudapro/tablet.css';
import '@/components/estudapro/design.css';
import '@/components/estudapro/pdf-workspace.css';
import '@/components/estudapro/refinement.css';
import '@/components/estudapro/attention.css';
import '@/components/estudapro/study-icons.css';
import '@/components/estudapro/visual-system.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(<App />);
