/**
 * Client navigation used by the expand actions of the player.
 *
 * @module domains/player/components/MobileBar/go-to-route
 */

/**
 * Opens `route` through Astro's client router (so the persistent shell keeps
 * playing), falling back to a full navigation.
 */
export const goToRoute = async (route: string): Promise<void> => {
  try {
    const { navigate } = await import('astro:transitions/client')
    await navigate(route)
  } catch {
    window.location.assign(route)
  }
}
