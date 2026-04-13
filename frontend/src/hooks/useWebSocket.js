import { useEffect, useRef, useState, useCallback } from 'react'

export function useWebSocket(url) {
  const ws = useRef(null)
  const [connected, setConnected] = useState(false)
  const [messages, setMessages] = useState([])
  const listeners = useRef([])

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) return
    const socket = new WebSocket(url)
    ws.current = socket
    socket.onopen = () => setConnected(true)
    socket.onclose = () => { setConnected(false); setTimeout(connect, 3000) }
    socket.onerror = () => setConnected(false)
    socket.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data)
        setMessages(prev => [...prev.slice(-200), msg])
        listeners.current.forEach(fn => fn(msg))
      } catch {}
    }
  }, [url])

  useEffect(() => { connect(); return () => ws.current?.close() }, [connect])

  const send = useCallback((data) => {
    if (ws.current?.readyState === WebSocket.OPEN) { ws.current.send(JSON.stringify(data)); return true }
    return false
  }, [])

  const addListener = useCallback((fn) => {
    listeners.current.push(fn)
    return () => { listeners.current = listeners.current.filter(f => f !== fn) }
  }, [])

  return { connected, messages, send, addListener }
}
