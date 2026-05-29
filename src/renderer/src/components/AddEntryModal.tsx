import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  X, ShieldPlus, Key, Eye, EyeOff, 
  Check, Mail, FileText, 
  Copy, MousePointer2, History, ChevronDown, Upload, Globe
} from 'lucide-react'


const InputBlock = ({ label, value, onDrag, copy, children }: any) => (
  <div className="space-y-3 py-5 border-b border-white/[0.03] max-w-[650px] text-left">
    <h4 className="text-white font-bold text-base tracking-tight">{label}</h4>
    <div className="flex gap-2">
      <div className="relative flex-1 group">
        {children}
        {onDrag && (
          <div 
            draggable 
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", value)
            }} 
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-white/10 hover:text-[#344cd6] cursor-grab active:cursor-grabbing transition-colors"
          >
            <MousePointer2 size={14}/>
          </div>
        )}
      </div>
      {copy && (
        <button 
          onClick={() => navigator.clipboard.writeText(value)} 
          className="w-10 h-10 flex items-center justify-center bg-white/5 border border-white/10 rounded-lg text-white/20 hover:text-white transition-all cursor-pointer"
        >
          <Copy size={16}/>
        </button>
      )}
    </div>
  </div>
)

export const AddEntryModal = ({ isOpen, onClose, folderId, onSuccess }: any) => {
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [codes, setCodes] = useState('')
  const [notes, setNotes] = useState('')
  const [icon, setIcon] = useState('🔑')

  const [showPass, setShowPass] = useState(false)
  const [strength, setStrength] = useState(0)
  const [lang, setLang] = useState('ENG')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [passHistory, setPassHistory] = useState<{password: string, created_at: string}[]>([])
  const [genLength, setGenLength] = useState(20)
  const [useChars, setUseChars] = useState({ az: true, num: true, sym: true, wordMode: false })

  const scrollRef = useRef<HTMLDivElement>(null)
  const sectionRefs = {
    identity: useRef<HTMLDivElement>(null),
    contact: useRef<HTMLDivElement>(null),
    credentials: useRef<HTMLDivElement>(null),
    extra: useRef<HTMLDivElement>(null)
  }

  const scrollTo = (key: keyof typeof sectionRefs) => {
    sectionRefs[key].current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setIcon(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePhoneChange = (e: any) => {
    let value = e.target.value.replace(/\D/g, '')
    if (value.startsWith('7')) value = value.substring(1)
    if (value.length > 10) value = value.substring(0, 10)
    let result = '+7 '
    if (value.length > 0) result += '(' + value.substring(0, 3)
    if (value.length > 3) result += ') ' + value.substring(3, 6)
    if (value.length > 6) result += '-' + value.substring(6, 8)
    if (value.length > 8) result += '-' + value.substring(8, 10)
    setPhone(result)
  }

  // Определение раскладки
  useEffect(() => {
    if (!isOpen) return;
  
    const updateLayout = async () => {
      const currentLang = await window.api.getSystemLayout();
      setLang(currentLang);
    };
  
    const throttledUpdate = () => {
      setTimeout(updateLayout, 100); 
    };
  
    window.addEventListener('focus', updateLayout);
    window.addEventListener('keyup', throttledUpdate);
  
    const interval = setInterval(updateLayout, 3000);
  
    updateLayout(); 
  
    return () => {
      window.removeEventListener('focus', updateLayout);
      window.removeEventListener('keyup', throttledUpdate);
      clearInterval(interval);
    };
  }, [isOpen]);

  const generatePassword = () => {
    let charset = "";
    if (useChars.az) charset += "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (useChars.num) charset += "0123456789";
    if (useChars.sym) charset += "!@#$%^&*()_+-=[]{}|;:,.<>?";
    
    if (!charset) charset = "abcdefghijklmnopqrstuvwxyz";
  
    let newPass = "";
  
    if (useChars.wordMode) {
      // Режим блоков: "Fn2d-MD2@-1FE-Fmd3"
      const blockCount = 3; // Количество блоков
      const blockSize = Math.floor(genLength / blockCount); 
      const blocks: string[] = [];
  
      for (let i = 0; i < blockCount; i++) {
        let block = "";
        for (let j = 0; j < blockSize; j++) {
          block += charset.charAt(Math.floor(Math.random() * charset.length));
        }
        blocks.push(block);
      }
      newPass = blocks.join('-');
    } else {
      // Обычный режим
      for (let i = 0; i < genLength; i++) {
        newPass += charset.charAt(Math.floor(Math.random() * charset.length));
      }
    }
  
    setPassword(newPass);
    setPassHistory(prev => [{ password: newPass, created_at: new Date().toISOString() }, ...prev].slice(0, 10));
  };

  useEffect(() => {
    let score = 0;
    if (!password) { setStrength(0); return; }
  
    // Длина
    if (password.length > 8) score += 1;
    if (password.length > 14) score += 1;
  
    // Разнообразность
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);
  
    // Баллы за тип
    if (hasLower && hasUpper) score += 1; // Смешанный регистр
    if (hasNumber) score += 1;
    if (hasSpecial) score += 1;
  
    // Штрафы: защита от 123456789012
    if ((hasNumber && !hasLower && !hasUpper && !hasSpecial) || 
        (!hasNumber && (hasLower || hasUpper) && !hasSpecial)) {
      score = Math.min(score, 2); 
    }
  
    if (score <= 2) setStrength(1);      // Красный
    else if (score <= 4) setStrength(2); // Желтый
    else setStrength(3);                 // Зеленый
  }, [password]);

  const handleSave = async () => {
    if (!title || !password) return
    await window.api.addEntry({ 
      folderId, title, email, phone, login, password, url, codes, notes, icon 
    })
    onSuccess(); resetAndClose();
  }

  const resetAndClose = () => {
    setTitle(''); setEmail(''); setPhone(''); setLogin(''); setPassword('');
    setCodes(''); setNotes(''); setIcon('🔑'); setPassHistory([]); 
    setUrl('');
    onClose();
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={resetAndClose} className="absolute inset-0 bg-black/60 backdrop-blur-md" />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.99 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.99 }}
            className="relative w-[2050px] max-w-[98vw] h-[1200px] max-h-[95vh] bg-[#0c0c0c] border border-white/5 rounded-2xl shadow-2xl flex overflow-hidden"
          >
            {/* SIDEBAR */}
            <div className="w-[280px] bg-[#111] border-r border-white/5 flex flex-col p-6 space-y-1">
              <div className="flex items-center gap-3 mb-8 px-2">
                <ShieldPlus className="text-[#344cd6]" size={18} />
                <span className="text-[10px] font-black uppercase tracking-[2px] text-white">Новая запись</span>
              </div>
              <nav className="space-y-0.5">
                {[
                  { id: 'identity', label: 'Данные значка', icon: <Globe size={13}/> },
                  { id: 'contact', label: 'Связь / Почта', icon: <Mail size={13}/> },
                  { id: 'credentials', label: 'Безопасность', icon: <Key size={13}/> },
                  { id: 'extra', label: 'Дополнительно', icon: <FileText size={13}/> },
                ].map(item => (
                  <button key={item.id} onClick={() => scrollTo(item.id as any)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[11px] font-bold text-white/30 hover:text-white hover:bg-white/5 transition-all cursor-pointer group">
                    <span className="group-hover:text-[#344cd6] transition-colors">{item.icon}</span>
                    {item.label}
                  </button>
                ))}
              </nav>
              <div className="mt-auto pt-6">
                 <button onClick={handleSave} className="w-full py-3.5 bg-[#344cd6] hover:bg-[#435ae0] text-white font-black uppercase tracking-[2px] text-[9px] rounded-xl shadow-lg shadow-[#344cd6]/10 transition-all flex items-center justify-center gap-2 cursor-pointer"><Check size={14}/> Создать запись</button>
              </div>
            </div>

            {/* Основа */}
            <div className="flex-1 flex flex-col bg-[#0c0c0c]">
              <div className="h-12 border-b border-white/5 flex items-center px-8 bg-[#0f0f0f]">
                <span className="text-[9px] font-bold text-white/20 uppercase tracking-[4px]">Editor</span>
                <button onClick={resetAndClose} className="ml-auto text-white/20 hover:text-white cursor-pointer"><X size={16}/></button>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-10 scrollbar-custom text-left">
                <div className="w-full">
                  
                  {/* Первый раздел */}
                  <div ref={sectionRefs.identity}>
                  <InputBlock label="Выбор значка" value={icon}>
                    <div className="flex gap-3">
                        {/* Отображение значка */}
                        <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center overflow-hidden">
                          {icon.startsWith('data:image') ? (
                            <img src={icon} className="w-8 h-8 object-contain" />
                          ) : (
                            <input 
                              value={icon} 
                              onChange={e => setIcon(e.target.value)} 
                              className="w-full h-full bg-transparent text-2xl text-center outline-none focus:border-[#344cd6] transition-all" 
                            />
                          )}
                        </div>

                        {/* Инпут для выбора файла */}
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          onChange={handleFile} 
                          accept="image/png" 
                          className="hidden" 
                        />

                        <button 
                          onClick={() => fileInputRef.current?.click()}
                          className="flex-1 max-w-[200px] bg-white/5 border border-white/10 rounded-xl flex items-center justify-center gap-2 text-[9px] font-black uppercase tracking-widest hover:bg-white/10 text-white/40 cursor-pointer transition-all"
                        >
                          <Upload size={14}/> PNG Значок
                        </button>

                        {/* Кнопка сброса к эмодзи если загружена картинка */}
                        {icon.startsWith('data:image') && (
                          <button 
                            onClick={() => setIcon('🔑')}
                            className="px-3 bg-red-500/10 border border-red-500/20 rounded-xl text-[8px] text-red-500 font-black uppercase hover:bg-red-500 hover:text-white transition-all cursor-pointer"
                          >
                            Сбросить
                          </button>
                        )}
                    </div>
                  </InputBlock>
                    <InputBlock label="Название записи:" value={title}>
                       <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Напр: Discord Account" className="w-full h-10 bg-white/5 border border-white/10 rounded-lg px-4 outline-none focus:border-[#344cd6] text-white text-xs font-medium" />
                    </InputBlock>
                  </div>

                  {/* Второй раздел */}
                  <div ref={sectionRefs.contact}>
                    <InputBlock label="Почта:" value={email} copy>
                      <div className="space-y-3">
                          <div className="relative group">
                            <input 
                              value={email} 
                              onChange={e => setEmail(e.target.value)} 
                              placeholder="email@example.com" 
                              className="w-full h-10 bg-white/5 border border-white/10 rounded-lg px-4 pr-10 outline-none focus:border-[#344cd6] text-white text-xs" 
                            />
                            
                            <div 
                              draggable 
                              onDragStart={(e) => e.dataTransfer.setData("text/plain", email)} 
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-white/10 hover:text-[#344cd6] cursor-grab active:cursor-grabbing transition-colors"
                            >
                              <MousePointer2 size={14}/>
                            </div>
                          </div>

                          <div className="flex gap-2.5 px-0.5">
                            {['@gmail.com', '@mail.ru', '@yandex.ru'].map(s => (
                              <button 
                                key={s} 
                                onClick={() => setEmail(prev => prev + s)} 
                                className="text-[9px] font-black text-white/25 hover:text-[#344cd6] transition-all uppercase cursor-pointer tracking-wider"
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                      </div>
                    </InputBlock>
                    <InputBlock label="Телефон:" value={phone} onDrag copy>
                        <input value={phone} onChange={handlePhoneChange} placeholder="+7 (___) ___-__-__" className="w-full h-10 bg-white/5 border border-white/10 rounded-lg px-4 outline-none focus:border-[#344cd6] text-white text-xs font-medium" />
                    </InputBlock>
                    <InputBlock label="Логин:" value={login} onDrag copy>
                        <input value={login} onChange={e => setLogin(e.target.value)} placeholder="Username" className="w-full h-10 bg-white/5 border border-white/10 rounded-lg px-4 outline-none focus:border-[#344cd6] text-white text-xs font-medium" />
                    </InputBlock>
                  </div>

                  {/* Третий раздел */}
                  <div ref={sectionRefs.credentials}>
                  <InputBlock label="Пароль:" value={password} copy>
                    <div className="space-y-3">
                      <div className="relative">
                        <input 
                          type={showPass ? "text" : "password"} 
                          value={password} 
                          onChange={e => setPassword(e.target.value)}
                          className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-5 pr-28 outline-none focus:border-[#344cd6] text-white font-mono text-sm tracking-widest" 
                        />
                        
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                          <button 
                            onClick={() => setShowPass(!showPass)} 
                            className="p-1.5 text-white/20 hover:text-white transition-colors cursor-pointer"
                          >
                            {showPass ? <EyeOff size={16}/> : <Eye size={16}/>}
                          </button>
                          
                          <div className="px-1.5 py-0.5 bg-white/5 rounded text-[8px] font-black text-white/20 border border-white/10 uppercase">
                            {lang}
                          </div>

                          <div 
                            draggable 
                            onDragStart={(e) => e.dataTransfer.setData("text/plain", password)} 
                            className="p-1.5 text-white/10 hover:text-[#344cd6] cursor-grab active:cursor-grabbing transition-colors"
                          >
                            <MousePointer2 size={16}/>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-1.5 h-1 px-1">
                        {[1, 2, 3].map(i => (
                          <div key={i} className={`flex-1 rounded-full transition-all duration-500 ${strength >= i ? (strength === 1 ? 'bg-red-500' : strength === 2 ? 'bg-yellow-500' : 'bg-emerald-500') : 'bg-white/5'}`} />
                        ))}
                      </div>
                        {/* Генератор */}
                        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-5">
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] font-black uppercase text-white/20 tracking-widest">Длина: <span className="text-white ml-1 text-xs">{genLength}</span></span>
                            <input type="range" min="4" max="64" value={genLength} onChange={e => setGenLength(parseInt(e.target.value))} className="w-40 accent-[#344cd6] h-1" />
                          </div>
                          <div className="grid grid-cols-4 gap-2">
                            {Object.keys(useChars).map((key) => (
                              <button key={key} onClick={() => setUseChars(p => ({...p, [key]: !p[key as keyof typeof useChars]}))} className={`py-2 rounded-lg border text-[9px] font-black transition-all cursor-pointer ${useChars[key as keyof typeof useChars] ? 'bg-[#344cd6]/10 border-[#344cd6] text-[#344cd6]' : 'bg-white/5 border-white/5 text-white/10'}`}>
                                {key === 'az' ? 'A-Z' : key === 'num' ? '0-9' : key === 'sym' ? '#!%' : 'Ааа-ааа'}
                              </button>
                            ))}
                          </div>
                          <button onClick={generatePassword} className="w-full py-3 bg-[#344cd6] rounded-xl text-[9px] font-black uppercase tracking-widest text-white shadow-lg transition-all">Сгенерировать пароль</button>
                          <button onClick={() => setHistoryOpen(!historyOpen)} className="w-full flex items-center justify-between px-3 py-2 bg-white/5 rounded-lg text-[9px] font-black uppercase text-white/20 hover:text-white transition-all">
                            <div className="flex items-center gap-2"><History size={13}/> История ({passHistory.length})</div>
                            <ChevronDown size={13} className={historyOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
                          </button>
                          <AnimatePresence>
                            {historyOpen && (
                              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden bg-black/20 rounded-lg border border-white/5">
                                {passHistory.map((h, i) => (
                                  <button
                                    key={i}
                                    onClick={() => {
                                      navigator.clipboard.writeText(h.password);
                                    }}
                                    className="w-full px-4 py-2 text-left font-mono text-[10px] text-white/20 hover:text-[#344cd6] hover:bg-white/5 border-b border-white/5 last:border-0 truncate cursor-pointer transition-all"
                                  >
                                    <div className="flex justify-between items-center w-full">
                                      <span>{h.password}</span>
                                      <span className="text-[8px] opacity-30">
                                        {new Date(h.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                      </span>
                                    </div>
                                  </button>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                       </div>
                    </InputBlock>
                  </div>

                  {/* Четвёртый раздел */}
                  <div ref={sectionRefs.extra} className="pb-20">
                    <InputBlock label="Коды:" value={codes}>
                       <textarea value={codes} onChange={e => setCodes(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-[#344cd6] text-white text-xs h-24 resize-none" placeholder="..." />
                    </InputBlock>
                    <InputBlock label="Заметки:" value={notes}>
                       <textarea value={notes} onChange={e => setNotes(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-[#344cd6] text-white text-xs h-24 resize-none" placeholder="..." />
                    </InputBlock>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}