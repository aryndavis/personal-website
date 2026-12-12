import type { ReactNode } from 'react'
import PixelIcon, { type IconName } from '../PixelIcon'

/** A label with a small icon in front of it. */
export default function IconLabel({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <span className="with-icon">
      <PixelIcon name={icon} size={14} />
      {children}
    </span>
  )
}
