import React from 'react';

export const WebGLFallback: React.FC = () => (
  <div
    data-testid="webgl-fallback"
    style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      background: 'var(--bg-void)'
    }}
  >
    <div className="modal-card neon-panel chamfer" style={{ textAlign: 'center' }}>
      <h1 style={{ margin: '0 0 10px 0', color: 'var(--cyan)', fontSize: 22 }}>
        WEBGL UNAVAILABLE
      </h1>
      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.5 }}>
        Neon Survivor requires hardware-accelerated WebGL to render The Neon Foundry 3D arena.
        Please enable WebGL or try another browser/device.
      </p>
    </div>
  </div>
);
