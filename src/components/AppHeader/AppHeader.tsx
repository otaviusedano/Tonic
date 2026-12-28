import { NavLink } from 'react-router-dom'

import Icon from '@/components/Icon/Icon'
import VoiceRepair from '@/components/VoiceRepair/VoiceRepair'
import useSavedPhrases from '@/hooks/UseSavedPhrases'
import useTheme from '@/hooks/UseTheme'
import styles from './AppHeader.module.css'

const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? styles.active : styles.link)

const AppHeader = () => {
  const saved = useSavedPhrases()
  const { theme, toggleTheme } = useTheme()
  const themeLabel = theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <span className={styles.logo}>
          <svg className={styles.mark} viewBox="0 0 32 32" width={28} height={28} aria-hidden="true">
            <rect width="32" height="32" rx="9" />
            <path d="M9 21c2.5-7 4.5-10 7-10s4.5 3 7 10" />
            <circle cx="16" cy="11" r="2.5" />
          </svg>
          tonic
        </span>
        <nav className={styles.nav} aria-label="Principal">
          <NavLink to="/" end className={linkClass}>
            Praticar
          </NavLink>
          <NavLink to="/salvos" className={linkClass}>
            Salvos{saved.length > 0 && <span className={styles.count}>{saved.length}</span>}
          </NavLink>
          <VoiceRepair />
          <button type="button" className={styles.theme} onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </nav>
      </div>
    </header>
  )
}

export default AppHeader
