import { query } from '../config/database';
import bcrypt from 'bcryptjs';

export interface User {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: 'admin' | 'operator';
  active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserData {
  username: string;
  email: string;
  password: string;
  full_name: string;
  role?: 'admin' | 'operator';
}

class UserModel {
  /**
   * Buscar usuario por username
   */
  async findByUsername(username: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE username = $1',
      [username]
    );
    
    return result.rows[0] || null;
  }

  /**
   * Buscar usuario por email
   */
  async findByEmail(email: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    
    return result.rows[0] || null;
  }

  /**
   * Buscar usuario por ID
   */
  async findById(id: number): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    
    return result.rows[0] || null;
  }

  /**
   * Crear nuevo usuario
   */
  async create(userData: CreateUserData): Promise<User> {
    // Hash del password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(userData.password, salt);

    const result = await query(
      `INSERT INTO users (username, email, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        userData.username,
        userData.email,
        password_hash,
        userData.full_name,
        userData.role || 'operator'
      ]
    );

    return result.rows[0];
  }

  /**
   * Verificar password
   */
  async verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Listar todos los usuarios (sin passwords)
   */
  async findAll(): Promise<Omit<User, 'password_hash'>[]> {
    const result = await query(
      `SELECT id, username, email, full_name, role, active, created_at, updated_at 
       FROM users 
       ORDER BY created_at DESC`
    );
    
    return result.rows;
  }

  /**
   * Actualizar usuario
   */
  async update(id: number, updates: Partial<CreateUserData>): Promise<User | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (updates.username) {
      fields.push(`username = $${paramCount++}`);
      values.push(updates.username);
    }

    if (updates.email) {
      fields.push(`email = $${paramCount++}`);
      values.push(updates.email);
    }

    if (updates.full_name) {
      fields.push(`full_name = $${paramCount++}`);
      values.push(updates.full_name);
    }

    if (updates.role) {
      fields.push(`role = $${paramCount++}`);
      values.push(updates.role);
    }

    if (updates.password) {
      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(updates.password, salt);
      fields.push(`password_hash = $${paramCount++}`);
      values.push(password_hash);
    }

    if (fields.length === 0) {
      return null;
    }

    values.push(id);

    const result = await query(
      `UPDATE users 
       SET ${fields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      values
    );

    return result.rows[0] || null;
  }

  /**
   * Desactivar usuario (soft delete)
   */
  async deactivate(id: number): Promise<boolean> {
    const result = await query(
      'UPDATE users SET active = false WHERE id = $1',
      [id]
    );

    return (result.rowCount || 0) > 0;
  }

  /**
   * Activar usuario
   */
  async activate(id: number): Promise<boolean> {
    const result = await query(
      'UPDATE users SET active = true WHERE id = $1',
      [id]
    );

    return (result.rowCount || 0) > 0;
  }

  /**
   * Eliminar usuario permanentemente
   */
  async delete(id: number): Promise<boolean> {
    const result = await query(
      'DELETE FROM users WHERE id = $1',
      [id]
    );

    return (result.rowCount || 0) > 0;
  }
}

export default new UserModel();