import { Navigate } from 'react-router-dom';
import PageLoading from './PageLoading';
import { useRole } from '../hooks/useRole';

/**
 * Component to restrict access to admin users only
 * Redirects non-admin users to the dashboard
 */
const AdminOnly = ({ children }) => {
  const { isAdmin, loading } = useRole();
  
  if (loading) return <PageLoading />;
  
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

export default AdminOnly;
