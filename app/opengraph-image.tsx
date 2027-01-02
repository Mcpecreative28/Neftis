import { ImageResponse } from 'next/og';

export const alt = 'Neftis — satu ruang kerja AI untuk chat, model, proyek, dan alat.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: 'linear-gradient(145deg, #06181b 0%, #0b2428 58%, #103136 100%)',
          color: '#eaf3f1',
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 54,
              height: 54,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 16,
              border: '1px solid rgba(128,212,205,.35)',
              color: '#80d4cd',
              fontSize: 34,
              fontWeight: 700,
            }}
          >
            N
          </div>
          <div style={{ fontSize: 30, fontWeight: 650, letterSpacing: '-0.02em' }}>Neftis</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ fontSize: 68, lineHeight: 1.06, fontWeight: 700, letterSpacing: '-0.04em', maxWidth: 900 }}>
            Satu ruang kerja AI untuk chat, model, dan alat.
          </div>
          <div style={{ fontSize: 26, color: '#91b3b1', maxWidth: 820, lineHeight: 1.4 }}>
            Provider apa pun, model yang kamu pilih, proyek, memori, dan konektor dalam satu tempat.
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#80d4cd', fontSize: 22, fontWeight: 600 }}>
          <div style={{ width: 34, height: 3, borderRadius: 2, background: '#80d4cd' }} />
          neftis.vercel.app
        </div>
      </div>
    ),
    size,
  );
}
