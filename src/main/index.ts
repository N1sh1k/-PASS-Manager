import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { initDB, dbInterface, createEmergencyBackup, getDatabasePath } from './db'
import { EncryptionManager } from './encryption'
import { scryptSync, timingSafeEqual, randomBytes } from 'crypto'
import { exec } from 'child_process'
import { promisify } from 'util'
import * as fs from 'fs'
import * as http from 'http'
import * as QRCode from 'qrcode'

const execAsync = promisify(exec)
let sessionKey: Buffer | null = null;
let shareServer: http.Server | null = null;

let isCheckingLayout = false;
let lastLayout = 'ENG';

// Очистка
const cleanupEmptyDeletedFolders = () => {
  dbInterface.run(`
    DELETE FROM folders 
    WHERE deleted_at IS NOT NULL 
    AND id NOT IN (SELECT DISTINCT folder_id FROM entries)
  `);
};

// Хелперы
const cryptFolder = (f: any, encrypt = true) => {
  if (!sessionKey || !f) return f;
  const fields = ['name', 'icon', 'bg_image'];
  const res = { ...f };
  fields.forEach(field => {
    if (res[field]) {
      res[field] = encrypt 
        ? EncryptionManager.encrypt(res[field], sessionKey!) 
        : EncryptionManager.decrypt(res[field], sessionKey!);
    }
  });
  return res;
};

const cryptEntry = (e: any, encrypt = true) => {
  if (!sessionKey || !e) return e;
  const fields = ['title', 'login', 'password', 'email', 'phone', 'url', 'codes', 'notes', 'icon'];
  const res = { ...e };
  fields.forEach(f => {
    if (res[f]) {
      res[f] = encrypt 
        ? EncryptionManager.encrypt(res[f], sessionKey!) 
        : EncryptionManager.decrypt(res[f], sessionKey!);
    }
  });
  return res;
};

