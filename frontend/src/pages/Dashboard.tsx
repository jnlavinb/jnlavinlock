import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LockCard } from '../components/LockCard';
import { UnlockModal } from '../components/UnlockModal';
import { PasscodeModal } from '../components/PasscodeModal';
import { PasscodeListModal } from '../components/PasscodeListModal';
import { ChangePasswordModal } from '../components/ChangePasswordModal';
import api from '../services/api';
import type { Lock, User } from '../types';
import {
  LogOut,
  RefreshCw,
  Lock as LockIcon,
  Activity,
  AlertCircle,
  KeyRound
} from 'lucide-react';

export const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [locks, setLocks] = useState<Lock[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [passcodeModalOpen, setPasscodeModalOpen] = useState(false);
  const [passcodeListModalOpen, setPasscodeListModalOpen] = useState(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);
  const [selectedLock, setSelectedLock] = useState<Lock | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    loadLocks();

    const interval = setInterval(() => {
      if (autoRefresh) {
        loadLocks();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const loadLocks = async () => {
    try {
      const data = await api.getLocks();
      setLocks(data);
      setError(null);
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Error al cargar las cerraduras');
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setError(null);

    try {
      const result = await api.syncLocks();
      alert(`Sincronización completada. Cerraduras creadas: ${result.created}, actualizadas: ${result.updated}`);
      await loadLocks();
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Error al sincronizar');
    } finally {
      setSyncing(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login');
    }
  };

  const handleUnlock = async (lockId: number) => {
    const lock = locks.find(l => l.id === lockId);
    if (lock) {
      setSelectedLock(lock);
      setUnlockModalOpen(true);
    }
  };

  const handleGeneratePasscode = (lockId: number) => {
    const lock = locks.find(l => l.id === lockId);
    if (lock) {
      setSelectedLock(lock);
      setPasscodeModalOpen(true);
    }
  };

  const handleViewPasscodes = (lockId: number) => {
    const lock = locks.find(l => l.id === lockId);
    if (lock) {
      setSelectedLock(lock);
      setPasscodeListModalOpen(true);
    }
  };

  const handleUnlockSuccess = async () => {
    await loadLocks();
    alert('Cerradura desbloqueada exitosamente');
  };

  const handlePasscodeSuccess = () => {
    loadLocks();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-gray-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <LockIcon className="w-8 h-8 text-emerald-500" />
              <div>
                <h1 className="text-2xl font-bold">jnlavinlock</h1>
                <p className="text-sm text-gray-400">
                  Bienvenido, {user?.username || 'Usuario'}
                  {user?.role === 'admin' && (
                    <span className="ml-2 text-xs px-2 py-1 bg-emerald-500 rounded-full">
                      Admin
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Botón Actividad */}
              <button
                onClick={() => navigate('/activity')}
                className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition"
              >
                <Activity className="w-4 h-4" />
                <span className="hidden lg:inline">Actividad</span>
              </button>

              {/* Botón Cambiar Contraseña */}
              <button
                onClick={() => setChangePasswordModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition"
                title="Cambiar contraseña"
              >
                <KeyRound className="w-4 h-4" />
                <span className="hidden lg:inline">Contraseña</span>
              </button>

              {/* Botón Auto-refresh */}
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                  autoRefresh
                    ? 'bg-emerald-500 hover:bg-emerald-600'
                    : 'bg-gray-800 hover:bg-gray-700'
                }`}
                title={autoRefresh ? 'Auto-refresh activado' : 'Auto-refresh desactivado'}
              >
                <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
                <span className="hidden lg:inline">
                  {autoRefresh ? 'Auto' : 'Manual'}
                </span>
              </button>

              {/* Botón Sincronizar (solo admin) */}
              {user?.role === 'admin' && (
                <button
                  onClick={handleSync}
                  disabled={syncing}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 rounded-lg transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                  <span className="hidden lg:inline">
                    {syncing ? 'Sincronizando...' : 'Sincronizar'}
                  </span>
                </button>
              )}

              {/* Botón Logout */}
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden lg:inline">Salir</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-800 rounded-lg flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
            <p className="text-red-700 dark:text-red-400">{error}</p>
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Mis Cerraduras
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Total: {locks.length} cerradura{locks.length !== 1 ? 's' : ''}
          </p>
        </div>

        {locks.length === 0 ? (
          <div className="text-center py-12">
            <LockIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              No hay cerraduras asignadas
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {user?.role === 'admin'
                ? 'Sincroniza con TTLock para importar cerraduras'
                : 'Contacta al administrador para que te asigne cerraduras'}
            </p>
            {user?.role === 'admin' && (
              <button
                onClick={handleSync}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition disabled:opacity-50"
              >
                <RefreshCw className={`w-5 h-5 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Sincronizando...' : 'Sincronizar con TTLock'}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {locks.map((lock) => (
              <LockCard
                key={lock.id}
                lock={lock}
                onUnlock={handleUnlock}
                onGeneratePasscode={handleGeneratePasscode}
                onViewPasscodes={handleViewPasscodes}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modales */}
      <UnlockModal
        isOpen={unlockModalOpen}
        onClose={() => {
          setUnlockModalOpen(false);
          setSelectedLock(null);
        }}
        lock={selectedLock}
        onSuccess={handleUnlockSuccess}
      />

      <PasscodeModal
        isOpen={passcodeModalOpen}
        onClose={() => {
          setPasscodeModalOpen(false);
          setSelectedLock(null);
        }}
        lock={selectedLock}
        onSuccess={handlePasscodeSuccess}
      />

      <PasscodeListModal
        isOpen={passcodeListModalOpen}
        onClose={() => {
          setPasscodeListModalOpen(false);
          setSelectedLock(null);
        }}
        lock={selectedLock}
      />

      <ChangePasswordModal
        isOpen={changePasswordModalOpen}
        onClose={() => setChangePasswordModalOpen(false)}
      />
    </div>
  );
};