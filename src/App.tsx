import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EmergenceExperience } from './components/emergence-site/EmergenceExperience';

const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

function EmergenceLoader() {
  return (
    <div className="min-h-screen bg-[#E4E4E4] flex items-center justify-center">
      <div className="w-6 h-6 border border-[#121212]/20 border-t-[#121212] rounded-full animate-spin" />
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
            <Route
              path="/work/:slug"
              element={
                <Suspense fallback={<EmergenceLoader />}>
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
            <Route path="/*" element={<EmergenceExperience />} />
          </Routes>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}
