import { useState, useEffect, useCallback } from 'react';
import { X, Key, Trash2, Calendar, Clock } from 'lucide-react';
import api from '../services/api';
import type { Lock, Passcode } from '../types';

interface PasscodeListModalProps {
  isOpen: boolean;
  onClose: () => void;
  lock: Lock | null;
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

export const PasscodeListModal = ({ isOpen, onClose, lock }: PasscodeListModalProps) => {
  const [passcodes, setPasscodes] = useState<Passcode[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadPasscodes = useCallback(async () => {
    if (!lock) return;
    
    setLoading(true);
    setError('');
    
    try {
      const data = await api.getPasscodes(lock.id);
      console.log('Passcodes recibidos:', data);
      setPasscodes(data);
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      console.error('Error cargando passcodes:', err);
      setError(error.response?.data?.message || 'Error al cargar los códigos');
      setPasscodes([]);
    } finally {
      setLoading(false);
    }
  }, [lock]);

  useEffect(() => {
    if (isOpen && lock) {
      loadPasscodes();
    }
  }, [isOpen, lock, loadPasscodes]);

  const handleDelete = async (passcodeId: number) => {
    if (!window.confirm('¿Estás seguro de eliminar este código?')) return;
    
    setDeletingId(passcodeId);
    
    try {
      await api.deletePasscode(passcodeId);
      setPasscodes(passcodes.filter(p => p.id !== passcodeId));
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Error al eliminar el código');
    } finally {
      setDeletingId(null);
    }
  };

  const getTypeLabel = (type: number) => {
    switch (type) {
      case 1: return 'Permanente';
      case 2: return 'Temporal';
      case 3: return 'Un solo uso';
      default: return 'Desconocido';
    }
  };

  const getTypeBadgeClass = (type: number) => {
    switch (type) {
      case 1: return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 2: return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 3: return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-400';
    }
  };

  const isExpired = (passcode: Passcode) => {
    if (passcode.passcode_type === 2 && passcode.end_date) {
      return new Date(passcode.end_date) < new Date();
    }
    return false;
  };

  if (!isOpen || !lock) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-emerald-500" />
            Códigos de Acceso
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <div className="mb-4 bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
            <p className="font-semibold text-gray-900 dark:text-white">{lock.lock_name}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">{lock.location}</p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : passcodes.length === 0 ? (
            <div className="text-center py-8">
              <Key className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400">
                No hay códigos registrados para esta cerradura
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {passcodes.map((passcode) => (
                <div
                  key={passcode.id}
                  className={`border rounded-lg p-4 ${
                    isExpired(passcode)
                      ? 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800 opacity-60'
                      : 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {passcode.passcode_name}
                        </p>
                        <span className={`text-xs px-2 py-1 rounded-full ${getTypeBadgeClass(passcode.passcode_type)}`}>
                          {getTypeLabel(passcode.passcode_type)}
                        </span>
                        {isExpired(passcode) && (
                          <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                            Expirado
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mb-2">
                        <Key className="w-4 h-4 text-gray-400" />
                        <p className="text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {passcode.passcode}
                        </p>
                      </div>

                      {passcode.passcode_type === 2 && passcode.start_date && passcode.end_date && (
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>{formatDate(passcode.start_date)}</span>
                          </div>
                          <span>→</span>
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>{formatDate(passcode.end_date)}</span>
                          </div>
                        </div>
                      )}

                      {passcode.created_by && typeof passcode.created_by === 'object' && (
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                          Creado por: {passcode.created_by.username}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => handleDelete(passcode.id)}
                      disabled={deletingId === passcode.id}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition disabled:opacity-50"
                      title="Eliminar código"
                    >
                      {deletingId === passcode.id ? (
                        <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};