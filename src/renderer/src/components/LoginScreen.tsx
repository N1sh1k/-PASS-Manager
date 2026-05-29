import { useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff, ChevronRight } from 'lucide-react'
import logo from '../assets/logo.png'
import Grainient from './Grainient/Grainient'

export const LoginScreen = ({ onLogin }: { onLogin: () => void }) => {
  const [showPass, setShowPass] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)

  const handleAuth = async () => {
    const result = await window.api.login(password)
    if (result.success) {
      onLogin()
    } else {
      setError(true)
      setTimeout(() => setError(false), 2000)
    }
  }

  return (
    <div className="flex flex-col items-center justify-center h-full relative overflow-hidden bg-black font-sans select-none">
      
      {/* Фон: живой градиент */}
      <Grainient
        color1="#3e4afa"
        color2="#9159f7"
        color3="#000000"
        timeSpeed={0.55}
        colorBalance={-0.17}
        warpStrength={0.85}
        warpFrequency={1.8}
        warpSpeed={1.7}
        warpAmplitude={41}
        blendAngle={102}
        blendSoftness={0.15}
        rotationAmount={220}
        noiseScale={2.3}
        grainAmount={0.05}
        grainScale={3}
        grainAnimated={false}
        contrast={1.5}
        gamma={0.75}
        saturation={1.05}
        centerX={0}
        centerY={-0.11}
        zoom={0.5}
      />

      {/* Подложка */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="z-10 relative w-full max-w-[400px] p-12 flex flex-col items-center
                   bg-white/[0.03] border border-white/10 rounded-[45px] 
                   backdrop-blur-3xl shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]"
      >
        {/* Логотип */}
        <div className="mb-8">
            <img 
              src={logo} 
              alt="Logo" 
              className="w-20 h-20 object-contain drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]" 
            />
        </div>

        <h2 className="text-3xl font-black mb-2 tracking-tight uppercase text-white">
          ЯPASS
        </h2>
        <p className="text-white/50 text-[9px] uppercase tracking-[3px] font-bold mb-10">
          Твой менеджер паролей
        </p>

        {/* Поле ввода */}
        <div className="relative group w-full mb-6">
          <motion.div 
            animate={error ? { x: [-10, 10, -10, 10, 0] } : {}}
            className={`absolute -inset-1 bg-[#0f1cff] rounded-2xl blur opacity-0 group-focus-within:opacity-20 transition duration-500 ${error ? 'bg-red-500 opacity-40' : ''}`} 
          />
          <input
            autoFocus
            type={showPass ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAuth()}
            className={`relative w-full bg-white/[0.05] rounded-2xl px-5 py-4 outline-none text-white transition-all text-center tracking-[2px] text-sm 
              ${error 
                ? 'border-2 border-red-500' 
                : 'border border-white/10 focus:border-[#0f1cff]/40'
              }`}
            placeholder="Введи пароль"
          />
          <button 
            onClick={() => setShowPass(!showPass)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer z-20 p-1"
          >
            {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        {/* Кнопка входа */}
        <motion.button
          whileHover={{ scale: 1.02, backgroundColor: '#2b38ff' }}
          whileTap={{ scale: 0.98 }}
          onClick={handleAuth}
          className="w-full bg-[#0f1cff] py-4 rounded-2xl font-black text-[10px] uppercase tracking-[3px] text-white shadow-xl shadow-[#0f1cff]/20 transition-all cursor-pointer flex items-center justify-center gap-2"
        >
          Войти
          <ChevronRight size={18} />
        </motion.button>
      </motion.div>

      {/* Футер */}
      <footer className="absolute bottom-12 text-[10px] uppercase tracking-[8px] text-white/50 font-black select-none z-10">
        N1SH1K DESIGN
      </footer>
    </div>
  )
}