/**
 * Runs a party room feed over a Bun-native WebSocket.
 *
 * @module domains/party/events/ws-attach
 * @remarks
 * Every frame is the JSON of one event, the same payload the SSE stream carries
 * in `data:`. The server pings every {@link WS_PING_MS} so idle proxies
 * (Cloudflare drops silent connections after ~100 s) keep the socket and the
 * client can tell when it went quiet. A client too slow to drain its queue is
 * closed with 1013 and resynchronizes from the snapshot on reconnect.
 */
import {
  WS_CLOSE_NORMAL,
  WS_CLOSE_SERVER_ERROR,
  WS_CLOSE_TRY_AGAIN_LATER,
  WS_PING_FRAME,
  WS_PING_MS,
} from '@party/constants'
import type { WsAttach } from '@lib/ws'
import { type RoomFeedOptions, createRoomFeed } from './room-feed'

type PartyWsOptions = Pick<
  RoomFeedOptions,
  'code' | 'getInitialEvents' | 'userId' | 'isMember' | 'watch'
>

export const createPartyWsAttach =
  (options: PartyWsOptions): WsAttach =>
  async (connection) => {
    let ping: ReturnType<typeof setInterval> | undefined
    const feed = createRoomFeed({
      ...options,
      deliver: (event) => {
        const result = connection.send(JSON.stringify(event))
        if (result === 'dropped') {
          connection.close(WS_CLOSE_TRY_AGAIN_LATER, 'slow consumer')
        }
      },
      onEnd: () => {
        clearInterval(ping)
        connection.close(WS_CLOSE_NORMAL, 'ended')
      },
    })

    const session = {
      onClose: () => {
        clearInterval(ping)
        void feed.close()
      },
    }

    // The server registers the session once the snapshot is out; a socket
    // that closes meanwhile is released through `onClose` right after.
    try {
      await feed.start()
      if (!feed.isClosed) {
        ping = setInterval(() => connection.send(WS_PING_FRAME), WS_PING_MS)
      }
    } catch {
      // A failed subscription must not leave a silent socket behind.
      connection.close(WS_CLOSE_SERVER_ERROR, 'error')
      void feed.close()
    }
    return session
  }
