import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortfolioOnePage } from './pages/PortfolioOnePage';

const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function AtelierLoader() {
  return (
    <div className="atelier-root min-h-screen flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-[#162336]/20 border-t-[#162336] rounded-full animate-spin" />
    </div>
  );
}

function AdminLoader() {
  return (
    <div className="min-h-screen bg-[#F5F3EE] flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-[#171717]/20 border-t-[#6B272B] rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<PortfolioOnePage />} />
            <Route
              path="/work/:slug"
              element={
                <Suspense fallback={<AtelierLoader />}>
                  <ProjectDetailPage />
                </Suspense>
              }
            />
            <Route
              path="/admin"
              element={
                <Suspense fallback={<AdminLoader />}>
                  <AdminDashboardPage />
                </Suspense>
              }
            />
            <Route
              path="*"
              element={
                <Suspense fallback={<AtelierLoader />}>
                  <NotFoundPage />
                </Suspense>
              }
            />
          </Routes>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}
