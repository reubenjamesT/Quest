import { useEffect, useState } from 'react'
import Landing from './components/Landing'
import { Accessibility, Collection, SignIn, Upload } from './components/Admin'

// Tiny hash router: #/ (public) and #/admin/* (administration).
export default function App() {
  const [route, setRoute] = useState(location.hash.replace(/^#/, '') || '/')
  useEffect(() => {
    const on = () => { const h = location.hash.replace(/^#/, '') || '/'; if (h.startsWith('/')) { setRoute(h); window.scrollTo(0, 0) } }
    addEventListener('hashchange', on); return () => removeEventListener('hashchange', on)
  }, [])
  if (route === '/admin/login') return <SignIn />
  if (route === '/admin/upload') return <Upload />
  if (route === '/admin/accessibility') return <Accessibility />
  if (route.startsWith('/admin')) return <Collection />
  return <Landing />
}
