// frontend/src/components/ProtectedRoute.tsx
import { Navigate, useLocation } from 'react-router-dom';

interface Props {
  children: React.ReactNode;
}

export const ProtectedRoute = ({ children }: Props) => {
  const location = useLocation();
  const token = localStorage.getItem('token');
  
  if (!token) {
    // Guardar la ruta a la que intentó acceder
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};