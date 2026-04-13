import { useState, useEffect } from 'react'

export default function MemoryPanel({ events, send }) {
  const [episodes, setEpisodes] = useState([])
  const [facts, setFacts] = useState([])
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('episodes')

  const fetchMemory = async () => {
    try {
      const [e, f] = await Promise.all([fetch('http://localhost:8000/memory/episodes'), fetch('http://localhost:8000/memory/facts')])
      setEpisodes((await e.json()).episodes || [])
      setFacts((await f.json()).facts || [])
    } catch {}
  }

  useEffect(() => { fetchMemory() }, [])
  useEffect(() => { if (events.slice(-1)[0]?.type === 'complete') fetchMemory() }, [events])

  const memResults = events.filter(e => e.type === 'memory_results').slice(-1)[0]

  return (
    <div style={{ flex:1, overflow:'hidden', display:'flex', flexDirection:'column' }}>
      <div style={{ padding:'10px 16px', borderBottom:'1px solid var(--border)', background:'var(--bg0)' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
          <span style={{ fontSize:'10px', color:'var(--text2)', letterSpacing:'0.12em', fontFamily:'var(--font-display)' }}>MEMORY SYSTEM</span>
          <button onClick={fetchMemory} style={{ padding:'3px 10px', border:'1px solid var(--border)', borderRadius:'var(--r)', background:'transparent', color:'var(--text2)', fontSize:'10px', cursor:'pointer', fontFamily:'var(--font-mono)' }}>REFRESH</button>
        </div>
        <div style={{ display:'flex', gap:'8px', marginBottom:'10px' }}>
          <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if(e.key==='Enter' && query.trim()) { send({type:'memory_search',query}); setTab('search') }}} placeholder="Search memory... (Enter)" style={{ flex:1, padding:'7px 10px', background:'var(--bg2)', border:'1px solid var(--border2)', borderRadius:'var(--r)', color:'var(--text0)', fontSize:'12px', fontFamily:'var(--font-mono)', outline:'none' }} />
          <button onClick={() => { if(query.trim()) { send({type:'memory_search',query}); setTab('search') }}} style={{ padding:'7px 14px', border:'1px solid var(--accent3)', borderRadius:'var(--r)', background:'rgba(0,212,255,0.08)', color:'var(--accent)', fontSize:'11px', cursor:'pointer', fontFamily:'var(--font-mono)' }}>SEARCH</button>
        </div>
        <div style={{ display:'flex', gap:'4px' }}>
          {['episodes','facts'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ padding:'4px 12px', border:`1px solid ${tab===t ? 'var(--accent3)' : 'var(--border)'}`, borderRadius:'var(--r)', background: tab===t ? 'rgba(0,212,255,0.08)' : 'transparent', color: tab===t ? 'var(--accent)' : 'var(--text2)', fontSize:'11px', cursor:'pointer', fontFamily:'var(--font-display)', textTransform:'uppercase', letterSpacing:'0.08em' }}>
              {t} ({t==='episodes' ? episodes.length : facts.length})
            </button>
          ))}
        </div>
      </div>
      <div style={{ flex:1, overflow:'auto', padding:'12px 16px', display:'flex', flexDirection:'column', gap:'8px' }}>
        {tab==='search' && memResults?.results?.length > 0 && memResults.results.map((r,i) => (
          <div key={i} style={{ padding:'8px 10px', background:'rgba(157,111,255,0.05)', border:'1px solid rgba(157,111,255,0.15)', borderRadius:'var(--r)', fontSize:'12px', color:'var(--text1)', lineHeight:1.5 }}>{r.content?.slice(0,300)}</div>
        ))}
        {tab==='episodes' && (episodes.length===0 ? <Empty label="No episodes yet" sub="Episodes save after each completed task" /> : episodes.map(ep => (
          <div key={ep.id} style={{ padding:'10px 12px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--r)' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'6px' }}>
              <div style={{ fontSize:'12px', color:'var(--text0)', flex:1 }}>{ep.task}</div>
              <div style={{ fontSize:'10px', color:'var(--text3)', whiteSpace:'nowrap', marginLeft:'8px' }}>{new Date(ep.created_at).toLocaleTimeString('en-US',{hour12:false,hour:'2-digit',minute:'2-digit'})}</div>
            </div>
            {ep.result && <div style={{ fontSize:'11px', color:'var(--text2)', lineHeight:1.5, marginBottom:'6px' }}>{ep.result.slice(0,150)}</div>}
            {ep.tools_used?.length > 0 && <div style={{ display:'flex', flexWrap:'wrap', gap:'4px' }}>{ep.tools_used.map((t,i) => <span key={i} style={{ fontSize:'10px', color:'var(--purple)', background:'rgba(157,111,255,0.08)', padding:'1px 6px', borderRadius:'20px' }}>{t}</span>)}</div>}
          </div>
        )))}
        {tab==='facts' && (facts.length===0 ? <Empty label="No facts stored" sub="Agent stores user facts as it learns them" /> : facts.map((f,i) => (
          <div key={i} style={{ display:'flex', justifyContent:'space-between', padding:'8px 12px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--r)' }}>
            <div><div style={{ fontSize:'12px', color:'var(--amber)' }}>{f.key}</div><div style={{ fontSize:'12px', color:'var(--text1)', marginTop:'2px' }}>{f.value}</div></div>
            <div style={{ fontSize:'10px', color:'var(--text3)' }}>{new Date(f.updated_at).toLocaleDateString()}</div>
          </div>
        )))}
      </div>
    </div>
  )
}
function Empty({ label, sub }) {
  return <div style={{ textAlign:'center', padding:'40px 20px', color:'var(--text3)' }}><div style={{ fontSize:'28px', marginBottom:'12px' }}>◇</div><div style={{ fontSize:'13px', color:'var(--text2)', marginBottom:'6px' }}>{label}</div><div style={{ fontSize:'11px', lineHeight:1.6 }}>{sub}</div></div>
}
