import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { UserDashboard } from './pages/UserDashboard';
import { TestInstructions } from './pages/TestInstructions';
import { TakeTest } from './pages/TakeTest';
import { TestResults } from './pages/TestResults';
import { AdminDashboard } from './pages/AdminDashboard';
import { CreateTest } from './pages/CreateTest';
import { AdminReports } from './pages/AdminReports';
import { TestReports } from './pages/TestReports';

type Page =
  | 'home'
  | 'about'
  | 'contact'
  | 'login'
  | 'register'
  | 'user-dashboard'
  | 'test-instructions'
  | 'take-test'
  | 'test-results'
  | 'admin-dashboard'
  | 'create-test'
  | 'admin-reports'
  | 'test-reports';

function AppContent() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [selectedTestId, setSelectedTestId] = useState<string>('');
  const [selectedAttemptId, setSelectedAttemptId] = useState<string>('');
  const { user, profile, loading } = useAuth();

  useEffect(() => {
    if (!loading && user && profile) {
      if (profile.role === 'admin') {
        setCurrentPage('admin-dashboard');
      } else {
        setCurrentPage('user-dashboard');
      }
    }
  }, [user, profile, loading]);

  const handleNavigate = (page: string, id?: string) => {
    if (id) {
      if (page === 'test-instructions' || page === 'take-test' || page === 'test-reports') {
        setSelectedTestId(id);
      } else if (page === 'test-results') {
        setSelectedAttemptId(id);
      }
    }
    setCurrentPage(page as Page);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  const renderPage = () => {
    if (!user) {
      switch (currentPage) {
        case 'about':
          return <AboutPage />;
        case 'contact':
          return <ContactPage />;
        case 'login':
          return <LoginPage onNavigate={handleNavigate} />;
        case 'register':
          return <RegisterPage onNavigate={handleNavigate} />;
        default:
          return <HomePage onNavigate={handleNavigate} />;
      }
    }

    if (profile?.role === 'admin') {
      switch (currentPage) {
        case 'create-test':
          return <CreateTest onNavigate={handleNavigate} />;
        case 'admin-reports':
          return <AdminReports onNavigate={handleNavigate} />;
        case 'test-reports':
          return <TestReports testId={selectedTestId} onNavigate={handleNavigate} />;
        default:
          return <AdminDashboard onNavigate={handleNavigate} />;
      }
    }

    switch (currentPage) {
      case 'test-instructions':
        return <TestInstructions testId={selectedTestId} onNavigate={handleNavigate} />;
      case 'take-test':
        return <TakeTest testId={selectedTestId} onNavigate={handleNavigate} />;
      case 'test-results':
        return <TestResults attemptId={selectedAttemptId} onNavigate={handleNavigate} />;
      default:
        return <UserDashboard onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {(currentPage === 'take-test' || currentPage === 'test-results') ? null : (
        <Navbar onNavigate={handleNavigate} currentPage={currentPage} />
      )}
      {renderPage()}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
