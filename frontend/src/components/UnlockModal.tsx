import { useState } from 'react';
import { X, Unlock } from 'lucide-react';
import api from '../services/api';
import type { Lock } from '../types';

interface UnlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  lock: Lock | null;
  onSuccess?: () => void;
}

export const UnlockModal = ({ isOpen, onClose, lock, onSuccess }: UnlockModalProps) => {
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !lock) return null;

  const handleUnlock = async () => {
    setUnlocking(true);
    setError('');

    try {
      await api.unlockLock(lock.id);
      
      onClose();
      if (onSuccess) onSuccess();
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Error al desbloquear la cerradura');
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Confirmar Desbloqueo
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            disabled={unlocking}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4">
            <p className="text-gray-700 dark:text-gray-300 mb-2">
              ¿Estás seguro de que deseas desbloquear esta cerradura?
            </p>
              Sorry, I need to check the actual content first. Let me look at the artifact.
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={unlocking}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleUnlock}
              disabled={unlocking}
              className="flex-1 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {unlocking ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Desbloqueando...
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4" />
                  Desbloquear
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};