import { ImageResponse } from 'next/og';

export const alt = '{{brand}}';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0b0d10',
          color: '#f4f4f5',
          padding: 72,
          fontFamily: 'system-ui, sans-serif'
        }}
      >
        <div style={{ fontSize: 28, color: '#10b981', fontWeight: 600 }}>{{brand}}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05 }}>{{brand}}</div>
          <div style={{ fontSize: 30, color: '#98a1b0' }}>
            Fast, verified, and AI-discoverable web application.
          </div>
        </div>
        <div style={{ fontSize: 22, color: '#667085', fontFamily: 'monospace' }}>
          https://{{domain}}
        </div>
      </div>
    ),
    { ...size }
  );
}
