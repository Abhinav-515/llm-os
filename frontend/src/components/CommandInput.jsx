import { useState, useEffect, useRef } from 'react'

const SUGGESTIONS = [
  "What files are in my Desktop?","Show my Mac system info","Check running processes",
  "What is my IP address?","List recent downloads","Create a test file on Desktop",
  "Search the web for latest AI news","Run a Python hello world script",
]

export default function CommandInput({ onSubmit, disabled, isRunning, connected }) {
  const [value, setValue] = useState('')
  const [history, setHistory] = useState([])
  const [histIdx, setHistIdx] = useState(-1)
  const [showSug, setShowSug] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    const handler = (e) => { setValue(e.detail); inputRef.current?.focus() }
    window.addEventListener('quick-task', handler)
    return () => window.removeEventListener('quick-task', handler)
  }, [])

  const submit = () => {
    const task = value.trim()
    if (!task || disabled) return
    setHistory(prev => [task, ...prev.slice(0,49)])
    setHistIdx(-1); setValue(''); setShowSug(false); onSubmit(task)
  }

  const handleKey = (e) => {
    if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); submit() }
    else if (e.key==='ArrowUp') { e.preventDefault(); const n=Math.min(histIdx+1,history.length-1); setHistIdx(n); setValue(history[n]||'') }
    else if (e.key==='ArrowDown') { e.preventDefault(); const n=Math.max(histIdx-1,-1); setHistIdx(n); setValue(n===-1?'':history[n]) }
    else if (e.key==='Escape') setShowSug(false)
  }

  const filtered = value.length > 1 ? SUGGESTIONS.filter(s => s.toLowerCase().includes(value.toLowerCase())).slice(0,4) : []

  return (
    <div style={{ borderTop:'1px solid var(--border)', background:'var(--bg0)', padding:'12px 16px', position:'relative' }}>
      {showSug && filtered.length > 0 && (
        <div style={{ position:'absolute', bottom:'100%', left:'16px', right:'16px', background:'var(--bg2)', border:'1px solid var(--border2)', borderRadius:'var(--r2)', overflow:'hidden', marginBottom:'4px', zIndex:10 }}>
          {filtered.map((s,i) => (
            <button key={i} onClick={() => { setValue(s); setShowSug(false); inputRef.current?.focus() }}
              style={{ display:'block', width:'100%', padding:'8px 12px', background:'transparent', border:'none', borderBottom: i<filtered.length-1 ? '1px solid var(--border)' : 'none', color:'var(--text1)', fontSize:'12px', textAlign:'left', cursor:'pointer', fontFamily:'var(--font-mono)' }}
              onMouseEnter={e => e.currentTarget.style.background='var(--bg3)'}
              onMouseLeave={e => e.currentTarget.style.background='transparent'}>
              <span style={{ color:'var(--text3)', marginRight:'8px' }}>→</span>{s}
            </button>
          ))}
        </div>
      )}
      <div style={{ display:'flex', alignItems:'flex-end', gap:'10px' }}>
        <div style={{ fontSize:'16px', color: isRunning ? 'var(--amber)' : connected ? 'var(--green)' : 'var(--red)', paddingBottom:'10px', transition:'color 0.3s', animation: isRunning ? 'pulse-glow 1s ease-in-out infinite' : 'none', userSelect:'none' }}>
          {isRunning ? '⟳' : '›'}
        </div>
        <textarea ref={inputRef} value={value}
          onChange={e => { setValue(e.target.value); setShowSug(true) }}
          onKeyDown={handleKey}
          onBlur={() => setTimeout(() => setShowSug(false), 150)}
          onFocus={() => setShowSug(true)}
          disabled={disabled}
          placeholder={!connected ? 'Waiting for backend...' : isRunning ? 'Agent is running...' : 'Give the agent a task...'}
          rows={2}
          style={{ flex:1, background:'var(--bg2)', border:`1px solid ${disabled ? 'var(--border)' : 'var(--border2)'}`, borderRadius:'var(--r)', padding:'10px 12px', color: disabled ? 'var(--text3)' : 'var(--text0)', fontSize:'13px', fontFamily:'var(--font-mono)', resize:'none', outline:'none', lineHeight:'1.5' }}
          onFocus={e => { if(!disabled) e.target.style.borderColor='var(--accent3)' }}
          onBlur={e => { e.target.style.borderColor = disabled ? 'var(--border)' : 'var(--border2)' }} />
        <button onClick={submit} disabled={disabled||!value.trim()}
          style={{ padding:'0', width:'44px', height:'44px', border:`1px solid ${disabled||!value.trim() ? 'var(--border)' : 'var(--accent)'}`, borderRadius:'var(--r)', background: disabled||!value.trim() ? 'transparent' : 'rgba(0,212,255,0.1)', color: disabled||!value.trim() ? 'var(--text3)' : 'var(--accent)', fontSize:'18px', cursor: disabled||!value.trim() ? 'not-allowed' : 'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
          {isRunning ? <div style={{ width:'16px', height:'16px', border:'1.5px solid var(--amber)', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite' }} /> : '↑'}
        </button>
      </div>
      <div style={{ display:'flex', gap:'16px', marginTop:'6px', paddingLeft:'24px' }}>
        <span style={{ fontSize:'10px', color:'var(--text3)' }}>↵ send</span>
        <span style={{ fontSize:'10px', color:'var(--text3)' }}>↑↓ history ({history.length})</span>
        <span style={{ fontSize:'10px', color:'var(--text3)' }}>ESC dismiss</span>
      </div>
    </div>
  )
}
