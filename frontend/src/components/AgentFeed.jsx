import { useEffect, useRef } from 'react'

const CFG = {
  connected:   { label:'CONNECTED',  color:'var(--green)',  bg:'rgba(0,255,136,0.06)',   border:'rgba(0,255,136,0.15)' },
  thinking:    { label:'THINKING',   color:'var(--amber)',  bg:'rgba(255,170,0,0.06)',   border:'rgba(255,170,0,0.15)' },
  reasoning:   { label:'REASONING',  color:'var(--accent)', bg:'rgba(0,212,255,0.05)',   border:'rgba(0,212,255,0.12)' },
  tool_call:   { label:'TOOL CALL',  color:'var(--purple)', bg:'rgba(157,111,255,0.06)', border:'rgba(157,111,255,0.15)' },
  tool_result: { label:'RESULT',     color:'var(--text1)',  bg:'var(--bg2)',              border:'var(--border)' },
  tool_error:  { label:'ERROR',      color:'var(--red)',    bg:'rgba(255,68,85,0.06)',   border:'rgba(255,68,85,0.15)' },
  complete:    { label:'COMPLETE',   color:'var(--green)',  bg:'rgba(0,255,136,0.06)',   border:'rgba(0,255,136,0.2)' },
  error:       { label:'ERROR',      color:'var(--red)',    bg:'rgba(255,68,85,0.06)',   border:'rgba(255,68,85,0.2)' },
  screenshot:  { label:'SCREEN',     color:'var(--accent)', bg:'rgba(0,212,255,0.05)',   border:'rgba(0,212,255,0.12)' },
}

function EventCard({ event }) {
  const cfg = CFG[event.type] || { label:event.type.toUpperCase(), color:'var(--text2)', bg:'var(--bg2)', border:'var(--border)' }
  const ts = event.timestamp ? new Date(event.timestamp).toLocaleTimeString('en-US',{hour12:false}) : ''
  return (
    <div className="animate-in" style={{ background:cfg.bg, border:`1px solid ${cfg.border}`, borderRadius:'var(--r)', padding:'10px 12px' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom: (event.message||event.result||event.tool) ? '6px' : 0 }}>
        <span style={{ fontSize:'9px', fontWeight:'700', color:cfg.color, background:cfg.border, padding:'2px 6px', borderRadius:'3px', letterSpacing:'0.1em', fontFamily:'var(--font-display)' }}>{cfg.label}</span>
        {event.tool && <span style={{ fontSize:'11px', color:'var(--purple)' }}>{event.tool}</span>}
        <span style={{ marginLeft:'auto', fontSize:'10px', color:'var(--text3)', fontVariantNumeric:'tabular-nums' }}>{ts}</span>
      </div>
      {event.params && Object.keys(event.params).length > 0 && (
        <div style={{ fontSize:'11px', color:'var(--text2)', background:'rgba(0,0,0,0.2)', borderRadius:'var(--r)', padding:'6px 8px', marginBottom:'6px', fontFamily:'var(--font-mono)' }}>
          {Object.entries(event.params).map(([k,v]) => (
            <div key={k}><span style={{ color:'var(--text3)' }}>{k}: </span><span style={{ color:'var(--accent)' }}>{String(v).slice(0,200)}</span></div>
          ))}
        </div>
      )}
      {(event.message||event.result) && (
        <div style={{ fontSize:'12px', color:'var(--text1)', lineHeight:'1.6', whiteSpace:'pre-wrap', wordBreak:'break-word', maxHeight:'200px', overflow:'auto' }}>
          {(event.message||event.result||'').slice(0,800)}
          {(event.message||event.result||'').length > 800 && <span style={{ color:'var(--text3)' }}> …</span>}
        </div>
      )}
      {event.error && <div style={{ fontSize:'12px', color:'var(--red)', lineHeight:1.5, fontFamily:'var(--font-mono)' }}>{event.error}</div>}
      {event.image && <img src={`data:image/png;base64,${event.image}`} alt="Screenshot" style={{ width:'100%', borderRadius:'var(--r)', marginTop:'6px', border:'1px solid var(--border)' }} />}
      {event.type==='complete' && event.tools_used?.length > 0 && (
        <div style={{ display:'flex', flexWrap:'wrap', gap:'4px', marginTop:'8px' }}>
          {event.tools_used.map((t,i) => <span key={i} style={{ fontSize:'10px', color:'var(--purple)', background:'rgba(157,111,255,0.1)', border:'1px solid rgba(157,111,255,0.2)', padding:'1px 7px', borderRadius:'20px' }}>{t}</span>)}
        </div>
      )}
    </div>
  )
}

export default function AgentFeed({ events, isRunning, onClear }) {
  const bottomRef = useRef(null)
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }) }, [events])
  const visible = events.filter(e => e.type !== 'pong' && e.type !== 'connected')

  return (
    <div style={{ flex:1, overflow:'hidden', display:'flex', flexDirection:'column' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 16px', borderBottom:'1px solid var(--border)', background:'var(--bg0)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
          <span style={{ fontSize:'10px', color:'var(--text2)', letterSpacing:'0.12em', fontFamily:'var(--font-display)' }}>AGENT FEED</span>
          <span style={{ fontSize:'10px', color:'var(--accent)', background:'rgba(0,212,255,0.1)', border:'1px solid rgba(0,212,255,0.2)', padding:'1px 7px', borderRadius:'20px' }}>{visible.length} events</span>
          {isRunning && (
            <div style={{ display:'flex', alignItems:'center', gap:'6px' }}>
              <div style={{ width:'10px', height:'10px', border:'1.5px solid var(--amber)', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite' }} />
              <span style={{ fontSize:'10px', color:'var(--amber)', letterSpacing:'0.08em' }}>PROCESSING</span>
            </div>
          )}
        </div>
        <button onClick={onClear} style={{ padding:'4px 10px', border:'1px solid var(--border)', borderRadius:'var(--r)', background:'transparent', color:'var(--text2)', fontSize:'10px', cursor:'pointer', fontFamily:'var(--font-mono)' }}>CLEAR</button>
      </div>
      <div style={{ flex:1, overflow:'auto', padding:'12px 16px', display:'flex', flexDirection:'column', gap:'8px' }}>
        {visible.length === 0 ? (
          <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:'16px', padding:'40px', color:'var(--text3)' }}>
            <div style={{ width:'64px', height:'64px', border:'1px solid var(--border2)', borderRadius:'12px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'28px', color:'var(--border2)' }}>◈</div>
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:'13px', color:'var(--text2)', fontFamily:'var(--font-display)', marginBottom:'6px' }}>No agent activity yet</div>
              <div style={{ fontSize:'11px', lineHeight:1.6 }}>Type a command below to get started</div>
            </div>
          </div>
        ) : visible.map(e => <EventCard key={e.id} event={e} />)}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
