import './App.css'
import { useEffect } from 'react'
//import { BenchmarkList } from './components/Benchmark'
//import { BenchmarkNavigationMenu } from './components/NavigationMenu'
import { ThemeProvider } from './components/theme-provider'
//import { Separator } from './components/ui/separator'
import SidebarLayout from './SidebarLayout'

function App() {
  useEffect(() => {
    // Apply saved color theme on startup
    const savedColorTheme = localStorage.getItem("color-theme") || "default"
    const root = document.documentElement
    
    // Remove existing color theme classes
    root.classList.remove("theme-default", "theme-blue", "theme-green", "theme-purple", "theme-orange", "theme-red")
    
    // Add saved color theme class
    root.classList.add(`theme-${savedColorTheme}`)
  }, [])

  return (
    <>
      <ThemeProvider defaultTheme='dark' storageKey='vite-ui-theme'>
        <SidebarLayout/>
        {/*<BenchmarkNavigationMenu />
        <Separator orientation='horizontal'></Separator>
        <BenchmarkList/>*/}
      </ThemeProvider>
    </>
  )
}

export default App
