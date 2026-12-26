import './styles/tokens.css';
import './App.css';
import { useEffect } from 'react';
import { BrowserRouter as Router, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ErrorScreen from './components/ErrorScreen';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import { titleOf } from './components/pages';
import { AuthProvider } from './context/AuthContext';
import { MessagesProvider } from './context/MessagesContext';
import { RoomProvider } from './context/RoomContext';
import AppRoutes from './routes/AppRoutes';

const SIGNED_OUT = ['/login', '/signup', '/forgot-password'];

function AppLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = `${titleOf(pathname)} – Hôtel Le Process`;
  }, [pathname]);

  // The key makes each page start fresh: an error or a wait on one never stays on the next
  const routes = <ErrorScreen key={pathname}><AppRoutes /></ErrorScreen>;

  if (SIGNED_OUT.includes(pathname)) return routes;

  return (
    <div className="app-container">
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <Navbar />
      <Sidebar />
      <main className="main-content" id="contenu" tabIndex={-1}>{routes}</main>
      <ToastContainer position="top-center" autoClose={3000} newestOnTop closeOnClick pauseOnFocusLoss pauseOnHover theme="light" />
    </div>
  );
}

export default function App() {
  return (
    <ErrorScreen>
      <Router>
        <AuthProvider>
          <RoomProvider>
            <MessagesProvider>
              <AppLayout />
            </MessagesProvider>
          </RoomProvider>
        </AuthProvider>
      </Router>
    </ErrorScreen>
  );
}
