import { useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useAppContext } from '../hooks/useAppContext'

export default function DarkModeToggle() {
  const { isDarkMode, toggleDarkMode } = useAppContext()

  return (
    <button
      onClick={toggleDarkMode}
      className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-yellow-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
      aria-label="Toggle dark mode"
    >
      {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  )
}
