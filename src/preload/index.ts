import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  // Авторизация
  login: (password: string) => ipcRenderer.invoke('login', password),
  changeMasterPassword: (data: any) => ipcRenderer.invoke('change-master-password', data),

  // Каталоги
  getFolders: () => ipcRenderer.invoke('get-folders'),
  addFolder: (name: string, icon: string) => ipcRenderer.invoke('add-folder', name, icon),
  deleteFolders: (ids: number[]) => ipcRenderer.invoke('delete-folders', ids),
  toggleFav: (id: number, isFav: number) => ipcRenderer.invoke('toggle-fav', id, isFav),
  updateFolderPositions: (positions: any[]) => ipcRenderer.invoke('update-folder-positions', positions),
  updateFolder: (id, name, icon, bgImage, bgX, bgY, blurEdge, bgScale) => 
    ipcRenderer.invoke('update-folder', id, name, icon, bgImage, bgX, bgY, blurEdge, bgScale),

  // Записи
  getEntries: (folderId: number) => ipcRenderer.invoke('get-entries', folderId),
  addEntry: (data: any) => ipcRenderer.invoke('add-entry', data),
  updateEntry: (data: any) => ipcRenderer.invoke('update-entry', data),
  deleteEntries: (ids: number[]) => ipcRenderer.invoke('delete-entries', ids),
  restoreEntries: (ids: number[]) => ipcRenderer.invoke('restore-entries', ids),
  hardDeleteEntries: (ids: number[]) => ipcRenderer.invoke('hard-delete-entries', ids),
  toggleEntryFav: (id: number, isFav: number) => ipcRenderer.invoke('toggle-entry-fav', id, isFav),
  updateEntryPositions: (positions: any[]) => ipcRenderer.invoke('update-entry-positions', positions),
  getTrashEntries: () => ipcRenderer.invoke('get-trash-entries'),
  searchEntriesGlobal: () => ipcRenderer.invoke('search-entries-global'),

  // Управление окном
  close: () => ipcRenderer.send('window-close'),
  minimize: () => ipcRenderer.send('window-minimize'),

  // Сводка
  getSummaryStats: () => ipcRenderer.invoke('get-summary-stats'),
  getReusedEntries: () => ipcRenderer.invoke('get-reused-entries'),
  getOutdatedEntries: () => ipcRenderer.invoke('get-outdated-entries'),

  // Система и история
  getPasswordHistory: (entryId: number) => ipcRenderer.invoke('get-password-history', entryId),
  getSystemLayout: () => ipcRenderer.invoke('get-system-layout'),

  // Файлы и QR
  exportData: () => ipcRenderer.invoke('export-data'),
  importData: () => ipcRenderer.invoke('import-data'),
  startShareServer: () => ipcRenderer.invoke('start-share-server'),
  stopShareServer: () => ipcRenderer.invoke('stop-share-server'),
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore
  window.electron = electronAPI
  // @ts-ignore
  window.api = api
}