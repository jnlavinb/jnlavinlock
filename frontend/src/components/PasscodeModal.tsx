import { useState } from 'react';
import { X, Key, Calendar } from 'lucide-react';
import api from '../services/api';
import type { Lock } from '../types';

interface PasscodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  lock: Lock | null;
  onSuccess?: () => void;
}

export const PasscodeModal = ({ isOpen, onClose, lock, onSuccess }: PasscodeModalProps) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<1 | 2 | 3>(1);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');

  if (!isOpen || !lock) return null;

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('El nombre es requerido');
      return;
    }

    if (type === 2 && (!startDate || !endDate)) {
      setError('Las fechas son requeridas para códigos temporales');
      return;
    }

    setLoading(true);
    setError('');
    setGeneratedCode('');

    try {
      const response = await api.createPasscode({
        lock_id: lock.id,
        passcode_name: name,
        passcode_type: type,
        startDate: type === 2 ? startDate : undefined,
        endDate: type === 2 ? endDate : undefined,
      });

      setGeneratedCode(response.passcode.passcode);
      setName('');
      setType(1);
      setStartDate('');
      setEndDate('');
      
      if (onSuccess) onSuccess();
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Error al generar el código');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setGeneratedCode('');
    setError('');
    setName('');
    setType(1);
    setStartDate('');
    setEndDate('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-emerald-500" />
            Generar Código de Acceso
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            disabled={loading}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4 bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
            <p className="font-semibold text-gray-900 dark:text-white">{lock.lock_name}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">{lock.location}</p>
          </div>

          {generatedCode ? (
            <div className="space-y-4">
              <div className="bg-emerald-100 dark:bg-emerald-900/30 border border-emerald-300 dark:border-emerald-800 p-4 rounded-lg text-center">
                <p className="text-sm text-emerald-700 dark:text-emerald-400 mb-2">
                  Código generado exitosamente
                </p>
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 tracking-wider">
                  {generatedCode}
                </p>
              </div>
              <button
                onClick={handleClose}
                className="w-full px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition"
              >
                Cerrar
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Nombre del código
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Código proveedor"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tipo de código
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(Number(e.target.value) as 1 | 2 | 3)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value={1}>Permanente</option>
                  <option value={2}>Temporal</option>
                  <option value={3}>Un solo uso</option>
                </select>
              </div>

              {type === 2 && (
                <div className="space-y-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 mb-2">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm font-medium">Período de validez</span>
                  </div>
                  
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      Fecha de inicio
                    </label>
                    <input
                      type="datetime-local"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">
                      Fecha de fin
                    </label>
                    <input
                      type="datetime-local"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3 bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-800 rounded-lg">
                  <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={loading}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Generando...
                    </>
                  ) : (
                    <>
                      <Key className="w-4 h-4" />
                      Generar
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};