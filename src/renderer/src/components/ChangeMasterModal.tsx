import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react'

export const ChangeMasterModal = ({ isOpen, onClose, onSuccess, minLength }: { 
    isOpen: boolean, 
    onClose: () => void, 
    onSuccess: (msg?: string, type?: 'blue' | 'green') => void,
    minLength: number
  }) => {
    const [oldPass, setOldPass] = useState('')
    const [newPass, setNewPass] = useState('')
    const [confirmPass, setConfirmPass] = useState('')
    const [strength, setStrength] = useState(0)
    const [error, setError] = useState('')
    const [isShaking, setIsShaking] = useState(false)

    // Логика смены ключа
    const handleChange = async () => {
      setError('') 
      
      if (newPass !== confirmPass) {
        setError('Пароли не совпадают')
        setIsShaking(true)
        setTimeout(() => setIsShaking(false), 500)
        return
      }
    
      if (newPass.length < minLength) {
        setError(`Минимум ${minLength} символов`) 
        setIsShaking(true)
        setTimeout(() => setIsShaking(false), 500)
        return
      }
    
      try {
        const result = await window.api.changeMasterPassword({ oldPass, newPass });
      
        if (result.success) {
          onSuccess('Мастер-ключ успешно изменен', 'green'); 
          handleClose(); 
        } else {
          setError(result.message || 'Ошибка смены пароля');
          setIsShaking(true);
          setTimeout(() => setIsShaking(false), 500);
        }
      } catch (err) {
        setError('Системная ошибка');
      }
    };

    const handleClose = () => {
      setOldPass(''); setNewPass(''); setConfirmPass(''); setError('');
      onClose();
    }

    useEffect(() => {
      let s = 0
      if (newPass.length > 0) s += 20
      if (newPass.length >= 10) s += 20 
      if (/[A-Z]/.test(newPass)) s += 20
      if (/[0-9]/.test(newPass)) s += 20
      if (/[^A-Za-z0-9]/.test(newPass)) s += 20
      setStrength(s)
    }, [newPass])

    const getStrengthColor = () => {
      if (strength <= 40) return '#ef4444'
      if (strength <= 60) return '#f59e0b'
      if (strength <= 80) return '#10b981'
      return '#344cd6'
    }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm cursor-pointer"
          />

          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md bg-[#181818] border border-white/5 rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden text-left"
          >
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-[#344cd6]/10 blur-[80px]" />

            <div className="flex justify-between items-center mb-8 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#344cd6]/10 rounded-xl flex items-center justify-center text-[#344cd6]">
                  <ShieldCheck size={22} />
                </div>
                <h3 className="text-xl font-bold tracking-tight text-white uppercase">Смена мастер-ключа</h3>
              </div>
              
              <button 
                onClick={handleClose} 
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-white/10 text-white/30 transition-all hover:bg-red-500 hover:border-red-500 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-5 relative z-10">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-white/30 font-black mb-2 block ml-1">Старый ключ</label>
                <input 
                  type="password" value={oldPass} onChange={(e) => setOldPass(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 outline-none focus:border-[#344cd6]/50 transition-all text-white"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-widest text-white/30 font-black mb-2 block ml-1">Новый ключ</label>
                <input 
                  type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 outline-none focus:border-[#344cd6]/50 transition-all text-white"
                />
                <div className="mt-4 h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${strength}%`, backgroundColor: getStrengthColor() }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2 ml-1">
                    <label className="text-[10px] uppercase tracking-widest text-white/30 font-black block">Подтверждение</label>
                    {confirmPass && confirmPass !== newPass && (
                        <div className="flex items-center gap-1 text-red-500">
                            <AlertCircle size={12} />
                            <span className="text-[8px] uppercase font-black">Не совпадает</span>
                        </div>
                    )}
                </div>
                <input 
                  type="password" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)}
                  className={`w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 outline-none transition-all text-white ${
                    confirmPass && confirmPass !== newPass ? 'border-red-500/50' : 'focus:border-[#344cd6]/50'
                  }`}
                />
              </div>

              <div className="pt-4">
                {error && (
                  <motion.p 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="text-red-500 text-[10px] font-black uppercase text-center mb-4 flex items-center justify-center gap-2"
                  >
                    <AlertCircle size={14} /> {error}
                  </motion.p>
                )}
                
                <div className="flex justify-end">
                  <motion.button
                      onClick={handleChange}
                      animate={isShaking ? { x: [-10, 10, -10, 10, 0] } : {}}
                      disabled={!oldPass || !newPass || !confirmPass}
                      whileHover={(!oldPass || !newPass || !confirmPass) ? {} : { scale: 1.05 }}
                      whileTap={(!oldPass || !newPass || !confirmPass) ? {} : { scale: 0.95 }}
                      className={`bg-[#344cd6] px-10 py-3 rounded-xl font-black text-xs text-white shadow-lg shadow-[#344cd6]/20 flex items-center justify-center gap-2 uppercase tracking-widest cursor-pointer ${
                        (!oldPass || !newPass || !confirmPass) ? 'opacity-50 grayscale cursor-not-allowed' : ''
                      }`}
                  >
                      <RefreshCw size={14} />
                      Сменить
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}