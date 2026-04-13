import { useState, useEffect } from 'react'

export default function Header({ connected, sessionId, stats, isRunning }) {
  const [time, setTime] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t) }, [])

  return (
    <header style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 24px', height:'48px', background:'var(--bg0)', borderBottom:'1px solid var(--border)', position:'relative', overflow:'hidden' }}>
      <div style={{ position:'absolute', bottom:0, left:0, right:0, height:'1px', background:'linear-gradient(90deg,transparent,var(--accent),transparent)', opacity: connected ? 0.6 : 0.1, transition:'opacity 0.5s' }} />
      <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
        <div style={{ width:'28px', height:'28px', background:'var(--accent)', borderRadius:'4px', display:'flex', alignItems:'center', justifyContent:'center', position:'relative', overflow:'hidden' }}>
          <div style={{ position:'absolute', inset:'2px', background:'var(--bg0)', borderRadius:'2px', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <div style={{ width:'12px', height:'12px', border:'1.5px solid var(--accent)', borderRadius:'2px', display:'grid', gridTemplateColumns:'1fr 1fr', gap:'2px', padding:'2px' }}>
              {[0,1,2,3].map(i => <div key={i} style={{ background: i < 3 ? 'var(--accent)' : 'transparent', borderRadius:'0.5px', animation: isRunning ? `pulse-glow ${0.5+i*0.15}s ease-in-out infinite` : 'none' }} />)}
            </div>
          </div>
        </div>
        <div>
          <div style={{ fontFamily:'var(--font-display)', fontWeight:'800', fontSize:'15px', letterSpacing:'0.05em', color:'var(--text0)' }}>LLM<span style={{ color:'var(--accent)' }}>OS</span></div>
          <div style={{ fontSize:'9px', color:'var(--text2)', letterSpacing:'0.15em', marginTop:'-2px' }}>AGENTIC INTELLIGENCE</div>
        </div>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:'16px' }}>
        {isRunning && (
          <div style={{ display:'flex', alignItems:'center', gap:'8px', animation:'fade-in 0.3s ease' }}>
            <div style={{ width:'6px', height:'6px', borderRadius:'50%', background:'var(--amber)', animation:'pulse-glow 0.8s ease-in-out infinite' }} />
            <span style={{ fontSize:'11px', color:'var(--amber)', letterSpacing:'0.1em', fontFamily:'var(--font-display)' }}>AGENT RUNNING</span>
          </div>
        )}
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:'20px' }}>
        {sessionId && <div style={{ fontSize:'10px', color:'var(--text3)' }}>SID:{sessionId.slice(0,8)}</div>}
        <div style={{ fontSize:'12px', color:'var(--text1)', fontVariantNumeric:'tabular-nums' }}>{time.toLocaleTimeString('en-US',{hour12:false})}</div>
        <div style={{ display:'flex', alignItems:'center', gap:'6px', padding:'4px 10px', borderRadius:'20px', background: connected ? 'rgba(0,255,136,0.08)' : 'rgba(255,68,85,0.08)', border:`1px solid ${connected ? 'rgba(0,255,136,0.2)' : 'rgba(255,68,85,0.2)'}` }}>
          <div style={{ width:'6px', height:'6px', borderRadius:'50%', background: connected ? 'var(--green)' : 'var(--red)', animation: connected ? 'pulse-glow 2s ease-in-out infinite' : 'none' }} />
          <span style={{ fontSize:'10px', color: connected ? 'var(--green)' : 'var(--red)', letterSpacing:'0.08em' }}>{connected ? 'ONLINE' : 'OFFLINE'}</span>
        </div>
      </div>
    </header>
  )
}
