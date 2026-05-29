import { X, Minus } from 'lucide-react'
import logo from '../assets/app-logo.png' 

export const TitleBar = () => {
  const closeWindow = () => window.api.close()
  const minimizeWindow = () => window.api.minimize()

  return (
    <div className="h-8 bg-[#101010] flex items-center justify-between select-none drag-region border-b border-white/5 w-full">
      {/* Левая часть: иконка и текст */}
      <div className="flex items-center px-3 gap-2">
        <img 
          src={logo} 
          alt="YaPass Logo" 
          className="w-4 h-4 object-contain shadow-[0_0_10px_rgba(52,76,214,0.3)]" 
        />
        <span className="text-[10px] font-bold tracking-widest opacity-50 uppercase">
          YaPass Security
        </span>
      </div>
      
      {/* Правая часть: кнопки управления */}
      <div className="flex h-full no-drag ml-auto">
        <button 
          onClick={minimizeWindow} 
          className="px-4 h-full flex items-center hover:bg-white/5 transition-colors cursor-pointer text-white/40 hover:text-white"
        >
          <Minus size={14} />
        </button>
        <button 
          onClick={closeWindow} 
          className="px-4 h-full flex items-center hover:bg-red-500 transition-colors cursor-pointer text-white/40 hover:text-white"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}