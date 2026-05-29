import logo2 from './assets/logo2.png'
import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TitleBar } from './components/TitleBar'
import { LoginScreen } from './components/LoginScreen'
import { ChangeMasterModal } from './components/ChangeMasterModal'
import { AddFolderModal } from './components/AddFolderModal'
import { EditFolderModal } from './components/EditFolderModal'
import { DeleteConfirmModal } from './components/DeleteConfirmModal'
import { AddEntryModal } from './components/AddEntryModal'
import { EditEntryModal } from './components/EditEntryModal'
import { SortableEntry } from './components/SortableEntry'
import { SortableFolder } from './components/SortableFolder'
import { 
  FolderLock, FileText, Settings, Trash2, Plus, 
  ShieldCheck, ChevronDown, Zap, Clock, ShieldAlert, AlertTriangle,
  RefreshCw, RotateCcw, Search, Ghost, ArrowUpRight, ArrowDownLeft, ArrowLeft, Check
} from 'lucide-react'

import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors
} from '@dnd-kit/core';
import {
  arrayMove, SortableContext, rectSortingStrategy, verticalListSortingStrategy
} from '@dnd-kit/sortable';

// Компоненты настроек
const SettingRow = ({ title, desc, children }: any) => (
  <div className="flex items-center justify-between py-5 border-b border-white/[0.03] group hover:bg-white/[0.01] px-4 -mx-4 transition-colors text-left font-sans">
    <div className="flex flex-col gap-1 pr-6">
      <span className="text-[13px] font-bold text-white/90 tracking-tight">{title}</span>
      <span className="text-[11px] text-white/30 leading-relaxed max-w-[550px] font-medium">{desc}</span>
    </div>
    <div className="flex-shrink-0">{children}</div>
  </div>
);

const SettingSection = ({ title, children }: any) => (
  <div className="mb-10 text-left">
    <h3 className="text-[11px] font-black uppercase tracking-[2px] text-[#344cd6] mb-6 px-1">{title}</h3>
    <div className="space-y-1">{children}</div>
  </div>
);

