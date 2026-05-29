import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { motion, AnimatePresence } from 'framer-motion'
import { Heart, Key, ChevronRight, AlertTriangle } from 'lucide-react'

export function SortableEntry({ entry, isSelected, onSelect, onToggleFav, isWarning }: any) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: entry.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
  }

  return (
    <div ref={setNodeRef} style={style} className="relative outline-none">
      <motion.div
        {...attributes}
        {...listeners}
        onClick={(e) => onSelect(entry.id, e.ctrlKey)}
        className={`bg-[#181818] p-4 rounded-2xl border transition-all cursor-grab active:cursor-grabbing flex items-center justify-between group ${
          isSelected 
            ? 'border-[#344cd6] bg-[#344cd6]/5 shadow-[0_0_20px_rgba(52,76,214,0.1)]' 
            : 'border-white/5 hover:border-[#344cd6]/30'
        }`}
      >
        <div className="flex items-center gap-4 pointer-events-none flex-1 truncate">
          {/* Аватарка */}
          <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center overflow-hidden border border-white/5 transition-all flex-shrink-0">
            {entry.icon?.startsWith('data:image') ? (
              <img src={entry.icon} className="w-full h-full object-cover" />
            ) : (
              <span className="text-lg">{entry.icon || '🔑'}</span>
            )}
          </div>
          
          {/* Значок внимания */}
          <div className="text-left flex-1 min-w-0">
            <div className="flex items-center gap-2">
                <p className="font-bold text-white uppercase text-xs tracking-tight truncate">{entry.title}</p>
                <AnimatePresence>
                  {isWarning && (
                    <motion.div 
                      initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -5 }}
                      className="text-yellow-500 flex-shrink-0"
                    >
                      <AlertTriangle size={14} fill="currentColor" fillOpacity={0.1} />
                    </motion.div>
                  )}
                </AnimatePresence>
            </div>
            <p className="text-white/20 text-[10px] font-black tracking-widest uppercase truncate">{entry.login || 'нет логина'}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onToggleFav(entry.id, entry.is_fav); }}
            className={`p-2 rounded-lg transition-all cursor-pointer ${
              entry.is_fav ? 'text-red-500 bg-red-500/10' : 'text-white/10 hover:text-white hover:bg-white/5'
            }`}
          >
            <Heart size={14} fill={entry.is_fav ? "currentColor" : "none"} />
          </button>

          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(entry.password); }}
            className="p-2 text-white/10 hover:text-[#344cd6] hover:bg-[#344cd6]/10 rounded-lg transition-all cursor-pointer"
          >
            <Key size={14} />
          </button>
          
          <ChevronRight size={16} className="text-white/5 group-hover:text-[#344cd6] group-hover:translate-x-1 transition-all" />
        </div>
      </motion.div>
    </div>
  )
}