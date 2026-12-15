'use client';

import React, { useState } from 'react';

export default function FontTester() {
  const [text, setText] = useState('DESIGNVAULT — Tiếng Việt Chữ Đẹp');
  const [fontSize, setFontSize] = useState(48);
  const [fontWeight, setFontWeight] = useState('400');
  const [isDarkMode, setIsDarkMode] = useState(true);

  const weights = [
    { label: 'Thường', value: '400' },
    { label: 'Trung bình', value: '500' },
    { label: 'Đậm', value: '700' },
    { label: 'Siêu đậm', value: '900' },
  ];

  return (
    <section className="py-20 px-4 max-w-6xl mx-auto w-full">
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8 shadow-xl">
        <h2 className="text-2xl font-bold text-[#FAFAFA] mb-8 tracking-wide font-['Playfair_Display']">THỬ PHÔNG CHỮ TRỰC TIẾP</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-8">
            <div>
              <label className="block text-sm font-medium text-[#8E8E93] mb-2">Văn bản</label>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Nhập văn bản tùy chỉnh..."
                className="w-full bg-transparent border-b-2 border-[#232328] focus:border-[#6366F1] focus:outline-none py-3 text-xl text-[#FAFAFA] transition-colors"
              />
            </div>
            
            <div>
               <div className="flex justify-between items-center mb-2">
                 <label className="text-sm font-medium text-[#8E8E93]">Kích thước</label>
                 <span className="text-[#FAFAFA] text-sm">{fontSize}px</span>
               </div>
               <input
                 type="range"
                 min="16"
                 max="120"
                 value={fontSize}
                 onChange={(e) => setFontSize(Number(e.target.value))}
                 className="w-full h-2 bg-[#232328] rounded-lg appearance-none cursor-pointer accent-[#6366F1]"
               />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#8E8E93] mb-2">Độ đậm</label>
              <div className="flex flex-wrap gap-2">
                {weights.map((w) => (
                  <button
                    key={w.value}
                    onClick={() => setFontWeight(w.value)}
                    className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                      fontWeight === w.value 
                        ? 'bg-[#6366F1] text-white' 
                        : 'bg-[#121215] text-[#8E8E93] hover:text-[#FAFAFA] border border-[#232328]'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#8E8E93] mb-2">Chế độ nền</label>
              <div className="flex gap-2 p-1 bg-[#121215] rounded-lg border border-[#232328] inline-flex">
                <button
                  onClick={() => setIsDarkMode(true)}
                  className={`px-4 py-2 rounded-md text-sm transition-colors ${
                    isDarkMode ? 'bg-[#08080A] text-white shadow-sm' : 'text-[#8E8E93] hover:text-white'
                  }`}
                >
                  Tối (Obsidian)
                </button>
                <button
                  onClick={() => setIsDarkMode(false)}
                  className={`px-4 py-2 rounded-md text-sm transition-colors ${
                    !isDarkMode ? 'bg-[#FAFAFA] text-[#08080A] shadow-sm font-medium' : 'text-[#8E8E93] hover:text-white'
                  }`}
                >
                  Sáng (Ivory)
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div 
              className="w-full min-h-[400px] h-full rounded-xl flex items-center justify-center p-8 transition-colors duration-500 overflow-hidden relative border border-white/10"
              style={{
                backgroundColor: isDarkMode ? '#08080A' : '#FAFAFA',
              }}
            >
              <p
                className="font-['Playfair_Display'] text-center break-words max-w-full leading-tight transition-all duration-300"
                style={{
                  fontSize: `${fontSize}px`,
                  fontWeight: fontWeight,
                  color: isDarkMode ? '#FAFAFA' : '#08080A',
                }}
              >
                {text || 'Nhập văn bản tùy chỉnh...'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
