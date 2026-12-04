// frontend/src/components/LockCard.tsx
import { useState } from 'react';
import { Lock, Unlock, Battery, BatteryLow, MapPin, Calendar, AlertTriangle, List } from 'lucide-react';
import type { Lock as LockType } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface Props {
  lock: LockType;
  onUnlock: (lockId: number) => Promise<void>;
  onGeneratePasscode?: (lockId: number) => void;
  onViewPasscodes?: (lockId: number) => void;
}

export const LockCard = ({ lock, onUnlock, onGeneratePasscode, onViewPasscodes }: Props) => {
  const [unlocking, setUnlocking] = useState(false);

  const handleUnlock = async () => {
    if (unlocking) return;
    
    setUnlocking(true);
    try {
      await onUnlock(lock.id);
    } catch (error) {
      console.error('Error unlocking:', error);
    } finally {
      setUnlocking(false);
    }
  };

  // Calcular nivel de batería
  const getBatteryIcon = () => {
    if (!lock.battery_level) return <Battery className="w-5 h-5 text-gray-400" />;
    
    if (lock.battery_level <= 20) {
      return <BatteryLow className="w-5 h-5 text-red-500" />;
    }
    return <Battery className="w-5 h-5 text-green-500" />;
  };

  const getBatteryColor = () => {
    if (!lock.battery_level) return 'text-gray-500';
    if (lock.battery_level <= 20) return 'text-red-500';
    if (lock.battery_level <= 50) return 'text-yellow-500';
    return 'text-green-500';
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow duration-300">
      {/* Header con estado */}
      <div className={`px-6 py-4 ${lock.is_locked === false ? 'bg-gradient-to-r from-emerald-500 to-emerald-600' : 'bg-gradient-to-r from-gray-500 to-gray-600'}`}>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-lg font-bold text-white mb-1">
              {lock.lock_alias || `Cerradura ${lock.ttlock_id}`}
            </h3>
            <div className="flex items-center gap-2 text-emerald-100 text-sm">
              <MapPin className="w-4 h-4" />
              <span>{lock.location || 'Sin ubicación'}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
            {lock.is_locked === false ? (
              <Unlock className="w-5 h-5 text-white" />
            ) : (
              <Lock className="w-5 h-5 text-white" />
            )}
            <span className="text-white text-sm font-medium">
              {lock.is_locked === false ? 'Desbloqueada' : 'Bloqueada'}
            </span>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 space-y-4">
        {/* Información de batería */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2">
            {getBatteryIcon()}
            <span className="text-sm font-medium text-gray-700">Batería</span>
          </div>
          <span className={`text-lg font-bold ${getBatteryColor()}`}>
            {lock.battery_level ? `${lock.battery_level}%` : 'N/A'}
          </span>
        </div>

        {/* Alerta de batería baja */}
        {lock.battery_level && lock.battery_level <= 20 && (
          <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800">Batería Baja</p>
              <p className="text-xs text-red-600 mt-1">Se recomienda reemplazar las pilas pronto</p>
            </div>
          </div>
        )}

        {/* Última actualización */}
        {lock.last_sync && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar className="w-4 h-4" />
            <span>
              Actualizada {formatDistanceToNow(new Date(lock.last_sync), { 
                addSuffix: true, 
                locale: es 
              })}
            </span>
          </div>
        )}

        {/* Botones de acción */}
        <div className="space-y-3 pt-2">
          {/* Botón Desbloquear (ancho completo) */}
          <button
            onClick={handleUnlock}
            disabled={unlocking}
            className={`
              w-full py-3 px-4 rounded-lg font-semibold transition-all duration-200 
              flex items-center justify-center gap-2
              bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-[0.98]
              ${unlocking ? 'opacity-50 cursor-wait' : ''}
              disabled:opacity-50 disabled:cursor-not-allowed
            `}
          >
            {unlocking ? (
              <>
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Desbloqueando...
              </>
            ) : (
              <>
                <Unlock className="w-5 h-5" />
                Desbloquear
              </>
            )}
          </button>

          {/* Botones Código y Ver Códigos */}
          <div className="grid grid-cols-2 gap-3">
            {onGeneratePasscode && (
              <button
                onClick={() => onGeneratePasscode(lock.id)}
                className="px-4 py-2 border-2 border-emerald-500 text-emerald-600 hover:bg-emerald-50 rounded-lg font-semibold transition-all duration-200 text-sm"
              >
                Generar
              </button>
            )}

            {onViewPasscodes && (
              <button
                onClick={() => onViewPasscodes(lock.id)}
                className="flex items-center justify-center gap-1 px-4 py-2 border-2 border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg font-semibold transition-all duration-200 text-sm"
              >
                <List className="w-4 h-4" />
                Ver Códigos
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};