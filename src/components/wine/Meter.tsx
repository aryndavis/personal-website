import { meterFill } from '../../content/types'
import PixelIcon, { type IconName } from '../PixelIcon'

/**
 * A five-step pixel meter: squares, or an icon (sweetness is piles of sugar) with the empty steps faded.
 * "Bone dry" and "none" fill nothing. The text label next to it carries the meaning; the meter is decoration.
 */
export default function Meter({ scale, value, icon }: { scale: readonly string[]; value: string; icon?: MeterIcon }) {
  const filled = meterFill(scale, value)
  return (
    <span className={icon ? 'meter meter-icons' : 'meter'} aria-hidden="true">
      {scale.map((step, i) =>
        icon ? (
          <PixelIcon key={step} name={icon.name} size={icon.size} className={i < filled ? '' : 'dim'} />
        ) : (
          <span key={step} className={i < filled ? 'on' : ''} />
        ),
      )}
    </span>
  )
}

/** Widths that make each meter icon about 16px tall (the tea cup is wide and short). */
export type MeterIcon = { name: IconName; size: number }
export const SUGAR: MeterIcon = { name: 'sugar', size: 20 }
export const KETTLEBELL: MeterIcon = { name: 'kettlebell', size: 15 }
export const BOLT: MeterIcon = { name: 'bolt', size: 13 }
export const TEA: MeterIcon = { name: 'tea', size: 22 }
