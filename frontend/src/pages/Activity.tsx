// frontend/src/pages/Activity.tsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';
import api from '../services/api';
import type { Activity as ActivityType } from '../types';
import { 
  ArrowLeft,
  Filter,
  RefreshCw,
  CheckCircle,
  XCircle,
  Lock,
  Key,
  LogIn,
  LogOut as LogOutIcon,
  User,
  Calendar
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

export const Activity = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  
  const [activities, setActivities] = useState<ActivityType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filtros
  const [filterType, setFilterType] = useState<string>('all');
  const [filterUser, setFilterUser] = useState<string>('all');
  const [limit, setLimit] = useState(50);

  // Cargar actividad
  const loadActivities = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getRecentActivity(limit);
      setActivities(data.activities);
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      console.error('Error loading activities:', err);
      const errorMsg = error.response?.data?.message || 'Error al cargar actividades';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit]);

  // Filtrar actividades
  const filteredActivities = activities.filter(activity => {
    const matchesType = filterType === 'all' || activity.action_type === filterType;
    const matchesUser = filterUser === 'all' || activity.username === filterUser;
    return matchesType && matchesUser;
  });

  // Obtener usuarios únicos para el filtro
  const uniqueUsers = Array.from(new Set(activities.map(a => a.username))).filter(Boolean);

  // Obtener tipos de acción únicos
  const uniqueTypes = Array.from(new Set(activities.map(a => a.action_type)));

  // Icono según tipo de acción
  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case 'login': return <LogIn className="w-4 h-4" />;
      case 'logout': return <LogOutIcon className="w-4 h-4" />;
      case 'unlock': return <Lock className="w-4 h-4" />;
      case 'generate_passcode': return <Key className="w-4 h-4" />;
      case 'delete_passcode': return <Key className="w-4 h-4" />;
      case 'sync_locks': return <RefreshCw className="w-4 h-4" />;
      default: return <User className="w-4 h-4" />;
    }
  };

  // Color del badge según tipo
  const getActionColor = (actionType: string) => {
    switch (actionType) {
      case 'login': return 'bg-blue-100 text-blue-800';
      case 'logout': return 'bg-gray-100 text-gray-800';
      case 'unlock': return 'bg-emerald-100 text-emerald-800';
      case 'generate_passcode': return 'bg-purple-100 text-purple-800';
      case 'delete_passcode': return 'bg-red-100 text-red-800';
      case 'sync_locks': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Formatear nombre de acción
  const formatActionType = (actionType: string) => {
    const labels: Record<string, string> = {
      'login': 'Inicio de Sesión',
      'logout': 'Cierre de Sesión',
      'unlock': 'Desbloqueo',
      'generate_passcode': 'Generar Código',
      'delete_passcode': 'Eliminar Código',
      'sync_locks': 'Sincronización',
      'change_password': 'Cambio de Contraseña',
    };
    return labels[actionType] || actionType;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gray-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/dashboard')}
                className="p-2 hover:bg-gray-800 rounded-lg transition"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl font-bold">Registro de Actividad</h1>
                <p className="text-sm text-gray-400">
                  Historial de acciones del sistema
                </p>
              </div>
            </div>
            
            <button
              onClick={loadActivities}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 rounded-lg transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filtros */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold">Filtros</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Filtro por tipo */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tipo de Acción
              </label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="all">Todas las acciones</option>
                {uniqueTypes.map(type => (
                  <option key={type} value={type}>
                    {formatActionType(type)}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro por usuario (solo admin) */}
            {isAdmin && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Usuario
                </label>
                <select
                  value={filterUser}
                  onChange={(e) => setFilterUser(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="all">Todos los usuarios</option>
                  {uniqueUsers.map(username => (
                    <option key={username} value={username}>
                      {username}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Límite de resultados */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mostrar
              </label>
              <select
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value={20}>Últimas 20</option>
                <option value={50}>Últimas 50</option>
                <option value={100}>Últimas 100</option>
              </select>
            </div>
          </div>

          {/* Contador de resultados filtrados */}
          <div className="mt-4 text-sm text-gray-600">
            Mostrando {filteredActivities.length} de {activities.length} actividades
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <RefreshCw className="animate-spin h-12 w-12 text-emerald-500 mx-auto mb-4" />
              <p className="text-gray-600">Cargando actividades...</p>
            </div>
          </div>
        )}

        {/* Tabla de Actividades */}
        {!loading && filteredActivities.length > 0 && (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Acción
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Usuario
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Cerradura
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Fecha
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredActivities.map((activity: ActivityType) => (
                    <tr key={activity.id} className="hover:bg-gray-50 transition">
                      {/* Estado */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {activity.success ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500" />
                        )}
                      </td>

                      {/* Acción */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${getActionColor(activity.action_type)}`}>
                            {getActionIcon(activity.action_type)}
                            {formatActionType(activity.action_type)}
                          </span>
                        </div>
                        {!activity.success && activity.error_message && (
                          <p className="text-xs text-red-600 mt-1">
                            {activity.error_message}
                          </p>
                        )}
                      </td>

                      {/* Usuario */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {activity.full_name || activity.username}
                          </p>
                          {activity.full_name && (
                            <p className="text-xs text-gray-500">
                              @{activity.username}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Cerradura */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {activity.lock_name ? (
                          <span className="text-sm text-gray-900">
                            {activity.lock_name}
                          </span>
                        ) : (
                          <span className="text-sm text-gray-400">—</span>
                        )}
                      </td>

                      {/* Fecha */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="w-4 h-4" />
                          <span>
                            {formatDistanceToNow(new Date(activity.created_at), {
                              addSuffix: true,
                              locale: es,
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(activity.created_at).toLocaleString('es-CL')}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredActivities.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Filter className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No hay actividades
            </h3>
            <p className="text-gray-500">
              {activities.length === 0 
                ? 'Aún no se han registrado acciones en el sistema'
                : 'No hay actividades que coincidan con los filtros seleccionados'
              }
            </p>
          </div>
        )}
      </main>
    </div>
  );
};