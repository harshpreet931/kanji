import { useEffect } from 'react'
import { useRoute } from './lib/router'
import Home from './screens/Home'
import Session from './screens/Session'
import Detail from './screens/Detail'
import Library from './screens/Library'
import Speak from './screens/Speak'

export default function App() {
  const { name, arg } = useRoute()
  useEffect(() => {
    if (name !== 'session') window.scrollTo({ top: 0 })
  }, [name, arg])
  switch (name) {
    case 'session':
      return <Session />
    case 'kanji':
      return <Detail k={arg} />
    case 'library':
      return <Library />
    case 'speak':
      return <Speak />
    default:
      return <Home />
  }
}
