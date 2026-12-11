import { BrowserRouter } from 'react-router-dom';
import { StagepassAppShell } from '@stagepass/frontend/App.tsx';
import { ServicesProvider } from '@stagepass/frontend/context/ServicesContext.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <ServicesProvider>
        <StagepassAppShell />
      </ServicesProvider>
    </BrowserRouter>
  );
}
