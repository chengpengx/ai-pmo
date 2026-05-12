import { Routes, Route } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import AuthGuard from './components/AuthGuard';
import LoginPage from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProjectList from './pages/Projects';
import ProjectDetail from './pages/Projects/Detail';
import Roadmap from './pages/Roadmap';
import Requirements from './pages/Requirements';
import BadCases from './pages/BadCases';
import Activities from './pages/Activities';
import Templates from './pages/Templates';
import Reports from './pages/Reports';
import NotFound from './pages/NotFound';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <AuthGuard>
            <AppLayout />
          </AuthGuard>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/projects" element={<ProjectList />} />
        <Route path="/projects/:id" element={<ProjectDetail />} />
        <Route path="/roadmap" element={<Roadmap />} />
        <Route path="/requirements" element={<Requirements />} />
        <Route path="/badcases" element={<BadCases />} />
        <Route path="/activities" element={<Activities />} />
        <Route path="/templates" element={<Templates />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
