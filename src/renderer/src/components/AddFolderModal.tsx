import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, FolderPlus, Check } from 'lucide-react'

export const AddFolderModal = ({ isOpen, onClose, onSuccess }: any) => {
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('📁')
  
  const icons = ['📁', '🎮', '🌐', '📧', '📱', '💳', '🏦', '👤', '🛡️', '📦']

  const handleCreate = async () => {
    if (!name.trim()) return
    await (window as any).api.addFolder(name, icon)
    onSuccess()
    setName('')
    onClose()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="relative w-full max-w-sm bg-[#181818] border border-white/5 rounded-3xl p-8 shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3 font-bold uppercase tracking-tight text-white">
                <FolderPlus className="text-[#344cd6]" /> Создать каталог
              </div>
              <button onClick={onClose} className="text-white/20 hover:text-white cursor-pointer transition-colors"><X size={20} /></button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-white/30 font-black mb-2 block">Название</label>
                <input autoFocus type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 outline-none focus:border-[#344cd6]/50 transition-all text-white" placeholder="Напр: Игровые сервисы" />
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-widest text-white/30 font-black mb-2 block">Иконка</label>
                <div className="grid grid-cols-5 gap-2">
                  {icons.map(i => (
                    <button key={i} onClick={() => setIcon(i)} className={`h-10 rounded-lg flex items-center justify-center text-xl transition-all cursor-pointer ${icon === i ? 'bg-[#344cd6] shadow-lg shadow-[#344cd6]/20' : 'bg-black/20 border border-white/5 hover:bg-white/5'}`}>{i}</button>
                  ))}
                </div>
              </div>

              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleCreate} className="w-full bg-[#344cd6] py-4 rounded-2xl font-black text-xs text-white shadow-lg shadow-[#344cd6]/20 flex items-center justify-center gap-2 uppercase tracking-widest cursor-pointer mt-4">
                <Check size={16} /> Создать
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}