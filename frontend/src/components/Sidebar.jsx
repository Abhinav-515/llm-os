const NAV_ITEMS = [
  { id:'feed', label:'Agent Feed', icon:'◈', shortcut:'1' },
  { id:'memory', label:'Memory', icon:'◇', shortcut:'2' },
  { id:'tools', label:'Tools', icon:'◆', shortcut:'3' },
  { id:'screenshot', label:'Screen', icon:'▣', shortcut:'4' },
]
const QUICK_TASKS = [
  { label:'List home files', task:'List all files in my home directory' },
  { label:'System info', task:'Show me my Mac system info: CPU, memory, disk usage' },
  { label:'Top processes', task:'Show me the top 10 CPU-intensive processes running right now' },
  { label:'Check network', task:'Check my network connectivity and show my IP address' },
  { label:'Recent downloads', task:'List my 10 most recent downloads from the Downloads folder' },
  { label:'Current time', task:'What is the current time, date, and timezone?' },
]

export default function Sidebar({ activePanel, setActivePanel, toolsUsed, onScreenshot }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden', background:'var(--bg1)', borderRight:'1px solid var(--border)' }}>
      <div style={{ padding:'12px 10px', borderBottom:'1px solid var(--border)' }}>
        <div style={{ fontSize:'9px', color:'var(--text3)', letterSpacing:'0.15em', marginBottom:'8px', paddingLeft:'6px', fontFamily:'var(--font-display)' }}>NAVIGATION</div>
        <nav style={{ display:'flex', flexDirection:'column', gap:'2px' }}>
          {NAV_ITEMS.map(item => (
            <button key={item.id} onClick={() => { setActivePanel(item.id); if(item.id==='screenshot') onScreenshot() }}
              style={{ display:'flex', alignItems:'center', gap:'10px', padding:'8px 10px', border:'none', borderRadius:'var(--r)', cursor:'pointer', background: activePanel===item.id ? 'rgba(0,212,255,0.1)' : 'transparent', borderLeft:`2px solid ${activePanel===item.id ? 'var(--accent)' : 'transparent'}`, color: activePanel===item.id ? 'var(--accent)' : 'var(--text2)', fontSize:'12px', fontFamily:'var(--font-mono)', transition:'all 0.15s ease', textAlign:'left', width:'100%' }}>
              <span style={{ fontSize:'14px', width:'16px', textAlign:'center' }}>{item.icon}</span>
              <span style={{ flex:1 }}>{item.label}</span>
              <span style={{ fontSize:'9px', color:'var(--text3)', background:'var(--bg3)', padding:'1px 5px', borderRadius:'3px' }}>{item.shortcut}</span>
            </button>
          ))}
        </nav>
      </div>
      <div style={{ padding:'12px 10px', flex:1, overflow:'auto' }}>
        <div style={{ fontSize:'9px', color:'var(--text3)', letterSpacing:'0.15em', marginBottom:'8px', paddingLeft:'6px', fontFamily:'var(--font-display)' }}>QUICK TASKS</div>
        <div style={{ display:'flex', flexDirection:'column', gap:'3px' }}>
          {QUICK_TASKS.map((qt, i) => (
            <button key={i} onClick={() => window.dispatchEvent(new CustomEvent('quick-task', { detail: qt.task }))}
              style={{ display:'block', padding:'7px 10px', border:'1px solid var(--border)', borderRadius:'var(--r)', cursor:'pointer', background:'transparent', color:'var(--text2)', fontSize:'11px', fontFamily:'var(--font-mono)', textAlign:'left', lineHeight:1.3 }}
              onMouseEnter={e => { e.target.style.background='var(--bg3)'; e.target.style.color='var(--text1)' }}
              onMouseLeave={e => { e.target.style.background='transparent'; e.target.style.color='var(--text2)' }}>
              {qt.label}
            </button>
          ))}
        </div>
      </div>
      {toolsUsed.length > 0 && (
        <div style={{ padding:'12px 10px', borderTop:'1px solid var(--border)' }}>
          <div style={{ fontSize:'9px', color:'var(--text3)', letterSpacing:'0.15em', marginBottom:'8px', paddingLeft:'6px', fontFamily:'var(--font-display)' }}>RECENT TOOLS</div>
          <div style={{ display:'flex', flexDirection:'column', gap:'3px' }}>
            {[...new Set(toolsUsed)].slice(-5).map((t, i) => (
              <div key={i} style={{ padding:'4px 8px', background:'rgba(0,212,255,0.05)', border:'1px solid rgba(0,212,255,0.1)', borderRadius:'var(--r)', fontSize:'10px', color:'var(--accent)', display:'flex', alignItems:'center', gap:'6px' }}>
                <div style={{ width:'4px', height:'4px', borderRadius:'50%', background:'var(--accent)' }} />{t}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
