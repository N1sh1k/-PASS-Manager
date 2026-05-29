import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Trash2, ShieldAlert, Key } from 'lucide-react'

export const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, count }: any) => {
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)

  const handleConfirm = async () => {
    const result = await window.api.login(password)
    if (result.success) {
      onConfirm()
      setPassword('')
      onClose()
    } else {
      setError(true)
      setTimeout(() => setError(false), 2000)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          {/* Задний фон */}
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            onClick={onClose} 
            className="absolute inset-0 bg-black/80 backdrop-blur-md cursor-pointer" 
          />
          
          {/* Окно модалки */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }} 
            animate={{ opacity: 1, scale: 1, y: 0 }} 
            exit={{ opacity: 0, scale: 0.9, y: 20 }} 
            className="relative w-full max-w-sm bg-[#181818] border border-red-500/20 rounded-3xl p-8 shadow-2xl overflow-hidden text-center"
          >
            {/* Крестик в углу */}
            <button 
              onClick={onClose} 
              className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-lg border border-white/10 text-white/30 transition-all hover:bg-red-500 hover:border-red-500 hover:text-white cursor-pointer z-20"
            >
              <X size={18} />
            </button>

            {/* Иконка щита */}
            <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 text-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)]">
              <ShieldAlert size={32} />
            </div>

            <h3 className="text-xl font-black uppercase text-white mb-2 tracking-tight">Подтвердите удаление</h3>
            <p className="text-white/40 text-[11px] uppercase font-bold tracking-widest mb-8 leading-relaxed">
              Вы удаляете <span className="text-white font-black">{count}</span> катал.<br/>
              (записи внутри будут стерты)
            </p>

            <div className="relative mb-6">
              <input
                autoFocus
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleConfirm()}
                className={`w-full bg-black/40 border border-white/5 rounded-xl px-10 py-3 outline-none transition-all text-white ${
                  error ? 'border-red-500 animate-shake' : 'focus:border-red-500/50'
                }`}
                placeholder="Мастер-ключ"
              />
              <Key size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
            </div>

            <div className="flex gap-3">
              <button 
                onClick={onClose} 
                className="flex-1 px-4 py-3 rounded-xl font-black text-[10px] uppercase tracking-[2px] text-white/40 hover:bg-white/5 transition-all cursor-pointer"
              >
                Отмена
              </button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleConfirm}
                className="flex-1 bg-red-500 px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-[2px] text-white shadow-lg shadow-red-500/20 cursor-pointer flex items-center justify-center gap-2"
              >
                <Trash2 size={14} /> Удалить
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}