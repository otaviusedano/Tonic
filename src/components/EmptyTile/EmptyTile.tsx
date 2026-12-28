import Icon, { type IconName } from '@/components/Icon/Icon'
import styles from './EmptyTile.module.css'

interface EmptyTileProps {
  icon: IconName
  title: string
  children: React.ReactNode
}

/** Desktop only: says what a bento tile will show, so the grid has no blank areas. */
const EmptyTile = ({ icon, title, children }: EmptyTileProps) => (
  <div className={styles.empty}>
    <Icon name={icon} size={28} />
    <strong>{title}</strong>
    {children}
  </div>
)

export default EmptyTile
