import axios, { type AxiosInstance } from 'axios';
import type {
  User,
  Lock,
  Passcode,
  ActivityLog,
  LoginResponse,
  CreatePasscodeRequest,
  SyncLocksResponse,
  GetLocksResponse
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  async login(username: string, password: string): Promise<LoginResponse> {
    const response = await this.client.post<LoginResponse>('/auth/login', {
      username,
      password,
    });
    return response.data;
  }

  async logout(): Promise<void> {
    await this.client.post('/auth/logout');
  }

  async getMe(): Promise<User> {
    const response = await this.client.get<User>('/auth/me');
    return response.data;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
    const response = await this.client.post<{ message: string }>('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  }

  async getLocks(): Promise<Lock[]> {
    const response = await this.client.get<GetLocksResponse>('/locks');
    return response.data.locks;
  }

  async getLock(id: number): Promise<Lock> {
    const response = await this.client.get<Lock>(`/locks/${id}`);
    return response.data;
  }

  async unlockLock(id: number): Promise<{ message: string }> {
    const response = await this.client.post<{ message: string }>(`/locks/${id}/unlock`);
    return response.data;
  }

  async getBattery(id: number): Promise<{ battery: number }> {
    const response = await this.client.get<{ battery: number }>(`/locks/${id}/battery`);
    return response.data;
  }

  async syncLocks(): Promise<SyncLocksResponse> {
    const response = await this.client.post<SyncLocksResponse>('/locks/sync');
    return response.data;
  }

  async createPasscode(data: CreatePasscodeRequest): Promise<{ message: string; passcode: Passcode }> {
    const response = await this.client.post<{ message: string; passcode: Passcode }>('/passcodes', data);
    return response.data;
  }

  async getPasscodes(lockId: number): Promise<Passcode[]> {
    const response = await this.client.get<{ passcodes: Passcode[]; count: number } | Passcode[]>(`/passcodes/lock/${lockId}`);
    console.log('API response passcodes:', response.data);
    
    // El backend puede devolver { passcodes: [], count: n } o directamente []
    if (Array.isArray(response.data)) {
      return response.data;
    } else if (response.data && 'passcodes' in response.data) {
      return response.data.passcodes;
    }
    return [];
  }

  async deletePasscode(id: number): Promise<{ message: string }> {
    const response = await this.client.delete<{ message: string }>(`/passcodes/${id}`);
    return response.data;
  }

  async getRecentActivity(limit = 50): Promise<ActivityLog[]> {
    const response = await this.client.get<ActivityLog[]>('/activity/recent', {
      params: { limit },
    });
    return response.data;
  }

  async getLockActivity(lockId: number, limit = 50): Promise<ActivityLog[]> {
    const response = await this.client.get<ActivityLog[]>(`/activity/lock/${lockId}`, {
      params: { limit },
    });
    return response.data;
  }

  async getActivityTypes(): Promise<string[]> {
    const response = await this.client.get<string[]>('/activity/types');
    return response.data;
  }
}

const api = new ApiClient();
export default api;