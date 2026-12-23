/**
 * Hour and minute on this device, for example "20:02".
 *
 * @module domains/party/utils/format-hour
 */
export const formatHour = (moment: string | number): string =>
  new Date(moment).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
