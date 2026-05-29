/* ============================================================
   SIMULATION COMPONENT — Dynamic Visualization Runner
   ============================================================ */

'use client';

import { useEffect, useRef } from 'react';

export function Simulation({ code }: { code: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !code) return;
    const canvas = canvasRef.current;
    
    // Set internal resolution
    const updateSize = () => {
      if (containerRef.current) {
        canvas.width = containerRef.current.clientWidth;
        canvas.height = containerRef.current.clientHeight;
      }
    };
    
    updateSize();
    window.addEventListener('resize', updateSize);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    let animationId: number;

    try {
      // Execute the visualization code
      // It expects a function init(canvas)
      const executionCode = `
        ${code}
        if (typeof init === 'function') {
          return init(canvas);
        }
      `;
      
      const fn = new Function('canvas', executionCode);
      const cleanup = fn(canvas);
      
      if (typeof cleanup === 'function') {
        // If init returns a cleanup function (e.g. to stop requestAnimationFrame)
      }

    } catch (err) {
      console.error('Simulation Execution Error:', err);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ff4444';
        ctx.font = '12px monospace';
        ctx.fillText('Simulation Error: ' + (err instanceof Error ? err.message : String(err)), 20, 40);
      }
    }

    return () => {
      window.removeEventListener('resize', updateSize);
      // cleanup should be handled by the cleanup function returned by init
    };
  }, [code]);

  return (
    <div ref={containerRef} className="simulation-container my-4 rounded-2xl overflow-hidden border-2 border-white/5 bg-black/40 shadow-2xl relative"
      style={{ height: '400px', backdropFilter: 'blur(10px)' }}>
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
      />
      <div className="absolute top-3 right-3 px-2 py-1 rounded bg-black/60 text-[10px] text-white/40 uppercase tracking-widest font-mono pointer-events-none">
        Dynamic Visualization
      </div>
    </div>
  );
}
