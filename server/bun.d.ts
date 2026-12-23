/**
 * The slice of Bun's API the server uses.
 *
 * @module server/bun
 * @remarks
 * `@types/bun` is not installed on purpose: it replaces the global `fetch`
 * type (extra `preconnect`) and widens DOM event types for the whole project.
 * Everything here mirrors the documented Bun 1.5 signatures.
 */
declare module 'bun' {
  export interface BunFile extends Blob {
    exists(): Promise<boolean>
  }

  export interface ServerWebSocket<Data = unknown> {
    readonly data: Data
    readonly readyState: number
    readonly bufferedAmount: number
    /** Bytes queued: `-1` dropped under backpressure, `0` connection issue. */
    send(message: string | BufferSource, compress?: boolean): number
    ping(data?: string | BufferSource): number
    close(code?: number, reason?: string): void
    pause(): void
    resume(): void
  }

  export interface WebSocketHandler<Data = unknown> {
    open?(ws: ServerWebSocket<Data>): void | Promise<void>
    message?(
      ws: ServerWebSocket<Data>,
      message: string | Buffer
    ): void | Promise<void>
    close?(
      ws: ServerWebSocket<Data>,
      code: number,
      reason: string
    ): void | Promise<void>
    drain?(ws: ServerWebSocket<Data>): void | Promise<void>
    error?(ws: ServerWebSocket<Data>, error: Error): void | Promise<void>
    idleTimeout?: number
    maxPayloadLength?: number
    backpressureLimit?: number
    perMessageDeflate?: boolean
    sendPings?: boolean
  }

  export interface Server<Data = unknown> {
    readonly url: URL
    readonly pendingWebSockets: number
    requestIP(request: Request): { address: string; port: number } | null
    upgrade(
      request: Request,
      options?: { data?: Data; headers?: HeadersInit }
    ): boolean
    stop(closeActiveConnections?: boolean): Promise<void>
  }

  export interface ServeOptions<Data = unknown> {
    hostname?: string
    port?: number
    idleTimeout?: number
    maxRequestBodySize?: number
    tls?: { cert: BunFile; key: BunFile }
    fetch(
      request: Request,
      server: Server<Data>
    ): Response | undefined | Promise<Response | undefined>
    websocket?: WebSocketHandler<Data>
    error?(error: Error): Response | Promise<Response>
  }
}

declare const Bun: {
  serve<Data = unknown>(
    options: import('bun').ServeOptions<Data>
  ): import('bun').Server<Data>
  file(path: string): import('bun').BunFile
}
