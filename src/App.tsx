import Canvas from './components/Canvas/Canvas'
import TopBar from './components/Toolbar/topToolbar'
import Sidebar from './components/Toolbar/sideBar'
import BottomControls from './components/Toolbar/bottomBar'
import { useBoard } from './store/canvasStore'

export default function App() {
  const theme = useBoard((s) => s.theme)
  return (
    <main className={theme}>
      <Canvas />
      <Sidebar />
      <TopBar />
      <BottomControls />
    </main>
  )
}
