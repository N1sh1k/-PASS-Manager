import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ImageIcon, Upload, Move, Check, Trash2 } from 'lucide-react'

export const EditFolderModal = ({ isOpen, onClose, folder, onSuccess }: any) => {
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('')
  const [bgImage, setBgImage] = useState('')
  const [bgX, setBgX] = useState(0)
  const [bgY, setBgY] = useState(0)
  const [bgScale, setBgScale] = useState(1)
  const [blurEdge, setBlurEdge] = useState(true)

  useEffect(() => {
    if (folder && isOpen) {
      setName(folder.name); setIcon(folder.icon); setBgImage(folder.bg_image || '');
      setBgX(folder.bg_x || 0); setBgY(folder.bg_y || 0); setBgScale(folder.bg_scale || 1);
      setBlurEdge(folder.bg_blur_edge !== 0);
    }
  }, [folder, isOpen])

  const handleFile = (e: any, type: 'icon' | 'bg') => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === 'icon') setIcon(reader.result as string);
        else setBgImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    if (!folder) return
    await window.api.updateFolder(folder.id, name, icon, bgImage, Math.round(bgX), Math.round(bgY), blurEdge ? 1 : 0, bgScale)
    onSuccess(); onClose();
  }

  const clearBackground = () => {
    setBgImage(''); setBgX(0); setBgY(0); setBgScale(1);
  }

  const SLANT_STYLE = blurEdge 
  ? { 
      maskImage: 'linear-gradient(110deg, transparent 55%, black 80%)', 
      WebkitMaskImage: 'linear-gradient(110deg, transparent 55%, black 80%)' 
    }
  : { clipPath: 'polygon(65% 0, 100% 0, 100% 100%, 50% 100%)' };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 overflow-y-auto scrollbar-hidden">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 bg-black/95 backdrop-blur-md cursor-pointer" />
          
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-2xl bg-[#141414] border border-white/5 rounded-[40px] p-10 shadow-2xl my-auto text-left">
            <button onClick={onClose} className="absolute top-8 right-8 w-10 h-10 flex items-center justify-center rounded-xl border border-white/5 text-white/20 hover:bg-red-500 hover:text-white transition-all cursor-pointer z-50">
              <X size={20} />
            </button>

            <h3 className="text-2xl font-black uppercase text-white mb-8 tracking-tight">Настройка каталога</h3>

            <div className="space-y-6">
              <div className="space-y-1.5">
                <label className="text-[11px] text-white/40 uppercase font-bold ml-1">Название каталога</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-[#181818] border border-white/5 rounded-xl px-4 py-2.5 outline-none focus:border-[#344cd6]/50 text-white text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-white/40 uppercase font-bold ml-1">Эмодзи</label>
                  <input type="text" value={icon?.startsWith('data') ? '' : icon} onChange={(e) => setIcon(e.target.value)} placeholder="🏠" className="w-full h-10 bg-[#181818] border border-white/5 rounded-xl px-3 py-2 outline-none focus:border-[#344cd6]/50 text-white text-center text-xl" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] text-white/40 uppercase font-bold ml-1">PNG значок</label>
                  <label className="w-full h-10 bg-[#181818] border border-white/5 rounded-xl flex items-center justify-center cursor-pointer hover:bg-white/5 transition-all text-[#344cd6] gap-2 font-bold text-[10px] uppercase">
                    <input type="file" accept="image/png" onChange={(e) => handleFile(e, 'icon')} className="hidden" />
                    <Upload size={14} /> {icon?.startsWith('data') ? 'Выбрано' : 'Выбрать'}
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] text-white/40 uppercase font-bold ml-1">Загрузить фон</label>
                <label className="w-full h-10 bg-[#181818] border border-white/5 rounded-xl flex items-center justify-center cursor-pointer hover:bg-white/5 transition-all text-white/40 gap-2 text-[10px] font-bold uppercase tracking-widest">
                  <input type="file" accept="image/*" onChange={(e) => handleFile(e, 'bg')} className="hidden" />
                  <ImageIcon size={16} /> Выбрать файл
                </label>
              </div>

              {/* Предпросмотр */}
              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center px-1">
                    <label className="text-[11px] text-white/40 uppercase font-bold">Предпросмотр и позиция:</label>
                    {bgImage && <span className="text-[8px] text-[#344cd6] font-black uppercase flex items-center gap-1"><Move size={10}/> Тяните фото прямо здесь</span>}
                </div>
                
                <div className="bg-[#181818] rounded-[32px] border border-white/10 h-44 w-full relative overflow-hidden p-8 flex flex-col justify-between shadow-inner">
                    {bgImage && (
                    <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden" style={SLANT_STYLE}>
                        <motion.img 
                            drag dragMomentum={false} dragElastic={0}
                            onDragEnd={(_, info) => {
                                setBgX(prev => prev + info.offset.x)
                                setBgY(prev => prev + info.offset.y)
                            }}
                            src={bgImage} 
                            style={{ 
                                x: bgX, y: bgY, scale: bgScale, 
                                transformOrigin: 'right center' 
                            }} 
                            className="absolute top-0 right-0 min-w-full min-h-full w-auto h-auto max-w-none max-h-none object-cover object-right opacity-70 pointer-events-auto cursor-move" 
                        />
                    </div>
                    )}
                    
                    <div className="relative z-10 w-14 h-14 rounded-2xl bg-[#344cd6] flex items-center justify-center text-3xl shadow-lg border border-white/10 pointer-events-none overflow-hidden">
                        {icon?.startsWith('data') ? <img src={icon} className="w-full h-full object-cover" /> : <span className="text-2xl">{icon || '📁'}</span>}
                    </div>
                    <div className="relative z-10 pointer-events-none">
                        <p className="font-black text-white uppercase text-xl tracking-tight leading-none mb-1">{name || 'Название'}</p>
                        <p className="text-white/20 text-[10px] font-black uppercase tracking-widest italic leading-none">0 записей</p>
                    </div>
                </div>
              </div>

              {bgImage && (
                <div className="space-y-4">
                  <div className="space-y-2 px-1">
                    <div className="flex justify-between text-[10px] text-white/30 uppercase font-bold tracking-widest">
                      <span>Масштаб (уменьшить/увеличить)</span>
                      <span className="text-[#344cd6]">x{bgScale.toFixed(2)}</span>
                    </div>
                    {/* ВЕРНУЛИ СКЕЙЛ ОТ 0.1 */}
                    <input type="range" min="0.1" max="4" step="0.01" value={bgScale} onChange={(e) => setBgScale(parseFloat(e.target.value))} className="w-full accent-[#344cd6] h-1 bg-[#181818] rounded-lg appearance-none cursor-pointer" />
                  </div>

                  <div className="flex justify-between items-center px-1">
                    <div className="flex items-center gap-3 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                      <span className="text-[9px] text-white/40 uppercase font-black tracking-widest">Размытый край</span>
                      <button onClick={() => setBlurEdge(!blurEdge)} className={`w-8 h-4 rounded-full transition-all relative cursor-pointer ${blurEdge ? 'bg-[#344cd6]' : 'bg-white/10'}`}>
                        <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${blurEdge ? 'right-0.5' : 'left-0.5'}`} />
                      </button>
                    </div>
                    <button onClick={clearBackground} className="text-[9px] text-red-400/50 hover:text-red-500 uppercase font-black tracking-widest transition-colors cursor-pointer flex items-center gap-2">
                        <Trash2 size={12} /> Очистить фон
                    </button>
                  </div>
                </div>
              )}

              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleSave} className="w-full bg-[#344cd6] py-4 rounded-2xl font-black text-[11px] text-white shadow-xl flex items-center justify-center gap-2 uppercase tracking-[2px] cursor-pointer mt-2">
                <Check size={16} /> Применить настройки
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}