// Окно программы
function createWindow(): void {
  const mainWindow = new BrowserWindow({
    backgroundColor: '#141414', width: 1100, height: 750, show: false,
    autoHideMenuBar: true, frame: false, icon: icon,
    webPreferences: { preload: join(__dirname, '../preload/index.js'), sandbox: false }
  })
  mainWindow.maximize();
  mainWindow.on('ready-to-show', () => mainWindow.show());
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// Обработчик авторизации
ipcMain.handle('login', async (_event, password) => {
  const config = dbInterface.get('SELECT * FROM config WHERE id = 1') as any
  
  const scryptOptions = { N: 65536, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };

  if (!config) {
    const salt = randomBytes(16);
    const hash = scryptSync(password, salt, 64, scryptOptions).toString('hex')
    dbInterface.run('INSERT INTO config (id, master_hash, salt) VALUES (1, ?, ?)', [hash, salt])
    sessionKey = EncryptionManager.deriveKey(password, salt);
    password = null; 
    return { success: true, isNew: true }
  }
  
  const salt = Buffer.from(config.salt);
  const userHash = scryptSync(password, salt, 64, scryptOptions);
  const storedHash = Buffer.from(config.master_hash, 'hex');
  
  if (userHash.length === storedHash.length && timingSafeEqual(userHash, storedHash)) {
    sessionKey = EncryptionManager.deriveKey(password, salt);
    password = null; 
    return { success: true, isNew: false }
  }
  return { success: false }
});

ipcMain.handle('change-master-password', async (_event, { oldPass, newPass }) => {
  try {
    const config = dbInterface.get('SELECT * FROM config WHERE id = 1') as any;
    const oldSalt = Buffer.from(config.salt);

    const scryptOptions = { N: 65536, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };

    if (scryptSync(oldPass, oldSalt, 64, scryptOptions).toString('hex') !== config.master_hash) return { success: false };

    createEmergencyBackup('re-encrypt');
    const folders = (dbInterface.all('SELECT * FROM folders') as any[]).map(f => cryptFolder(f, false));
    const entries = (dbInterface.all('SELECT * FROM entries') as any[]).map(e => cryptEntry(e, false));
    
    const newSalt = randomBytes(16);

    const newHash = scryptSync(newPass, newSalt, 64, scryptOptions).toString('hex');
    
    const newKey = EncryptionManager.deriveKey(newPass, newSalt);

    sessionKey = newKey; 
    dbInterface.run('UPDATE config SET master_hash = ?, salt = ? WHERE id = 1', [newHash, newSalt]);

    folders.forEach(f => {
      const enc = cryptFolder(f, true);
      dbInterface.run('UPDATE folders SET name=?, icon=?, bg_image=? WHERE id=?', [enc.name, enc.icon, enc.bg_image, f.id]);
    });
    entries.forEach(e => {
      const enc = cryptEntry(e, true);
      dbInterface.run(`UPDATE entries SET title=?, email=?, phone=?, login=?, password=?, url=?, codes=?, notes=?, icon=? WHERE id=?`, 
      [enc.title, enc.email, enc.phone, enc.login, enc.password, enc.url, enc.codes, enc.notes, enc.icon, e.id]);
    });

    return { success: true };
  } catch (err) { 
    console.error(err);
    return { success: false }; 
  }
});

// Обработчик каталогов
ipcMain.handle('get-folders', () => {
  const folders = dbInterface.all(`SELECT f.*, (SELECT COUNT(*) FROM entries WHERE folder_id = f.id AND deleted_at IS NULL) as entryCount FROM folders f WHERE f.deleted_at IS NULL ORDER BY f.is_fav DESC, f.position ASC`) as any[];
  return folders.map(f => cryptFolder(f, false));
});

ipcMain.handle('add-folder', (_event, name, icon) => {
  const enc = cryptFolder({ name, icon }, true);
  return dbInterface.run('INSERT INTO folders (name, icon) VALUES (?, ?)', [enc.name, enc.icon]);
});

ipcMain.handle('update-folder', (_event, id, name, icon, bgImage, bgX, bgY, blurEdge, bgScale) => {
  const enc = cryptFolder({ name, icon, bg_image: bgImage }, true);
  return dbInterface.run(`UPDATE folders SET name=?, icon=?, bg_image=?, bg_x=?, bg_y=?, bg_blur_edge=?, bg_scale=? WHERE id=?`, [enc.name, enc.icon, enc.bg_image, bgX, bgY, blurEdge, bgScale, id]);
});

ipcMain.handle('delete-folders', (_event, ids: number[]) => {
  const placeholders = ids.map(() => '?').join(',');
  const now = new Date().toISOString();
  dbInterface.run(`UPDATE entries SET deleted_at = ? WHERE folder_id IN (${placeholders})`, [now, ...ids]);
  return dbInterface.run(`UPDATE folders SET deleted_at = ? WHERE id IN (${placeholders})`, [now, ...ids]);
});

ipcMain.handle('toggle-fav', (_event, id, isFav) => dbInterface.run('UPDATE folders SET is_fav = ? WHERE id = ?', [isFav ? 1 : 0, id]));
ipcMain.handle('update-folder-positions', (_event, positions: any[]) => {
  positions.forEach(p => dbInterface.run('UPDATE folders SET position = ? WHERE id = ?', [p.position, p.id]));
  return { success: true };
});

// Обработчик записей
ipcMain.handle('get-entries', (_event, folderId: number) => {
  const entries = dbInterface.all('SELECT * FROM entries WHERE folder_id = ? AND deleted_at IS NULL ORDER BY is_fav DESC, position ASC', [folderId]) as any[];
  return entries.map(e => cryptEntry(e, false));
});

ipcMain.handle('add-entry', (_event, data) => {
  const enc = cryptEntry(data, true);
  return dbInterface.run(`INSERT INTO entries (folder_id, title, email, phone, login, password, url, codes, notes, icon) VALUES (?,?,?,?,?,?,?,?,?,?)`, [enc.folderId, enc.title, enc.email, enc.phone, enc.login, enc.password, enc.url, enc.codes, enc.notes, enc.icon]);
});

ipcMain.handle('update-entry', (_event, data) => {
  const enc = cryptEntry(data, true);
  const old = dbInterface.get('SELECT password FROM entries WHERE id = ?', [enc.id]) as any;
  if (old && old.password !== enc.password) dbInterface.run('INSERT INTO password_history (entry_id, password) VALUES (?, ?)', [enc.id, old.password]);
  return dbInterface.run(`UPDATE entries SET title=?, email=?, phone=?, login=?, password=?, url=?, codes=?, notes=?, icon=? WHERE id=?`, [enc.title, enc.email, enc.phone, enc.login, enc.password, enc.url, enc.codes, enc.notes, enc.icon, enc.id]);
});

ipcMain.handle('restore-entries', (_event, ids: number[]) => {
  const placeholders = ids.map(() => '?').join(',');
  dbInterface.run(`UPDATE folders SET deleted_at = NULL WHERE id IN (SELECT folder_id FROM entries WHERE id IN (${placeholders}))`, ids);
  return dbInterface.run(`UPDATE entries SET deleted_at = NULL WHERE id IN (${placeholders})`, ids);
});

ipcMain.handle('delete-entries', (_event, ids: number[]) => {
  const placeholders = ids.map(() => '?').join(',');
  return dbInterface.run(`UPDATE entries SET deleted_at = datetime('now') WHERE id IN (${placeholders})`, ids);
});

ipcMain.handle('get-trash-entries', () => {
  const rows = dbInterface.all('SELECT * FROM entries WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC') as any[];
  return rows.map(e => cryptEntry(e, false));
});

ipcMain.handle('get-password-history', (_event, entryId: number) => {
  const rows = dbInterface.all('SELECT password, created_at FROM password_history WHERE entry_id = ? ORDER BY id DESC LIMIT 15', [entryId]) as any[];
  return rows.map(r => ({ 
    ...r, 
    password: EncryptionManager.decrypt(r.password, sessionKey!) 
  }));
});

ipcMain.handle('toggle-entry-fav', (_event, id, isFav) => dbInterface.run('UPDATE entries SET is_fav = ? WHERE id = ?', [isFav, id]));
ipcMain.handle('update-entry-positions', (_event, positions: any[]) => {
  positions.forEach(p => dbInterface.run('UPDATE entries SET position = ? WHERE id = ?', [p.position, p.id]));
  return { success: true };
});

// Сводка, импорт/экспорт
ipcMain.handle('get-summary-stats', async () => {
  const entries = dbInterface.all('SELECT password, created_at FROM entries WHERE deleted_at IS NULL') as any[];
  const allPasswords = entries.map(e => EncryptionManager.decrypt(e.password, sessionKey!));
  
  const counts: Record<string, number> = {};
  allPasswords.forEach(p => counts[p] = (counts[p] || 0) + 1);
  const reused = Object.values(counts).filter(c => c > 1).reduce((a, b) => a + b, 0);
  
  const outdated = dbInterface.get(`SELECT COUNT(*) as total FROM entries WHERE created_at < datetime('now', '-90 days') AND deleted_at IS NULL`) as any;
  
  return { reusedCount: reused, outdatedCount: outdated?.total || 0, totalEntries: entries.length };
});

ipcMain.handle('export-data', async () => {
  const { filePath } = await dialog.showSaveDialog({ 
    title: 'Экспорт базы', 
    defaultPath: 'yapass_backup.db',
    filters: [{ name: 'YaPass Database', extensions: ['db'] }] 
  });
  
  const dbFile = getDatabasePath();
  if (filePath && fs.existsSync(dbFile)) { 
    fs.copyFileSync(dbFile, filePath); 
    return { success: true }; 
  }
  return { success: false };
});

ipcMain.handle('import-data', async () => {
  const { filePaths } = await dialog.showOpenDialog({ 
    filters: [{ name: 'YaPass Database', extensions: ['db'] }], 
    properties: ['openFile'] 
  });
  
  if (filePaths.length > 0) {
    createEmergencyBackup('before_import');
    fs.copyFileSync(filePaths[0], getDatabasePath());
    sessionKey = null; 
    return { success: true };
  }
  return { success: false };
});

// QR
ipcMain.handle('start-share-server', async () => {
  if (shareServer) shareServer.close();
  const port = 49193;
  const ip = '127.0.0.1';
  const url = `http://${ip}:${port}/download`;
  const qr = await QRCode.toDataURL(url);
  shareServer = http.createServer((req, res) => {
    if (req.url === '/download') {
      const dbFile = getDatabasePath();
      const stat = fs.statSync(dbFile);
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': stat.size, 'Content-Disposition': 'attachment; filename="yapass.db"' });
      fs.createReadStream(dbFile).pipe(res);
    }
  });
  shareServer.listen(port);
  return { qrDataUrl: qr, shareUrl: url };
});

ipcMain.handle('stop-share-server', () => {
  if (shareServer) { shareServer.close(); shareServer = null; }
  return true;
});

ipcMain.handle('get-system-layout', async () => {
  if (isCheckingLayout) return lastLayout;

  isCheckingLayout = true;
  try {
    const command = `powershell -NoProfile -Command "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.InputLanguage]::CurrentInputLanguage.Culture.TwoLetterISOLanguageName"`;
    
    const { stdout } = await execAsync(command);
    const result = stdout.trim().toLowerCase();
    
    lastLayout = result.includes('ru') ? 'РУС' : 'ENG';
    return lastLayout;
  } catch (e) {
    return lastLayout;
  } finally {
    isCheckingLayout = false; 
  }
});

ipcMain.on('window-close', () => app.quit());
ipcMain.on('window-minimize', () => BrowserWindow.getFocusedWindow()?.minimize());

app.whenReady().then(async () => {
  await initDB();
  cleanupEmptyDeletedFolders();
  electronApp.setAppUserModelId('com.yapass.app')
  createWindow()
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() });