'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { softwareNodes, SoftwareNode } from '@/data/ecosystem';

export default function EcosystemMap() {
  const [activeNode, setActiveNode] = useState<string | null>(null);

  // Calculate positions for 7 nodes in a circle (radius 180px around 300, 300)
  const radius = 180;
  const cx = 300;
  const cy = 300;
  const nodesWithPositions = softwareNodes.map((node, index) => {
    const angle = (index * (360 / softwareNodes.length) * Math.PI) / 180;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    return { ...node, x, y, absoluteX: cx + x, absoluteY: cy + y };
  });

  return (
    <section id="tuong-thich" className="py-28 bg-[#08080A] text-[#FAFAFA] relative overflow-hidden flex flex-col items-center z-10">
      <div className="text-center mb-16 z-10 relative px-4">
        <span className="text-xs uppercase text-[#06B6D4] tracking-[0.2em] font-semibold">TÍCH HỢP ĐA NỀN TẢNG</span>
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-4xl md:text-6xl font-display font-bold mt-2 mb-4"
        >
          BẢN ĐỒ KẾT NỐI HỆ SINH THÁI
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-[#8E8E93] text-lg max-w-2xl mx-auto"
        >
          Tài nguyên DESIGNVAULT được tối ưu tương thích hoàn hảo với tất cả phần mềm sáng tạo hàng đầu.
        </motion.p>
      </div>

      <div className="relative w-full max-w-4xl mx-auto flex justify-center items-center h-[500px] md:h-[600px] mt-4 md:mt-0">
        
        {/* Connection Lines (Desktop SVG) */}
        <div className="absolute inset-0 hidden md:block pointer-events-none">
          <svg viewBox="0 0 600 600" className="w-full h-full">
            <g>
              {nodesWithPositions.map((node) => {
                const isActive = activeNode === node.id;
                const isDimmed = activeNode && activeNode !== node.id;
                
                return (
                  <motion.line
                    key={`line-${node.id}`}
                    x1={cx}
                    y1={cy}
                    x2={node.absoluteX}
                    y2={node.absoluteY}
                    stroke={isActive ? node.color : '#232328'}
                    strokeWidth={isActive ? 3 : 1}
                    initial={{ opacity: 0.3 }}
                    animate={{ 
                      opacity: isDimmed ? 0.1 : isActive ? 1 : 0.4,
                      strokeDasharray: isActive ? '6,6' : 'none',
                    }}
                    transition={{ duration: 0.3 }}
                  />
                );
              })}
            </g>
          </svg>
        </div>

        {/* Central Hub */}
        <motion.div 
          className="absolute z-20 flex flex-col items-center justify-center w-[130px] h-[130px] rounded-full bg-[#6366F1] font-display font-bold text-lg text-white shadow-[0_0_40px_rgba(99,102,241,0.5)] cursor-pointer hidden md:flex border-2 border-white/20"
          animate={{
            boxShadow: ['0 0 30px rgba(99,102,241,0.4)', '0 0 70px rgba(99,102,241,0.8)', '0 0 30px rgba(99,102,241,0.4)'],
          }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          onMouseEnter={() => setActiveNode(null)}
        >
          <span className="tracking-widest">DESIGN</span>
          <span className="text-xs font-mono font-normal opacity-80">VAULT</span>
        </motion.div>

        {/* Mobile Nodes Grid */}
        <div className="grid grid-cols-2 gap-4 md:hidden w-full px-4 relative z-20">
          {softwareNodes.map((node) => (
             <MobileNode 
               key={node.id} 
               node={node} 
               isActive={activeNode === node.id} 
               onClick={() => setActiveNode(activeNode === node.id ? null : node.id)} 
             />
          ))}
        </div>

        {/* Desktop Nodes */}
        <div className="absolute inset-0 hidden md:block z-30 pointer-events-none">
           <div className="relative w-full h-full flex items-center justify-center">
              {nodesWithPositions.map((node) => {
                const isActive = activeNode === node.id;
                const isDimmed = activeNode && activeNode !== node.id;

                return (
                  <motion.div
                    key={node.id}
                    className="absolute pointer-events-auto flex items-center justify-center flex-col cursor-pointer group"
                    style={{ transform: `translate(${node.x}px, ${node.y}px)` }}
                    onMouseEnter={() => setActiveNode(node.id)}
                    onMouseLeave={() => setActiveNode(null)}
                    animate={{
                      scale: isActive ? 1.2 : 1,
                      opacity: isDimmed ? 0.3 : 1,
                    }}
                    transition={{ duration: 0.3 }}
                  >
                    <div 
                      className="w-[76px] h-[76px] rounded-full bg-[#121215] flex items-center justify-center text-3xl transition-all duration-300 relative border-2 shadow-lg"
                      style={{ 
                        borderColor: isActive ? node.color : '#232328',
                        boxShadow: isActive ? `0 0 25px ${node.color}60` : 'none'
                      }}
                    >
                      {node.icon}
                    </div>
                    <div className="mt-2 text-xs font-semibold tracking-wider uppercase transition-colors" style={{ color: isActive ? '#FAFAFA' : '#8E8E93' }}>
                      {node.name}
                    </div>

                    {/* Info Panel Desktop */}
                    {isActive && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        className="absolute left-1/2 bottom-full mb-4 -translate-x-1/2 w-64 bg-[#121215] border border-[#232328] rounded-xl p-4 text-left pointer-events-none z-50 shadow-2xl backdrop-blur-xl"
                        style={{ borderTopColor: node.color, borderTopWidth: '3px' }}
                      >
                        <h4 className="font-bold mb-2 text-white text-sm flex items-center gap-2">
                          <span>{node.icon}</span>
                          <span>{node.name}</span>
                        </h4>
                        <div className="text-xs space-y-2 text-[#8E8E93]">
                          <p><strong className="text-white">Định dạng hỗ trợ:</strong><br/>{node.formats.join(', ')}</p>
                          <p><strong className="text-white">Plugin đề xuất:</strong><br/>{node.plugins.join(', ')}</p>
                          <p><strong className="text-white">Template khởi động:</strong><br/>{node.templates.join(', ')}</p>
                        </div>
                      </motion.div>
                    )}
                  </motion.div>
                );
              })}
           </div>
        </div>
      </div>
    </section>
  );
}

function MobileNode({ node, isActive, onClick }: { node: SoftwareNode, isActive: boolean, onClick: () => void }) {
  return (
    <div className="flex flex-col bg-[#121215] border rounded-xl overflow-hidden transition-all duration-300"
         style={{ borderColor: isActive ? node.color : '#232328' }}>
      <button 
        onClick={onClick}
        className="flex items-center p-3 gap-3 w-full text-left"
      >
        <div className="w-9 h-9 rounded-full flex items-center justify-center text-lg bg-[#08080A] border"
             style={{ borderColor: isActive ? node.color : '#232328' }}>
          {node.icon}
        </div>
        <span className="font-semibold text-white text-xs flex-1">{node.name}</span>
      </button>
      
      <AnimatePresence>
        {isActive && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-3 pb-3 overflow-hidden"
          >
            <div className="text-[11px] space-y-1.5 text-[#8E8E93] pt-2 border-t border-[#232328]">
              <p><strong className="text-white">Định dạng:</strong> {node.formats.join(', ')}</p>
              <p><strong className="text-white">Plugin:</strong> {node.plugins.join(', ')}</p>
              <p><strong className="text-white">Template:</strong> {node.templates.join(', ')}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
