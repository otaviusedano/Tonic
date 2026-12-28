import { NavLink } from 'react-router-dom'

import useSavedPhrases from '@/hooks/UseSavedPhrases'
import styles from './AppHeader.module.css'

const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? styles.active : styles.link)

const AppHeader = () => {
  const saved = useSavedPhrases()

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <span className={styles.logo}>
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={28} height={28} />
          tonic
        </span>
        <nav className={styles.nav} aria-label="Principal">
          <NavLink to="/" end className={linkClass}>
            Praticar
          </NavLink>
          <NavLink to="/salvos" className={linkClass}>
            Salvos{saved.length > 0 && <span className={styles.count}>{saved.length}</span>}
          </NavLink>
        </nav>
      </div>
    </header>
  )
}

export default AppHeader