function App() {
  // Навигация
  const [step, setStep] = useState<'splash' | 'login' | 'app'>('login');
  const [activeTab, setActiveTab] = useState('folders');
  const [currentFolder, setCurrentFolder] = useState<any>(null);
  const [folders, setFolders] = useState<any[]>([]);
  const [entries, setEntries] = useState<any[]>([]);
  const [trashEntries, setTrashEntries] = useState<any[]>([]);
  const [stats, setStats] = useState({ reusedCount: 0, outdatedCount: 0, totalEntries: 0 });
  const [searchQuery, setSearchQuery] = useState('');

  // Модалки
  const [editingFolder, setEditingFolder] = useState<any>(null);
  const [editingEntry, setEditingEntry] = useState<any>(null);
  const [isAddEntryOpen, setIsAddEntryOpen] = useState(false);
  const [isAddFolderOpen, setIsAddFolderOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isChangeMasterOpen, setIsChangeMasterOpen] = useState(false);
  const [isImported, setIsImported] = useState(false);

  // Выделение
  const [selectedFolderIds, setSelectedFolderIds] = useState<number[]>([]);
  const [selectedEntryIds, setSelectedEntryIds] = useState<number[]>([]);

  // Настройки
  const [showOutdatedWarning, setShowOutdatedWarning] = useState(true);
  const [autoLockTime, setAutoLockTime] = useState(5);
  const [clipTime, setClipTime] = useState('15 секунд');
  const [isClipMenuOpen, setIsClipMenuOpen] = useState(false);
  const clipOptions = ['10 секунд', '15 секунд', '30 секунд', '1 минута', 'Не нужно'];

  // Файл и QR
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  // Уведомления
  const [toastConfig, setToastConfig] = useState<{ show: boolean, message: string, type: 'blue' | 'green' }>({ 
    show: false, 
    message: '', 
    type: 'blue' 
  });
  const [showRedToast, setShowRedToast] = useState(false);

  const [minMasterLength, setMinMasterLength] = useState(12);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const handleGoBack = useCallback(() => {
    if (currentFolder?.id === -1) {
      setActiveTab('summary');
      setCurrentFolder(null);
    } else {
      setCurrentFolder(null);
      loadFolders();
    }
  }, [currentFolder]);

  // Автоматическая блокировка
  useEffect(() => {
    if (step !== 'app') return;
    
    let timer: NodeJS.Timeout;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setStep('login');
        setCurrentFolder(null);
      }, autoLockTime * 60 * 1000);
    };

    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    resetTimer();

    return () => {
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keydown', resetTimer);
      clearTimeout(timer);
    };
  }, [step, autoLockTime]);

  // Эффекты переключения вкладок
  useEffect(() => {
    if (activeTab !== 'file') {
      window.api?.stopShareServer();
      setQrCode(null); setShareUrl(null);
    }
    setSelectedFolderIds([]);
    setSelectedEntryIds([]);
    setSearchQuery('');
    if (activeTab === 'summary') refreshStats();
    if (activeTab === 'trash') loadTrash();
    if (activeTab !== 'folders') setCurrentFolder(null);
  }, [activeTab]);

  useEffect(() => { if (step === 'app') loadFolders(); }, [step]);

  // Логика API
  const loadFolders = async () => { const data = await window.api.getFolders(); setFolders(data); };
  const loadEntries = async (id: number) => { const data = await window.api.getEntries(id); setEntries(data); };
  const loadTrash = async () => { const data = await window.api.getTrashEntries(); setTrashEntries(data); };
  const refreshStats = async () => { const s = await window.api.getSummaryStats(); setStats(s); };

  // Очистка буфера
  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    triggerToast('Скопировано');

    if (clipTime !== 'Не нужно') {
      const ms = clipTime.includes('минута') ? 60000 : parseInt(clipTime) * 1000;
      setTimeout(async () => {
        const current = await navigator.clipboard.readText();
        if (current === text) navigator.clipboard.writeText('');
      }, ms);
    }
  }, [clipTime]);

  // Поиск
  const filteredFolders = folders.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredEntries = entries.filter(e => 
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (e.login && e.login.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const toggleFolderSelection = async (id: number, isCtrl: boolean) => {
    if (isCtrl) {
      setSelectedFolderIds(prev => prev.includes(id) ? prev.filter(fId => fId !== id) : [...prev, id]);
    } else {
      const folder = folders.find(f => f.id === id);
      if (folder) {
        setSelectedFolderIds([]);
        const data = await window.api.getEntries(id);
        setEntries(data);
        setCurrentFolder(folder);
        setSelectedEntryIds([]);
      }
    }
  };
  

  const handleFolderDragEnd = async (event: any) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = folders.findIndex((f) => f.id === active.id);
      const newIndex = folders.findIndex((f) => f.id === over.id);
      const newOrder = arrayMove(folders, oldIndex, newIndex);
      setFolders(newOrder);
      await window.api.updateFolderPositions(newOrder.map((f, i) => ({ id: f.id, position: i })));
    }
  };

  const toggleEntrySelection = (id: number, isCtrl: boolean) => {
    if (isCtrl) {
      setSelectedEntryIds(prev => prev.includes(id) ? prev.filter(eId => eId !== id) : [...prev, id]);
    } else {
      const entry = entries.find(e => e.id === id);
      if (entry) setEditingEntry(entry);
    }
  };

  const handleEntryDragEnd = async (event: any) => {
    const { active, over } = event;
    if (!currentFolder || currentFolder.id === -1) return;
    if (over && active.id !== over.id) {
      const oldIndex = entries.findIndex((e) => e.id === active.id);
      const newIndex = entries.findIndex((e) => e.id === over.id);
      const newOrder = arrayMove(entries, oldIndex, newIndex);
      setEntries(newOrder);
      await window.api.updateEntryPositions(newOrder.map((e, i) => ({ id: e.id, position: i })));
    }
  };

  const deleteSelectedFolders = async () => {
    await window.api.deleteFolders(selectedFolderIds);
    setSelectedFolderIds([]); loadFolders(); triggerRedToast();
  };

  const deleteSelectedEntries = async () => {
    await window.api.deleteEntries(selectedEntryIds);
    setSelectedEntryIds([]); 
    if(currentFolder.id !== -1) loadEntries(currentFolder.id); else refreshStats();
    triggerRedToast();
  };

  const handleRestore = async (id: number) => {
    await window.api.restoreEntries([id]);
    loadTrash();
  };

  const toggleFav = async (id: number, cur: number) => { 
    await window.api.toggleFav(id, cur === 1 ? 0 : 1); loadFolders(); 
  };
  const toggleEntryFav = async (id: number, cur: number) => { 
    await window.api.toggleEntryFav(id, cur === 1 ? 0 : 1); loadEntries(currentFolder.id); 
  };

  const openFilteredList = async (type: 'reused' | 'outdated') => {
    const data = type === 'reused' ? await window.api.getReusedEntries() : await window.api.getOutdatedEntries();
    setEntries(data);
    setCurrentFolder({ id: -1, name: type === 'reused' ? 'Дубликаты' : 'Устаревшие', icon: '🛡️' });
    setActiveTab('folders');
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const isModalOpen = editingFolder || editingEntry || isAddEntryOpen || isAddFolderOpen || isDeleteModalOpen || isChangeMasterOpen;
        if (!isModalOpen && currentFolder) {
          handleGoBack();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentFolder, editingFolder, editingEntry, isAddEntryOpen, isAddFolderOpen, isDeleteModalOpen, isChangeMasterOpen, handleGoBack]);

  // Хелперы
  const triggerToast = useCallback((msg: string = 'Выполнено', type: 'blue' | 'green' = 'blue') => { 
    setToastConfig({ show: true, message: msg, type }); 
    setTimeout(() => setToastConfig(prev => ({ ...prev, show: false })), 2500); 
  }, []);

  const triggerRedToast = () => { setShowRedToast(true); setTimeout(() => setShowRedToast(false), 2000); };
  
  const checkIfWarning = (entry: any) => {
      if (!showOutdatedWarning) return false;
      const created = new Date(entry.created_at).getTime();
      const now = new Date().getTime();
      return (now - created) > (1000 * 60 * 60 * 24 * 90); 
  };

  const getDaysRemaining = (deletedAt: string) => {
    const diffTime = Math.abs(new Date().getTime() - new Date(deletedAt).getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, 30 - diffDays);
  };

  const menuItems = [
    { id: 'folders', icon: <FolderLock size={20} />, label: 'Каталоги' },
    { id: 'file', icon: <FileText size={20} />, label: 'Файл' },
    { id: 'summary', icon: <ShieldAlert size={20} />, label: 'Сводка' },
    { id: 'trash', icon: <Trash2 size={20} />, label: 'Корзина' },
    { id: 'settings', icon: <Settings size={20} />, label: 'Настройки' },
  ];

  return (
    <div className="h-screen bg-[#141414] text-white flex flex-col border border-white/5 overflow-hidden font-sans select-none">
      <TitleBar />
      
      <AnimatePresence>
        {toastConfig.show && (
          <motion.div initial={{ y: -100, opacity: 0 }} animate={{ y: 20, opacity: 1 }} exit={{ y: -100, opacity: 0 }} className="fixed top-10 left-0 right-0 z-[600] flex justify-center pointer-events-none">
            <div className={`${toastConfig.type === 'green' ? 'bg-emerald-500' : 'bg-[#344cd6]'} text-white px-6 py-3 rounded-2xl font-bold shadow-2xl flex items-center gap-2 border border-white/10`}>
              <ShieldCheck size={20} /> {toastConfig.message}
            </div>
          </motion.div>
        )}
        {showRedToast && <motion.div initial={{ y: -100 }} animate={{ y: 20 }} exit={{ y: -100 }} className="fixed top-10 left-0 right-0 z-[600] flex justify-center pointer-events-none"><div className="bg-red-500 text-white px-6 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-2xl flex items-center gap-2 border border-white/10"><Trash2 size={16} /> Удалено в корзину</div></motion.div>}
      </AnimatePresence>

      <div className="flex-1 relative flex overflow-hidden">
        <AnimatePresence mode="wait">
          {step === 'login' && (
            <motion.div 
              key="login" 
              className="w-full h-full"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.5, ease: "easeInOut" } }}
              style={{ position: 'absolute', inset: 0, willChange: 'opacity' }}
            >
              <LoginScreen onLogin={() => setStep('app')} />
            </motion.div>
          )}
          
          {step === 'app' && (
            <motion.div 
              key="app" 
              className="flex w-full h-full"
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              transition={{ duration: 0.6, ease: "easeInOut", delay: 0.1 }}
              style={{ willChange: 'opacity' }}
            >
              <div className="w-20 lg:w-64 bg-[#0c0c0c] border-r border-white/5 flex flex-col p-4 gap-2 transition-all duration-300 font-sans z-20">
                <div className="flex items-center justify-center gap-3 w-full mb-4">
                  <img src={logo2} alt="Logo" className="w-8 h-8 object-contain" />
                  <span className="font-black text-xl tracking-tighter hidden lg:block uppercase text-white">ЯPASS</span>
                </div>
                <div className="space-y-1">
                  {menuItems.map((item) => (
                    <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-4 px-3 py-3 rounded-xl transition-all duration-200 cursor-pointer ${activeTab === item.id ? 'bg-[#344cd6] text-white shadow-lg shadow-blue-500/20' : 'text-white/40 hover:bg-white/5 hover:text-white'}`}>
                      {item.icon} <span className="font-bold text-sm hidden lg:block">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 flex flex-col min-w-0 bg-[#141414] relative">
                <div className="p-8 pb-4 text-left z-10">
                  <div className="flex justify-between items-start mb-6">
                    <h2 className="text-4xl font-black uppercase tracking-tight text-white">
                        {currentFolder ? currentFolder.name : menuItems.find(i => i.id === activeTab)?.label}
                    </h2>
                    {(activeTab === 'folders' || activeTab === 'trash') && (
                        <div className="relative group">
                            <Search className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${searchQuery ? 'text-[#344cd6]' : 'text-white/10 group-focus-within:text-[#344cd6]'}`} size={16} />
                            <input 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Быстрый поиск..."
                                className="bg-[#0c0c0c] border border-white/5 rounded-2xl pl-11 pr-5 py-2.5 text-xs font-bold outline-none focus:border-[#344cd6]/50 transition-all w-64 focus:w-80"
                            />
                        </div>
                    )}
                  </div>
                  {activeTab === 'folders' && !currentFolder && (
                    <div className="flex items-center gap-3 mb-2 font-sans text-left">
                      <button onClick={() => setIsAddFolderOpen(true)} className="bg-[#181818] border border-white/5 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase text-white cursor-pointer hover:bg-[#344cd6] transition-all flex items-center gap-2"><Plus size={14}/> Создать каталог</button>
                      {selectedFolderIds.length > 0 && <button onClick={() => setIsDeleteModalOpen(true)} className="bg-red-500/10 text-red-500 border border-red-500/20 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase cursor-pointer hover:bg-red-500 hover:text-white transition-all flex items-center gap-2"><Trash2 size={14}/> Удалить ({selectedFolderIds.length})</button>}
                    </div>
                  )}
                </div>

                <div className="p-8 pt-4 overflow-y-auto flex-1 scrollbar-custom scroll-smooth relative z-10">
                  {activeTab === 'folders' && (
                    <div className="w-full h-full text-left">
                      {!currentFolder ? (
                        <>
                          {filteredFolders.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center opacity-20 py-20">
                                <Ghost size={64} className="mb-4" />
                                <p className="font-black uppercase tracking-widest text-sm">Ничего не найдено</p>
                            </div>
                          ) : (
                            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleFolderDragEnd}>
                                <SortableContext items={filteredFolders.map(f => f.id)} strategy={rectSortingStrategy}>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-10">
                                    {filteredFolders.map(f => <SortableFolder key={f.id} folder={f} isSelected={selectedFolderIds.includes(f.id)} onSelect={toggleFolderSelection} onToggleFav={toggleFav} onOpenSettings={setEditingFolder} />)}
                                    </div>
                                </SortableContext>
                            </DndContext>
                          )}
                        </>
                      ) : (
                        <div className="flex flex-col gap-4">
                          <div className="flex items-center gap-4 mb-6">
                            <button 
                              onClick={handleGoBack} 
                              className="p-3 bg-[#181818] border border-white/5 rounded-2xl text-white/40 hover:bg-[#344cd6] hover:text-white cursor-pointer transition-all flex items-center gap-2 group"
                            >
                              <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                              <span className="text-[10px] font-black uppercase pr-1">Назад</span>
                            </button>
                            <div className="flex items-center gap-4 text-left">
                            <div className="w-12 h-12 rounded-xl bg-[#344cd6]/10 flex items-center justify-center border border-white/10 overflow-hidden text-2xl shadow-inner">
                              {currentFolder.icon?.startsWith('data') ? (
                                <img src={currentFolder.icon} className="w-full h-full object-cover" />
                              ) : (
                                currentFolder.icon
                              )}
                            </div>
                              <div><h3 className="text-2xl font-black uppercase text-white leading-none">{currentFolder.name}</h3><p className="text-white/20 text-[10px] font-bold mt-1 uppercase font-sans tracking-widest">{entries.length} записей</p></div>
                            </div>
                            <div className="ml-auto flex items-center gap-3">
                              {selectedEntryIds.length > 0 && <button onClick={() => setIsDeleteModalOpen(true)} className="bg-red-500/10 text-red-500 border border-red-500/20 px-6 py-3 rounded-xl text-[10px] font-bold uppercase cursor-pointer hover:bg-red-500 hover:text-white flex items-center gap-2 transition-all"><Trash2 size={14}/> Удалить ({selectedEntryIds.length})</button>}
                              <button onClick={() => setIsAddEntryOpen(true)} className="bg-[#344cd6] text-white px-8 py-3.5 rounded-xl font-bold uppercase text-[10px] shadow-lg shadow-blue-500/20 cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-all">Добавить запись</button>
                            </div>
                          </div>
                          {filteredEntries.length === 0 ? (
                            <div className="py-20 flex flex-col items-center justify-center opacity-10">
                                <Zap size={48} className="mb-4" />
                                <p className="font-black uppercase tracking-widest text-xs">Список пуст</p>
                            </div>
                          ) : (
                            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleEntryDragEnd}>
                                <SortableContext items={filteredEntries.map(e => e.id)} strategy={verticalListSortingStrategy}>
                                <div className="space-y-2 pb-10">{filteredEntries.map(e => <SortableEntry key={e.id} entry={e} isWarning={checkIfWarning(e)} isSelected={selectedEntryIds.includes(e.id)} onSelect={toggleEntrySelection} onToggleFav={toggleEntryFav} onCopy={copyToClipboard} />)}</div>
                                </SortableContext>
                            </DndContext>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'file' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-[900px] text-left">
                      <SettingSection title="Данные системы">
                        <SettingRow title="Экспорт базы (.DB)" desc="Создать резервную копию зашифрованного файла базы данных.">
                          <button onClick={() => window.api.exportData()} className="bg-[#181818] border border-white/10 text-white px-6 py-2.5 rounded-xl hover:bg-[#344cd6] font-bold text-[11px] uppercase transition-all cursor-pointer flex items-center gap-2 group">Экспортировать <ArrowUpRight size={14} className="opacity-40 group-hover:opacity-100 transition-opacity" /></button>
                        </SettingRow>
                        <SettingRow title="Импорт базы (.DB)" desc="ВНИМАНИЕ: Текущие данные будут полностью заменены данными из файла.">
                          <button onClick={async () => { const res = await window.api.importData(); if(res.success) {setIsImported(true);}}} className="bg-[#181818] border border-white/10 text-white px-6 py-2.5 rounded-xl hover:bg-[#344cd6] font-bold text-[11px] uppercase transition-all cursor-pointer flex items-center gap-2 group">Импортировать <ArrowDownLeft size={14} className="opacity-40 group-hover:opacity-100 transition-opacity" /></button>
                        </SettingRow>
                      </SettingSection>
                      <SettingSection title="Синхронизация">
                        <SettingRow title="Обмен по Wi-Fi (QR)" desc="Запускает временный сервер для передачи базы на мобильное устройство.">
                          {!qrCode ? (
                            <button onClick={async () => { const res = await window.api.startShareServer(); setQrCode(res.qrDataUrl); setShareUrl(res.shareUrl); }} className="bg-[#181818] border border-white/10 text-white px-6 py-2.5 rounded-xl hover:bg-[#344cd6] font-bold text-[11px] uppercase transition-all cursor-pointer">Начать передачу</button>
                          ) : (
                            <button onClick={async () => { await window.api.stopShareServer(); setQrCode(null); }} className="bg-red-500 text-white px-6 py-2.5 rounded-xl font-bold text-[11px] uppercase cursor-pointer hover:bg-red-600 transition-all shadow-lg shadow-red-500/20">Остановить сервер</button>
                          )}
                        </SettingRow>
                        {qrCode && (
                          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 flex items-center gap-10 bg-white/[0.02] p-8 rounded-[40px] border border-white/5 max-w-[600px] shadow-2xl">
                            <div className="bg-white p-4 rounded-3xl shadow-2xl"><img src={qrCode} className="w-36 h-36" /></div>
                            <div className="space-y-4">
                              <p className="text-white font-black text-xl uppercase font-sans tracking-tighter">Сканируйте код</p>
                              <p className="text-white/40 text-[10px] font-bold uppercase tracking-[2px] font-mono break-all leading-relaxed bg-black/40 p-3 rounded-xl border border-white/5">{shareUrl}</p>
                            </div>
                          </motion.div>
                        )}
                      </SettingSection>
                    </motion.div>
                  )}

                  {activeTab === 'summary' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl text-left font-sans">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div onClick={() => openFilteredList('reused')} className={`p-10 rounded-[40px] border transition-all cursor-pointer bg-white/[0.02] group ${stats.reusedCount > 0 ? 'border-yellow-500/40 shadow-[0_20px_40px_rgba(234,179,8,0.05)]' : 'border-white/5 hover:bg-white/[0.04]'}`}>
                          <div className="flex items-center gap-5 mb-8"><div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${stats.reusedCount > 0 ? 'bg-yellow-500 text-black shadow-lg shadow-yellow-500/20' : 'bg-[#344cd6] text-white'}`}><AlertTriangle size={28} /></div><div><h4 className="text-white font-black text-xl leading-tight uppercase font-sans tracking-tight">Повторы</h4><p className="text-white/20 text-[10px] font-black uppercase mt-1 tracking-widest italic">Уязвимые записи</p></div></div>
                          <div className="flex items-baseline gap-3"><span className={`text-6xl font-black tracking-tighter ${stats.reusedCount > 0 ? 'text-yellow-500' : 'text-white'}`}>{stats.reusedCount}</span><span className="text-white/20 font-black uppercase text-xs tracking-widest">аккаунтов</span></div>
                        </div>
                        <div onClick={() => openFilteredList('outdated')} className={`p-10 rounded-[40px] border transition-all cursor-pointer bg-white/[0.02] group ${stats.outdatedCount > 0 ? 'border-[#344cd6]/40 shadow-[0_20px_40px_rgba(52,76,214,0.05)]' : 'border-white/5 hover:bg-white/[0.04]'}`}>
                          <div className="flex items-center gap-5 mb-8"><div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${stats.outdatedCount > 0 ? 'bg-[#344cd6] text-white shadow-lg shadow-blue-500/20' : 'bg-white/5 text-white/20'}`}><Clock size={28} /></div><div><h4 className="text-white font-black text-xl leading-tight uppercase font-sans tracking-tight">Устаревшие</h4><p className="text-white/20 text-[10px] font-black uppercase mt-1 tracking-widest italic">Старше 3-х месяцев</p></div></div>
                          <div className="flex items-baseline gap-3"><span className={`text-6xl font-black tracking-tighter text-white`}>{stats.outdatedCount}</span><span className="text-white/20 font-black uppercase text-xs tracking-widest">записей</span></div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'trash' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl text-left">
                    <div className="mb-10 px-4">
                      <p className="text-[11px] font-bold text-white/40 uppercase tracking-[2px] mb-3">Автоматическое удаление записей через 30 дней</p>
                      <h3 className="text-white text-3xl font-black uppercase tracking-tight">Объектов: <span className="text-[#344cd6]">{trashEntries.length}</span></h3>
                    </div>
                    {trashEntries.length === 0 ? (
                        <div className="py-24 text-center border-2 border-dashed border-white/5 rounded-[50px] opacity-10 flex flex-col items-center gap-4">
                          <Trash2 size={56} className="text-white"/><span className="text-xs uppercase font-black tracking-[4px]">Корзина пуста</span>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {trashEntries.map(e => { 
                            const daysLeft = getDaysRemaining(e.deleted_at);
                            return (
                              <div key={e.id} onClick={() => setEditingEntry(e)} className="bg-[#181818] p-5 rounded-[28px] border border-white/5 flex items-center justify-between group transition-all hover:bg-[#1c1c1c] hover:border-white/10 text-left cursor-pointer active:scale-[0.99]">
                                <div className="flex items-center gap-5 flex-1 truncate">
                                    <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center opacity-40 overflow-hidden border border-white/5">
                                      {e.icon?.startsWith('data:image') ? <img src={e.icon} className="w-8 h-8 grayscale object-contain"/> : <span className="text-xl grayscale">{e.icon || '🔑'}</span>}
                                    </div>
                                    <div className="truncate pr-4">
                                      <p className="font-bold text-white/60 uppercase text-sm truncate mb-1 group-hover:text-white transition-colors">{e.title}</p>
                                      <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-1.5 text-red-500 font-black text-[9px] uppercase tracking-widest"><Clock size={12} /> {daysLeft} дней</div>
                                        <span className="text-white/10 text-[10px] font-bold uppercase tracking-widest truncate">{e.login || 'system_access'}</span>
                                      </div>
                                    </div>
                                </div>
                                <button onClick={(event) => { event.stopPropagation(); handleRestore(e.id); }} className="bg-[#344cd6]/10 text-[#344cd6] hover:bg-[#344cd6] hover:text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase transition-all flex items-center gap-2 cursor-pointer shadow-lg active:scale-95 border border-[#344cd6]/20 relative z-10"><RotateCcw size={16}/> Восстановить</button>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {activeTab === 'settings' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-[900px] text-left pb-40">
                      <SettingSection title="Интерфейс">
                        <SettingRow title="Индикация устаревания" desc="Подсвечивать записи, которые не менялись более 3 месяцев">
                          <button onClick={() => setShowOutdatedWarning(!showOutdatedWarning)} className={`w-11 h-6 rounded-full transition-all relative cursor-pointer ${showOutdatedWarning ? 'bg-[#344cd6]' : 'bg-white/10'}`}>
                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${showOutdatedWarning ? 'right-1' : 'left-1'}`} />
                          </button>
                        </SettingRow>
                      </SettingSection>
                      <SettingSection title="Безопасность">
                        <SettingRow title="Минимальная длина ключа" desc="Ограничение количества символов при создании или смене мастер-ключа">
                          <div className="flex items-center gap-6">
                            <span className="text-[#344cd6] font-mono font-black text-sm min-w-[60px] text-right uppercase tracking-tighter">{minMasterLength} СИМВ</span>
                            <div className="relative w-64 flex items-center group">
                              <div className="absolute left-0 w-0.5 h-2 bg-white/20 rounded-full" /><div className="absolute right-0 w-0.5 h-2 bg-white/20 rounded-full" />
                              <input type="range" min="2" max="128" value={minMasterLength} onChange={e => setMinMasterLength(parseInt(e.target.value))} className="custom-range w-full" />
                            </div>
                          </div>
                        </SettingRow>
                        <SettingRow title="Автоматическая блокировка" desc="Приложение потребует мастер-ключ после периода неактивности">
                          <div className="flex items-center gap-6">
                            <span className="text-[#344cd6] font-mono font-black text-sm min-w-[60px] text-right uppercase tracking-tighter">{autoLockTime} МИН</span>
                            <div className="relative w-64 flex items-center group">
                              <div className="absolute left-0 w-0.5 h-2 bg-white/20 rounded-full" /><div className="absolute right-0 w-0.5 h-2 bg-white/20 rounded-full" />
                              <input type="range" min="1" max="60" value={autoLockTime} onChange={e => setAutoLockTime(parseInt(e.target.value))} className="custom-range w-full" />
                            </div>
                          </div>
                        </SettingRow>
                        <SettingRow title="Очистка буфера обмена" desc="Удалять скопированный пароль из памяти системы через время">
                          <div className="relative font-sans">
                            <button onClick={() => setIsClipMenuOpen(!isClipMenuOpen)} className="flex items-center justify-between w-48 bg-[#0c0c0c] border border-white/10 rounded-xl px-5 py-3 text-[11px] font-black text-white transition-all cursor-pointer hover:border-[#344cd6]/50">
                              <span className="truncate uppercase">{clipTime}</span>
                              <ChevronDown size={14} className={`ml-2 transition-transform ${isClipMenuOpen ? 'rotate-180 text-[#344cd6]' : ''}`}/>
                            </button>
                            <AnimatePresence>
                              {isClipMenuOpen && (
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 5 }} exit={{ opacity: 0, y: 10 }} className="absolute right-0 top-full w-full bg-[#181818] border border-white/10 rounded-2xl shadow-2xl z-[20] p-1.5 backdrop-blur-xl">
                                  {clipOptions.map(o => (
                                    <button key={o} onClick={() => {setClipTime(o); setIsClipMenuOpen(false);}} className={`w-full text-left px-4 py-2.5 rounded-xl text-[10px] font-black uppercase cursor-pointer transition-all ${clipTime === o ? 'bg-[#344cd6] text-white shadow-lg shadow-blue-500/20' : 'hover:bg-white/5 text-white/40'}`}>{o}</button>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </SettingRow>
                        <SettingRow title="Главный мастер-ключ" desc="Смена пароля, который шифрует всю базу данных">
                          <button onClick={() => setIsChangeMasterOpen(true)} className="bg-[#344cd6] text-white px-8 py-3 rounded-xl hover:bg-[#3f57e6] transition-all font-black text-[10px] uppercase cursor-pointer shadow-lg shadow-blue-500/10">Изменить ключ</button>
                        </SettingRow>
                      </SettingSection>
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {isImported && (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-md" 
              />
              
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                className="relative w-full max-w-sm bg-[#141414] border border-[#344cd6]/30 rounded-[35px] p-10 shadow-2xl text-center overflow-hidden"
              >
                <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#344cd6]/10 blur-[60px] rounded-full" />
                
                <div className="w-20 h-20 bg-[#344cd6]/10 rounded-3xl flex items-center justify-center mx-auto mb-8 text-[#344cd6] shadow-[0_10px_40px_rgba(52,76,214,0.1)]">
                  <RefreshCw size={40} className="animate-spin-slow" style={{ animationDuration: '4s' }} />
                </div>

                <h3 className="text-white font-black uppercase text-xl tracking-tight mb-4">Данные приняты</h3>
                <p className="text-white/40 text-[12px] font-bold uppercase tracking-widest leading-relaxed mb-10">
                  Файл базы данных успешно заменен.<br/> Нужно перезагрузить сессию для расшифровки новых данных
                </p>

                <button 
                  onClick={() => window.location.reload()}
                  className="w-full bg-[#344cd6] hover:bg-[#435ae0] py-4 rounded-2xl text-[10px] font-black uppercase tracking-[3px] text-white shadow-xl shadow-[#344cd6]/20 transition-all cursor-pointer flex items-center justify-center gap-3"
                >
                  <Check size={18}/> Применить и войти
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>

      <ChangeMasterModal 
        isOpen={isChangeMasterOpen} 
        onClose={() => setIsChangeMasterOpen(false)} 
        onSuccess={(msg, type) => triggerToast(msg, type)} 
        minLength={minMasterLength} 
      />
      <AddFolderModal isOpen={isAddFolderOpen} onClose={() => setIsAddFolderOpen(false)} onSuccess={loadFolders} />
      <DeleteConfirmModal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} count={currentFolder ? selectedEntryIds.length : selectedFolderIds.length} onConfirm={currentFolder ? deleteSelectedEntries : deleteSelectedFolders} />
      <EditFolderModal isOpen={!!editingFolder} onClose={() => setEditingFolder(null)} folder={editingFolder} onSuccess={loadFolders} />
      <AddEntryModal isOpen={isAddEntryOpen} onClose={() => setIsAddEntryOpen(false)} folderId={currentFolder?.id} onSuccess={() => loadEntries(currentFolder.id)} />
      <EditEntryModal isOpen={!!editingEntry} onClose={() => setEditingEntry(null)} entry={editingEntry} onSuccess={() => { if(currentFolder) loadEntries(currentFolder.id); refreshStats(); }} />
    </div>
  )
}

export default App;