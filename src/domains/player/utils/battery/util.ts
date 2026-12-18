/**
 * Whether the device runs on battery, where the browser tells it.
 *
 * @module domains/player/utils/battery/util
 * @remarks
 * Only Chromium has `navigator.getBattery`. Elsewhere nothing is reported, so
 * a device is never taken for one that runs on battery without proof.
 */

interface BatteryLike extends EventTarget {
  charging: boolean
}

type BatteryNavigator = { getBattery?: () => Promise<BatteryLike> }

/**
 * Calls `onChange(true)` while the device is not charging and `onChange(false)`
 * when it is plugged in.
 *
 * @returns A function that stops watching
 */
export const watchOnBattery = (
  onChange: (isOnBattery: boolean) => void,
  nav: BatteryNavigator | undefined = typeof navigator === 'undefined'
    ? undefined
    : (navigator as BatteryNavigator)
): (() => void) => {
  let stop = () => {}
  let isStopped = false
  nav
    ?.getBattery?.()
    .then((battery) => {
      if (isStopped) return
      const report = () => onChange(!battery.charging)
      battery.addEventListener('chargingchange', report)
      stop = () => battery.removeEventListener('chargingchange', report)
      report()
    })
    .catch(() => undefined)
  return () => {
    isStopped = true
    stop()
  }
}
