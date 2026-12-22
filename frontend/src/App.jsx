import { Route, Routes, Link } from 'react-router-dom';
import { Button } from '@carbon/react';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import CurriculumPage from './pages/CurriculumPage';
import LessonPage from './pages/LessonPage';
import LoginPage from './pages/LoginPage';
import ContinuePage from './pages/ContinuePage';

function NotFound() {
  return (
    <div className="page empty-state">
      <p className="eyebrow">404</p>
      <h1>That page is not on the study path.</h1>
      <p>The lesson may have moved, or the address may be incorrect.</p>
      <Link to="/curriculum"><Button>Browse lessons</Button></Link>
    </div>
  );
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/curriculum" element={<CurriculumPage />} />
        <Route path="/search" element={<CurriculumPage searchOnly />} />
        <Route path="/continue" element={<ContinuePage />} />
        <Route path="/lesson/:code" element={<LessonPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}
