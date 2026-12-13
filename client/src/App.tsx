import type { ReactElement } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.js';
import { AnalysisProvider } from './context/AnalysisContext.js';
import { ThemeProvider } from './context/ThemeContext.js';
import { BriefPage } from './pages/BriefPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { HistoryPage } from './pages/HistoryPage.js';
import { LandingPage } from './pages/LandingPage.js';
import { NewAnalysisPage } from './pages/NewAnalysisPage.js';
import { NotFoundPage } from './pages/NotFoundPage.js';
import { ReportPage } from './pages/ReportPage.js';
import { ResultsPage } from './pages/ResultsPage.js';

export function App(): ReactElement {
  return (
    <ThemeProvider>
      <AnalysisProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<LandingPage />} />
              <Route path="app" element={<DashboardPage />} />
              <Route path="app/new" element={<NewAnalysisPage />} />
              <Route path="app/history" element={<HistoryPage />} />
              <Route path="app/results/:id" element={<ResultsPage />} />
              <Route path="app/report/:id" element={<ReportPage />} />
              <Route path="app/brief/:id" element={<BriefPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AnalysisProvider>
    </ThemeProvider>
  );
}
