import { useAuth } from './context/AuthContext';
import AuthPage from './components/AuthPage';
import Dashboard from './components/Dashboard';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="empty-state" style={{ minHeight: '100vh' }}>
        Loading ConnectCall...
      </div>
    );
  }

  return user ? <Dashboard /> : <AuthPage />;
}
