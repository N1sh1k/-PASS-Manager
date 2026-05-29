import { ElectronAPI } from '@electron-toolkit/preload'

export interface IApi {
  // Авторизация
  login: (password: string) => Promise<any>;
  changeMasterPassword: (data: any) => Promise<any>;

  // Каталоги
  getFolders: () => Promise<any[]>;
  addFolder: (name: string, icon: string) => Promise<any>;
  updateFolder: (id: number, name: string, icon: string, bgImage: string, bgX: number, bgY: number, blurEdge: number, bgScale: number) => Promise<any>;
  deleteFolders: (ids: number[]) => Promise<any>;
  toggleFav: (id: number, isFav: number) => Promise<any>;
  updateFolderPositions: (positions: any[]) => Promise<any>;

  // Записи
  getEntries: (folderId: number) => Promise<any[]>;
  addEntry: (data: any) => Promise<any>;
  updateEntry: (data: any) => Promise<any>;
  deleteEntries: (ids: number[]) => Promise<any>;
  toggleEntryFav: (id: number, isFav: number) => Promise<any>;
  updateEntryPositions: (positions: any[]) => Promise<any>;
  
  // Сводка
  getSummaryStats: () => Promise<{ reusedCount: number, outdatedCount: number, totalEntries: number }>;
  getReusedEntries: () => Promise<any[]>;
  getOutdatedEntries: () => Promise<any[]>;

  // История и Система
  getPasswordHistory: (entryId: number) => Promise<any[]>;
  getSystemLayout: () => Promise<string>;

  // Файлы и QR
  exportData: () => Promise<any>;
  importData: () => Promise<any>;
  startShareServer: () => Promise<any>;
  stopShareServer: () => Promise<any>;

  getTrashEntries: () => Promise<any[]>;
  restoreEntries: (ids: number[]) => Promise<any>;
  close: () => void;
  minimize: () => void;
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: IApi
  }
}