import { useState, useEffect, useCallback } from 'react'
import { useWebSocket } from './hooks/useWebSocket'
import Sidebar from './components/Sidebar'
import AgentFeed from './components/AgentFeed'
import CommandInput from './components/CommandInput'
import StatusBar from './components/StatusBar'
import MemoryPanel from './components/MemoryPanel'
import ToolsPanel from './components/ToolsPanel'
import ScreenshotPanel from './components/ScreenshotPanel'
import Header from './components/Header'

const WS_URL = 'ws://localhost:8000/ws'

export default function App() {
  const { connected, send, addListener } = useWebSocket(WS_URL)
  const [events, setEvents] = useState([])
  const [isRunning, setIsRunning] = useState(false)
  const [activePanel, setActivePanel] = useState('feed')
  const [sessionId, setSessionId] = useState(null)
  const [toolsUsed, setToolsUsed] = useState([])
  const [stats, setStats] = useState({ tasks:0, tools:0 })

  useEffect(() => {
    const unsub = addListener((msg) => {
      if (msg.type === 'connected') { setSessionId(msg.session_id); return }
      setEvents(prev => [...prev.slice(-300), { id: Date.now()+Math.random(), ...msg }])
      if (msg.type === 'tool_call') { setToolsUsed(prev => [...prev.slice(-20), msg.tool]); setStats(s => ({...s, tools:s.tools+1})) }
      if (msg.type === 'complete') { setIsRunning(false); setStats(s => ({...s, tasks:s.tasks+1})) }
      if (msg.type === 'error') setIsRunning(false)
    })
    return unsub
  }, [addListener])

  const runTask = useCallback((task) => {
    if (!connected || isRunning) return
    setIsRunning(true)
    send({ type:'task', task })
  }, [connected, isRunning, send])

  const takeScreenshot = useCallback(() => { send({ type:'screenshot' }) }, [send])

  return (
    <div style={{ display:'grid', gridTemplateRows:'auto 1fr auto', gridTemplateColumns:'220px 1fr 280px', height:'100vh', background:'var(--bg0)' }}>
      <div style={{ gridColumn:'1 / -1' }}>
        <Header connected={connected} sessionId={sessionId} stats={stats} isRunning={isRunning} />
      </div>

      <Sidebar activePanel={activePanel} setActivePanel={setActivePanel} toolsUsed={toolsUsed} onScreenshot={takeScreenshot} />

      <div style={{ display:'flex', flexDirection:'column', borderLeft:'1px solid var(--border)', borderRight:'1px solid var(--border)', overflow:'hidden', background:'var(--bg1)' }}>
        {activePanel==='feed' && <AgentFeed events={events} isRunning={isRunning} onClear={() => { setEvents([]); setToolsUsed([]) }} />}
        {activePanel==='memory' && <MemoryPanel events={events} send={send} />}
        {activePanel==='tools' && <ToolsPanel send={send} />}
        {activePanel==='screenshot' && <ScreenshotPanel events={events} />}
        <CommandInput onSubmit={runTask} disabled={!connected||isRunning} isRunning={isRunning} connected={connected} />
      </div>

      <div style={{ overflow:'hidden', background:'var(--bg1)', display:'flex', flexDirection:'column' }}>
        <RightPanel events={events} toolsUsed={toolsUsed} stats={stats} />
      </div>

      <div style={{ gridColumn:'1 / -1' }}>
        <StatusBar connected={connected} isRunning={isRunning} events={events} sessionId={sessionId} />
      </div>
    </div>
  )
}

function RightPanel({ events, toolsUsed, stats }) {
  const toolCounts = toolsUsed.reduce((acc,t) => ({...acc,[t]:(acc[t]||0)+1}), {})
  const reasoningEvents = events.filter(e => e.type==='reasoning').slice(-3)
  const completeEvent = events.filter(e => e.type==='complete').slice(-1)[0]

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden' }}>
      <div style={{ padding:'16px', borderBottom:'1px solid var(--border)' }}>
        <div style={{ fontSize:'10px', color:'var(--text2)', letterSpacing:'0.12em', marginBottom:'12px', fontFamily:'var(--font-display)' }}>SESSION METRICS</div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'8px' }}>
          {[{label:'TASKS',value:stats.tasks,color:'var(--accent)'},{label:'TOOLS',value:stats.tools,color:'var(--green)'},{label:'EVENTS',value:events.length,color:'var(--purple)'}].map(s => (
            <div key={s.label} style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--r)', padding:'10px 8px', textAlign:'center' }}>
              <div style={{ fontSize:'20px', fontWeight:'700', color:s.color, fontFamily:'var(--font-display)' }}>{s.value}</div>
              <div style={{ fontSize:'9px', color:'var(--text2)', letterSpacing:'0.1em', marginTop:'2px' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding:'16px', borderBottom:'1px solid var(--border)' }}>
        <div style={{ fontSize:'10px', color:'var(--text2)', letterSpacing:'0.12em', marginBottom:'10px', fontFamily:'var(--font-display)' }}>TOOL ACTIVITY</div>
        {Object.keys(toolCounts).length === 0 ? (
          <div style={{ fontSize:'11px', color:'var(--text3)', fontStyle:'italic' }}>No tools used yet</div>
        ) : Object.entries(toolCounts).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([tool,count]) => (
          <div key={tool} style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'6px' }}>
            <div style={{ flex:1, fontSize:'11px', color:'var(--text1)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{tool}</div>
            <div style={{ position:'relative', width:'60px', height:'4px', background:'var(--bg3)', borderRadius:'2px', overflow:'hidden' }}>
              <div style={{ position:'absolute', left:0, top:0, bottom:0, width:`${Math.min(100,count*20)}%`, background:'var(--accent)', borderRadius:'2px', transition:'width 0.4s' }} />
            </div>
            <div style={{ fontSize:'11px', color:'var(--accent)', minWidth:'16px', textAlign:'right' }}>{count}</div>
          </div>
        ))}
      </div>

      <div style={{ padding:'16px', flex:1, overflow:'auto' }}>
        <div style={{ fontSize:'10px', color:'var(--text2)', letterSpacing:'0.12em', marginBottom:'10px', fontFamily:'var(--font-display)' }}>AGENT REASONING</div>
        {reasoningEvents.length === 0 ? (
          <div style={{ fontSize:'11px', color:'var(--text3)', fontStyle:'italic', lineHeight:1.6 }}>Waiting for agent...</div>
        ) : reasoningEvents.map((e,i) => (
          <div key={e.id} style={{ fontSize:'11px', color: i===reasoningEvents.length-1 ? 'var(--text1)' : 'var(--text3)', lineHeight:1.6, padding:'8px', background: i===reasoningEvents.length-1 ? 'var(--bg3)' : 'transparent', borderRadius:'var(--r)', border: i===reasoningEvents.length-1 ? '1px solid var(--border)' : 'none', marginBottom:'6px' }}>
            {(e.message||'').slice(0,200)}
          </div>
        ))}
        {completeEvent && (
          <div style={{ marginTop:'12px' }}>
            <div style={{ fontSize:'10px', color:'var(--green)', letterSpacing:'0.12em', marginBottom:'8px', fontFamily:'var(--font-display)' }}>LAST RESULT</div>
            <div style={{ fontSize:'11px', color:'var(--text1)', lineHeight:1.6, padding:'8px', background:'rgba(0,255,136,0.05)', border:'1px solid rgba(0,255,136,0.15)', borderRadius:'var(--r)' }}>
              {(completeEvent.message||'').slice(0,300)}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
