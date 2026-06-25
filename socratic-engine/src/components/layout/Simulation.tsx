/* ============================================================
   SIMULATION COMPONENT — Dynamic Visualization Runner
   ============================================================ */

'use client';

import { useRef } from 'react';

export function Simulation({ code }: { code: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  const srcDoc = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { margin: 0; overflow: hidden; background: transparent; }
          canvas { display: block; width: 100vw; height: 100vh; }
        </style>
      </head>
      <body>
        <canvas id="canvas"></canvas>
        <script>
          const canvas = document.getElementById('canvas');
          function updateSize() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
          }
          window.addEventListener('resize', updateSize);
          updateSize();

          try {
            ${code.replace(/<\/script>/gi, '<\\/script>')}
            if (typeof init === 'function') {
              init(canvas);
            }
          } catch (err) {
            console.error('Simulation Execution Error:', err);
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.fillStyle = '#ff4444';
              ctx.font = '12px monospace';
              ctx.fillText('Simulation Error: ' + err.message, 20, 40);
            }
          }
        </script>
      </body>
    </html>
  `;

  return (
    <div ref={containerRef} className="simulation-container my-4 rounded-2xl overflow-hidden border-2 border-white/5 bg-black/40 shadow-2xl relative"
      style={{ height: '400px', backdropFilter: 'blur(10px)' }}>
      <iframe
        srcDoc={srcDoc}
        sandbox="allow-scripts"
        className="w-full h-full block border-none bg-transparent"
        title="Dynamic Visualization"
      />
      <div className="absolute top-3 right-3 px-2 py-1 rounded bg-black/60 text-[10px] text-white/40 uppercase tracking-widest font-mono pointer-events-none">
        Dynamic Visualization
      </div>
    </div>
  );
}
