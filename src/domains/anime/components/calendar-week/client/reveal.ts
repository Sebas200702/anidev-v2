/**
 * The server leaves the inside of an entry of another day in a `<template>`:
 * no layout and no image requests until it is first shown.
 *
 * @module domains/anime/components/calendar-week/client/reveal
 */

export const revealEntry = (entry: HTMLElement): void => {
  const inert = entry.firstElementChild
  if (inert instanceof HTMLTemplateElement) inert.replaceWith(inert.content)
}
