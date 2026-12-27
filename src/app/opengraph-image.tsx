import { ImageResponse } from 'next/og'

export const alt = 'CONQUER FIT — Personal Trainer Jorge Hudson, Manaus'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 90px', background: 'linear-gradient(135deg,#080808 0%,#171717 60%,#2a2314 100%)', color: '#fff' }}>
        <div style={{ display: 'flex', fontSize: 110, fontWeight: 800, letterSpacing: -2 }}>
          <span>CONQUER&nbsp;</span><span style={{ color: '#C6A45C' }}>FIT</span>
        </div>
        <div style={{ marginTop: 24, fontSize: 44, color: '#E0C78F' }}>Personal Trainer Jorge Hudson</div>
        <div style={{ marginTop: 16, fontSize: 32, color: '#B8B8B8' }}>Treino personalizado, avaliação InBody e evolução em gráficos · Manaus - AM</div>
        <div style={{ marginTop: 48, width: 160, height: 6, background: '#C6A45C' }} />
      </div>
    ),
    size,
  )
}
