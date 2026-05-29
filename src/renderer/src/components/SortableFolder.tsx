import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { motion } from 'framer-motion'
import { Heart, Settings } from 'lucide-react'

export function SortableFolder({ folder, isSelected, onSelect, onToggleFav, onOpenSettings }: any) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: folder.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
  }

  const SLANT_CSS = folder.bg_blur_edge 
  ? { 
      maskImage: 'linear-gradient(110deg, transparent 55%, black 80%)', 
      WebkitMaskImage: 'linear-gradient(110deg, transparent 55%, black 80%)' 
    }
  : { clipPath: 'polygon(65% 0, 100% 0, 100% 100%, 50% 100%)' };

  const renderIcon = () => {
    if (folder.icon?.startsWith('data:image')) {
      return <img src={folder.icon} className="w-full h-full object-cover" />
    }
    return <span className="text-3xl">{folder.icon || '📁'}</span>
  }

  return (
    <div ref={setNodeRef} style={style} className="relative outline-none">
      <motion.div
        {...attributes}
        {...listeners}
        onClick={(e) => onSelect(folder.id, e.ctrlKey)}
        className={`bg-[#181818] rounded-3xl border transition-all cursor-grab active:cursor-grabbing group relative overflow-hidden h-44 flex flex-col justify-between ${
          isSelected ? 'border-[#344cd6] shadow-[0_0_30px_rgba(52,76,214,0.15)]' : 'border-white/5 hover:border-[#344cd6]/30'
        }`}
      >
        {/* Фон */}
        {folder.bg_image && (
            <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden" style={SLANT_CSS}>
            <img 
                src={folder.bg_image} 
                style={{
                transform: `translate(${folder.bg_x}px, ${folder.bg_y}px) scale(${folder.bg_scale || 1})`,
                transformOrigin: 'right center' 
                }}
                className="absolute top-0 right-0 min-w-full min-h-full w-auto h-auto max-w-none max-h-none object-cover object-right opacity-50 group-hover:opacity-80 transition-opacity duration-500" 
            />
            </div>
        )}

        {/* Контент */}
        <div className="relative z-10 p-8 h-full flex flex-col justify-between pointer-events-none text-left">
        <div className="w-14 h-14 rounded-2xl bg-[#344cd6]/10 text-[#344cd6] border border-[#344cd6]/20 flex items-center justify-center transition-all duration-300 group-hover:bg-[#344cd6] group-hover:text-white overflow-hidden shadow-lg">
          {renderIcon()}
        </div>
          <div>
            <p className="font-black text-xl text-white uppercase tracking-tight truncate pr-10">{folder.name}</p>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-white/20 text-[10px] uppercase tracking-widest font-black italic">
                {folder.entryCount || 0} записей
              </p>
              {folder.is_fav === 1 && <div className="w-1.5 h-1.5 bg-red-500 rounded-full shadow-[0_0_10px_#ef4444]" />}
            </div>
          </div>
        </div>

        {/* Кнопки */}
        <div className="absolute top-5 right-5 flex gap-2 opacity-0 group-hover:opacity-100 transition-all z-20 pointer-events-auto">
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onToggleFav(folder.id, folder.is_fav); }}
            className={`p-2 rounded-xl border border-white/5 transition-all cursor-pointer ${
              folder.is_fav ? 'bg-red-500 text-white' : 'bg-black/40 text-white/20 hover:text-white'
            }`}
          >
            <Heart size={14} fill={folder.is_fav ? "currentColor" : "none"} />
          </button>
          <button 
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onOpenSettings(folder); }}
            className="p-2 bg-black/40 rounded-xl border border-white/5 text-white/20 hover:text-white hover:bg-[#344cd6] transition-all cursor-pointer"
          >
            <Settings size={14} />
          </button>
        </div>
      </motion.div>
    </div>
  )
}