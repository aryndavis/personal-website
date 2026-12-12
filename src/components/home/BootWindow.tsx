import PixelWindow from '../PixelWindow'

/** The "curiosity loading" window at the top of the home page. */
export default function BootWindow() {
  return (
    <PixelWindow title="y2k_boot.exe" tone="pink" className="boot-window">
      <p className="boot-text">
        CURIOSITY<span className="dots" aria-hidden="true">............</span>LOADING
      </p>
      <div className="progress" aria-hidden="true">
        <span className="progress-fill" />
      </div>
    </PixelWindow>
  )
}
