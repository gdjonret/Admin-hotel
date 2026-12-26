import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import PageLoading from './PageLoading';
import { useRole } from '../hooks/useRole';
import { toast } from '../utils/toast';

/**
 * Component to restrict access to admin users only
 * The others go to the dashboard, with a word of explanation
 */
const AdminOnly = ({ children }) => {
  const { isAdmin, loading } = useRole();
  
  const refused = !loading && !isAdmin;

  useEffect(() => {
    if (refused) toast.info('Cette page est réservée aux administrateurs.', { toastId: 'admin-only' });
  }, [refused]);

  if (loading) return <PageLoading />;
  
  if (refused) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

export default AdminOnly;
