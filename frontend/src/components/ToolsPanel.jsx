import { useState, useEffect } from 'react'

const TOOL_COLORS = { run_shell:'var(--green)', read_file:'var(--accent)', write_file:'var(--accent)', list_directory:'var(--accent)', web_search:'var(--amber)', get_clipboard:'var(--purple)', set_clipboard:'var(--purple)', open_app:'var(--purple)', get_time:'var(--text2)', run_python:'var(--amber)' }

export default function ToolsPanel({ send }) {
  const [tools, setTools] = useState([])
  const [selected, setSelected] = useState(null)
  const [params, setParams] = useState({})

  useEffect(() => { fetch('http://localhost:8000/tools').then(r=>r.json()).then(d=>setTools(d.tools||[])).catch(()=>{}) }, [])

  const selectTool = (tool) => {
    setSelected(tool)
    const d = {}; Object.keys(tool.params||{}).forEach(k => { d[k]='' }); setParams(d)
  }

  const executeTool = () => {
    if (!selected) return
    send({ type:'tool_call', tool:selected.name, params })
  }

  return (
    <div style={{ flex:1, overflow:'hidden', display:'flex', flexDirection:'column' }}>
      <div style={{ padding:'10px 16px', borderBottom:'1px solid var(--border)', background:'var(--bg0)' }}>
        <span style={{ fontSize:'10px', color:'var(--text2)', letterSpacing:'0.12em', fontFamily:'var(--font-display)' }}>TOOL REGISTRY — {tools.length} tools</span>
      </div>
      <div style={{ flex:1, overflow:'auto', display:'flex' }}>
        <div style={{ width:'180px', borderRight:'1px solid var(--border)', overflow:'auto', flexShrink:0 }}>
          {tools.map(tool => (
            <button key={tool.name} onClick={() => selectTool(tool)} style={{ display:'block', width:'100%', padding:'10px 12px', background: selected?.name===tool.name ? 'rgba(0,212,255,0.08)' : 'transparent', border:'none', borderBottom:'1px solid var(--border)', borderLeft:`2px solid ${selected?.name===tool.name ? (TOOL_COLORS[tool.name]||'var(--accent)') : 'transparent'}`, color: selected?.name===tool.name ? 'var(--text0)' : 'var(--text2)', fontSize:'11px', textAlign:'left', cursor:'pointer', fontFamily:'var(--font-mono)' }}>
              <div style={{ color:TOOL_COLORS[tool.name]||'var(--accent)', fontSize:'10px', fontFamily:'var(--font-display)' }}>{tool.name}</div>
            </button>
          ))}
        </div>
        <div style={{ flex:1, padding:'16px', overflow:'auto' }}>
          {!selected ? (
            <div style={{ color:'var(--text3)', fontSize:'12px', textAlign:'center', marginTop:'40px' }}>Select a tool from the list</div>
          ) : (
            <div>
              <div style={{ marginBottom:'16px' }}>
                <div style={{ fontSize:'15px', color:TOOL_COLORS[selected.name]||'var(--accent)', fontFamily:'var(--font-display)', fontWeight:'600', marginBottom:'4px' }}>{selected.name}</div>
                <div style={{ fontSize:'12px', color:'var(--text2)', lineHeight:1.6 }}>{selected.description}</div>
              </div>
              {Object.keys(params).length > 0 && (
                <div style={{ marginBottom:'16px' }}>
                  <div style={{ fontSize:'10px', color:'var(--text3)', letterSpacing:'0.1em', marginBottom:'10px', fontFamily:'var(--font-display)' }}>PARAMETERS</div>
                  {Object.entries(params).map(([key, val]) => (
                    <div key={key} style={{ marginBottom:'10px' }}>
                      <label style={{ fontSize:'11px', color:'var(--text2)', display:'block', marginBottom:'4px' }}>{key}</label>
                      <textarea value={val} onChange={e => setParams(p => ({...p,[key]:e.target.value}))} rows={key==='code'||key==='content'?5:2}
                        style={{ width:'100%', padding:'8px 10px', background:'var(--bg2)', border:'1px solid var(--border2)', borderRadius:'var(--r)', color:'var(--text0)', fontSize:'12px', fontFamily:'var(--font-mono)', resize:'vertical', outline:'none' }} />
                    </div>
                  ))}
                </div>
              )}
              <button onClick={executeTool} style={{ padding:'8px 20px', border:`1px solid ${TOOL_COLORS[selected.name]||'var(--accent)'}`, borderRadius:'var(--r)', background:`${TOOL_COLORS[selected.name]||'var(--accent)'}18`, color:TOOL_COLORS[selected.name]||'var(--accent)', fontSize:'12px', cursor:'pointer', fontFamily:'var(--font-mono)' }}>
                EXECUTE → Check Agent Feed for result
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
