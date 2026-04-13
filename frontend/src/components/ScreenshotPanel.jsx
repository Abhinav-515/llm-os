import { useState } from 'react'

export default function ScreenshotPanel({ events }) {
  const screenshots = events.filter(e => e.type==='screenshot' && e.image)
  const latest = screenshots[screenshots.length-1]
  const [selected, setSelected] = useState(null)
  const display = selected || latest

  return (
    <div style={{ flex:1, overflow:'hidden', display:'flex', flexDirection:'column' }}>
      <div style={{ padding:'10px 16px', borderBottom:'1px solid var(--border)', background:'var(--bg0)' }}>
        <span style={{ fontSize:'10px', color:'var(--text2)', letterSpacing:'0.12em', fontFamily:'var(--font-display)' }}>SCREEN CAPTURE — {screenshots.length} captures</span>
      </div>
      <div style={{ flex:1, overflow:'auto', padding:'16px', display:'flex', flexDirection:'column', gap:'12px' }}>
        {!display ? (
          <div style={{ textAlign:'center', padding:'40px', color:'var(--text3)' }}>
            <div style={{ fontSize:'28px', marginBottom:'12px' }}>▣</div>
            <div style={{ fontSize:'13px', color:'var(--text2)', marginBottom:'6px' }}>No screenshots yet</div>
            <div style={{ fontSize:'11px' }}>Click "Screen" in the sidebar to capture</div>
          </div>
        ) : (
          <>
            <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--r2)', overflow:'hidden' }}>
              <img src={`data:image/png;base64,${display.image}`} alt="Screenshot" style={{ width:'100%', display:'block' }} />
            </div>
            {display.ocr_text && (
              <div>
                <div style={{ fontSize:'10px', color:'var(--text3)', letterSpacing:'0.1em', marginBottom:'8px', fontFamily:'var(--font-display)' }}>OCR TEXT</div>
                <div style={{ padding:'10px 12px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--r)', fontSize:'11px', color:'var(--text1)', lineHeight:1.6, fontFamily:'var(--font-mono)', whiteSpace:'pre-wrap', maxHeight:'200px', overflow:'auto' }}>{display.ocr_text}</div>
              </div>
            )}
          </>
        )}
        {screenshots.length > 1 && (
          <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
            {screenshots.slice(-6).reverse().map((s,i) => (
              <button key={i} onClick={() => setSelected(s)} style={{ width:'100px', height:'62px', overflow:'hidden', padding:0, border:`1px solid ${selected===s ? 'var(--accent)' : 'var(--border)'}`, borderRadius:'var(--r)', cursor:'pointer', background:'transparent' }}>
                <img src={`data:image/png;base64,${s.image}`} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
