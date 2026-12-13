# Changelog

Updated automatically on every release by `.github/workflows/deploy.yml`
(`chore(release): vX.Y.Z` commit on `master`). Do not edit by hand.

## [0.42.1](https://github.com/Sebas200702/anidev-v2/compare/v0.42.0...v0.42.1) (2026-12-13)

### Performance Improvements

- **api:** send CDN cache headers on public read-only routes ([bb951c5](https://github.com/Sebas200702/anidev-v2/commit/bb951c55f791a3f7e5ef9bd60332174f51b1fc72))
- **media:** configure sharp once with a single libvips thread and no op cache ([6198225](https://github.com/Sebas200702/anidev-v2/commit/61982258b122a44303f79c430a37bc166517a0ab))

## [0.42.0](https://github.com/Sebas200702/anidev-v2/compare/v0.41.0...v0.42.0) (2026-12-13)

### Features

- **anime:** add trailer, episodes, themes and music to the detail page ([24539a7](https://github.com/Sebas200702/anidev-v2/commit/24539a7e66697ca6da005e6fadd4e6fe4f62cde2))
- **entity-page:** add shared entity layout, route resolver and page gutter ([526b98f](https://github.com/Sebas200702/anidev-v2/commit/526b98fcf11dd802317ce7b33802e23168aa9197))
- **manga:** add manga page with tabs and chapters ([2f6bf83](https://github.com/Sebas200702/anidev-v2/commit/2f6bf837ba6f590d0beba2d877f3f4b0964cf9a2))
- **music:** add artist page and link artists from music rows ([26f1f78](https://github.com/Sebas200702/anidev-v2/commit/26f1f78cdf18f21500e3c80b7982ec91f8d73c22))
- **people:** add character and staff pages with voice roles ([f283116](https://github.com/Sebas200702/anidev-v2/commit/f28311632e7d86d8e52394847b316662fc8f6936))
- **producer:** add studio and magazine pages ([a9e00b3](https://github.com/Sebas200702/anidev-v2/commit/a9e00b3b07d575564f47156f38241bfa793ca430))
- **search:** link results to the new entity pages and apply the page gutter ([8a3da3f](https://github.com/Sebas200702/anidev-v2/commit/8a3da3fcde58af10844b2788a389e728145bf366))

### Bug Fixes

- **media:** load Wikimedia logos and move on to the next image on failure ([0ea66e5](https://github.com/Sebas200702/anidev-v2/commit/0ea66e5ae3df78b83c2892c330f938dce9a43033))

### Tests

- **e2e:** cover entity pages and the anime episodes tab ([aa359b2](https://github.com/Sebas200702/anidev-v2/commit/aa359b200ce1dc1fc7c5f41e99074b57147165a7))
- **people:** align person integration assertions with role, year and score fields ([5a6c477](https://github.com/Sebas200702/anidev-v2/commit/5a6c4771077adcaa21ec8b567dfa00cf199ee66c))

## [0.41.0](https://github.com/Sebas200702/anidev-v2/compare/v0.40.1...v0.41.0) (2026-12-13)

### Features

- **media:** rotate banner and clear art, skipping low-resolution images ([1ee6a7c](https://github.com/Sebas200702/anidev-v2/commit/1ee6a7caa941e2e404f0369ec897b7fc79d34e90))

### Bug Fixes

- **carousel:** fit clear logos instead of cropping them ([33b0486](https://github.com/Sebas200702/anidev-v2/commit/33b04860f72a4bbc930308b90234db96afa2110a))
- **ci:** bake the release version into the Docker image ([f22fca5](https://github.com/Sebas200702/anidev-v2/commit/f22fca54527ee25faa8fd810f0cb5377dbeff501))
- **db:** make the width/height migration idempotent ([62ae9fd](https://github.com/Sebas200702/anidev-v2/commit/62ae9fd3060ec9c9bf16f5001e115a4f36986217))
- **media:** chunk the backfill UPDATE to stay under the statement timeout ([fdaa6bc](https://github.com/Sebas200702/anidev-v2/commit/fdaa6bcaf0dd1657be06b08402538370178f5a1d))
- **media:** write backfilled dimensions in one UPDATE per batch ([371067a](https://github.com/Sebas200702/anidev-v2/commit/371067a1700b765692c0647ef24ad98051d745f0))
- **party:** resolve SonarQube smells in lock, stream, time and playback ([1fbe1a5](https://github.com/Sebas200702/anidev-v2/commit/1fbe1a503caa7579ddb46192a030a2e527b1b909))

### Performance Improvements

- **media:** speed up the dimensions backfill with proxies and a worker pool ([7569584](https://github.com/Sebas200702/anidev-v2/commit/7569584b694cf66f70b5300797cc090a8e2a5718))

## [0.40.1](https://github.com/Sebas200702/anidev-v2/compare/v0.40.0...v0.40.1) (2026-12-12)

### Bug Fixes

- **e2e:** destructure fixtures in the live manga skip hook ([4df64b6](https://github.com/Sebas200702/anidev-v2/commit/4df64b64783bf3f94b4d33ca85d6a66aff09bd04))
- **quality:** resolve open SonarQube code smells ([9992263](https://github.com/Sebas200702/anidev-v2/commit/999226398e843e6cd3e1b2f840e641325d33d802))

## [0.40.0](https://github.com/Sebas200702/anidev-v2/compare/v0.39.0...v0.40.0) (2026-12-12)

### Features

- **db:** add party_room and party_member tables ([172b4e8](https://github.com/Sebas200702/anidev-v2/commit/172b4e8161eff360676bc4bc1b0cf1698a745944))
- **party:** add command sequencer with revision CAS and idempotency ([96e8e0e](https://github.com/Sebas200702/anidev-v2/commit/96e8e0e5e1d5582ca065b21b783aff3f8599869e))
- **party:** add event publisher, pub/sub hub and SSE stream ([67f818d](https://github.com/Sebas200702/anidev-v2/commit/67f818d09a8eeda82cd770fa006789b56ce2b7ee))
- **party:** add member repository, request schemas and room service ([22b226e](https://github.com/Sebas200702/anidev-v2/commit/22b226ec710cce6d1a950d488292790bb9f7a7e8))
- **party:** add room repository, role policy and password helpers ([f5ff285](https://github.com/Sebas200702/anidev-v2/commit/f5ff285b02f26f80902caf7e9ac7db155ad2cd9d))
- **party:** add room REST routes and SSE endpoint ([6533de5](https://github.com/Sebas200702/anidev-v2/commit/6533de5c979311b771402fd6e7c3b7fecb1dd8da))
- **party:** add server-authoritative room queue with per-room command lock ([9351b42](https://github.com/Sebas200702/anidev-v2/commit/9351b428ebd7c429d9d111dc50d3173f86bc73b3))
- **party:** close idle rooms with a lazy in-process sweeper ([0841450](https://github.com/Sebas200702/anidev-v2/commit/0841450b02ced700f26019641e583a0576d26987))
- **party:** store live playback state in Dragonfly ([98d289a](https://github.com/Sebas200702/anidev-v2/commit/98d289ac5b3adbe912fa896087b260a28c4c5569))

### Documentation

- **party:** add spec, player contract and party rate-limit bucket ([cb12639](https://github.com/Sebas200702/anidev-v2/commit/cb12639a8062edd27bd7b54766826a3ccb22cf82))
- **party:** document the server-owned room queue and refresh README and AGENTS ([3e74c05](https://github.com/Sebas200702/anidev-v2/commit/3e74c054a920e17ada9c70be40a16c044efd95f3))
- **roadmap:** rewrite with real state and add AniParty ([997234e](https://github.com/Sebas200702/anidev-v2/commit/997234e46fcde24c4ef2a2f3c1d6d58ab2910b2f))
- apply Biome markdown formatting ([f755a55](https://github.com/Sebas200702/anidev-v2/commit/f755a553aa14c3db829da44a56237090ee2f3999))

## [0.39.0](https://github.com/Sebas200702/anidev-v2/compare/v0.38.1...v0.39.0) (2026-12-12)

### Features

- **streaming:** recover and follow sources through the playback cache ([829dbc0](https://github.com/Sebas200702/anidev-v2/commit/829dbc0a31453fabbc2b2d8608fec5091e74c9a6))
- **streaming:** renew sources silently and drop the episode source tables ([ba7085d](https://github.com/Sebas200702/anidev-v2/commit/ba7085dfd766c8dd5b73d40ff298430626700063))
- **streaming:** serve sources from a 24h playback cache keyed by composite refs ([95a40ca](https://github.com/Sebas200702/anidev-v2/commit/95a40ca11d70c5d44082018c45b5885cdf35684b))

### Bug Fixes

- **streaming:** recover and repair sources with a complete resolve ([dd97834](https://github.com/Sebas200702/anidev-v2/commit/dd978349d948bf09e66e61da4aae2f35d9080049))

### Continuous Integration

- **sonar:** exclude documentation from SonarQube Cloud analysis ([f447ef3](https://github.com/Sebas200702/anidev-v2/commit/f447ef36107465627f26779db649597b1eb5b326))

### Documentation

- **odd:** track episode-source-cache feature ([904ab0c](https://github.com/Sebas200702/anidev-v2/commit/904ab0cf7eba9e7e1deb76a103692a46fc8b2b68))
- **player:** add mockups for every player experience ([1d1542c](https://github.com/Sebas200702/anidev-v2/commit/1d1542cc02b988a95b0101f6d209c5cd24fe231a))
- **player:** approve the mockups and start construction ([9c71793](https://github.com/Sebas200702/anidev-v2/commit/9c717932ed360e5836040c8a2698a104213af6f8))
- **player:** fix the next-step line in the feature log ([a71d097](https://github.com/Sebas200702/anidev-v2/commit/a71d0971d68424a5bb945c94e31016890c2487f3))
- **player:** give the docked bar its own identity and apply round-5 feedback ([251350f](https://github.com/Sebas200702/anidev-v2/commit/251350f53fb0b32ed45ad983086eb414f382c2c6))
- **player:** put docked video controls below the video ([bc9f0a0](https://github.com/Sebas200702/anidev-v2/commit/bc9f0a09a16923cee375c206f9af1334cb90b048))
- **player:** rebuild mockups with real data and review feedback ([4485b76](https://github.com/Sebas200702/anidev-v2/commit/4485b766befbd3bf3faca0920e7d04d1b628e474))
- **player:** restore the generic queue row for music ([430d0ec](https://github.com/Sebas200702/anidev-v2/commit/430d0ec0c9ca69ad891bce326106cd83a2351cbc))
- **player:** use the MEJORA control in the fullscreen bar ([a7d71a9](https://github.com/Sebas200702/anidev-v2/commit/a7d71a962734f3aa88d4a3a6d61adf0351e3b768))
- **player:** use the search song card for music queue rows ([0ebaecf](https://github.com/Sebas200702/anidev-v2/commit/0ebaecfa199019653ea5e794ac632a3323a4a658))

## [0.38.1](https://github.com/Sebas200702/anidev-v2/compare/v0.38.0...v0.38.1) (2026-12-12)

### Bug Fixes

- **streaming:** answer dead subtitle files with 404 instead of a retryable 503 ([bb19b84](https://github.com/Sebas200702/anidev-v2/commit/bb19b84885e0a3f6b2aecaba79bb97c0deb3527c))
- **streaming:** convert ASS subtitles to WEBVTT in the proxy ([201511b](https://github.com/Sebas200702/anidev-v2/commit/201511bd8803b6b2c673933ae4ef2d28f349d5fe))

## [0.38.0](https://github.com/Sebas200702/anidev-v2/compare/v0.37.4...v0.38.0) (2026-12-12)

### Features

- **manga:** add chapter list service, silent refresher and provider client ([b78a941](https://github.com/Sebas200702/anidev-v2/commit/b78a9413d3bb9c9ca68a88ae4433c6ba447b8ac9))
- **manga:** add chapter pages resolver, signed image proxy and image rate-limit bucket ([3576b8c](https://github.com/Sebas200702/anidev-v2/commit/3576b8c66e36f1b711c5407f7ab9758303c1a22a))
- **manga:** add manga detail page, silent chapter list and minimal reader ([09cf8f0](https://github.com/Sebas200702/anidev-v2/commit/09cf8f093e6acb8a6bdfbe1c9d67131f88684e76))
- **manga:** add manga_chapter and manga_chapter_source tables ([ed8c376](https://github.com/Sebas200702/anidev-v2/commit/ed8c376fb8cc2f74d453b9c3a65485e3e70e4b9d))
- **manga:** cache proxied page images in Dragonfly with request coalescing ([be8a87e](https://github.com/Sebas200702/anidev-v2/commit/be8a87e40a67b078062867d936237894cdee1492))
- **manga:** rotate throttled image retries through the scraper proxy pool ([5c936d2](https://github.com/Sebas200702/anidev-v2/commit/5c936d2b8f533d9de7300c596e00ca3db2148387))

### Bug Fixes

- **manga:** give the language-summary reduce an initial value ([02710ea](https://github.com/Sebas200702/anidev-v2/commit/02710eaf7898c1a71607cb9224613a5e460690c8))
- **manga:** retry throttled image fetches and add optional egress proxy for the last attempt ([3eb28f8](https://github.com/Sebas200702/anidev-v2/commit/3eb28f80ac5a56192dd2323e41e3ee6a2b3ea5ad))
- **manga:** retry transient image fetch failures, type upstream errors and add live reader e2e ([6c407cf](https://github.com/Sebas200702/anidev-v2/commit/6c407cfb3091f05e70190a9d657524f7909c9571))

### Documentation

- **manga:** add source audit report and manga-sources feature doc ([7592f3f](https://github.com/Sebas200702/anidev-v2/commit/7592f3f09e1ade513268fdc2ed5ce56d894672ce))
- **manga:** close feature doc after integration and gate ([13c4349](https://github.com/Sebas200702/anidev-v2/commit/13c434967ad74c05d27e59b33d68078d305e5bfe))
- **manga:** mark T5 and T6 done in feature doc ([66e11a1](https://github.com/Sebas200702/anidev-v2/commit/66e11a17430b6a405e07a4c7e8454443903d6421))
- **manga:** record image cache, source measurement and proxy-pool decision ([eda66ff](https://github.com/Sebas200702/anidev-v2/commit/eda66ff0fa4658ea56c1409194038fd46b4efd99))
- **manga:** record scraper T2 and T3 completion ([9105d4e](https://github.com/Sebas200702/anidev-v2/commit/9105d4e648f32dfe7038f1e646078c6e1fe58ee6))
- **manga:** record T4 progress in feature doc ([26cf11c](https://github.com/Sebas200702/anidev-v2/commit/26cf11c229b252be3777fb93467305eb80587a35))
- **manga:** record T5 and T6 progress in feature doc ([55adb34](https://github.com/Sebas200702/anidev-v2/commit/55adb341afc3308e6122c5ce356fd9964dc94528))

## [0.37.4](https://github.com/Sebas200702/anidev-v2/compare/v0.37.3...v0.37.4) (2026-12-12)

### Performance Improvements

- **media:** serve the highest-resolution background variant ([eb81086](https://github.com/Sebas200702/anidev-v2/commit/eb81086d9efaf31816b390af102c76e1c7b8984e))

### Documentation

- **player:** add unified media player architecture and requirements ([61e57a3](https://github.com/Sebas200702/anidev-v2/commit/61e57a37af4320b8f47ecc04d4fa07454c44ade2))
- **player:** format architecture docs with Biome ([4c4e0a4](https://github.com/Sebas200702/anidev-v2/commit/4c4e0a48a6f734047b546cb19d084280289b9be4))

## [0.37.3](https://github.com/Sebas200702/anidev-v2/compare/v0.37.2...v0.37.3) (2026-12-12)

### Bug Fixes

- **header:** stop condense/expand flicker on pages with little scroll room ([f680361](https://github.com/Sebas200702/anidev-v2/commit/f680361f439d317e5adebc372ef402a908f8f652))
- **home:** first-load progress, carousel autoplay stalls and sharper hero art ([bc68a8c](https://github.com/Sebas200702/anidev-v2/commit/bc68a8c680c8ee4a269bda21523fbab33176a847))

## [0.37.2](https://github.com/Sebas200702/anidev-v2/compare/v0.37.1...v0.37.2) (2026-12-12)

### Performance Improvements

- **home:** responsive images and lighter rendering on the home page ([545b3ad](https://github.com/Sebas200702/anidev-v2/commit/545b3ad9e371f2ad5f701c20e89b609df723d1e8))

## [0.37.1](https://github.com/Sebas200702/anidev-v2/compare/v0.37.0...v0.37.1) (2026-12-11)

### Bug Fixes

- **player:** keep held sources when hydration polls re-sign urls ([167a3c1](https://github.com/Sebas200702/anidev-v2/commit/167a3c1c016ffbf561c3f523ceb6f2618228d786))

### Tests

- **integration:** run db specs serially and drop count race in sitemap spec ([bfbd0bf](https://github.com/Sebas200702/anidev-v2/commit/bfbd0bf5774a5d6a5c2cc11bf73f4cafd9ce5ff9))

## [0.37.0](https://github.com/Sebas200702/anidev-v2/compare/v0.36.0...v0.37.0) (2026-12-11)

### Features

- **player:** hydrate pending episode sources by polling ([c208f52](https://github.com/Sebas200702/anidev-v2/commit/c208f524d4d44e0cad8ab68ca69bdbb4ce6e6119))
- **streaming:** serve episode page on primary source and add playback endpoint ([b5fb88b](https://github.com/Sebas200702/anidev-v2/commit/b5fb88b1674876bcef509fe53aabfc8ab91d52f6))

### Bug Fixes

- **sonar:** clear SonarCloud reliability and maintainability issues ([72dc8f2](https://github.com/Sebas200702/anidev-v2/commit/72dc8f2d40f7c2913b7482ed11da73c137ca4b11))
- **sonar:** re-export isPlaybackPending with export-from ([7c7e9ee](https://github.com/Sebas200702/anidev-v2/commit/7c7e9ee0dc556bc53108db4bbb6e19945367b6bf))
- **streaming:** mark playback pending at refresh start and keep episode 404 ([eab2133](https://github.com/Sebas200702/anidev-v2/commit/eab2133ffc5a36e53a2f48460227e382b8344f80))

### Documentation

- **odd:** record review outcome for primary-first sources ([8c3779f](https://github.com/Sebas200702/anidev-v2/commit/8c3779f9361fd433019e12a2e633f25d7219c614))

## [0.36.0](https://github.com/Sebas200702/anidev-v2/compare/v0.35.0...v0.36.0) (2026-12-11)

### Features

- **carousel:** themed slides and room for the home to overlap ([85e624a](https://github.com/Sebas200702/anidev-v2/commit/85e624a4d0be1a76a5b01f8cb59bf10791844581))
- **header:** redesign the app header and brand mark ([0e47b0f](https://github.com/Sebas200702/anidev-v2/commit/0e47b0f9df17c23311b9824a7c97448758634641))
- **home:** random category shelves for anime, manga and music ([58b3ebb](https://github.com/Sebas200702/anidev-v2/commit/58b3ebbd25a342de9ab7b3e95bab2d40f7f671f1))
- **home:** search CTA closer and colophon footer ([715c422](https://github.com/Sebas200702/anidev-v2/commit/715c42216112e24b15ed08a0a5acfab9a20603c9))
- **home:** spotlight, feature banner and trending dossier ([9be17f6](https://github.com/Sebas200702/anidev-v2/commit/9be17f6d05ee3f97e27d2a61d3722fe7bf25c34d)), closes [#1](https://github.com/Sebas200702/anidev-v2/issues/1)
- **lists:** add popularity sort and year range to list services ([1cc0ca6](https://github.com/Sebas200702/anidev-v2/commit/1cc0ca65ba3068f10f3c3a36b914c479131f0c08))
- **media:** hatch placeholder family and readable title logos ([fe3cb54](https://github.com/Sebas200702/anidev-v2/commit/fe3cb54aef178b5731b283e21b562f9f22f0fcb7))
- **media:** rank anime artwork by language ([7e43128](https://github.com/Sebas200702/anidev-v2/commit/7e4312876e91c7aad66570364070a877458f5173))

### Tests

- **media:** cover placeholder, readable logo and lightness branches ([372d5a8](https://github.com/Sebas200702/anidev-v2/commit/372d5a83618200a134afbbf1f9bf9b7a1733e104))

### Styles

- **home:** token paper colors and dossier remarks ([ba4d74a](https://github.com/Sebas200702/anidev-v2/commit/ba4d74a67e4f93f3f0bb0120fc14f0c7ed1b5a71))
- **ui:** replace raw colors with theme tokens and add focus rings ([6fdf80d](https://github.com/Sebas200702/anidev-v2/commit/6fdf80df9610de47a4243d58313403f8a104ea20))

### Code Refactoring

- **media:** name placeholder tiers instead of boolean flags ([8efe518](https://github.com/Sebas200702/anidev-v2/commit/8efe518917183e64f5a6196612e857d67c79c6d6))
- **search:** move home trending mappers and complete layer barrels ([ff399c9](https://github.com/Sebas200702/anidev-v2/commit/ff399c957983e21eaef37f34225bd627eed9c729))
- **search:** verb-first names and destructuring in home units ([59a6634](https://github.com/Sebas200702/anidev-v2/commit/59a6634c15a94cd0cbfe36772c9804403398e712))
- **shared:** move inline constants to constants modules ([04a8b87](https://github.com/Sebas200702/anidev-v2/commit/04a8b87f67e75e444f2e83a8a23d4d778a99bbf4))
- **styles:** split global.css by responsibility ([4050792](https://github.com/Sebas200702/anidev-v2/commit/4050792521f8718599e179a38d0ade0c86623e32))

### Documentation

- **agents:** point style rules at the split stylesheets ([d6b63cf](https://github.com/Sebas200702/anidev-v2/commit/d6b63cf529d2b4c84579696b630ccf1634004043))
- **home:** record tasks and update specs for the home redesign ([49edd1d](https://github.com/Sebas200702/anidev-v2/commit/49edd1d6013c979ede06f8d7a434479724fae143))
- **showcase:** add shelf rail entry and missing picture and carousel controls ([5be5446](https://github.com/Sebas200702/anidev-v2/commit/5be5446b5c466b16710f0498d7b2c1617f772a6e))

## [0.35.0](https://github.com/Sebas200702/anidev-v2/compare/v0.34.0...v0.35.0) (2026-12-11)

### Features

- **api:** add owner playlist routes under /api/user/playlists ([24edd88](https://github.com/Sebas200702/anidev-v2/commit/24edd88584cf40191c61881230c988a5bc55a63b))
- **api:** add public playlist read, likes and published listing ([bfd8083](https://github.com/Sebas200702/anidev-v2/commit/bfd8083880349a9ec362159f6b4ca64752446534))
- **db:** add music_lyrics and music_lyric_cut tables ([c8dd44e](https://github.com/Sebas200702/anidev-v2/commit/c8dd44ece724b7590f7340a13592ad9a6ed3ceca))
- **db:** add music_play table ([2e3981d](https://github.com/Sebas200702/anidev-v2/commit/2e3981d5bed3ddb79dfd4d8e7d384fc5b46e4441))
- **db:** add playlist, playlist_track and playlist_like tables ([72832ba](https://github.com/Sebas200702/anidev-v2/commit/72832ba48d2d8a76bef35f2ce830d5ef9afdd07e))
- **music:** add 30 s preview API and cache empty source results ([72cb4c0](https://github.com/Sebas200702/anidev-v2/commit/72cb4c0bf07a208a622b6342c1c60f3e9aeb916a))
- **music:** add lyrics API with per-cut alignment queue ([f55add4](https://github.com/Sebas200702/anidev-v2/commit/f55add439f5bbde166dc7f25ee5e77a68b91ab6e))
- **music:** add on-demand music sources API ([43ff036](https://github.com/Sebas200702/anidev-v2/commit/43ff03664158dba3dec1d3ccdb02d204c6c2ce33))
- **music:** record plays, rank popular by plays and add for-you ([b2c56de](https://github.com/Sebas200702/anidev-v2/commit/b2c56de95e744b9a2b12e8c4ad370e4bd12124ef))
- **playlists:** generate season, genre, artist and popular system playlists ([8e95302](https://github.com/Sebas200702/anidev-v2/commit/8e95302781dee2e2c729315c2ac2f42513da548c))
- **playlists:** personalized for-you mixes with save ([6639127](https://github.com/Sebas200702/anidev-v2/commit/6639127b2c0505d734d41cdfb001d1c789b3022c))
- **search:** include published playlists in /api/search/all ([ecdb9cd](https://github.com/Sebas200702/anidev-v2/commit/ecdb9cd2f65a944838de7b72651c85d42844912f))
- **user:** add playlist repository and service ([2506ba2](https://github.com/Sebas200702/anidev-v2/commit/2506ba27564ae66d808c0a0b97e15435ce9ef630))

### Bug Fixes

- **music:** top up popular tracks from the MAL ranking ([57c194d](https://github.com/Sebas200702/anidev-v2/commit/57c194d7d33405036d9081347f2bab7c3cd71b40))
- **playlists:** avoid nested template literal in published search ([451822a](https://github.com/Sebas200702/anidev-v2/commit/451822a3fc475082c7e9a70ba5e4168f0231bdd3))
- **playlists:** avoid nested template literal in the playlist lock key ([fcd35ac](https://github.com/Sebas200702/anidev-v2/commit/fcd35ac290e6fef1cb5b4ebd56318e72d301439a))
- **playlists:** hide private playlists from unlike and lock removeTrack ([0e309d9](https://github.com/Sebas200702/anidev-v2/commit/0e309d93e35e7d87412ce8d8332d02785b746594))
- **playlists:** linear slug trim, parallel generators and test skips ([91692f8](https://github.com/Sebas200702/anidev-v2/commit/91692f8a208458991b5a1d231a4bad548798a112))
- **playlists:** save for-you mixes atomically and skip stale tracks ([8971344](https://github.com/Sebas200702/anidev-v2/commit/897134410a595873e11caf9ec7b5e09d86935fe7))

### Tests

- **playlists:** pin for-you mix selection and save on a real DB ([2827c73](https://github.com/Sebas200702/anidev-v2/commit/2827c734cd65abf8265b7e44632472bbf2bbf8e1))
- **playlists:** pin public auth matrix and cap/reorder concurrency ([ba3795d](https://github.com/Sebas200702/anidev-v2/commit/ba3795dfadf4a81810a621ca2b5ebfe9f190b9cb))
- **playlists:** pin system playlist and popular/for-you SQL on a real DB ([3c855b7](https://github.com/Sebas200702/anidev-v2/commit/3c855b765961b00e4ae41f231d514098c5696653))

### Documentation

- **odd:** add music-player feature document ([5b13c94](https://github.com/Sebas200702/anidev-v2/commit/5b13c946a496067e08e9b8a7151d6589e585cab8))
- **odd:** close music-player backend ([0943b87](https://github.com/Sebas200702/anidev-v2/commit/0943b878a36b4926949190474d7181d830da1fa5))
- **odd:** note playlist migration renumbered to 0025 ([58c3969](https://github.com/Sebas200702/anidev-v2/commit/58c3969d2707bfaa0221e64d216d4b2ab6c3e79d))
- **odd:** record backend status and frontend hand-off ([686a3f7](https://github.com/Sebas200702/anidev-v2/commit/686a3f74be3e603cf530cba8dc2693e94dd24714))
- **odd:** record chain strategy and T2 source order ([116d96b](https://github.com/Sebas200702/anidev-v2/commit/116d96ba2b527fe529869a4af31bfb32a0806ffb))
- **odd:** record migration verifier and T4 ([ec56a78](https://github.com/Sebas200702/anidev-v2/commit/ec56a7879984437ce63a2de5516a1f80ae281892))
- **odd:** record T2 scraper result ([4ae6461](https://github.com/Sebas200702/anidev-v2/commit/4ae64617c60acb08a432309cd6028be187ed395a))
- **odd:** record T2c, T5 and T4 design ([6848878](https://github.com/Sebas200702/anidev-v2/commit/6848878feec767fb1a79dd4abf805388b263a896))
- **odd:** record T3 and lyrics migration plan ([1ccc207](https://github.com/Sebas200702/anidev-v2/commit/1ccc20705caf78d9f253d7f5bfd34f78df8a8697))
- **odd:** record T6 review outcome and coverage probe ([734aa35](https://github.com/Sebas200702/anidev-v2/commit/734aa354ddefe649d461545a0b4fea165033f191))
- **odd:** record T6 verification and review slicing ([dab6ca8](https://github.com/Sebas200702/anidev-v2/commit/dab6ca8957b839a135beec49d79b5c544b2b98f7))
- **odd:** record T6e mixes and save request ([fcac014](https://github.com/Sebas200702/anidev-v2/commit/fcac0148e6b403f11d0912a8ff45316565e37518))

## [0.34.0](https://github.com/Sebas200702/anidev-v2/compare/v0.33.0...v0.34.0) (2026-12-11)

### Features

- **media:** prefer English anime artwork by storing media language ([974b261](https://github.com/Sebas200702/anidev-v2/commit/974b261ad292951a781f17915c11c02d3862b158))

### Documentation

- **db:** rewrite the production restore runbook for the 2026-12-11 dump ([bcf1929](https://github.com/Sebas200702/anidev-v2/commit/bcf1929f775f5675aa3d0456a5d1eb9c813cce43))

## [0.33.0](https://github.com/Sebas200702/anidev-v2/compare/v0.32.1...v0.33.0) (2026-12-11)

### Features

- **player:** fall back to the next source when playback fails ([d0509c9](https://github.com/Sebas200702/anidev-v2/commit/d0509c908299868e514ed88096319a9e2973c73e))
- **player:** pick playback by language instead of by source ([6727090](https://github.com/Sebas200702/anidev-v2/commit/6727090cf86393a7eae9d7a4444476c4f0015282))
- **player:** separate subtitle, hardsub and dub language options ([67ff981](https://github.com/Sebas200702/anidev-v2/commit/67ff98185d987b81c209c3fcc1be2c7b39c412aa))
- **streaming:** refresh episode sources on every episode load ([5dc4bc7](https://github.com/Sebas200702/anidev-v2/commit/5dc4bc7e9ce875f96cae8876897e7c94f55ef2d5))
- **streaming:** remember failing sources across users ([6fd8a5c](https://github.com/Sebas200702/anidev-v2/commit/6fd8a5cf23bac7b7761ba6feca090d19b1ddb70c))
- **streaming:** serve refreshed links from the stream proxy ([4633f95](https://github.com/Sebas200702/anidev-v2/commit/4633f95f22db956219f6f80f7435e84c4a45d665))
- **streaming:** store canonical source languages and normalize subtitles ([969c19e](https://github.com/Sebas200702/anidev-v2/commit/969c19e66d88ead35d37f56aecfd3841b6343a32))
- **streaming:** tune upstream headers for Spanish source CDNs ([74ea135](https://github.com/Sebas200702/anidev-v2/commit/74ea13564f2fa7e7cee2bca99974513b58297ced))

### Bug Fixes

- **player:** open on subtitles in the browser language before dubs ([d1418fa](https://github.com/Sebas200702/anidev-v2/commit/d1418faca26989e3615e474f37d6ced408f8847f))
- **player:** show one subtitle track and fall back on network failures ([f05a890](https://github.com/Sebas200702/anidev-v2/commit/f05a890b4f543a73d0deb2d9d10ee5945fb2a759))
- **streaming:** classify query-carried m3u8 manifests as playlists ([333145a](https://github.com/Sebas200702/anidev-v2/commit/333145a1d98b5cec8b90150ab69c312ddffcab9e))
- **streaming:** keep every recognised subtitle language ([cede40b](https://github.com/Sebas200702/anidev-v2/commit/cede40bf3e148b485b4cfaceca6e8c138a59a457))
- **streaming:** resolve Miruro name-prefix subtitle codes by label ([0a99d6a](https://github.com/Sebas200702/anidev-v2/commit/0a99d6a088e4bfbc2c8692aef6623778942c1c97))
- **streaming:** stop failure reports from re-arming source demotion ([79489b1](https://github.com/Sebas200702/anidev-v2/commit/79489b1bf38f3268e420f1d4d4b08c7566e0c492))

### Styles

- **docs:** apply biome formatting to silent playback docs ([0b6a2be](https://github.com/Sebas200702/anidev-v2/commit/0b6a2be93b37076fc04ee77e4505513b97db9974))

### Documentation

- **odd:** plan silent playback and source audit ([4121618](https://github.com/Sebas200702/anidev-v2/commit/4121618b177df054380837740690488dde734aeb))
- **odd:** record merge coordination and PR decision ([0a0ed4b](https://github.com/Sebas200702/anidev-v2/commit/0a0ed4b1334df82b00acd9dfed388fa7f2ecd501))
- **odd:** record playback resilience verification ([d0d3bec](https://github.com/Sebas200702/anidev-v2/commit/d0d3bec18dfef178f2771a89aad99be894b1ed4e))
- **odd:** record silent playback progress and verification ([e5f93c2](https://github.com/Sebas200702/anidev-v2/commit/e5f93c295bf32a2ef52272d2550ce7f91d802763))
- **streaming:** add live playback sources audit ([31d2aab](https://github.com/Sebas200702/anidev-v2/commit/31d2aab2cb92f1dfe0a559d487e6c3c5f96c332e))

## [0.32.1](https://github.com/Sebas200702/anidev-v2/compare/v0.32.0...v0.32.1) (2026-12-10)

### Bug Fixes

- **ui:** self-host fonts with the Astro Fonts API ([a05db28](https://github.com/Sebas200702/anidev-v2/commit/a05db28f1f6fb2407931542371d95f0895f983ad))

## [0.32.0](https://github.com/Sebas200702/anidev-v2/compare/v0.31.0...v0.32.0) (2026-12-10)

### Features

- **db:** enforce canonical catalog vocabularies with check constraints ([88bfb68](https://github.com/Sebas200702/anidev-v2/commit/88bfb6892cf8855364d4ff9329661b1a919b1713))

### Bug Fixes

- **anime:** exclude hentai and unrated erotica genres from the safe floor ([386e512](https://github.com/Sebas200702/anidev-v2/commit/386e512e122fc088681dec4eed5f27516bd95a07))
- **anime:** link genre chips by name and stop linking theme chips ([42207df](https://github.com/Sebas200702/anidev-v2/commit/42207df7d09d1c3a7f39aaaf891fd3b2866d4d39))
- **db:** keep 09 from titling an episode after a generic anime title ([35c36e5](https://github.com/Sebas200702/anidev-v2/commit/35c36e5163a4220fbb2949ac62153c33da308edc)), closes [#1](https://github.com/Sebas200702/anidev-v2/issues/1)

### Styles

- apply biome formatting to reconcile docs ([616cb90](https://github.com/Sebas200702/anidev-v2/commit/616cb90234edaa3bea8b627d8140d3b4123b96b7))

### Documentation

- **db:** add production restore runbook for the corrected catalog ([598a23e](https://github.com/Sebas200702/anidev-v2/commit/598a23e7d8b189c5b5c408de61c18d72f804ed7b))
- **db:** re-apply search migration after promote restore ([e1f3c96](https://github.com/Sebas200702/anidev-v2/commit/e1f3c9609f4f4c0c5e29802bc9704383ce915bd9))
- **db:** reconcile drizzle ledger after promote restore ([05a53e7](https://github.com/Sebas200702/anidev-v2/commit/05a53e7f24d0bc1c7290a209eabb0d489a47889d))
- **odd:** record anidev swap and Bangumi title fill ([d4d077b](https://github.com/Sebas200702/anidev-v2/commit/d4d077be3d920017ad3af603e7167bf2149b00e8))
- **odd:** record local reconciliation run and gate evidence ([f397d7e](https://github.com/Sebas200702/anidev-v2/commit/f397d7e4f58c9cca5d15ce6d21920c43601dcfab))
- **odd:** record per-slice review outcomes ([eb9b9ae](https://github.com/Sebas200702/anidev-v2/commit/eb9b9ae1c744d895b8b90f7431da7fac79c72b86))
- **odd:** record T9 review outcome ([f36fa8f](https://github.com/Sebas200702/anidev-v2/commit/f36fa8fe36645be504b3ab97a04b2c66ec76e1f6))

## [0.31.0](https://github.com/Sebas200702/anidev-v2/compare/v0.30.0...v0.31.0) (2026-12-10)

### Features

- **showcase:** load search entries from the real search services ([3e8c674](https://github.com/Sebas200702/anidev-v2/commit/3e8c674973f5d0f96fa819a62a3157e8b3ce3832))

### Code Refactoring

- **search:** align the search domain with the repo conventions ([b8c5a7c](https://github.com/Sebas200702/anidev-v2/commit/b8c5a7c26457abd35bff55511f476de83033550d))
- **search:** apply the AGENTS.md and DESIGN.md conventions ([6c25657](https://github.com/Sebas200702/anidev-v2/commit/6c25657f469b9baf59513e3419b1ec68b8f6b357))
- **search:** split the quick-search component into unit folders ([ec8fa5a](https://github.com/Sebas200702/anidev-v2/commit/ec8fa5a7df54bde6d1ac24cfcda9b2f69b0fddb5))
- move inline constants and split oversized anime and header files ([ee92a43](https://github.com/Sebas200702/anidev-v2/commit/ee92a43adee43e717b849c0b0b8c0a979f221853))

## [0.30.0](https://github.com/Sebas200702/anidev-v2/releases/tag/v0.30.0) (2026-12-10)

## What's Changed

- feat(search): quick search modal and advanced search page by @S-kun-2007 in https://github.com/Sebas200702/anidev-v2/pull/205

**Full Changelog**: https://github.com/Sebas200702/anidev-v2/compare/v0.29.1...v0.30.0

## [0.29.1](https://github.com/Sebas200702/anidev-v2/compare/v0.29.0...v0.29.1) (2026-12-09)

### Bug Fixes

- **anime:** compact theme rows and show store links on mobile ([82bcc90](https://github.com/Sebas200702/anidev-v2/commit/82bcc90fe499203bbe0ff51e623000789c0ebe5c))

## [0.29.0](https://github.com/Sebas200702/anidev-v2/compare/v0.28.0...v0.29.0) (2026-12-09)

### Features

- **streaming:** integrate tatakai provider and native mp4 playback ([#203](https://github.com/Sebas200702/anidev-v2/issues/203)) ([edc3fea](https://github.com/Sebas200702/anidev-v2/commit/edc3fea2be15ccb10d3d9dfb15684f4fe06f60d3))

## [0.28.0](https://github.com/Sebas200702/anidev-v2/compare/v0.27.0...v0.28.0) (2026-12-09)

### Features

- **user:** import MyAnimeList and AniList lists ([#202](https://github.com/Sebas200702/anidev-v2/issues/202)) ([4b8096a](https://github.com/Sebas200702/anidev-v2/commit/4b8096a7ccf088498bacc4f4f485793f982849c3))

### Code Refactoring

- **security:** express reserved IPv4 blocks as octets ([#201](https://github.com/Sebas200702/anidev-v2/issues/201)) ([579321d](https://github.com/Sebas200702/anidev-v2/commit/579321d1d527bee0aa979953a049d71014bc0c67))

## [0.27.0](https://github.com/Sebas200702/anidev-v2/compare/v0.26.1...v0.27.0) (2026-12-09)

### Features

- **streaming:** validate upstream hosts by network properties instead of a fixed list ([#200](https://github.com/Sebas200702/anidev-v2/issues/200)) ([dacaa00](https://github.com/Sebas200702/anidev-v2/commit/dacaa0002c770988574d37d941e08e487760ecee))

## [0.26.1](https://github.com/Sebas200702/anidev-v2/compare/v0.26.0...v0.26.1) (2026-12-09)

### Bug Fixes

- **streaming:** allow rotated hop/bee CDN hosts and stop anonymous progress spam ([#199](https://github.com/Sebas200702/anidev-v2/issues/199)) ([eae359a](https://github.com/Sebas200702/anidev-v2/commit/eae359a3f7c79bec433ad11e590d20aa59edb65e))

## [0.26.0](https://github.com/Sebas200702/anidev-v2/compare/v0.25.1...v0.26.0) (2026-12-09)

### Features

- **anime:** sync skip opening/ending with AniSkip using the real video length ([#198](https://github.com/Sebas200702/anidev-v2/issues/198)) ([862e069](https://github.com/Sebas200702/anidev-v2/commit/862e069799a8addd7eab0a70e2033b47016d9c44))

### Continuous Integration

- **deploy:** trigger a Dokploy deploy after the image is pushed ([#197](https://github.com/Sebas200702/anidev-v2/issues/197)) ([2813b1f](https://github.com/Sebas200702/anidev-v2/commit/2813b1f9eb3302f5b8d0777a0b47f1441dfea73b))

## [0.25.1](https://github.com/Sebas200702/anidev-v2/compare/v0.25.0...v0.25.1) (2026-12-09)

### Bug Fixes

- **sonar:** clear remaining issues and code duplication ([017bbb9](https://github.com/Sebas200702/anidev-v2/commit/017bbb964c3afe5bb693c677d19c70c5e81adf6d))
- **sonar:** resolve S2871, S7781 and S8786 reliability issues ([44de5b8](https://github.com/Sebas200702/anidev-v2/commit/44de5b84e12ced6e59ac89d62400af55ec656d8a))

### Tests

- **music:** reorder mocks to drop duplicated block with manga suite ([01f89d4](https://github.com/Sebas200702/anidev-v2/commit/01f89d4e8fddba99b8c8a6da9e4cc8d32f47bf28))

## [0.25.0](https://github.com/Sebas200702/anidev-v2/compare/v0.24.0...v0.25.0) (2026-12-09)

### Features

- **anime:** add hls.js episode-player React island with ABR, subtitles, and watch-progress sync ([b9806bc](https://github.com/Sebas200702/anidev-v2/commit/b9806bcd65c47aa77c705672b6d7402e392a86cc))
- **anime:** add Video.js 10 episode player and v4 watch page layout ([ce6729f](https://github.com/Sebas200702/anidev-v2/commit/ce6729faf8872fc1c5c6fa491274f02a859995ec))
- **anime:** match the themes playlist to the approved design ([8078532](https://github.com/Sebas200702/anidev-v2/commit/80785321cd5184fc0874d6578ae059f27dbd76a0))
- **anime:** return per-request signed playback URLs and subtitles on episode API ([426e498](https://github.com/Sebas200702/anidev-v2/commit/426e49875420cf56feff34af4563ca711042b6c6))
- **anime:** show openings and endings as a playlist with artists ([d24ca80](https://github.com/Sebas200702/anidev-v2/commit/d24ca800429d95bee79780d0b48248813fe8b462))
- **anime:** show song covers on the themes playlist ([98f687d](https://github.com/Sebas200702/anidev-v2/commit/98f687dfe7faee7b476cda59a5ef8b8e43703892))
- **db:** episode_source format/provider columns with metadata unique key ([d817834](https://github.com/Sebas200702/anidev-v2/commit/d8178348c2bb2fb9c577f11d1c7e7065bf784ac7)), closes [#1](https://github.com/Sebas200702/anidev-v2/issues/1)
- **media:** serve song covers for music themes ([1a2ae9d](https://github.com/Sebas200702/anidev-v2/commit/1a2ae9d7330fa12868a7936e879e10ca2b954d3b))
- **media:** song covers for the themes playlist ([#193](https://github.com/Sebas200702/anidev-v2/issues/193)) ([55ca4df](https://github.com/Sebas200702/anidev-v2/commit/55ca4df34e26c1f546fe09c22563db9e7d46f386))
- **music:** add store links and audio preview to anime themes ([14c7d85](https://github.com/Sebas200702/anidev-v2/commit/14c7d85e3c37e9993b641e743608dd6e9b6c73e9))
- **music:** credit artists on anime themes ([d58ec50](https://github.com/Sebas200702/anidev-v2/commit/d58ec50d4d4e101df99c8139443f6bc45c73c44c))
- **music:** openings and endings playlist with artists and store links ([#192](https://github.com/Sebas200702/anidev-v2/issues/192)) ([fc869fd](https://github.com/Sebas200702/anidev-v2/commit/fc869fd20b0d4301bb4340f50d4e4408ccad4fae))
- **streaming:** add direct-HLS transport and JKAnime CDN allow-list (.playmudos.com/.ducvomes.com) ([cc918b8](https://github.com/Sebas200702/anidev-v2/commit/cc918b8a376500fbbf28a76f5cb7a15c15b19847))
- **streaming:** add multi-CDN allow-list, dead-source filter, and on-demand lazy-refresh ([1194554](https://github.com/Sebas200702/anidev-v2/commit/1194554f65674920afda5e025d7bb8a582c1bc12))
- **streaming:** add source language metadata, BCP-47 subtitles, SRT-to-VTT proxy, and restore client budget ([50603eb](https://github.com/Sebas200702/anidev-v2/commit/50603ebb602873c7c52c35ed2fbdca1ee3deb4d2))
- **streaming:** signed HLS proxy with unseal port and playlist rewriting ([ba9e210](https://github.com/Sebas200702/anidev-v2/commit/ba9e210b2e6218a0480b9badb0f3c30ee39f99b5)), closes [#3](https://github.com/Sebas200702/anidev-v2/issues/3)

### Bug Fixes

- **anime:** percent-encode detail slugs in tab URLs ([7bee62d](https://github.com/Sebas200702/anidev-v2/commit/7bee62d8e8599404388e71eaa7b4bf7716fc9f0c))
- **anime:** stop serving cached theme lists without covers ([6ba11b2](https://github.com/Sebas200702/anidev-v2/commit/6ba11b2a4e4f6fa56564df72bb6791ebaf3b5a8e))
- **media:** fall back past dead upstream images instead of answering 503 ([33ff094](https://github.com/Sebas200702/anidev-v2/commit/33ff0946ea4ccd66a73c7a763a714c164b8a6576))
- **media:** fall back past dead upstream images instead of answering 503 ([#195](https://github.com/Sebas200702/anidev-v2/issues/195)) ([95e4fac](https://github.com/Sebas200702/anidev-v2/commit/95e4fac0903363b88aa62410ec38f4994409d63a))
- **media:** treat an upstream 403 as a missing image ([8f0eefa](https://github.com/Sebas200702/anidev-v2/commit/8f0eefaa18ff5b6ffc6f305383c7135eb4d756cb))

### Code Refactoring

- **anime:** drop the track progress panel from the detail aside ([fdcbf5e](https://github.com/Sebas200702/anidev-v2/commit/fdcbf5e5a13614005b85065851bf4c97dfb4f033))
- **streaming:** add provider strategy map and mount episode watch page ([974fe4e](https://github.com/Sebas200702/anidev-v2/commit/974fe4eb1276fd45a6d25087077bc70d2bc582f6))

### Styles

- **anime:** container-sized grids for related and cast sections ([6b5b3ba](https://github.com/Sebas200702/anidev-v2/commit/6b5b3ba309616501256b1f91046fd679260d619d))
- **anime:** enlarge store icons on theme rows ([f58af84](https://github.com/Sebas200702/anidev-v2/commit/f58af84f8b7095b315013e1def25bdb93484dbcb))
- **anime:** genre tiles with a glyph per genre in the detail aside ([dcf3e78](https://github.com/Sebas200702/anidev-v2/commit/dcf3e78f44d9c36e0eb29400db066c062ec09abe))
- **anime:** ghost store buttons on theme rows ([8470dd5](https://github.com/Sebas200702/anidev-v2/commit/8470dd5da6cfc92cd50f4fe3d2feeab0a6ba8d3b))
- **anime:** larger song covers and titles on theme rows ([2c7131e](https://github.com/Sebas200702/anidev-v2/commit/2c7131ef8a6448ccd8fc86cfad31b72e38451e3f))
- **anime:** level related posters when relation labels wrap ([e464571](https://github.com/Sebas200702/anidev-v2/commit/e464571e90d2dc4a2e0b036b80eb5bb2c211844e))
- **anime:** mobile hero with score beside poster and full-width actions ([22edd94](https://github.com/Sebas200702/anidev-v2/commit/22edd94485940352e68532f7b5356c593e8cc50e))
- **anime:** responsive anime card with poster chips and status dot ([24a425f](https://github.com/Sebas200702/anidev-v2/commit/24a425f0abe94138a93244d90d9d4d7f68798ca8))
- **anime:** responsive cards, container grids, mobile hero and genre tiles ([#194](https://github.com/Sebas200702/anidev-v2/issues/194)) ([b29ee99](https://github.com/Sebas200702/anidev-v2/commit/b29ee99e0d556b898880d102a9b0149b2e7e58f5))
- **anime:** reveal more of the banner on the mobile hero ([235ad2b](https://github.com/Sebas200702/anidev-v2/commit/235ad2b5e7f5e87991dfc465434da9cc980f160a))
- **anime:** show store logos as larger bare icons ([4c5d3ec](https://github.com/Sebas200702/anidev-v2/commit/4c5d3ec799fa04984d3a7b0251e46d0c57780c70))
- **anime:** tertiary store buttons and no artist avatar on themes ([ede34a5](https://github.com/Sebas200702/anidev-v2/commit/ede34a5605d9d2dd2341e72bf908d523ce4b90f8))
- **anime:** trim store icon size on theme rows ([470e20c](https://github.com/Sebas200702/anidev-v2/commit/470e20cc64fa7ef9e6f1e39b6ca5d76b5892d02d))
- **anime:** use bare Tabler store icons on theme rows ([3e65c96](https://github.com/Sebas200702/anidev-v2/commit/3e65c9679b0a91e2115266d014b517ae5ae9e1e9))
- **anime:** use the official store logos on theme rows ([84f613d](https://github.com/Sebas200702/anidev-v2/commit/84f613dda13ffed1cdc64651774558bf7d395cd2))
- **odd:** drop the extra blank line in the detail page task doc ([c954cfc](https://github.com/Sebas200702/anidev-v2/commit/c954cfc78bd239aa6ac153421ab02f37ab31589a))

## [0.24.0](https://github.com/Sebas200702/anidev-v2/compare/v0.23.0...v0.24.0) (2026-12-08)

### Features

- **anime:** add section icons and decorative illustrations to the detail page ([be3d0b3](https://github.com/Sebas200702/anidev-v2/commit/be3d0b3c2978496a9a835e8d35bf3055918b0e57))
- **anime:** add Watch Now hero action and demote Add to list to secondary ([e59b1a8](https://github.com/Sebas200702/anidev-v2/commit/e59b1a8ae50cf7d975b1ac22340b337c51cfccb9))
- **anime:** animate the synopsis Read more toggle ([99e37c2](https://github.com/Sebas200702/anidev-v2/commit/99e37c22b9e095e56f04c165bae4d389ddec04f6))
- **anime:** cast cards with voice actors and dub-language picker ([#191](https://github.com/Sebas200702/anidev-v2/issues/191)) ([136ebfb](https://github.com/Sebas200702/anidev-v2/commit/136ebfb340bab5c37144529de9562465901d9032))
- **anime:** draw japanese section names behind detail headings ([304f392](https://github.com/Sebas200702/anidev-v2/commit/304f392c919562cfed7f342b2c12b8072a423c1e))
- **anime:** number detail section headings instead of icon tiles ([242c046](https://github.com/Sebas200702/anidev-v2/commit/242c0464904f548db266e753321bba7d20d81fe7))
- **anime:** redesign cast cards as character posters with a pinned voice actor ([4118378](https://github.com/Sebas200702/anidev-v2/commit/41183780b7132030cec551701dc52c1f37ddb70f))
- **anime:** show a star next to the hero score ([e3479b3](https://github.com/Sebas200702/anidev-v2/commit/e3479b35194d261f70bba8484a6ec96b402f2d08))
- **anime:** show every media asset with type filters and paged reveal ([ba18a89](https://github.com/Sebas200702/anidev-v2/commit/ba18a896f064e2b69c8fbb8ff5af9ab527c71b63))
- **anime:** show voice actor portraits and a dub-language picker in the cast ([cdf6d6f](https://github.com/Sebas200702/anidev-v2/commit/cdf6d6f078d0c4537dedb86c241f60b10bdf40a3))
- **anime:** slide tab panels in from the direction of the selected tab ([4771907](https://github.com/Sebas200702/anidev-v2/commit/477190758a5accb4c05ac1a0fbde7eb108a9063a))
- **anime:** slide the tab underline to the selected tab ([7e74631](https://github.com/Sebas200702/anidev-v2/commit/7e7463124f726567e55b9ad3aa58dd38d00b4c19))
- **anime:** split detail page into lazy-loaded tabs ([05d5219](https://github.com/Sebas200702/anidev-v2/commit/05d52191fa61b9d5c0314aac07b1bb43818d6632))
- **anime:** split the detail page into lazy-loaded tabs ([#188](https://github.com/Sebas200702/anidev-v2/issues/188)) ([4da595d](https://github.com/Sebas200702/anidev-v2/commit/4da595d3f3d0de8691da82b84e04f81a329ab413))
- **anime:** stretch up to four related titles across the row ([06327d2](https://github.com/Sebas200702/anidev-v2/commit/06327d21aa6627298efa967c5decc4d6ca05b8af))
- **anime:** tab motion, section headings and hero details ([#190](https://github.com/Sebas200702/anidev-v2/issues/190)) ([019d029](https://github.com/Sebas200702/anidev-v2/commit/019d029bd0aa8dc2bcdd806e37a9b29487d42629))
- **anime:** Watch Now action, full media gallery with filters and tmdb source ([#189](https://github.com/Sebas200702/anidev-v2/issues/189)) ([2b3e282](https://github.com/Sebas200702/anidev-v2/commit/2b3e2824c358bd54c2f7253ee615d47f4ad25c0f))

### Bug Fixes

- **anime:** show media filter chips only in the full gallery ([e7bb026](https://github.com/Sebas200702/anidev-v2/commit/e7bb02663eb3ce3af0d9ba422483e1c6c7fa5c78))
- **anime:** use the shared View all link in the media gallery ([7618af4](https://github.com/Sebas200702/anidev-v2/commit/7618af48f4ccc9af74a4c656fc48b74424cb0c0b))
- **media:** accept tmdb as a media source ([e82ee99](https://github.com/Sebas200702/anidev-v2/commit/e82ee99ec8018f53ccfc32f491651f214972609d))
- **user:** use a real plus icon on the Add to list button ([0a8f3b4](https://github.com/Sebas200702/anidev-v2/commit/0a8f3b4931ddb2de26454e18a5f79a990f78f959))

### Tests

- **e2e:** match the anime detail spec to the seeded characters and staff ([79b85a4](https://github.com/Sebas200702/anidev-v2/commit/79b85a478feb5d4711367bf462537fd438800fcd))
- **shared:** cover the SSRF address guard and the image viewer view state ([ce200fe](https://github.com/Sebas200702/anidev-v2/commit/ce200fe92c29b0aacf7fbf42765d2a5590275c4a))
- cover client scripts for the viewer, list, share, carousel, toolbar and showcase ([0f5ebfc](https://github.com/Sebas200702/anidev-v2/commit/0f5ebfcb03987854493e37ea7b09f73e8481a394))
- **user:** keep the add-to-list script spec independent of the submit label markup ([327240f](https://github.com/Sebas200702/anidev-v2/commit/327240f5046c4f00a060a2a755e795af652ad11e))

### Styles

- **anime:** anchor the voice actor in a cast card footer ([1877235](https://github.com/Sebas200702/anidev-v2/commit/1877235515ddca12173ff61854b49849e6e705ed))
- **anime:** brand role badge and a deeper fade on cast posters ([ab47c4e](https://github.com/Sebas200702/anidev-v2/commit/ab47c4e2e160244e72e2bcd095ff6e968cc4af27))
- **anime:** larger staff portraits with a brand border ([2d8148d](https://github.com/Sebas200702/anidev-v2/commit/2d8148daf09c7d56633f187b054927f91b4d06d0))
- **anime:** shrink the japanese heading backdrop ([ee02cef](https://github.com/Sebas200702/anidev-v2/commit/ee02cefdc8daa1c1979cba8eed9e61acaf1856aa))

### Documentation

- **anime:** log detail tabs and gallery feature ([12ddbea](https://github.com/Sebas200702/anidev-v2/commit/12ddbeafa02742a4f6a676e1064ddc720b49df97))
- **anime:** log hero logo revert ([8b48617](https://github.com/Sebas200702/anidev-v2/commit/8b4861707ae931820a9e8553294117ce16145a50))
- **anime:** record media gallery commit ([a84d9bb](https://github.com/Sebas200702/anidev-v2/commit/a84d9bb35b119cdb3be8e202bf19141fe51dcaa6))

## [0.23.0](https://github.com/Sebas200702/anidev-v2/compare/v0.22.0...v0.23.0) (2026-12-08)

### Features

- **anime:** media gallery as a hole-free bento grid ([#186](https://github.com/Sebas200702/anidev-v2/issues/186)) ([bdd0410](https://github.com/Sebas200702/anidev-v2/commit/bdd04104f7b87053533e904d9af928e82a311c17))
- **anime:** render media gallery as hole-free bento grid ([29ce369](https://github.com/Sebas200702/anidev-v2/commit/29ce369d349221833c9948aaa472778f5502014d))
- **shared:** add image viewer dialog with zoom, rotate and download ([bb79e96](https://github.com/Sebas200702/anidev-v2/commit/bb79e96acd6ebf9d85c9b67273f2cd19182151bc))
- **shared:** image viewer dialog with zoom, rotate and download ([#185](https://github.com/Sebas200702/anidev-v2/issues/185)) ([969f177](https://github.com/Sebas200702/anidev-v2/commit/969f177436b44f919e77d38a7322089edd883fa8))

### Bug Fixes

- **media:** charge strict rate limit only on cache misses ([0862325](https://github.com/Sebas200702/anidev-v2/commit/0862325050efe6c7b0a51b945715404e0c33f81a))
- **media:** charge the strict rate limit only on cache misses ([#187](https://github.com/Sebas200702/anidev-v2/issues/187)) ([5ed5724](https://github.com/Sebas200702/anidev-v2/commit/5ed5724205de06df1b4d578e67f9f1efce3bc9b3))

### Tests

- **anime:** drop specs for the removed splitGalleryMedia helper ([2fccbf0](https://github.com/Sebas200702/anidev-v2/commit/2fccbf0ba8a5ff8e0d96b016f2d0b2e6e146c1bc))
- **shared:** cover the image viewer gestures and download ([bc051bc](https://github.com/Sebas200702/anidev-v2/commit/bc051bcb8ac54640d2a823f7ab558eec243a9c56))

## [0.22.0](https://github.com/Sebas200702/anidev-v2/compare/v0.21.3...v0.22.0) (2026-12-08)

### Features

- **anime:** compose full detail page with list actions and progress ([1d884c8](https://github.com/Sebas200702/anidev-v2/commit/1d884c8aad73e0e536df7dc90bb94a9177cc78f3))
- **anime:** compose the detail page with related works and layout polish ([#184](https://github.com/Sebas200702/anidev-v2/issues/184)) ([20a6f76](https://github.com/Sebas200702/anidev-v2/commit/20a6f7623f6dc7bdbffb71224dc49a52f99aaeb8))
- **anime:** detail page components, fixtures and showcase entries ([66ad073](https://github.com/Sebas200702/anidev-v2/commit/66ad073df68a9b74fecd5f911a9b2b85e24fd26d))
- **anime:** detail page components, fixtures and showcase entries ([#183](https://github.com/Sebas200702/anidev-v2/issues/183)) ([924f4f8](https://github.com/Sebas200702/anidev-v2/commit/924f4f88f7c41b6a91f88c3f760da13b73ca78fe))
- **anime:** detail page data and per-user list state ([#181](https://github.com/Sebas200702/anidev-v2/issues/181)) ([3ec7a8d](https://github.com/Sebas200702/anidev-v2/commit/3ec7a8df05c6aaed99736870bef7d8ded8eb3125))
- **anime:** expose aired, duration, source, rank and producer id in full details ([18d7d19](https://github.com/Sebas200702/anidev-v2/commit/18d7d194d18bc462a8cc1a8aa832cc47ab656ae9))
- **anime:** load detail page sections and per-user list state ([9dec960](https://github.com/Sebas200702/anidev-v2/commit/9dec960022c8b4eb6067b58fa8c42a7a78efb50b))
- **anime:** render related works as anime cards ([e1cdc00](https://github.com/Sebas200702/anidev-v2/commit/e1cdc009d731a0b5ece5947fc09182f41b78f34e))
- **user:** add-to-list, track-progress and share button components ([282b415](https://github.com/Sebas200702/anidev-v2/commit/282b41579221a2c9cc7e38cba5ee44ee464e03d8))
- **user:** add-to-list, track-progress and share components ([#182](https://github.com/Sebas200702/anidev-v2/issues/182)) ([7832e6c](https://github.com/Sebas200702/anidev-v2/commit/7832e6cc0881692d5f3c317031bd3532d0e33600))

### Bug Fixes

- **anime:** feed the detail page the new AnimeDetails props ([079a4e2](https://github.com/Sebas200702/anidev-v2/commit/079a4e28f0577dc82a49124b8eeccb487dbaefec))
- **anime:** pass InfraError code before message in detail sections test ([533bb1e](https://github.com/Sebas200702/anidev-v2/commit/533bb1e3dcd7f290d0798390a24036aa837e17fd))
- **anime:** polish detail page layout and section density ([af595c1](https://github.com/Sebas200702/anidev-v2/commit/af595c19ca0c1d3210e1893b9fc9eb68c872cdb2))

### Documentation

- **anime:** detail page spec, roadmap and feature log ([e8cbb11](https://github.com/Sebas200702/anidev-v2/commit/e8cbb11039e28147b9c7e19dccb843c1f3354206))
- **anime:** log detail page visual audit fixes ([b3b7893](https://github.com/Sebas200702/anidev-v2/commit/b3b7893508e34501646f81b11a68d123b175bec4))

## [0.21.3](https://github.com/Sebas200702/anidev-v2/compare/v0.21.2...v0.21.3) (2026-12-08)

### Bug Fixes

- **auth:** route session profile via userService and require session on logout ([7f0c8e3](https://github.com/Sebas200702/anidev-v2/commit/7f0c8e3b161fc5fb7d0cfdef31b9df726b9b55f7))
- **cache:** validate payloads with schema and reject 2xx null data ([8024702](https://github.com/Sebas200702/anidev-v2/commit/8024702de5ac4e10bc2986bdbe987160572e4e2e))

### Documentation

- **odd:** record completed tasks for remaining audit issues ([98b7da0](https://github.com/Sebas200702/anidev-v2/commit/98b7da0a09aeb35c6235dcd05f508489f97d9a33))

### Code Refactoring

- **arch:** remove cross-domain repo imports and shared-to-middleware CSP inversion ([13502b9](https://github.com/Sebas200702/anidev-v2/commit/13502b9bf4d1edae1119f7da5e0f50c26f5c919e))

## [0.21.2](https://github.com/Sebas200702/anidev-v2/compare/v0.21.1...v0.21.2) (2026-12-08)

### Bug Fixes

- resolve open SonarQube code smells ([d83f85a](https://github.com/Sebas200702/anidev-v2/commit/d83f85afadc2b9b828548719c4221c157faec3f1))

### Code Refactoring

- **test:** share cache and media-url mocks, dedupe astro aliases ([6136df3](https://github.com/Sebas200702/anidev-v2/commit/6136df3e60b359db626450070fca436578cc942f))

## [0.21.1](https://github.com/Sebas200702/anidev-v2/compare/v0.21.0...v0.21.1) (2026-12-08)

### Bug Fixes

- **test:** close anime-media-service describe block and isolate search-intent import ([e00af06](https://github.com/Sebas200702/anidev-v2/commit/e00af06384f5e3619421c60da2eef1c93c303bce))

### Code Refactoring

- **test:** share createUserRouteCaller helper to clear SonarCloud duplication ([f63eae5](https://github.com/Sebas200702/anidev-v2/commit/f63eae57775e23be45085d2923b980ec70984b91))
- **test:** share TEST_ENV helper to eliminate duplicated env mocks ([dbb40ac](https://github.com/Sebas200702/anidev-v2/commit/dbb40ac91d3bf74693b84e95147aed903bb1e070))

### Tests

- **coverage:** add carousel/lists/watch-progress routes and repository tests ([3880613](https://github.com/Sebas200702/anidev-v2/commit/3880613016fc7d3559e9295a6333ad13ccbb0d77))
- **schemas:** cover 9 response schemas and stop mocking them as z.any() ([45eea88](https://github.com/Sebas200702/anidev-v2/commit/45eea880c29301d4b8c3c382f6122de08dae54f6))
- **services:** assert filters, realistic rows and withStaleCache wiring ([80c5fa9](https://github.com/Sebas200702/anidev-v2/commit/80c5fa9e08e6711a29c2cd4929b9a467f2178ec0))

## [0.21.0](https://github.com/Sebas200702/anidev-v2/compare/v0.20.6...v0.21.0) (2026-12-08)

### Features

- **producer:** count manga publisher and imprint roles in details ([28e1d0e](https://github.com/Sebas200702/anidev-v2/commit/28e1d0e14639f0479f72d35e56e056067e2782f5)), closes [#166](https://github.com/Sebas200702/anidev-v2/issues/166)

### Bug Fixes

- **anime:** correct staff/music mappers, future years, search intent and LIKE escaping ([7583e7e](https://github.com/Sebas200702/anidev-v2/commit/7583e7ea15dda65bc545ae5b5a0d6f719e69a23e)), closes [#155](https://github.com/Sebas200702/anidev-v2/issues/155)
- **db:** add missing FK onDelete rules and junction/trigram indexes ([68c2ac4](https://github.com/Sebas200702/anidev-v2/commit/68c2ac4418a4d97c6c982e184b08d13a7dc92812)), closes [#166](https://github.com/Sebas200702/anidev-v2/issues/166)
- **media:** validate Range, strict path parsing and placeholder caching ([88f572a](https://github.com/Sebas200702/anidev-v2/commit/88f572a0a77a68ba2464a73597ccf134ac3b840b)), closes [#158](https://github.com/Sebas200702/anidev-v2/issues/158)
- **parental:** enforce the safe floor on anime, manga, music, characters and producers ([9e7d218](https://github.com/Sebas200702/anidev-v2/commit/9e7d2186893239d498f4a971b2cc33b62db0857b)), closes [#148](https://github.com/Sebas200702/anidev-v2/issues/148)
- **people:** escape LIKE wildcards in containsPattern ([f56c8e1](https://github.com/Sebas200702/anidev-v2/commit/f56c8e13dc50057cc1486e2d38199326b83605c8)), closes [#166](https://github.com/Sebas200702/anidev-v2/issues/166)
- **user:** delete the S3 object actually replaced and clear avatarKey on PATCH ([36fd88b](https://github.com/Sebas200702/anidev-v2/commit/36fd88b9a9067aca43252eee7fae8786fce20297)), closes [#166](https://github.com/Sebas200702/anidev-v2/issues/166)
- **web:** validate anime ids, add 404 page, a11y and SEO metadata fixes ([6349f50](https://github.com/Sebas200702/anidev-v2/commit/6349f50f832d90a05bebc9fe83cdef1d3a49fdc0)), closes [#165](https://github.com/Sebas200702/anidev-v2/issues/165)

### Performance Improvements

- **anime:** join genre tables only when filtering by genre ([814c6f8](https://github.com/Sebas200702/anidev-v2/commit/814c6f88f2e3dddfe05d6236e7abf634ab3096f8)), closes [#166](https://github.com/Sebas200702/anidev-v2/issues/166)

### Code Refactoring

- **anime:** move resolveAnimePage into domains/anime/utils barrel ([08a1ab9](https://github.com/Sebas200702/anidev-v2/commit/08a1ab99f770e5cdc88a3ff412d6b888d6ae040b))
- **ssr:** extract shared resolveAnimePage helper for anime detail routes ([d34cdf6](https://github.com/Sebas200702/anidev-v2/commit/d34cdf63cb353b9690783c1f7fcb42c07a58ef27))

### Tests

- **db:** accept anime_producer_producer_id_idx in planner assertion ([8155e28](https://github.com/Sebas200702/anidev-v2/commit/8155e283be76ed7e2f5c679446aaefaf4e483590))

## [0.20.6](https://github.com/Sebas200702/anidev-v2/compare/v0.20.5...v0.20.6) (2026-12-08)

### Bug Fixes

- **catalogs:** harden manga, music and sitemap queries ([ddf0a7e](https://github.com/Sebas200702/anidev-v2/commit/ddf0a7ee1c493c9ac8cfcfce0380ccc764880607))
- **infra:** harden docker, CI gating and prod-clone script ([9833412](https://github.com/Sebas200702/anidev-v2/commit/983341256079a3d15b5838b7a0f9b6c08bc353a3))

### Continuous Integration

- **deploy:** stop checking out the workflow_run ref ([9ebd173](https://github.com/Sebas200702/anidev-v2/commit/9ebd173c98c9df32a186c41bfc79348bede9ee6a))

## [0.20.5](https://github.com/Sebas200702/anidev-v2/compare/v0.20.4...v0.20.5) (2026-12-08)

### Bug Fixes

- **user:** harden user lists and watch-progress writes ([a388971](https://github.com/Sebas200702/anidev-v2/commit/a3889717ccfb05fc1be4c3b00d71dc130f8bd10b)), closes [#152](https://github.com/Sebas200702/anidev-v2/issues/152) [#166](https://github.com/Sebas200702/anidev-v2/issues/166)

## [0.20.4](https://github.com/Sebas200702/anidev-v2/compare/v0.20.3...v0.20.4) (2026-12-08)

### Bug Fixes

- **media:** stop SSRF via redirects/IPv6/DNS, bound fetch size, drop inline SVG ([1cedeaa](https://github.com/Sebas200702/anidev-v2/commit/1cedeaa41877e3f8630760cf1f147cd8d34d7db2)), closes [#161](https://github.com/Sebas200702/anidev-v2/issues/161)
- **middleware:** harden rate-limit, CSP, readiness and OAuth link CSRF ([83158e5](https://github.com/Sebas200702/anidev-v2/commit/83158e5da74ca9578e4a353bb585e0a9298233ba)), closes [#154](https://github.com/Sebas200702/anidev-v2/issues/154) [#162](https://github.com/Sebas200702/anidev-v2/issues/162)
- **observability:** scrub PII in Sentry and logs, stop health Sentry spam ([c225487](https://github.com/Sebas200702/anidev-v2/commit/c22548718712c58c6de33acbbd219ee244ff529b)), closes [#163](https://github.com/Sebas200702/anidev-v2/issues/163)
- **showcase:** block javascript: URIs, CSS injection and malformed JSON controls ([87436f7](https://github.com/Sebas200702/anidev-v2/commit/87436f70d435f7dbf28f0c785083cf177951355d)), closes [#160](https://github.com/Sebas200702/anidev-v2/issues/160)

## [0.20.3](https://github.com/Sebas200702/anidev-v2/compare/v0.20.2...v0.20.3) (2026-12-08)

### Bug Fixes

- **cache:** resilient redis, db timeouts, atomic LRU disk store ([8367e8c](https://github.com/Sebas200702/anidev-v2/commit/8367e8cf347badd1cc61b282c214e42cda22d98f))
- **user:** accept one-word names, private owner cache, resendable avatar ([ecb12dc](https://github.com/Sebas200702/anidev-v2/commit/ecb12dc6ab5c44f70f5c094e4a6b3cf313a1a10b))

### Code Refactoring

- **media:** parallelize stat and unlink in disk-store eviction ([c7240a8](https://github.com/Sebas200702/anidev-v2/commit/c7240a84faf2b86ebd2513b2211b220f455730c3))

## [0.20.2](https://github.com/Sebas200702/anidev-v2/compare/v0.20.1...v0.20.2) (2026-12-08)

### Bug Fixes

- **http:** keep repeated query keys and reject malformed JSON bodies ([f9da3b3](https://github.com/Sebas200702/anidev-v2/commit/f9da3b30b07e4d2d45ee67a0b25a7d08ef38fd74))
- **validation:** coerce query params safely and cap ids at int32 ([70e0ecc](https://github.com/Sebas200702/anidev-v2/commit/70e0ecc37f6e006c5c2a7285129ed071e205049f))

## [0.20.1](https://github.com/Sebas200702/anidev-v2/compare/v0.20.0...v0.20.1) (2026-12-08)

### Bug Fixes

- **auth:** map Better Auth codes before status and surface OAuth/auth errors ([92c33d3](https://github.com/Sebas200702/anidev-v2/commit/92c33d3dce6e5d37f3eb10fd1d8ebdce62ef7668))
- **auth:** stop leaking session token and cache GET /api/auth/session ([9239f65](https://github.com/Sebas200702/anidev-v2/commit/9239f65cea3015fc0c64ab5fa059df645ce7fab9))

### Styles

- **changelog:** format v0.20.0 release notes for Biome 2.6 ([e7e8088](https://github.com/Sebas200702/anidev-v2/commit/e7e8088d0be9ed22e2f00707b70d0f792000a42e))

### Continuous Integration

- **release:** format CHANGELOG.md with Biome before the release commit ([8517077](https://github.com/Sebas200702/anidev-v2/commit/8517077bf4666e06bf4f19161e4e28377f0506af))
- re-run checks after merging master ([dcfe762](https://github.com/Sebas200702/anidev-v2/commit/dcfe762b94349332d3d2a32a9b17adeb2a840bd2))
- **release:** run the lockfile's Biome binary instead of bunx ([1ec4d64](https://github.com/Sebas200702/anidev-v2/commit/1ec4d643459ad0add24d572cac214342af9d03f0))

## [0.20.0](https://github.com/Sebas200702/anidev-v2/compare/v0.19.2...v0.20.0) (2026-11-22)

### Features

- **db:** add character_external table for real character ids ([01f35c1](https://github.com/Sebas200702/anidev-v2/commit/01f35c15e06ab4fb28191c481c336e83865063b1))

### Continuous Integration

- re-run checks after merging master ([1c0d443](https://github.com/Sebas200702/anidev-v2/commit/1c0d44311298b62cdcce767622650d530e4fec15))

### Styles

- **changelog:** format release notes for Biome 2.6 ([e1cb983](https://github.com/Sebas200702/anidev-v2/commit/e1cb983b11b41ef70100a7b792d9d495df8778b9))

## [0.19.2](https://github.com/Sebas200702/anidev-v2/compare/v0.19.1...v0.19.2) (2026-11-22)

### Bug Fixes

- **deploy:** Align Docker Bun version with lockfile ([13f9067](https://github.com/Sebas200702/anidev-v2/commit/13f9067d6071b72cd413550c3c5cf9a7adde6dd5))

### Continuous Integration

- **deps:** align Bun version with lockfile format ([d8b6801](https://github.com/Sebas200702/anidev-v2/commit/d8b680163afb173085e2f9d22bb8bb6441a0c5e3))

## [0.19.1](https://github.com/Sebas200702/anidev-v2/compare/v0.19.0...v0.19.1) (2026-11-22)

### Bug Fixes

- **ci:** correct release tag probe, serialize :latest, scope deploy key ([4cea640](https://github.com/Sebas200702/anidev-v2/commit/4cea64008541a51c1c8ea4622bc650cd529b6bec))

### Continuous Integration

- **release:** write CHANGELOG and version back to master ([eee59d1](https://github.com/Sebas200702/anidev-v2/commit/eee59d112c3db75855049362ce74816a55eec2f5))

## [0.19.0](https://github.com/Sebas200702/anidev-v2/compare/v0.18.0...v0.19.0) (2026-11-22)

### Features

- **anime:** add media list and detail endpoints ([8764b14](https://github.com/Sebas200702/anidev-v2/commit/8764b14b9b0374935462de7087c2ed01a44e41c2))
- **anime:** add music list and detail endpoints ([4f5be80](https://github.com/Sebas200702/anidev-v2/commit/4f5be800a01b490aba5f44003db28f745ca06224))
- **design-tokens:** dark editorial system with Kode Mono, Nunito Sans and hard buttons ([b3f2361](https://github.com/Sebas200702/anidev-v2/commit/b3f2361ea678ebc5c55c2ba6e726cc02b857d03e))
- **search:** add music and characters catalogs ([9afaae8](https://github.com/Sebas200702/anidev-v2/commit/9afaae8bf3ac3004b0c1b4d349e308a2afe4249a))
- **search:** match music and characters by anime title ([e26bb07](https://github.com/Sebas200702/anidev-v2/commit/e26bb079b36e51ea839e10e0c7dcfb4cf198cea5))

### Bug Fixes

- **anime:** align /full media proxy index with /media resolver ([9ad120c](https://github.com/Sebas200702/anidev-v2/commit/9ad120c3056654ddee515df957bf869df9dff6ca)), closes [#135](https://github.com/Sebas200702/anidev-v2/issues/135)
- **anime:** sort anime list with nulls last ([e47141b](https://github.com/Sebas200702/anidev-v2/commit/e47141bdab64dd4cd66f5d79ec76520482e842fd))
- **deps:** alinea astro con master (7.3.8) para el deploy de Vercel ([5b9944c](https://github.com/Sebas200702/anidev-v2/commit/5b9944cd238fe9c4ff8866000bb18e9647d69f95))
- **deps:** better-auth 1.7.14 y undici 8.12.3 para el gate de audit ([92eedbb](https://github.com/Sebas200702/anidev-v2/commit/92eedbbb14522dbb599aca4a585ac645cf7601ad))
- **design-tokens:** accent text uses editorial-ink and the light accent passes contrast ([2152cba](https://github.com/Sebas200702/anidev-v2/commit/2152cba363ec77eb5e7cfa421564406366cb7eda))
- **media:** schemas de imagen aceptan rutas origin-relative ([c7232d5](https://github.com/Sebas200702/anidev-v2/commit/c7232d56a4049120a08a7940886604d3f50b0eba))
- **media:** Serve image URLs origin-relative to satisfy img-src 'self' ([6be6f1a](https://github.com/Sebas200702/anidev-v2/commit/6be6f1a8558aa07d8206b5d57ad60e47365af2b5))
- **middleware:** key rate limit on visitor IP and raise media bucket to 300/min ([f975239](https://github.com/Sebas200702/anidev-v2/commit/f975239b29217d4b8c29544d45eff12b58f4dc54))

### Code Refactoring

- **docs:** move openspec specs to docs/specs, drop openspec changes ([69b939d](https://github.com/Sebas200702/anidev-v2/commit/69b939d82acd95c246b43e95c3b57438037b417a))

### Continuous Integration

- **release:** crea la GitHub Release automatica al hacer push de tag v* ([906909d](https://github.com/Sebas200702/anidev-v2/commit/906909d05e6673093f97e320a943b3d5643ac7ab))
- **release:** cut releases automatically on merge to master ([3ca82c7](https://github.com/Sebas200702/anidev-v2/commit/3ca82c78fdb97fbdd8d9a3e75e272bcf04711da2))

### Tests

- **e2e:** character pick espera avatar relativo /media/ ([5767b36](https://github.com/Sebas200702/anidev-v2/commit/5767b36aae1ac5ce7bf903f849387a6ba20add08))

### Documentation

- **agents:** replace SDD methodology with ODD + RDD ([fb75e0e](https://github.com/Sebas200702/anidev-v2/commit/fb75e0ea162346d9633fbad385c9207007f63c52))
- **openspec:** propose design-system-editorial change ([54da662](https://github.com/Sebas200702/anidev-v2/commit/54da66220d607a34fdb8f1d8888e6d14541a7888))
- **research:** add Tatakai reference study for AniDev evolution ([d3fd5f6](https://github.com/Sebas200702/anidev-v2/commit/d3fd5f619b596b421ecc62743837688dadee9467))
- **storage:** MinIO como backend de producción y su ruta de despliegue ([1abfe07](https://github.com/Sebas200702/anidev-v2/commit/1abfe0711975b0f92ada8647602586416cdd7ec2))
- point architecture/readme/roadmap to ODD + docs/specs ([01e584b](https://github.com/Sebas200702/anidev-v2/commit/01e584ba4470a6bfbfe4388a64098c34c19da55e))

## [0.18.0](https://github.com/Sebas200702/docs-hackathon/compare/v0.17.0...v0.18.0) (2026-10-25)

### ⚠ BREAKING CHANGES

- **user:** PATCH/POST de perfil rechaza avatares con URL externa
  arbitraria (400 VALIDATION_ERROR).

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>

### Features

- **config:** S3_* opcionales todo-o-nada e isStorageEnabled ([131b226](https://github.com/Sebas200702/docs-hackathon/commit/131b226cd81a31599990b48f36ec61cb333f73ef))
- **errors:** STORAGE_NOT_CONFIGURED/UNSUPPORTED_MEDIA_TYPE y CSP con origen de storage ([60a81b9](https://github.com/Sebas200702/docs-hackathon/commit/60a81b9430e8a5938b4a9f9cd86c088e4eb76ab4))
- **storage:** cliente S3 perezoso con put, delete y URL pública ([e05dc5e](https://github.com/Sebas200702/docs-hackathon/commit/e05dc5e0e3bd5ca392ca7c858b21a543767cc09a))
- **user:** bucket de rate limit para subidas y allowlist de avatar ([7fbff83](https://github.com/Sebas200702/docs-hackathon/commit/7fbff83c52ebbf9f9c627fb9ade23ca949aabd1b))
- **user:** columnas banner, avatar_key y banner_key; banner en el DTO ([dc4801d](https://github.com/Sebas200702/docs-hackathon/commit/dc4801d77a97dfb45b31f9542054842aaabc412e))
- **user:** processProfileImage con sharp (formato real, EXIF, crop, WebP) ([65ea4a9](https://github.com/Sebas200702/docs-hackathon/commit/65ea4a9dccda1c29c8b62a1d3dfddc03d08d68a3))
- **user:** profileImageService para subida, picks de galería y reset ([35b81a4](https://github.com/Sebas200702/docs-hackathon/commit/35b81a4ef3808654f74dc95a9cfd52493b9842b0))
- **user:** readImageUpload multipart acotado a 5 MiB con crop validado ([e4a6939](https://github.com/Sebas200702/docs-hackathon/commit/e4a6939877f12e07a243c45e31afb098c177af5b))
- **user:** rutas PUT/DELETE de avatar y banner y picks de galería ([ac338ed](https://github.com/Sebas200702/docs-hackathon/commit/ac338ed7fe11e740a5813212322503bad0dc2860))

### Bug Fixes

- **config:** S3_FORCE_PATH_STYLE estricto y salida del wait de MinIO en CI ([20cec98](https://github.com/Sebas200702/docs-hackathon/commit/20cec988e7661fa4a5aba2733295feae41106d56))

## [0.17.0](https://github.com/Sebas200702/docs-hackathon/compare/v0.16.0...v0.17.0) (2026-10-25)

### Features

- **auth:** codigos PROVIDER_NOT_CONFIGURED (404) y ACCOUNT_EXISTS_USE_PASSWORD (409) ([de24b20](https://github.com/Sebas200702/docs-hackathon/commit/de24b2044ca662d651ad08420302f9a6bbcc26f6))
- **auth:** credenciales opcionales de Google (ambas o ninguna) ([20feeb6](https://github.com/Sebas200702/docs-hackathon/commit/20feeb6b1222133392d0113859cbd5eb723ae546))
- **auth:** GET /api/auth/sign-in/google, /callback/google y /link/google ([5e6a20c](https://github.com/Sebas200702/docs-hackathon/commit/5e6a20cf0985169db16c34023c3d2bf020879313))
- **auth:** profileStatus en GET /api/auth/session para el onboarding ([76abe4c](https://github.com/Sebas200702/docs-hackathon/commit/76abe4cb465344dbf53f6536ddbaf6967c0c1278))
- **auth:** proveedor Google condicional, sin linking implicito y perfil inicial ([f5420a8](https://github.com/Sebas200702/docs-hackathon/commit/f5420a879386a738ab0a7256a3572ea21962255f))
- **auth:** sanitizeCallbackURL contra open redirect ([d2fa461](https://github.com/Sebas200702/docs-hackathon/commit/d2fa461658e59bbf270b4230491d8d411f1e0707))
- **user:** esquema de escritura de preferencias del perfil ([572d27e](https://github.com/Sebas200702/docs-hackathon/commit/572d27eab9d4df75f2da0208f9572060441deeda))
- **user:** PATCH /api/user/:userId/preferences (solo el dueno) ([346a078](https://github.com/Sebas200702/docs-hackathon/commit/346a078f128231865e3027e0175b56873bafe020))
- **user:** repositorio de existencia de ids de catalogo para preferencias ([a27b64a](https://github.com/Sebas200702/docs-hackathon/commit/a27b64a7a916d8756c24f313c327e72b9cf89119))
- **user:** servicio de preferencias con politica de dueno y validacion de ids ([e6c6eb9](https://github.com/Sebas200702/docs-hackathon/commit/e6c6eb99d9e97759ec71a8dbbceea41d642076e1))

## [0.16.0](https://github.com/Sebas200702/docs-hackathon/compare/v0.15.0...v0.16.0) (2026-10-24)

### Features

- **db:** indices inversos de reparto/staff/voces/artistas y trigram de nombres ([b1dcf35](https://github.com/Sebas200702/docs-hackathon/commit/b1dcf356a38ae0dd4a271028fa9f9ba510ed92f2))
- **music:** scope interno artistIds en la lista de musica ([d5e2e42](https://github.com/Sebas200702/docs-hackathon/commit/d5e2e4256c7a0e07ae84ebaaba8f1b7f507832ce))
- **people:** alias [@people](https://github.com/people), errores 404 y rutas publicas ([f65b791](https://github.com/Sebas200702/docs-hackathon/commit/f65b7910318bd9c6267ee77ab650db4132648366))
- **people:** esquemas, tipos y mappers de personajes y personas ([93f7d53](https://github.com/Sebas200702/docs-hackathon/commit/93f7d53bceef279458d60021e8821020957e0090))
- **people:** GET /api/characters, /:malId y /:malId/appearances ([4ae6636](https://github.com/Sebas200702/docs-hackathon/commit/4ae663659f14ad3733012a5b7615e9461f998ad4))
- **people:** GET /api/people, /:malId, /:malId/voices, /credits y /music ([3329da9](https://github.com/Sebas200702/docs-hackathon/commit/3329da96ff9940279f227512f1d84c2a779571ce))
- **people:** repositorios de busqueda, perfil y apariciones de personajes ([809f594](https://github.com/Sebas200702/docs-hackathon/commit/809f594530b0e464e1853b97614dbad7ae93d6df))
- **people:** repositorios de busqueda, perfil, voces y creditos de personas ([9b9f81c](https://github.com/Sebas200702/docs-hackathon/commit/9b9f81c57dbbfbf1654cb23b314c4cef3f52eaa5))

## [0.15.0](https://github.com/Sebas200702/docs-hackathon/compare/v0.14.0...v0.15.0) (2026-10-24)

### Features

- **anime:** filtro producer/producerRole en /api/anime ([3df2766](https://github.com/Sebas200702/docs-hackathon/commit/3df2766e0bbbb12b77d86f629a0d9a68aa641954))
- **manga:** scope interno producerId en la lista de manga ([1df7f8f](https://github.com/Sebas200702/docs-hackathon/commit/1df7f8fb8b723303713e39bec3336d4ef6f20a31))
- **producer:** aliases @producer/[@seo](https://github.com/seo) y error PRODUCER_NOT_FOUND (404) ([30aed56](https://github.com/Sebas200702/docs-hackathon/commit/30aed568ef3d04c3689ad8cc53dd44715ee442fa))
- **producer:** esquemas, tipos y prefijos de cache ([6de4357](https://github.com/Sebas200702/docs-hackathon/commit/6de4357bc0d74f0e1bb619b2691df966e0e3c5ee))
- **producer:** GET /api/producers, /:malId, /:malId/anime y /:malId/manga ([bed2f06](https://github.com/Sebas200702/docs-hackathon/commit/bed2f06de855f69f131ef6327856cd2c737a68b6))
- **producer:** repositorios de lista y detalle con conteo por rol ([0b9dda1](https://github.com/Sebas200702/docs-hackathon/commit/0b9dda159150c4936c30d8a35dcaff3b2628f96c))
- **producer:** servicios de lista, detalle y obras con cache ([1706736](https://github.com/Sebas200702/docs-hackathon/commit/170673644a426c3cf59df51574ad4faeff5adbc5))
- **seo:** builders puros de urlset y sitemapindex ([a81d1c8](https://github.com/Sebas200702/docs-hackathon/commit/a81d1c83e2ccfa88880540b34116727dd2d57276))
- **seo:** GET /sitemap.xml, /sitemaps/:file y /robots.txt ([da7dbf9](https://github.com/Sebas200702/docs-hackathon/commit/da7dbf98b76788971f9389ad177d0963d3969a04))
- **seo:** registro de segmentos y servicio de sitemap con cache ([29e4517](https://github.com/Sebas200702/docs-hackathon/commit/29e45174d838e6b5aa893f2ef921896b81645916))
- **seo:** repositorio del sitemap con piso parental safe ([6125b06](https://github.com/Sebas200702/docs-hackathon/commit/6125b06d643426df420b0a32e87605b012722e87))
- **seo:** sitemaps, robots.txt y /api/producers como rutas publicas ([7a8c3e0](https://github.com/Sebas200702/docs-hackathon/commit/7a8c3e00ba81c479618bbb4e6c5a08c6ecfbc3e9))

## [0.14.0](https://github.com/Sebas200702/docs-hackathon/compare/v0.13.0...v0.14.0) (2026-10-24)

### Features

- **anime:** el reparto descarta personajes con nombre provisional ([2929507](https://github.com/Sebas200702/docs-hackathon/commit/2929507ddf0f54a81f97a9821ef66ef3208a4980))
- **manga:** reparto con voz en el detalle y GET /api/manga/:malId/full ([fa431ba](https://github.com/Sebas200702/docs-hackathon/commit/fa431ba1d2bde173b4563ad171e87e56297c7f7b))
- **search:** GET /api/search con type=anime|manga ([0160c89](https://github.com/Sebas200702/docs-hackathon/commit/0160c897dd75bd002cbbe8bc198382e5b0e7db2e))

### Bug Fixes

- **scripts:** clone-prod sin credencial local embebida ([13f3cec](https://github.com/Sebas200702/docs-hackathon/commit/13f3cec201f899bc1b905124bf36f04481e3b0a5))

## [0.13.0](https://github.com/Sebas200702/anidev-v2/compare/v0.12.0...v0.13.0) (2026-10-24)

### Features

- **user:** relational lists and watch progress (Etapa 3A) ([af2fc5f](https://github.com/Sebas200702/anidev-v2/commit/af2fc5f5698b37fb7c7e89471728858ec03eee51))

## [0.12.0](https://github.com/Sebas200702/anidev-v2/compare/v0.11.0...v0.12.0) (2026-10-22)

### Features

- **anime:** expone los ids de AniList y ANN en los external ids ([25db332](https://github.com/Sebas200702/anidev-v2/commit/25db332c80653fc53086acf47cba1b7466c46ae1))
- **anime:** favoritos, miembros y companias con rol en el detalle ([b215363](https://github.com/Sebas200702/anidev-v2/commit/b21536388a1ce9957dd0cbd89c64a03bd9ac0ca2))
- **anime:** id de TMDB en los external ids ([6a7825f](https://github.com/Sebas200702/anidev-v2/commit/6a7825fbfaffa7eb48f67636787d837b07d39abf))
- **manga:** busqueda por sinonimos, test de integracion y arquitectura ([d94e3f7](https://github.com/Sebas200702/anidev-v2/commit/d94e3f71cfe2e381015b185eaf11990049b59ce6))
- **manga:** dominio de obra impresa (manga, novela, one-shot) con API ([ca06b37](https://github.com/Sebas200702/anidev-v2/commit/ca06b379c1e15ae45ef9e1aa0c0b503c186253ae))
- **music:** expose store links (externals) in the music detail ([1fee688](https://github.com/Sebas200702/anidev-v2/commit/1fee688e2c9d4cb2d5fc9659a6cfaf4c33e0ac7b))
- **music:** theme number and episode range in the anime detail ([75c0f0d](https://github.com/Sebas200702/anidev-v2/commit/75c0f0dccaa281481034743f2d66a5e3ce56dbe0))

### Bug Fixes

- **media:** episode media reads episode_media, not episode_source ([0557637](https://github.com/Sebas200702/anidev-v2/commit/0557637568cb8e95ac20cd92771510649e546e08))

## [0.11.0](https://github.com/Sebas200702/anidev-v2/compare/v0.10.0...v0.11.0) (2026-10-18)

### Features

- **anime:** episode item and detail mappers ([ba8727e](https://github.com/Sebas200702/anidev-v2/commit/ba8727e725724bef5537b3ec14c2a4262f62f8bb))
- **anime:** episode list and detail schemas and types ([edba2ce](https://github.com/Sebas200702/anidev-v2/commit/edba2cedd53dc78f9fb8824d22b6f672d931f9f3))
- **anime:** episode thumbnail link and alt text on every item ([22ccf40](https://github.com/Sebas200702/anidev-v2/commit/22ccf401782647a2a4e06eb2a5a87bafbb2ea189))
- **anime:** EPISODE_NOT_FOUND domain error mapped to 404 ([20f418d](https://github.com/Sebas200702/anidev-v2/commit/20f418de49bf68652282cb599b1791a150071337))
- **anime:** episodes cache keyed by page and episode number ([a4ab0a3](https://github.com/Sebas200702/anidev-v2/commit/a4ab0a3432c7e635121d91eec4401bb6be161a8a))
- **anime:** episodes repository with page, count and detail ([5cad3dd](https://github.com/Sebas200702/anidev-v2/commit/5cad3dd803994b0f8135e4b1e0dd793dd44b8202))
- **anime:** episodes service with stale cache and not-found checks ([33dde37](https://github.com/Sebas200702/anidev-v2/commit/33dde376e23f7544c6dfd28fcee5be12dad727ae))
- **anime:** GET /api/anime/:malId/episodes list and detail routes ([c9e1a15](https://github.com/Sebas200702/anidev-v2/commit/c9e1a1507485a5bfe99359bd7f7f58d7acbdfa84))

### Bug Fixes

- **media:** serve episode thumbnails through the image pipeline ([92bf6e6](https://github.com/Sebas200702/anidev-v2/commit/92bf6e601e0c1d6470aa2e913d24c0eeed6f7967))

## [0.10.0](https://github.com/Sebas200702/anidev-v2/compare/v0.9.0...v0.10.0) (2026-10-18)

### Features

- **catalog:** coverage columns on anime plus anilist_id ([8e3fcd0](https://github.com/Sebas200702/anidev-v2/commit/8e3fcd0ec2f629cdd92409b2f2f02477009cdc71))
- **catalog:** role discriminator on anime_producer (studio|licensor|producer) ([a459de9](https://github.com/Sebas200702/anidev-v2/commit/a459de9f24fab4254a56afaad1804c8db1c3ec4a))
- **media:** source and priority columns so variants can be ordered ([6631148](https://github.com/Sebas200702/anidev-v2/commit/663114805ed458fee18dc6d848071c0f41acbb00))

### Bug Fixes

- **anime:** related-anime projection selects coverage columns ([2755d6d](https://github.com/Sebas200702/anidev-v2/commit/2755d6d6e9ab878eece85852199837c6647e8110))
- **media:** restore uniqueness as (entity, media_type, src) ([7ab6ed6](https://github.com/Sebas200702/anidev-v2/commit/7ab6ed68015e4fd9dc468c0d3df5737e4422f70c))
- **media:** size and source fallback so real assets beat the placeholder ([a928558](https://github.com/Sebas200702/anidev-v2/commit/a928558a54a8595cb1803280f0a4bd00b7d5b17f))

## [0.9.0](https://github.com/Sebas200702/anidev-v2/compare/v0.8.0...v0.9.0) (2026-10-15)

### Features

- **search:** unified results route with genre and keyword search ([426f0f7](https://github.com/Sebas200702/anidev-v2/commit/426f0f705d547e39b188220e3cfe02f6557880c2))

### Bug Fixes

- **ci:** environment-stable client budget gate and DSN build-arg ([b01f7d2](https://github.com/Sebas200702/anidev-v2/commit/b01f7d23545db742cb0619bbf929fe883f69ffef))
- **e2e:** drop forced Origin/Sec-Fetch-Site headers breaking subresources ([7a92571](https://github.com/Sebas200702/anidev-v2/commit/7a9257160f4585363a230662e67ae4f4333c3382))
- **e2e:** never bake a Sentry DSN into e2e builds ([e98b12c](https://github.com/Sebas200702/anidev-v2/commit/e98b12c5b84c87e8c0ba060ff0baa97aaaa57c85))
- **lint:** apply formatter to namespaced key assertions ([7694107](https://github.com/Sebas200702/anidev-v2/commit/76941071cacbc66ca8aa1cc24a0bdef04d361a2d))
- **tests:** namespace-aware redis key assertions in stale-serve suites ([844ea36](https://github.com/Sebas200702/anidev-v2/commit/844ea3614225eb91566d31737382054915115ed1))

## [0.8.0](https://github.com/Sebas200702/anidev-v2/compare/v0.7.0...v0.8.0) (2026-10-15)

### Features

- **a11y:** single-h1 contract on home, showcase and anime pages ([3344192](https://github.com/Sebas200702/anidev-v2/commit/334419246c335ad0bff18282e442d4eca642f571))
- **anime:** add showcase entries and fixtures ([f34003e](https://github.com/Sebas200702/anidev-v2/commit/f34003e228488200056526ef2b8561526d1fcea4))
- **anime:** concurrent list+count and synonym EXISTS search ([ff1555e](https://github.com/Sebas200702/anidev-v2/commit/ff1555e8a712f85e0cf42895beebebd28767d463))
- **anime:** persist full-details degraded provenance across cache hits ([cfb988e](https://github.com/Sebas200702/anidev-v2/commit/cfb988eb40998226886616045622d74523d427f0))
- **anime:** set-based carousel eligibility and batched fan-out ([e684ac4](https://github.com/Sebas200702/anidev-v2/commit/e684ac49c4dc33a448a0e1a0304a306277a3d793))
- **cache:** canonical list-cache keys via stable stringify ([d2d9863](https://github.com/Sebas200702/anidev-v2/commit/d2d9863e5b5e6078cda89b9ec6c18d5fd8539620))
- **db:** add D.2 indexes, profile uniqueness and junction cascades ([8a3ce38](https://github.com/Sebas200702/anidev-v2/commit/8a3ce38a248f33d540c721ff1ae6a34b7d3a1328))
- **deploy:** packaging cleanup and production-only runtime image ([b952766](https://github.com/Sebas200702/anidev-v2/commit/b952766efc2746fff447325cebfe330de5bf36aa))
- **deps:** drizzle 0.45.4, vitest 4.1.12, better-auth 1.6.33 ([29c97b8](https://github.com/Sebas200702/anidev-v2/commit/29c97b84724fb3c96fbaeac2183d1b6b6620be0b))
- **e2e:** harden harness and expand coverage ([f53eac8](https://github.com/Sebas200702/anidev-v2/commit/f53eac8a0f6087bf41c01be6077314ffa1c5237e))
- **media:** cache optimized images on bounded disk LRU ([70c160f](https://github.com/Sebas200702/anidev-v2/commit/70c160f379467cbaa468165521cd4fbc4f65b58b))
- **media:** stream raw media with Range/206 and no tmpdir cache ([1fbffe4](https://github.com/Sebas200702/anidev-v2/commit/1fbffe462e45f1dd6ef367fa7924e1a48571bcab))
- **obs:** request-scoped access logs and PII redaction ([a31eee5](https://github.com/Sebas200702/anidev-v2/commit/a31eee5131dca1bb0efcd4789a0ebbe94af765c6))
- **platform:** decouple media image utils and close hardening pass ([8c678ee](https://github.com/Sebas200702/anidev-v2/commit/8c678ee1341883035d221cb8146d11c551f4f0b8))
- **platform:** harden auth/media/user paths and normalize error handling ([100c48b](https://github.com/Sebas200702/anidev-v2/commit/100c48ba598e1ee9f6e63e20998c73dcbd7792f6))
- **quality:** coverage thresholds and navigable-url/sentry branch tests ([159c7d6](https://github.com/Sebas200702/anidev-v2/commit/159c7d64e22e98c5d3c93a824929352cd689bb08))
- **search:** atomic search-history record with per-user lock ([e934b4a](https://github.com/Sebas200702/anidev-v2/commit/e934b4af40de63cddd630d575b22754fac44d2c4))
- **security:** audit gate with reviewed allowlist and renovate policy ([2d220e5](https://github.com/Sebas200702/anidev-v2/commit/2d220e58b66af1b16546e2ab5085993b96e235bc))
- **showcase:** add the /showcase route and drop card-preview ([76cee18](https://github.com/Sebas200702/anidev-v2/commit/76cee18535de632ee9e5c3c6b593e1c4542d0bfb))
- **showcase:** add the playground UI and the shared entries ([dfaece9](https://github.com/Sebas200702/anidev-v2/commit/dfaece986ef83fead9419dcc0572bd5ec9898917))
- **showcase:** add the registry contract and prop resolution ([f35cdec](https://github.com/Sebas200702/anidev-v2/commit/f35cdecf05e9fe1f3d6de3fa911270c9a7d3f1cb))
- **ui:** replace Toolbar island with vanilla controller ([ddf01db](https://github.com/Sebas200702/anidev-v2/commit/ddf01db8d70126d33d1ea88a15fa91faf262ce8a))

### Bug Fixes

- **lint:** expand compound assignment flagged by noAssignInExpressions ([5569882](https://github.com/Sebas200702/anidev-v2/commit/55698826fc46dc01b217ae2e5cea50c57ca41966))

## [0.7.0](https://github.com/Sebas200702/anidev-v2/compare/v0.6.0...v0.7.0) (2026-08-19)

### Features

- **anime:** add showcase entries and fixtures ([f34003e](https://github.com/Sebas200702/anidev-v2/commit/f34003e228488200056526ef2b8561526d1fcea4))
- **showcase:** add the /showcase route and drop card-preview ([76cee18](https://github.com/Sebas200702/anidev-v2/commit/76cee18535de632ee9e5c3c6b593e1c4542d0bfb))
- **showcase:** add the playground UI and the shared entries ([dfaece9](https://github.com/Sebas200702/anidev-v2/commit/dfaece986ef83fead9419dcc0572bd5ec9898917))
- **showcase:** add the registry contract and prop resolution ([f35cdec](https://github.com/Sebas200702/anidev-v2/commit/f35cdecf05e9fe1f3d6de3fa911270c9a7d3f1cb))

## [0.6.0](https://github.com/Sebas200702/anidev-v2/compare/v0.5.0...v0.6.0) (2026-08-19)

### Features

- **anime:** add carousel, anime card and the home page container ([9400ff6](https://github.com/Sebas200702/anidev-v2/commit/9400ff6a9e1eb7fbea47be78d06a72029c3e1a12))
- **anime:** add featured carousel data slice ([e930adb](https://github.com/Sebas200702/anidev-v2/commit/e930adb47e8f3bec2848f27b99605170cffa78df))
- **shared:** add app shell with header, footer and toolbar island ([e1c98c9](https://github.com/Sebas200702/anidev-v2/commit/e1c98c992461c9cf419c6bb93dabb46603e1fcde))
- **styles:** add editorial token layer and five button variants ([f85cc55](https://github.com/Sebas200702/anidev-v2/commit/f85cc55ebda312fa266dbe7c45d811fe97caf96a))

### Bug Fixes

- **docker:** pin dragonfly threads and memory for local dev ([3d3b976](https://github.com/Sebas200702/anidev-v2/commit/3d3b976fa25c40f7e100e0ca0fd0d9a1cc9202ca))

## [0.5.0](https://github.com/Sebas200702/anidev-v2/compare/v0.4.0...v0.5.0) (2026-08-17)

### Features

- **anime:** add fail-closed safe parental floor to catalog search ([4459cf0](https://github.com/Sebas200702/anidev-v2/commit/4459cf0c130a156506a320a516c8b2626b790aea))
- **anime:** add season/score filters and deterministic sort to list query ([4d508fb](https://github.com/Sebas200702/anidev-v2/commit/4d508fbafdbbb1942f386fdc45acae9172bd5869))
- **anime:** extend search filters schema with season, score range, sort ([4db3507](https://github.com/Sebas200702/anidev-v2/commit/4db3507a6a821a76cf80bb1896d6703addf5c2a7))
- **anime:** index-backed pg_trgm free-text search and relevance sort ([357b608](https://github.com/Sebas200702/anidev-v2/commit/357b608b0cf0a38c8ffafb15131b13f78de79d6c))
- **anime:** map advanced filters and default sort in anime-filters mapper ([8efb329](https://github.com/Sebas200702/anidev-v2/commit/8efb329b4d623d3b3409cec2416b344a1f0f7137))
- **db:** add db:migrate:prod to target environments via env files ([2ea7419](https://github.com/Sebas200702/anidev-v2/commit/2ea7419e6b1c29cf16ae8b838f7c905605a3b32a))
- **http:** add responseSchema validation to withErrorHandling ([ea631a5](https://github.com/Sebas200702/anidev-v2/commit/ea631a59a22ed28d00c12d777c06be400db04c5a))
- **search:** add search-history routes and wire recording on anime list ([c93daec](https://github.com/Sebas200702/anidev-v2/commit/c93daecfca2cbd49147782858b3385f34f5982ee))
- **search:** cross-domain per-user search history unit ([bcc72cd](https://github.com/Sebas200702/anidev-v2/commit/bcc72cd29bb48a5e761bf0716839e749a70703fc))

### Bug Fixes

- **anime:** guard mapExternalIds against a missing external-ids row ([5eef34c](https://github.com/Sebas200702/anidev-v2/commit/5eef34c30153d565ccba292adb8d9fce71588595))
- apply CodeRabbit auto-fixes ([fd8a094](https://github.com/Sebas200702/anidev-v2/commit/fd8a094f4332798ac6dd5c77759c50db735239a6))
- **ci:** reference Postgres password from CI secret instead of hardcoding ([a7ce6ed](https://github.com/Sebas200702/anidev-v2/commit/a7ce6ed870ec5bfe54d70c291ec4fdb0fe26bc7a))
- **db:** rebaseline migrations so a fresh database migrates cleanly ([8a76193](https://github.com/Sebas200702/anidev-v2/commit/8a7619313cf9d34b86aed707240f6b70556d5b96))
- **music:** validate id param in getMusicSchema ([01c9843](https://github.com/Sebas200702/anidev-v2/commit/01c98437f155ec6b72be30b79ed6197604efe533))
- **user:** apply valid write-endpoint review findings ([de3ae9e](https://github.com/Sebas200702/anidev-v2/commit/de3ae9e1a29a3e9c6f863e8338465fce4e3f04b8))
- **user:** tighten avatar response schema and document wrapper 500 ([495b469](https://github.com/Sebas200702/anidev-v2/commit/495b469c5bd58d79cee86fffe30bdff7b14e5f55))

## [0.5.0](https://github.com/Sebas200702/anidev-v2/compare/v0.4.0...v0.5.0) (2026-08-16)

### Features

- **anime:** extend search filters schema with season, score range, sort ([4db3507](https://github.com/Sebas200702/anidev-v2/commit/4db3507fee63af84c5c574d1ff8acf7d3dc4b5b2))
- **anime:** map advanced filters and default sort in anime-filters mapper ([8efb329](https://github.com/Sebas200702/anidev-v2/commit/8efb329cf1f30e51c866ac8d33b87cb0d4b9d6d5))
- **anime:** add season/score filters and deterministic sort to list query ([4d508fb](https://github.com/Sebas200702/anidev-v2/commit/4d508fb1b0d18a40cb25bc4bcbf8e7bda99e0f17))
- **anime:** add fail-closed safe parental floor to catalog search ([4459cf0](https://github.com/Sebas200702/anidev-v2/commit/4459cf02a4a5c0eebcb13d8a12f0d7e8910a4f76))
- **anime:** index-backed pg_trgm free-text search and relevance sort ([357b608](https://github.com/Sebas200702/anidev-v2/commit/357b6084ba2d3b2e4b1b5ae0d99c2f739b221bbf))
- **anime:** prove list cache isolates parental variants, never per-user ([5d3c51c](https://github.com/Sebas200702/anidev-v2/commit/5d3c51c0b3f7b6cec36e4e1d4020d112e2e8e54b))
- **search:** cross-domain per-user search history unit ([bcc72cd](https://github.com/Sebas200702/anidev-v2/commit/bcc72cdca0c12a2e1d0947db58eac9f1d8f9c3b6))
- **search:** add search-history routes and wire recording on anime list ([c93daec](https://github.com/Sebas200702/anidev-v2/commit/c93daecdfa0a1b0d4e5b1e9d4485eb1f5d27a1c6))
- **http:** add responseSchema validation to withErrorHandling ([ea631a5](https://github.com/Sebas200702/anidev-v2/commit/ea631a5c2b2ae2f76bf8a5fcd67c9d25d2d2d2f5))
- **db:** add db:migrate:prod to target environments via env files ([2ea7419](https://github.com/Sebas200702/anidev-v2/commit/2ea7419d5f5f04a4ef0c8eb0e30d4e77e7e76b11))

### Bug Fixes

- **anime:** guard mapExternalIds against a missing external-ids row ([5eef34c](https://github.com/Sebas200702/anidev-v2/commit/5eef34c8b6de418b1e5b98d42fbe58e2a5c75e6f))
- **db:** rebaseline migrations so a fresh database migrates cleanly ([8a76193](https://github.com/Sebas200702/anidev-v2/commit/8a7619357cbf2a7c115556abfbc88b2e2c93f534))
- **music:** validate id param in getMusicSchema ([01c9843](https://github.com/Sebas200702/anidev-v2/commit/01c9843f33c1566e41ab35a213466b038d7a7f42))
- **user:** tighten avatar response schema and document wrapper 500 ([495b469](https://github.com/Sebas200702/anidev-v2/commit/495b46957a29c393b183d1d915fbf66a4e6e53f1))
- **ci:** reference Postgres password from CI secret instead of hardcoding ([a7ce6ed](https://github.com/Sebas200702/anidev-v2/commit/a7ce6edc7d49e64b9e463d423e5aafbd10d8748a))

## [0.4.0](https://github.com/Sebas200702/anidev-v2/compare/v0.3.0...v0.4.0) (2026-08-10)

### Features

- implement type-safe environment variable validation using Zod and update .env.local.example ([f4e3d38](https://github.com/Sebas200702/anidev-v2/commit/f4e3d38729c982ebc1cb5ebd53d91792983dd4db))
- **user:** add identity reverse mappers for create and patch ([1a6bf61](https://github.com/Sebas200702/anidev-v2/commit/1a6bf61e0f8c67f82c9163d8f125a32f8ffbb778))
- **user:** add POST /api/user and PATCH /api/user/:userId with auth gate ([3d665a1](https://github.com/Sebas200702/anidev-v2/commit/3d665a165e22e9080d85abc1d34d0d1877056d5e))
- **user:** add profile repository create and update methods ([bdbcf64](https://github.com/Sebas200702/anidev-v2/commit/bdbcf6470094c8be031cf94287ff6a43b8b8a10b))
- **user:** add profile write schemas and service param types ([e6b2de9](https://github.com/Sebas200702/anidev-v2/commit/e6b2de9b95a9a1626e3edd073d10665781cb0585))
- **user:** add profile write service methods and conflict error ([feb5229](https://github.com/Sebas200702/anidev-v2/commit/feb522917d9c26745b999d4cb194fcfa67e3c03a))
- **user:** add userProfileCache.invalidate for write paths ([c3c6e6f](https://github.com/Sebas200702/anidev-v2/commit/c3c6e6f3f8ef55a05aa59a8b0f3d94777c3fff68))

### Bug Fixes

- **user:** apply valid write-endpoint review findings ([4c1174a](https://github.com/Sebas200702/anidev-v2/commit/4c1174a62718097741835d73442be96362b48d51))

## [0.3.0](https://github.com/Sebas200702/anidev-v2/compare/v0.2.4...v0.3.0) (2026-08-09)

### Features

- **api:** public readiness endpoint probing db and cache ([3397453](https://github.com/Sebas200702/anidev-v2/commit/3397453d7b0dfe430f74f9e2843059452b069c28))
- **api:** surface stale reads via x-stale header ([c352714](https://github.com/Sebas200702/anidev-v2/commit/c3527142ef76d1670693ad2709deed417c257a1b))
- **cache:** add stale-serve fallback with withStaleCache ([22f15cc](https://github.com/Sebas200702/anidev-v2/commit/22f15cce5355ecc846efdd6a964d80ee85402d4b))
- **domains:** adopt stale-serve in cache-first services ([bb57e8d](https://github.com/Sebas200702/anidev-v2/commit/bb57e8da117e7ed5270c2dbcb36d46aebb02e96b))
- **monitoring:** capture browser errors via client Sentry SDK ([448ea5e](https://github.com/Sebas200702/anidev-v2/commit/448ea5ee1ff4d16450781e1901d5d6d8ad3b20c0))
- **ui:** render service-unavailable view on infra errors ([1f5f059](https://github.com/Sebas200702/anidev-v2/commit/1f5f059ca506701c0db34fe43ccac0ce3174e2d6))

### Bug Fixes

- **errors:** report every handled error to monitoring with status-based severity ([23f3f8b](https://github.com/Sebas200702/anidev-v2/commit/23f3f8be674b46b460ca1670af603603fed885dd))
- **http:** attach validated without spreading route context ([c4a90d7](https://github.com/Sebas200702/anidev-v2/commit/c4a90d7abf8dd0d697758daceb9a853340245156))
- **http:** pipe API route errors through the app logger ([0af61a6](https://github.com/Sebas200702/anidev-v2/commit/0af61a6a9f7417a34d53cc1f5225854c06c06c46))
- **media:** respond 400 for malformed media paths ([dad4a17](https://github.com/Sebas200702/anidev-v2/commit/dad4a17c621744bec93dd88251cc6c1f1d6b931c))
- **shared:** map infra errors to 503 and expose code in envelope ([7335173](https://github.com/Sebas200702/anidev-v2/commit/7335173315be6f001786a0c67fd0983ef2d9c927))
- **tests:** update mock paths after module-unit-folder merge ([cf19b2d](https://github.com/Sebas200702/anidev-v2/commit/cf19b2d643100a4941621c4af929b85550e58761))

### [0.2.4](https://github.com/Sebas200702/anidev-v2/compare/v0.2.3...v0.2.4) (2026-08-09)

### Features

- implement runtime environment variable validation using Zod schema ([cb7c36b](https://github.com/Sebas200702/anidev-v2/commit/cb7c36bd8fc66b014c4a7886b326d72b99c26124))
- implement Zod-based environment variable validation and document design system accessibility requirements ([e96f975](https://github.com/Sebas200702/anidev-v2/commit/e96f975b8d303b9d087f23b68168ace64984efae))

## [0.2.3](https://github.com/Sebas200702/anidev-v2/compare/v0.2.2...v0.2.3) (2026-08-09)

### [0.2.2](https://github.com/Sebas200702/anidev-v2/compare/v0.2.1...v0.2.2) (2026-08-08)

### Bug Fixes

- **monitoring:** Emit explicit Sentry event from health check endpoint ([9b40265](https://github.com/Sebas200702/anidev-v2/commit/9b402659eb234f468fcec715f98d48d797759723))

### [0.2.1](https://github.com/Sebas200702/anidev-v2/compare/v0.2.0...v0.2.1) (2026-08-08)

### Bug Fixes

- **monitoring:** Initialize Sentry before API requests via middleware ([1ea8567](https://github.com/Sebas200702/anidev-v2/commit/1ea856737b31d296b475bda0c3bcc54178d2d541))

## [0.2.0](https://github.com/Sebas200702/anidev-v2/compare/v0.1.3...v0.2.0) (2026-08-08)

### Features

- **api:** Add public health check endpoint with info logging ([7a81bf2](https://github.com/Sebas200702/anidev-v2/commit/7a81bf29898502613f5c54a5797f6f21385daef7))

### [0.1.3](https://github.com/Sebas200702/anidev-v2/compare/v0.1.2...v0.1.3) (2026-08-07)

### Bug Fixes

- **db:** Break circular import between auth-schema and auth-relations ([735e0fc](https://github.com/Sebas200702/anidev-v2/commit/735e0fc41671b821a3aaf9a8ee43862d782dbbbc))

### [0.1.2](https://github.com/Sebas200702/anidev-v2/compare/v0.1.1...v0.1.2) (2026-08-07)

### Bug Fixes

- **ci:** Pass ASTRO_ADAPTER=bun build-arg to Docker workflows ([6619c8b](https://github.com/Sebas200702/anidev-v2/commit/6619c8b7bde21b8c780b7860d7664c16faf04684))

### [0.1.1](https://github.com/Sebas200702/anidev-v2/compare/v0.1.0...v0.1.1) (2026-08-07)

### Bug Fixes

- **anime:** Annotate explicit return types on cached queries ([181a7cb](https://github.com/Sebas200702/anidev-v2/commit/181a7cbaf863a7b268be76275ddbe4db3ad294a4))
- **auth:** Use Zod 4 top-level z.email validator ([6d86427](https://github.com/Sebas200702/anidev-v2/commit/6d864273cf728bef3f8b567ed91b82562b712e51))
- **media:** Add typed EmptyImageError for empty buffers ([e7c3379](https://github.com/Sebas200702/anidev-v2/commit/e7c33791f8b73e0ded8e7fe1bdefed38e489a553))
- **media:** Drop non-null assertion in music media mapping ([594004d](https://github.com/Sebas200702/anidev-v2/commit/594004da80a979ad6ae38f1ed3f1f4f721d89867))
- **media:** Type the resolved media variable explicitly ([7aba7f3](https://github.com/Sebas200702/anidev-v2/commit/7aba7f3e477bbebecf96a625fcc53bf919f7230e))
- **user:** Parse favorite/watch list ids with explicit radix ([2beace5](https://github.com/Sebas200702/anidev-v2/commit/2beace5b76a9d2bb9ebb051e79831c6718e8f4da))

## 0.1.0 (2026-08-07)

### Features

- add profile schema to define user profile structure ([77055ca](https://github.com/Sebas200702/anidev-v2/commit/77055cac23c35dc5c8decbcfcac7f9aade0f580c))
- **anime:** add anime filters and response schema ([8bb2a13](https://github.com/Sebas200702/anidev-v2/commit/8bb2a132c5439500ff0407e67c72ba7b7911b681))
- **anime:** add anime list repository with filtering and counting functionality ([3400958](https://github.com/Sebas200702/anidev-v2/commit/3400958ed32e8cf0059eb5127f8854c697642eb9))
- **anime:** add getMediaByAnimeIds function to retrieve media by multiple anime IDs ([4ec52b5](https://github.com/Sebas200702/anidev-v2/commit/4ec52b526fbf8deff8ed91b7b09758e59828220a))
- **anime:** add mapper function for anime card data ([ce72add](https://github.com/Sebas200702/anidev-v2/commit/ce72addefc9ac010278d67c5fe23574fa6511fd1))
- **anime:** add mapper function for anime filters ([8d1f73b](https://github.com/Sebas200702/anidev-v2/commit/8d1f73b891bca104c963c75c1f54f4d993e53da5))
- **anime:** add mapping function for anime list to card conversion ([234e717](https://github.com/Sebas200702/anidev-v2/commit/234e71705dd32d7137401cdf3c3b01b43bcbe223))
- **anime:** define types for anime filters and list response ([6732cda](https://github.com/Sebas200702/anidev-v2/commit/6732cdac025b32a2496cf70997a8ed30a3c9277d))
- **anime:** Enhance media handling in anime mapping ([33e27da](https://github.com/Sebas200702/anidev-v2/commit/33e27dade68a4db093d84e7de4d9d37c4a815d58))
- **anime:** implement anime list caching functionality ([56175f8](https://github.com/Sebas200702/anidev-v2/commit/56175f85f42200297d47c85b43c5ae63fa185ec0))
- **anime:** implement anime list service with caching and media retrieval ([d3f8206](https://github.com/Sebas200702/anidev-v2/commit/d3f8206506779d2b82c87f9e67e99f58e04af482))
- **anime:** implement domain repositories services and schemas ([5268c6b](https://github.com/Sebas200702/anidev-v2/commit/5268c6b3d1d97b1f36224379175eea97ba4ab9a5))
- **anime:** implement GET endpoint for anime list with validation and error handling ([335bc00](https://github.com/Sebas200702/anidev-v2/commit/335bc00ebaba6b08d4834655aea8484189272213))
- **anime:** update anime card schema to include genres and fix alt text property ([21750c4](https://github.com/Sebas200702/anidev-v2/commit/21750c4fc8b7cb46a21a429564c4fc11b3bd5c31))
- **anime:** update anime mapper for new fields ([df8801f](https://github.com/Sebas200702/anidev-v2/commit/df8801f192b87b69a03a8d5fc1d03b9f42ed5651))
- **api:** add anime music auth and proxy endpoints ([fc3286b](https://github.com/Sebas200702/anidev-v2/commit/fc3286b795d66d7f15a489844103a41088eeba65))
- **auth:** Add auth domain with explicit session routes ([d590de4](https://github.com/Sebas200702/anidev-v2/commit/d590de43c761982d56e5a58b5e25c8ceaec505f2))
- **auth:** add session middleware ([0554157](https://github.com/Sebas200702/anidev-v2/commit/0554157b5a8b31860bb2578596bf2701d8e89468))
- **auth:** switch Better Auth adapter to pg provider ([20c9b17](https://github.com/Sebas200702/anidev-v2/commit/20c9b17e3e73045b924d0898552a4e27d3339d6f))
- **cache:** add AnimeList key prefix to cache configuration ([3b22567](https://github.com/Sebas200702/anidev-v2/commit/3b225670ca5338eae482d3782e2f8ce7733eb8df))
- **cache:** move to ioredis with graceful degradation ([017aa7c](https://github.com/Sebas200702/anidev-v2/commit/017aa7c943b48b62693b9661a2781746d70626ba))
- **config:** use dynamic baseUrl for configuration ([e6b90d9](https://github.com/Sebas200702/anidev-v2/commit/e6b90d954320b2d0427cf9b3189f0274ac3a2787))
- **core:** add shared auth db cache and error infrastructure ([ac0c944](https://github.com/Sebas200702/anidev-v2/commit/ac0c944e522c6cca88a31477f0351aa0f83e2c59))
- **db:** degrade repositories to mappable AppError ([3a0773c](https://github.com/Sebas200702/anidev-v2/commit/3a0773cd1bb27502d70f2daa6fa7b120474398b8))
- **db:** migrate schemas to PostgreSQL pg-core ([5f17a79](https://github.com/Sebas200702/anidev-v2/commit/5f17a79f5a902e4ef3959544040d7d66aad58e88))
- **env:** add APP_BASE_URL to environment configuration and update README ([8d8a0ed](https://github.com/Sebas200702/anidev-v2/commit/8d8a0ed837883d389b96871fdddade5730a6743f))
- **image:** add source option to OptimizeOptions and normalizeOptimizeOptions function ([580e6cf](https://github.com/Sebas200702/anidev-v2/commit/580e6cf84bb4830c83b65b6a86067cf0df77ba36))
- **infra:** add rustrak-ui dashboard service ([5c8b2c2](https://github.com/Sebas200702/anidev-v2/commit/5c8b2c285675c565e1963e621e447d38daa1db45))
- **infra:** run the app in Docker under a preview profile ([d96adac](https://github.com/Sebas200702/anidev-v2/commit/d96adac30861379e029788e318a5c9df6f0a4e79))
- **infra:** support standalone Bun adapter for Docker preview ([30d732b](https://github.com/Sebas200702/anidev-v2/commit/30d732b0fb25440e1b940f8dee8fd594d9c7bfaa))
- **media:** Cache resolved raw media src ([98dbe01](https://github.com/Sebas200702/anidev-v2/commit/98dbe01ffa576b8f5da1a72a9606d1ba58d5489d))
- **media:** introduce media domain and route ([6b568da](https://github.com/Sebas200702/anidev-v2/commit/6b568dabcfd501a1ceae1895537faf72f1968013))
- **monitoring:** store pino logs in rustrak via enableLogs ([1cb86ab](https://github.com/Sebas200702/anidev-v2/commit/1cb86ab7d78596ddd33939872b9f0fad581fd6e4))
- **monitoring:** wire Sentry SDK at runtime via Astro integration ([ab5b7b7](https://github.com/Sebas200702/anidev-v2/commit/ab5b7b7ec8bf258a549e3d8fea3b9001ae7f77e5))
- **music:** Add GET /api/music paginated list endpoint ([c39360b](https://github.com/Sebas200702/anidev-v2/commit/c39360bb1b0d71cb79fbcf64ce1212ef6802c39f))
- **music:** Add list repository and batch artist lookup ([cd084b8](https://github.com/Sebas200702/anidev-v2/commit/cd084b8a068b2dcdffdfe56d8928f7d99ffd78bc))
- **music:** Add list schemas, mappers, and cache layer ([77e1bd2](https://github.com/Sebas200702/anidev-v2/commit/77e1bd26ccaa0610eb9f800f2c0e84e90af2a010))
- **music:** implement domain repositories services and schemas ([150bbfb](https://github.com/Sebas200702/anidev-v2/commit/150bbfbb0324c8064c7373855a45333e39fd406d))
- **music:** update music API schema ([de9c712](https://github.com/Sebas200702/anidev-v2/commit/de9c7122ebbbe9157ad150db6aa7c05a440c0cd9))
- **skills:** Add UI/UX Pro Max skill and update barrel best practices ([4db6e10](https://github.com/Sebas200702/anidev-v2/commit/4db6e10c8c1b54d1f98d4b6bda5bb497eaaa16fd))
- **tooling:** Harden agent lifecycle with Vitest/TDD, CI gate, and SemVer releases ([b6ad9ae](https://github.com/Sebas200702/anidev-v2/commit/b6ad9aecf6e0a47713d4e7715adc42fecfe90be0))
- **ui:** add app layout media components and anime pages ([01c30e7](https://github.com/Sebas200702/anidev-v2/commit/01c30e7a2920a56d268814e687c1ef15e051380a))
- **user:** add user domain and API endpoints ([f80ec08](https://github.com/Sebas200702/anidev-v2/commit/f80ec08bfed8c71d00daccebe6ed16150271e3ba))

### Bug Fixes

- **anime-list:** normalize query string to lowercase for consistent filtering, fixes _⚠️ Potential issue_ | _🟡 Minor_ ([6deaa6b](https://github.com/Sebas200702/anidev-v2/commit/6deaa6bae21bbd705f5102c004e7040f97564563)), closes [#14](https://github.com/Sebas200702/anidev-v2/issues/14)
- **anime/mappers:** include optional query in mapAnimeFilters output, fixes [#3](https://github.com/Sebas200702/anidev-v2/issues/3) ([c28d653](https://github.com/Sebas200702/anidev-v2/commit/c28d653b9c9591de377296287f91b531c752c3a1))
- **anime/repositories:** preserve genreless anime using leftJoin , fixes [#4](https://github.com/Sebas200702/anidev-v2/issues/4) ([5d7e0f6](https://github.com/Sebas200702/anidev-v2/commit/5d7e0f6423415a59319e0e5d9816b4d73c50be47))
- **anime/repositories:** use selectDistinc to retain anime without genres, fixes [#5](https://github.com/Sebas200702/anidev-v2/issues/5) ([b453ae0](https://github.com/Sebas200702/anidev-v2/commit/b453ae0a1afca0d914156ac00d293efd2dcfa370))
- **anime/schemas:** enforce integer constraints on pagination and year fields in animeFiltersParamsSchema, fixes [#11](https://github.com/Sebas200702/anidev-v2/issues/11) ([2f8c340](https://github.com/Sebas200702/anidev-v2/commit/2f8c340b42eed8e3d191778fbefa20d685b6231e))
- **anime/schemas:** update animeFiltersParamsSchema to use z.coerce for number fields ([f536a8a](https://github.com/Sebas200702/anidev-v2/commit/f536a8ac160d264cdf7c5653aff2c8543171d3b8))
- **api:** handle zod validation errors in middleware, fixes [#6](https://github.com/Sebas200702/anidev-v2/issues/6) ([96179ee](https://github.com/Sebas200702/anidev-v2/commit/96179eeef3611c78622dbb4e21ee01f34d01d2d5))
- **api:** refactor anime list filter logic to use buildAnimeListFilters for cleaner query handling ([40c3e1e](https://github.com/Sebas200702/anidev-v2/commit/40c3e1e27e411aeacdc95cc40335c3678ec3de17))
- **api:** update GET handler to use animeListRequestSchema and correct query parameter access ([cac08b3](https://github.com/Sebas200702/anidev-v2/commit/cac08b315f8a23d1c9d4cb8c918ba2cb86fde1f2))
- **cache:** connect at bootstrap and handle client errors ([035d7ba](https://github.com/Sebas200702/anidev-v2/commit/035d7ba48cbbcc206e48101ac6a76ecc4455943d))
- **cache:** handle initial connect rejection gracefully ([52b2228](https://github.com/Sebas200702/anidev-v2/commit/52b2228cb75123943036f289fdfaaaaa35de9cba))
- **character-media:** add missing await for database query in getMediaByCharacterIds, fixes _⚠️ Potential issue_ | _🔴 Critical_ ([03f0d43](https://github.com/Sebas200702/anidev-v2/commit/03f0d437a7f30c75014060779de57d7a13755c00)), closes [#16](https://github.com/Sebas200702/anidev-v2/issues/16)
- **config:** read env vars from process.env at runtime ([e8a3537](https://github.com/Sebas200702/anidev-v2/commit/e8a3537add4983edbf16f2d0b24a89528b2eded6))
- **config:** Update APP_BASE_URL to be required and adjust baseUrl logic ([d1446d9](https://github.com/Sebas200702/anidev-v2/commit/d1446d92926ce1027b680b8764fc3a74614a59ed))
- **core/errors:** update error codes and handler behavior ([f420d4f](https://github.com/Sebas200702/anidev-v2/commit/f420d4ffc33e5093981445370860c9dd67c6afaf))
- **core:** adjust cache configuration ([1687036](https://github.com/Sebas200702/anidev-v2/commit/16870366ae0b892a1925dc7d2aa863753d917bae))
- **db:** handle idle-client pool errors without crashing ([00b99fb](https://github.com/Sebas200702/anidev-v2/commit/00b99fb4f0e85a825b09ba41a3a7aa57e0795779))
- **db:** make music version_id globally unique for Postgres FK ([3e8da18](https://github.com/Sebas200702/anidev-v2/commit/3e8da18ea272dfe411002eadffbb6c27526c0f1b))
- **db:** mark integer primary keys non-null ([5061ef9](https://github.com/Sebas200702/anidev-v2/commit/5061ef9548c0a36f1a608c9d95c410f28e45c730))
- **deploy:** externalize compose credentials and secret defaults ([1f1d85f](https://github.com/Sebas200702/anidev-v2/commit/1f1d85f63effeaf2fb83800ae8e8962dbe2f38f2))
- **media-cache:** add missing colon in source token of buildKey cache keys, fixes [#15](https://github.com/Sebas200702/anidev-v2/issues/15) ([157c238](https://github.com/Sebas200702/anidev-v2/commit/157c238f20fb03287c4db300bb56032b55a41546))
- **media-cache:** correct formatting in buildKey function for URL generation, fixes _⚠️ Potential issue_ | _🟠 Major_ ([e7c9c67](https://github.com/Sebas200702/anidev-v2/commit/e7c9c679ccd53624eece9ee865c1b5553df5e5a0)), closes [#15](https://github.com/Sebas200702/anidev-v2/issues/15)
- **media-fetch:** improve error handling and response validation, fixes [#17](https://github.com/Sebas200702/anidev-v2/issues/17) ([2128f5b](https://github.com/Sebas200702/anidev-v2/commit/2128f5b185d01856cf73cd09d2951850360ec892))
- **media:** Update caching logic to handle placeholder images correctly ([081e020](https://github.com/Sebas200702/anidev-v2/commit/081e02083006560d1d48e9ffcc8a11b7a5955cb4))
- **music:** wrap version/resolution queries in dbError ([267713e](https://github.com/Sebas200702/anidev-v2/commit/267713e1156f3d913c025ae875c69c5e2f90068e))
- resolve 500 error on /api/anime/:id/characters ([83e2f07](https://github.com/Sebas200702/anidev-v2/commit/83e2f077c23fc06210d41123b04e10efb0b5178c))

## [0.0.1] - 2026-03-12

### Added

- Initial project scaffold from Astro.
