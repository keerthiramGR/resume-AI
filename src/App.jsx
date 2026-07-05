import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import ResumeUpload from './pages/ResumeUpload';
import Dashboard from './pages/Dashboard';
import AnalysisReport from './pages/AnalysisReport';
import JobPreferences from './pages/JobPreferences';
import JobRecommendations from './pages/JobRecommendations';
import SavedJobs from './pages/SavedJobs';
import MockInterview from './pages/MockInterview';
import CareerProgress from './pages/CareerProgress';
import UserProfile from './pages/UserProfile';
import ToastContainer from './components/ToastContainer';
import './index.css';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

function FullPageLoader() {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh' }}>
      <div className="loader-ring" />
    </div>
  );
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/auth" element={user ? <Navigate to="/" replace /> : <AuthPage />} />
      <Route path="/" element={
        <ProtectedRoute>
          <Layout>
            <ResumeUpload />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Layout>
            <Dashboard />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/analysis" element={
        <ProtectedRoute>
          <Layout>
            <AnalysisReport />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/job-preferences" element={
        <ProtectedRoute>
          <Layout>
            <JobPreferences />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/jobs" element={
        <ProtectedRoute>
          <Layout>
            <JobRecommendations />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/saved-jobs" element={
        <ProtectedRoute>
          <Layout>
            <SavedJobs />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/interview" element={
        <ProtectedRoute>
          <Layout>
            <MockInterview />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/progress" element={
        <ProtectedRoute>
          <Layout>
            <CareerProgress />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute>
          <Layout>
            <UserProfile />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <div className="glow-orb glow-orb-1" />
          <div className="glow-orb glow-orb-2" />
          <AppRoutes />
          <ToastContainer />
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
