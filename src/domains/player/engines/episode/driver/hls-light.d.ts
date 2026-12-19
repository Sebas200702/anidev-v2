/** hls.js ships no typings for its `./light` entry; it exports the same API. */
declare module 'hls.js/light' {
  import Hls from 'hls.js'
  export * from 'hls.js'
  export default Hls
}
