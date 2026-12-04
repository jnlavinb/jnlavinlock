export interface User {
  id: number;
  username: string;
  role: 'admin' | 'operator';
  created_at: string;
}

export interface Lock {
  id: number;
  lock_name: string;
  lock_alias?: string;
  location: string;
  ttlock_id: string;
  battery_level?: number;
  is_locked: boolean;
  last_sync?: string;
  created_at: string;
  updated_at: string;
}

export interface Passcode {
  id: number;
  lock_id: number;
  ttlock_passcode_id: number;
  passcode: string;
  passcode_name: string;
  passcode_type: 1 | 2 | 3; // 1=Permanente, 2=Temporal, 3=Un solo uso
  start_date?: string;
  end_date?: string;
  used: boolean;
  active: boolean;
  created_at: string;
  deleted_at?: string;
  created_by?: {
    id: number;
    username: string;
  };
}

export interface ActivityLog {
  id: number;
  user_id: number;
  lock_id?: number;
  action_type: string;
  description: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  user?: {
    id: number;
    username: string;
    role: string;
  };
  lock?: {
    id: number;
    lock_name: string;
    location: string;
  };
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface CreatePasscodeRequest {
  lock_id: number;
  passcode_name: string;
  passcode_type: 1 | 2 | 3;
  startDate?: string;
  endDate?: string;
}

export interface SyncLocksResponse {
  message: string;
  total: number;
  created: number;
  updated: number;
}

export interface GetLocksResponse {
  locks: Lock[];
  count: number;
}