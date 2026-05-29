import Database from 'better-sqlite3';
import { app } from 'electron';
import { join } from 'path';
import { existsSync, mkdirSync, statSync, readdirSync, unlinkSync } from 'fs';

// Пути
const dbDir = join(app.getPath('userData'), 'db_data');
const dbPath = join(dbDir, 'vault.db');
const backupDir = join(dbDir, 'backups');

let db: Database.Database;

const rotateBackups = () => {
  try {
    const files = readdirSync(backupDir)
      .map(f => ({ name: f, path: join(backupDir, f), time: statSync(join(backupDir, f)).mtime.getTime() }))
      .sort((a, b) => b.time - a.time);

    if (files.length > 10) {
      files.slice(10).forEach(f => unlinkSync(f.path));
    }
  } catch (err) {
    console.error('Backup rotation failed:', err);
  }
};

export const createEmergencyBackup = (reason: string) => {
  try {
    if (!existsSync(dbPath)) return null;
    if (!existsSync(backupDir)) mkdirSync(backupDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = join(backupDir, `backup_${reason}_${timestamp}.db`);
    
    db.backup(backupFile);
    rotateBackups();
    return backupFile;
  } catch (err) {
    console.error('Backup failed:', err);
    return null;
  }
};


export const initDB = async () => {
  try {
    if (!existsSync(dbDir)) mkdirSync(dbDir, { recursive: true });
    if (!existsSync(backupDir)) mkdirSync(backupDir, { recursive: true });

    // Движок
    db = new Database(dbPath, { 
    });

    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    // Таблицы
    db.exec(`
      CREATE TABLE IF NOT EXISTS config (
        id INTEGER PRIMARY KEY, 
        master_hash TEXT, 
        salt BLOB
      );

      CREATE TABLE IF NOT EXISTS folders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        icon TEXT,
        is_fav INTEGER DEFAULT 0,
        position INTEGER DEFAULT 0,
        bg_image TEXT,
        bg_x INTEGER DEFAULT 0,
        bg_y INTEGER DEFAULT 0,
        bg_blur_edge INTEGER DEFAULT 1,
        bg_scale REAL DEFAULT 1.0,
        deleted_at DATETIME DEFAULT NULL
      );

      CREATE TABLE IF NOT EXISTS entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        folder_id INTEGER,
        title TEXT, login TEXT, password TEXT, url TEXT,
        is_fav INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        email TEXT, phone TEXT, codes TEXT, notes TEXT, icon TEXT,
        position INTEGER DEFAULT 0,
        deleted_at DATETIME DEFAULT NULL,
        FOREIGN KEY (folder_id) REFERENCES folders (id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS password_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entry_id INTEGER,
        password TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (entry_id) REFERENCES entries (id) ON DELETE CASCADE
      );
    `);

    let userVersion = db.pragma('user_version', { simple: true }) as number;

    if (userVersion < 1) {
      db.pragma('user_version = 1');
    }

    const cleanTrash = db.prepare(`
        DELETE FROM entries 
        WHERE deleted_at IS NOT NULL 
        AND deleted_at < datetime('now', '-30 days')
    `);
    cleanTrash.run();

    createEmergencyBackup('startup');

    console.log('DATABASE READY: ', dbPath);
  } catch (err) {
    console.error("DATABASE INIT ERROR:", err);
    throw err;
  }
};


export const dbInterface = {
  get: (sql: string, params: any[] = []) => {
    if (!db) return null;
    return db.prepare(sql).get(params);
  },
  all: (sql: string, params: any[] = []) => {
    if (!db) return [];
    return db.prepare(sql).all(params);
  },
  run: (sql: string, params: any[] = []) => {
    if (!db) return;
    return db.prepare(sql).run(params);
  }
};

export const saveDB = () => {
};
export const getDatabasePath = () => dbPath;