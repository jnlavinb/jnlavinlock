import axios, { AxiosInstance } from 'axios';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

interface TTLockConfig {
  clientId: string;
  clientSecret: string;
  apiUrl: string;
}

interface AccessTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
  uid: number;
  openid: number;
}

interface Lock {
  lockId: number;
  lockName: string;
  lockAlias: string;
  lockMac: string;
  electricQuantity: number;
  lockData: string;
  date: number;
  featureValue: string;
}

interface UnlockResponse {
  errcode: number;
  errmsg: string;
  description?: string;
}

interface PasscodeResponse {
  keyboardPwdId: number;
  keyboardPwd: string;
  keyboardPwdType: number;
  keyboardPwdName: string;
  startDate: number;
  endDate: number;
}

class TTLockService {
  private config: TTLockConfig;
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor() {
    this.config = {
      clientId: process.env.TTLOCK_CLIENT_ID || '',
      clientSecret: process.env.TTLOCK_CLIENT_SECRET || '',
      apiUrl: process.env.TTLOCK_API_URL || 'https://euapi.ttlock.com'
    };

    this.client = axios.create({
      baseURL: this.config.apiUrl,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    if (process.env.NODE_ENV === 'development') {
      this.client.interceptors.request.use(request => {
        console.log('TTLock Request:', request.method?.toUpperCase(), request.url);
        return request;
      });
    }
  }

  async getAccessToken(username: string, password: string): Promise<string> {
    try {
      const passwordMd5 = crypto.createHash('md5').update(password).digest('hex');

      const params = new URLSearchParams({
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        username: username,
        password: passwordMd5,
        grant_type: 'password'
      });

      const response = await this.client.post<AccessTokenResponse>(
        '/oauth2/token',
        params
      );

      this.accessToken = response.data.access_token;
      this.tokenExpiresAt = Date.now() + (response.data.expires_in * 1000);

      console.log('✓ Access Token obtenido exitosamente');
      return this.accessToken;
    } catch (error: any) {
      console.error('Error obteniendo Access Token:', error.response?.data || error.message);
      throw new Error('No se pudo obtener el Access Token de TTLock');
    }
  }

  private isTokenValid(): boolean {
    return this.accessToken !== null && Date.now() < this.tokenExpiresAt;
  }

  private async ensureToken(): Promise<void> {
    if (!this.isTokenValid()) {
      const username = process.env.TTLOCK_USERNAME;
      const password = process.env.TTLOCK_PASSWORD;

      if (!username || !password) {
        throw new Error('TTLOCK_USERNAME y TTLOCK_PASSWORD deben estar configurados en .env');
      }

      await this.getAccessToken(username, password);
    }
  }

  async getLocks(pageNo: number = 1, pageSize: number = 100): Promise<Lock[]> {
    await this.ensureToken();

    try {
      const params = new URLSearchParams({
        clientId: this.config.clientId,
        accessToken: this.accessToken!,
        pageNo: pageNo.toString(),
        pageSize: pageSize.toString(),
        date: Date.now().toString()
      });

      const response = await this.client.get('/v3/lock/list', { params });

      if (response.data.errcode && response.data.errcode !== 0) {
        throw new Error(response.data.errmsg || 'Error al obtener lista de cerraduras');
      }

      return response.data.list || [];
    } catch (error: any) {
      console.error('Error obteniendo cerraduras:', error.response?.data || error.message);
      throw new Error('No se pudieron obtener las cerraduras');
    }
  }

  async unlockLock(lockId: number): Promise<boolean> {
    await this.ensureToken();

    try {
      const params = new URLSearchParams({
        clientId: this.config.clientId,
        accessToken: this.accessToken!,
        lockId: lockId.toString(),
        date: Date.now().toString()
      });

      const response = await this.client.post<UnlockResponse>(
        '/v3/lock/unlock',
        params
      );

      if (response.data.errcode === 0) {
        console.log(`✓ Cerradura ${lockId} desbloqueada exitosamente`);
        return true;
      } else {
        console.error(`Error desbloqueando cerradura ${lockId}:`, response.data.errmsg);
        throw new Error(response.data.errmsg || 'Error al desbloquear');
      }
    } catch (error: any) {
      console.error('Error desbloqueando cerradura:', error.response?.data || error.message);
      throw new Error('No se pudo desbloquear la cerradura. Verifica que esté conectada al Gateway.');
    }
  }

  async getBatteryLevel(lockId: number): Promise<number> {
    await this.ensureToken();

    try {
      const params = new URLSearchParams({
        clientId: this.config.clientId,
        accessToken: this.accessToken!,
        lockId: lockId.toString(),
        date: Date.now().toString()
      });

      const response = await this.client.get('/v3/lock/queryElectricQuantity', { params });

      if (response.data.errcode === 0) {
        return response.data.electricQuantity;
      } else {
        throw new Error(response.data.errmsg || 'Error al consultar batería');
      }
    } catch (error: any) {
      console.error('Error consultando batería:', error.response?.data || error.message);
      throw new Error('No se pudo consultar el nivel de batería');
    }
  }

  // Método usado por el controlador de passcodes
  async addKeyboardPassword(
    lockId: string,
    keyboardPwdName: string,
    keyboardPwdType: number,
    startDate?: string,
    endDate?: string
  ): Promise<any> {
    await this.ensureToken();

    try {
      const params: any = {
        clientId: this.config.clientId,
        accessToken: this.accessToken!,
        lockId: lockId,
        keyboardPwdType: keyboardPwdType.toString(),
        keyboardPwdName: keyboardPwdName,
        date: Date.now().toString()
      };

      // Para códigos temporales, agregar fechas en milisegundos
      if (keyboardPwdType === 2 && startDate && endDate) {
        params.startDate = new Date(startDate).getTime().toString();
        params.endDate = new Date(endDate).getTime().toString();
      }

      const response = await this.client.post(
        '/v3/lock/addKeyboardPwd',
        new URLSearchParams(params)
      );

      if (response.data.keyboardPwd && response.data.keyboardPwdId) {
        console.log(`✓ Passcode creado: ${response.data.keyboardPwd}`);
        return {
          keyboardPwd: response.data.keyboardPwd,
          keyboardPwdId: response.data.keyboardPwdId
        };
      } else {
        throw new Error(response.data.errmsg || 'Error al crear passcode');
      }
    } catch (error: any) {
      console.error('Error creando passcode:', error.response?.data || error.message);
      throw new Error('No se pudo crear el código de acceso');
    }
  }

  // Método usado por el controlador de passcodes
  async deleteKeyboardPassword(lockId: string, keyboardPwdId: number): Promise<boolean> {
    await this.ensureToken();

    try {
      const params = new URLSearchParams({
        clientId: this.config.clientId,
        accessToken: this.accessToken!,
        lockId: lockId,
        keyboardPwdId: keyboardPwdId.toString(),
        date: Date.now().toString()
      });

      const response = await this.client.post(
        '/v3/lock/deleteKeyboardPwd',
        params
      );

      if (response.data.errcode === 0) {
        console.log(`✓ Passcode ${keyboardPwdId} eliminado`);
        return true;
      } else {
        throw new Error(response.data.errmsg || 'Error al eliminar passcode');
      }
    } catch (error: any) {
      console.error('Error eliminando passcode:', error.response?.data || error.message);
      throw new Error('No se pudo eliminar el código de acceso');
    }
  }

  // Métodos legacy para compatibilidad (si los usas en otro lugar)
  async createPasscode(
    lockId: number,
    passcodeType: 1 | 2 | 3,
    startDate?: number,
    endDate?: number,
    passcodeName?: string
  ): Promise<PasscodeResponse> {
    const startDateStr = startDate ? new Date(startDate).toISOString() : undefined;
    const endDateStr = endDate ? new Date(endDate).toISOString() : undefined;
    
    return this.addKeyboardPassword(
      lockId.toString(),
      passcodeName || `Código-${Date.now()}`,
      passcodeType,
      startDateStr,
      endDateStr
    );
  }

  async deletePasscode(lockId: number, keyboardPwdId: number): Promise<boolean> {
    return this.deleteKeyboardPassword(lockId.toString(), keyboardPwdId);
  }
}

export default new TTLockService();