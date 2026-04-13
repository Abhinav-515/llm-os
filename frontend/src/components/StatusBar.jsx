import { useState, useEffect } from 'react'

export default function StatusBar({ connected, isRunning, events, sessionId }) {
  const [uptime, setUptime] = useState(0)
  useEffect(() => { const t = setInterval(() => setUptime(u => u + 1), 1000); return () => clearInterval(t) }, [])
  const fmt = (s) => `${Math.floor(s/3600).toString().padStart(2,'0')}:${Math.floor((s%3600)/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`
  const lastEvent = events.filter(e => e.type !== 'pong').slice(-1)[0]

  return (
    <div style={{ display:'flex', alignItems:'center', height:'26px', background:'var(--bg0)', borderTop:'1px solid var(--border)', fontSize:'10px', color:'var(--text3)', fontFamily:'var(--font-mono)', overflow:'hidden' }}>
      {[
        { label: connected ? '● BACKEND' : '○ BACKEND', color: connected ? 'var(--green)' : 'var(--red)', bg: connected ? 'rgba(0,255,136,0.08)' : 'rgba(255,68,85,0.08)' },
        { label: isRunning ? '⟳ RUNNING' : '◉ IDLE', color: isRunning ? 'var(--amber)' : 'var(--text3)', bg: isRunning ? 'rgba(255,170,0,0.06)' : 'transparent' },
        { label: `UPTIME ${fmt(uptime)}`, color: 'var(--text3)', bg: 'transparent' },
        { label: `EVENTS ${events.length}`, color: 'var(--text3)', bg: 'transparent' },
      ].map((seg, i) => (
        <div key={i} style={{ padding:'0 12px', height:'100%', display:'flex', alignItems:'center', borderRight:'1px solid var(--border)', color:seg.color, background:seg.bg, whiteSpace:'nowrap' }}>{seg.label}</div>
      ))}
      {lastEvent && <div style={{ flex:1, padding:'0 12px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{lastEvent.type.toUpperCase()}: {(lastEvent.message||lastEvent.result||lastEvent.tool||'').slice(0,120)}</div>}
      <div style={{ padding:'0 12px', borderLeft:'1px solid var(--border)', marginLeft:'auto', whiteSpace:'nowrap' }}>LLM-OS v1.0</div>
    </div>
  )
}
