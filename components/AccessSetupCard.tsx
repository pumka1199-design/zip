'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Settings, ExternalLink, Key } from 'lucide-react';
import { motion } from 'motion/react';

interface AccessSetupCardProps {
  onContinue?: () => void;
}

export default function AccessSetupCard({ onContinue }: AccessSetupCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-2xl mx-auto mb-4 sm:mb-8"
    >
      <div className="bg-gradient-to-br from-[#1a1a24] via-[#1e1e2e] to-[#16161c] rounded-xl sm:rounded-2xl border border-[#2a2a35] p-3 sm:p-4 md:p-8 shadow-2xl shadow-purple-500/20">
        <div className="flex items-start gap-3 sm:gap-4 mb-3 sm:mb-6">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-purple-500/20">
            <span className="text-white text-lg sm:text-2xl">✧</span>
          </div>
          <div>
            <h2 className="text-base sm:text-lg md:text-2xl font-bold text-white mb-1 sm:mb-2">Настройка доступа</h2>
            <p className="text-zinc-300 text-xs sm:text-sm md:text-base leading-relaxed">
              Для работы нейросети нужен API ключ Google Gemini. Это бесплатно.
            </p>
          </div>
        </div>

        <div className="space-y-3 sm:space-y-4 md:space-y-6 mb-4 sm:mb-6 md:mb-8">
          <div className="flex gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#2a2a35] flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-xs sm:text-base">1</span>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-0.5 sm:mb-1 text-xs sm:text-sm">Включи VPN</h3>
              <p className="text-zinc-400 text-xs sm:text-sm">
                Рекомендуем <span className="text-purple-400">Befree VPN</span> для стабильной работы.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#2a2a35] flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-xs sm:text-base">2</span>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-0.5 sm:mb-1 text-xs sm:text-sm">Получи ключ</h3>
              <p className="text-zinc-400 text-xs sm:text-sm">
                <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300 underline">Google AI Studio</a> → создай ключ.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#2a2a35] flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-xs sm:text-base">3</span>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-0.5 sm:mb-1 text-xs sm:text-sm">Добавь в Sarial</h3>
              <p className="text-zinc-400 text-xs sm:text-sm">
                Вставь ключ во вкладке «Ключи» <span className="text-yellow-400">🔑</span> в настройках.
              </p>
            </div>
          </div>
        </div>

        <Link 
          href="/settings"
          className="w-full block"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <motion.div 
            animate={{ 
              scale: isHovered ? 1.02 : 1,
              boxShadow: isHovered ? '0 10px 40px -10px rgba(168, 85, 247, 0.3)' : '0 10px 30px -10px rgba(168, 85, 247, 0.1)'
            }}
            className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg sm:rounded-xl p-3 sm:p-4 md:p-5 flex items-center justify-between cursor-pointer"
          >
            <div>
              <div className="text-white/80 text-[10px] sm:text-xs font-semibold tracking-wider mb-0.5 sm:mb-1">ВСЕ ГОТОВО?</div>
              <div className="text-white text-sm sm:text-base md:text-xl font-bold flex items-center gap-1 sm:gap-2">
                Вставить API Ключ <span>🔑</span>
              </div>
            </div>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/20 flex items-center justify-center">
              <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
            </div>
          </motion.div>
        </Link>
      </div>
    </motion.div>
  );
}