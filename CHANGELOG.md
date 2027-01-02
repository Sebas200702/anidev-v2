# Changelog

Updated automatically on every release by `.github/workflows/deploy.yml`
(`chore(release): vX.Y.Z` commit on `master`). Do not edit by hand.

## [0.100.0](https://github.com/Sebas200702/anidev-v2/compare/v0.99.0...v0.100.0) (2027-01-02)


### Features

* **cast:** play on through the queue when the phone is gone ([c9ae167](https://github.com/Sebas200702/anidev-v2/commit/c9ae16795746900dd974a886754d9f812fad86f0))


### Bug Fixes

* **cast:** keep the TV playing when its sender leaves and report why it closes ([508d0e0](https://github.com/Sebas200702/anidev-v2/commit/508d0e0701585add708030b7ce1ab334abb2d261))
* **streaming:** try IPv4 when the machine has no IPv6 ([4448484](https://github.com/Sebas200702/anidev-v2/commit/4448484c9cd20411058b9e9d0a8f9c4bbe73e08e))


### Continuous Integration

* **deploy:** skip superseded commits instead of failing ([0754024](https://github.com/Sebas200702/anidev-v2/commit/07540240d964261bf5b5b58b3ef4a68789e15545))


## [0.99.0](https://github.com/Sebas200702/anidev-v2/compare/v0.98.0...v0.99.0) (2027-01-02)


### Features

* **cast:** TV screens for what comes next and resilience on failing sources ([31d5318](https://github.com/Sebas200702/anidev-v2/commit/31d53180041883e47e6eec412b8c2e87b3b8172e))
* **manga:** support text light novel chapters and multi-server switching ([3e833ad](https://github.com/Sebas200702/anidev-v2/commit/3e833ad6d8541a04303db86246b6061a02e5cd9f))


### Bug Fixes

* **cast:** repair queue order, TV end of media, up next and remote seeking ([a090d00](https://github.com/Sebas200702/anidev-v2/commit/a090d00a6dae60cafdc1c7fcbc7d1a6b0f759881))
* **manga:** translate the server texts and fix the reader tests ([878a4e9](https://github.com/Sebas200702/anidev-v2/commit/878a4e965357abed9f7352ecb425118193c86606))
* **news:** keep true sentences and leave out blocks of a doubtful entry ([2afa7c4](https://github.com/Sebas200702/anidev-v2/commit/2afa7c4a472a33918a540d6fef64fb1b15786582))
* **player:** keep hls.js from hanging in buffer holes ([1295abd](https://github.com/Sebas200702/anidev-v2/commit/1295abd2a1fa1f09016bdcf487965f6b2fb61cf8))
* **streaming:** do not treat a viewer who left as an upstream failure ([192b68b](https://github.com/Sebas200702/anidev-v2/commit/192b68b86af739a46c9c574685ef6f602291a91c))


### Performance Improvements

* **streaming:** speed up anime video and HLS segment loading ([6b03b54](https://github.com/Sebas200702/anidev-v2/commit/6b03b54a5df4671bf55368155b56e98c33b4c000))


### Styles

* **cast:** mark the Sonar false positive on the wide variant ([88b1b30](https://github.com/Sebas200702/anidev-v2/commit/88b1b30a3d57d839f9811c7b2cf6aef0fbc1d86c))


### Documentation

* **novels:** propose an own catalog and schema for novels ([53ba237](https://github.com/Sebas200702/anidev-v2/commit/53ba237f1357748992269bf04ca38f5807f1e68f))


### Tests

* **tv:** accept any kind of card on the home ([10e91a0](https://github.com/Sebas200702/anidev-v2/commit/10e91a0ecd413c5cd2a7cc90bcebc2bd5ed36260))


### Code Refactoring

* **manga:** split oversized reader and pages files under 150 lines ([af93a77](https://github.com/Sebas200702/anidev-v2/commit/af93a77db22d6c22bed7528ca0129b7391d87395))


## [0.98.0](https://github.com/Sebas200702/anidev-v2/compare/v0.97.1...v0.98.0) (2027-01-02)


### Features

* **auth:** sign a TV in with a QR or a code from the phone ([4dfefa6](https://github.com/Sebas200702/anidev-v2/commit/4dfefa6ba19c12c8410543399bc7107f1a90e066))
* **cast:** add the AniDev TV receiver and its sender ([defc4cb](https://github.com/Sebas200702/anidev-v2/commit/defc4cb25d7ed0be099ce1f0587041f7b68062b1))
* **cast:** adjust the TV screen from the episode settings ([5c8b7b4](https://github.com/Sebas200702/anidev-v2/commit/5c8b7b4da2f950dc9dc52d873de5890a9d662bef))
* **i18n:** texts of the TV sign-in, manga and music; specs of the sign-in ([eddab10](https://github.com/Sebas200702/anidev-v2/commit/eddab10a4a5ee09fb7c097235d79a03ee14cd2a6))
* **tv:** bring the rest of the site to TV mode ([05de8d7](https://github.com/Sebas200702/anidev-v2/commit/05de8d72c73a229a417095e8ccdc42412d27b4f5))
* **tv:** focus engine and scale for TV mode ([cd329f0](https://github.com/Sebas200702/anidev-v2/commit/cd329f02a0a99062c1a1f2879792a54d2f0295c2))
* **tv:** home, search, anime and sign-in pages ([d447639](https://github.com/Sebas200702/anidev-v2/commit/d4476398bc755897fb7d579a8cd21ec204bf218a))
* **tv:** manga, music and a search of the three catalogs ([7c13098](https://github.com/Sebas200702/anidev-v2/commit/7c130986a2010252a4e63e246cbd5254542e318f))
* **tv:** offer TV mode on televisions, translations and e2e ([e7f83b6](https://github.com/Sebas200702/anidev-v2/commit/e7f83b68128dccd14e5f921e38d0e1cc2d275e09))
* **tv:** player driven with a remote ([f980808](https://github.com/Sebas200702/anidev-v2/commit/f980808125015b1065aeccacf672c65dc43fdb33))
* **tv:** show the same sections as the site, adapted to the remote ([2692388](https://github.com/Sebas200702/anidev-v2/commit/26923881cd330e3cfb9faacbce37a4fc8de0ede7))


### Bug Fixes

* **cast:** keep zod out of the player of every page ([40a26a5](https://github.com/Sebas200702/anidev-v2/commit/40a26a58b8d3ed83ee2c766d51081b383ee7e746))
* **cast:** match the TV screens to the mockup and delay the paused view ([b865d70](https://github.com/Sebas200702/anidev-v2/commit/b865d70341d7859e1e39a8fee3e8e02004b7b575))
* **cast:** send the picked quality and audio to the TV ([2a599e0](https://github.com/Sebas200702/anidev-v2/commit/2a599e04e2366f8e9ae370c7426f71c25d3fa1b6))
* **news:** keep draft summaries on the news and split seasons by part ([5b2d780](https://github.com/Sebas200702/anidev-v2/commit/5b2d780eb81ae0fe724e1c47b3630589f4ea5a36))
* **news:** never take a season or cour for the name of the work ([0269514](https://github.com/Sebas200702/anidev-v2/commit/0269514db592ecdbe797a32af710c3487ce0db3f))
* **tv:** cover of each chapter of a manga ([ef196d6](https://github.com/Sebas200702/anidev-v2/commit/ef196d6725c9356290e8f3e6472f53cec06b0916))
* **tv:** keep the Discord bubbles apart in every language ([fee0dca](https://github.com/Sebas200702/anidev-v2/commit/fee0dca6e6c70ccdd206b9996f18e48bb2891d36))


### Tests

* **auth:** sign-in codes are not moved with a guest ([49eb602](https://github.com/Sebas200702/anidev-v2/commit/49eb6022caa72263aa224bebb38cc976a9871258))
* **streaming:** cover the picked quality and audio in the route ([7ebb032](https://github.com/Sebas200702/anidev-v2/commit/7ebb03287aa23f7c11045e070fac7846dc805c88))
* **tv:** the seeded manga has no chapters on the server ([7fc0669](https://github.com/Sebas200702/anidev-v2/commit/7fc0669735eda9826564a5cc90be0976c44eb1f9))


### Documentation

* **cast:** describe the receiver and log the fixes ([6c478b0](https://github.com/Sebas200702/anidev-v2/commit/6c478b040b136fd474c7aea88c073a5871dc15b7))
* **tv:** specification of the TV mode ([de7f97d](https://github.com/Sebas200702/anidev-v2/commit/de7f97ddd37cb16c3bef5ce8551fa2055ebab5f9))


### Code Refactoring

* **streaming:** group the normalizer options ([a42d12d](https://github.com/Sebas200702/anidev-v2/commit/a42d12d5cabc9825a4a1dfe10bec5cf94efc056e))


## [0.97.1](https://github.com/Sebas200702/anidev-v2/compare/v0.97.0...v0.97.1) (2027-01-01)


### Bug Fixes

* **player:** keep the video glued to its dock while scrolling ([0a666a9](https://github.com/Sebas200702/anidev-v2/commit/0a666a90aa308d3d11ea0c6b534f615abbc85910))
* **player:** show where the video went and free the stop-casting button ([465b996](https://github.com/Sebas200702/anidev-v2/commit/465b9963d7193b1eb84a49d2213f757e99352e39))


## [0.97.0](https://github.com/Sebas200702/anidev-v2/compare/v0.96.4...v0.97.0) (2027-01-01)


### Features

* **ui:** one list loading preference, chosen size and server-drawn titles ([d536442](https://github.com/Sebas200702/anidev-v2/commit/d536442da3383cc53e7c4a222f5facd88ffa0638))


### Code Refactoring

* **ui:** address static analysis findings on list loading ([10cf0e3](https://github.com/Sebas200702/anidev-v2/commit/10cf0e3bc099b1c98f5062b9a86bd2773a44f319))
* **ui:** lower the complexity of the HTML cache decision ([3d655cb](https://github.com/Sebas200702/anidev-v2/commit/3d655cb46d4ac256551c9b85d0d2624b31448cd3))


## [0.96.4](https://github.com/Sebas200702/anidev-v2/compare/v0.96.3...v0.96.4) (2027-01-01)


### Bug Fixes

* **manga:** group special chapters and provable gaps by volume ([7820618](https://github.com/Sebas200702/anidev-v2/commit/7820618d42813a0ed48323c1e5ec01c61a750f3e))
* **manga:** let the catalog decide which chapters belong to a work ([d217a2d](https://github.com/Sebas200702/anidev-v2/commit/d217a2d45285ad86055e3c09f0f2dc72c8493608))
* **manga:** never skip a chapter silently and show volume covers ([97932bc](https://github.com/Sebas200702/anidev-v2/commit/97932bc65de2c60921e102f6329ba76b3aee3500))
* **manga:** place gap chapters only when the whole gap resolves ([66888fa](https://github.com/Sebas200702/anidev-v2/commit/66888fa6cc8250b38f6509071a1d151a6728ade3))


## [0.96.3](https://github.com/Sebas200702/anidev-v2/compare/v0.96.2...v0.96.3) (2026-12-31)


### Bug Fixes

* **ui:** keep the scroll position when a filter reloads the page ([308718e](https://github.com/Sebas200702/anidev-v2/commit/308718e6d169ab31269f68d494dea5d3e8a95ada))


### Documentation

* **odd:** plan the custom Cast receiver and TV mode ([#386](https://github.com/Sebas200702/anidev-v2/issues/386)) ([7a22304](https://github.com/Sebas200702/anidev-v2/commit/7a22304282e3bc75ceb938d9331240e3328573d0))


## [0.96.2](https://github.com/Sebas200702/anidev-v2/compare/v0.96.1...v0.96.2) (2026-12-31)


### Bug Fixes

* **news:** keep one episode's facts, drop orphan sentences and hold empty summaries ([3c32d68](https://github.com/Sebas200702/anidev-v2/commit/3c32d685230234490d7c8b93bf45a471e9ff72e7))
* **news:** open unlabelled pages, fit titles and drop repeated sentences ([9b6ea86](https://github.com/Sebas200702/anidev-v2/commit/9b6ea86de0cc06419324b8437f1408475ea83bee))
* **news:** read the announced episode by code and accept near claim forms ([3a8d44e](https://github.com/Sebas200702/anidev-v2/commit/3a8d44ef6729c3d8181952aab822dc4ccfc7db81))
* **news:** read variant claim lines and keep other episodes out of an article ([92a71bb](https://github.com/Sebas200702/anidev-v2/commit/92a71bb6a6f124a67f3c3b6b56edf9817411f232))
* **news:** tell new episodes, clean place marks and keep distinct facts ([9ad8cc1](https://github.com/Sebas200702/anidev-v2/commit/9ad8cc1834c2e82d485a449ee9af5d194784af10))


### Performance Improvements

* **news:** ask the editor once and know a work by its series name ([c572973](https://github.com/Sebas200702/anidev-v2/commit/c572973450351ceac09bacf4d3bd3734b8c74bd2))


## [0.96.1](https://github.com/Sebas200702/anidev-v2/compare/v0.96.0...v0.96.1) (2026-12-31)


### Bug Fixes

* **deps:** override vulnerable transitive dependencies ([8a7b622](https://github.com/Sebas200702/anidev-v2/commit/8a7b62284ac6004ba596091aef8bf7dedf0cb8ab))
* **http:** keep __proto__ query params as plain keys ([293b5f7](https://github.com/Sebas200702/anidev-v2/commit/293b5f72ce48837241bd6d5a3d84d0656e5b9354))


### Continuous Integration

* run e2e on 6 workers and trim the deploy ([#384](https://github.com/Sebas200702/anidev-v2/issues/384)) ([988fe41](https://github.com/Sebas200702/anidev-v2/commit/988fe41d900c0901428c898d946fbe3ee1896773))


### Code Refactoring

* split the files that grew past 150 lines ([097ffe7](https://github.com/Sebas200702/anidev-v2/commit/097ffe7dce2d0f621e5ad4d14783f1b9a2b79a51))


## [0.96.0](https://github.com/Sebas200702/anidev-v2/compare/v0.95.2...v0.96.0) (2026-12-31)


### Features

* **ai:** add news author, editor, reader and researcher agents with skills ([623b767](https://github.com/Sebas200702/anidev-v2/commit/623b767f50e7b36dec8cd14b96e6b8453bebae6b))
* **ai:** bound attempts per run and add gpt-oss and Qwen on Cloudflare ([79d7074](https://github.com/Sebas200702/anidev-v2/commit/79d7074f064ad4da185ba92a5a99575e0360c711))
* **db:** add the append-only history of news articles ([1a4bfad](https://github.com/Sebas200702/anidev-v2/commit/1a4bfad15b907deb165b0982ee86bfd1f4a89b8e))
* **news:** add catalog tools, subject lookup and article sections ([ae9733a](https://github.com/Sebas200702/anidev-v2/commit/ae9733a67008577bbddc8a7cde44843a47cb1b3c))
* **news:** check drafts against their source pages sentence by sentence ([e224763](https://github.com/Sebas200702/anidev-v2/commit/e2247633675780a127d2b569a7cdddedc625f8bf))
* **news:** confirm alerts, check edits and keep evidence of each article ([f26485d](https://github.com/Sebas200702/anidev-v2/commit/f26485d12d1c9e24ce8d2ca5a30a8db7797efec5))
* **news:** leave every article for the editor and never discard ([e8959f9](https://github.com/Sebas200702/anidev-v2/commit/e8959f994153a384f1cc1f12daebcad54e6d3d89))
* **news:** show sections, inline images and clearer review alerts ([c6c8ce6](https://github.com/Sebas200702/anidev-v2/commit/c6c8ce6e635718ca201a0eafbf5fa77ca1068cc8))
* **news:** write, verify, publish or discard articles without a person ([d96da80](https://github.com/Sebas200702/anidev-v2/commit/d96da806fa6d6d3fca79aab1143b5e84b66e4a79))


### Bug Fixes

* **ai:** keep the news readers answering ([aab9aaa](https://github.com/Sebas200702/anidev-v2/commit/aab9aaae9b1cb95d2ace24cddd337e350f275519))
* **news:** drop what the source pages do not bear ([ef50cc9](https://github.com/Sebas200702/anidev-v2/commit/ef50cc9dea530ccd62792639121b94936f440f11))
* **news:** keep source conflicts after an edit and compare against the first reading ([eb24ca8](https://github.com/Sebas200702/anidev-v2/commit/eb24ca85150b6b82ec4f17a19844164c03547082))
* **news:** sort words by locale and group the speech pattern ([3e01335](https://github.com/Sebas200702/anidev-v2/commit/3e0133565269f8a2811cd9b4bbd309df2554a495))


### Code Refactoring

* **news:** resolve the remaining style findings ([4154c52](https://github.com/Sebas200702/anidev-v2/commit/4154c523135857553e97d5f44c48364d9a81739e))
* **news:** resolve the style findings of the quality scan ([5c498b2](https://github.com/Sebas200702/anidev-v2/commit/5c498b23d4d22d14f155d5e0f91f0ed7a4db5b02))
* **news:** simplify the verdicts of the second reader ([3e0f59f](https://github.com/Sebas200702/anidev-v2/commit/3e0f59fe2679c81c81a9d837f2c30a58af8f134d))


### Documentation

* **news:** add three generated drafts as examples ([351efb1](https://github.com/Sebas200702/anidev-v2/commit/351efb121822379506933c3022dc3873ba93fc74))
* **news:** describe history, evidence and publish confirmations ([f0015b4](https://github.com/Sebas200702/anidev-v2/commit/f0015b496f68c4c6a6d1ac7f44eb9a3cc363865d))
* **news:** describe the newsroom flow and record its decisions ([750495e](https://github.com/Sebas200702/anidev-v2/commit/750495e3f75354373a8e3404ed153dc738fd321e))
* **news:** record the five-story trials ([0b1eea3](https://github.com/Sebas200702/anidev-v2/commit/0b1eea338a423feadf6054a909a81436de105e09))
* **news:** the editor decides what is published ([95cb15c](https://github.com/Sebas200702/anidev-v2/commit/95cb15c11f6391fa545b129ee329800708a7c79e))


### Tests

* **news:** cover the composer, the publish gate and the catalog tools ([4326c60](https://github.com/Sebas200702/anidev-v2/commit/4326c60ec19ed7d52a0eed8050dfa7f0c01100be))


## [0.95.2](https://github.com/Sebas200702/anidev-v2/compare/v0.95.1...v0.95.2) (2026-12-31)


### Bug Fixes

* **types:** declare the vitest module so a clean install type checks ([df8f11c](https://github.com/Sebas200702/anidev-v2/commit/df8f11c8dbf5d64b84fa61fb8ef6550246a243d9))


## [0.95.1](https://github.com/Sebas200702/anidev-v2/compare/v0.95.0...v0.95.1) (2026-12-30)

### Bug Fixes

- **music:** read stored source URLs before asking the scraper ([d7e686a](https://github.com/Sebas200702/anidev-v2/commit/d7e686adbf4f9216b350a52e07b89aa260b72d34))

## [0.95.0](https://github.com/Sebas200702/anidev-v2/compare/v0.94.1...v0.95.0) (2026-12-30)

### Features

- **i18n:** add Brazilian Portuguese ([d3621d7](https://github.com/Sebas200702/anidev-v2/commit/d3621d767290795696f518a5d441d7142fd4f4dc))
- **i18n:** add French ([f333f12](https://github.com/Sebas200702/anidev-v2/commit/f333f12c46520cc7260463ad7d180dee49112924))
- **i18n:** add German ([859f2ce](https://github.com/Sebas200702/anidev-v2/commit/859f2ce8b4c4be310c64dedce3bf9599d2e4bb6a))
- **i18n:** add Indonesian ([397bc7b](https://github.com/Sebas200702/anidev-v2/commit/397bc7bebbbaa46f2960997e4f61d6f5ef0cf5b0))
- **i18n:** add Italian ([c576f58](https://github.com/Sebas200702/anidev-v2/commit/c576f58b39370bec4e902b6d3c29acd9ece908ff))
- **i18n:** add Japanese ([d979f71](https://github.com/Sebas200702/anidev-v2/commit/d979f7139cf5618fd3c2308c96f39973e450ec2d))
- **settings:** offer Indonesian as a content language ([1e8a495](https://github.com/Sebas200702/anidev-v2/commit/1e8a495a09b7d6f561a8e6343ac12ca468f7ab64))

### Bug Fixes

- **anime:** keep the season name clear of the hero posters ([de72785](https://github.com/Sebas200702/anidev-v2/commit/de72785ca07e40a70c6650fe16ce102c0a5632ea))
- **i18n:** apply the outside review of Spanish and Portuguese ([1e48bb2](https://github.com/Sebas200702/anidev-v2/commit/1e48bb2fcd8aeb38db3a8258821f30b3235ab038))
- **i18n:** apply two more reviewed batches ([ce5ecaf](https://github.com/Sebas200702/anidev-v2/commit/ce5ecaf71cbe7d3e61058f6419ee11a5037e256b))
- **i18n:** cross review German with the earlier languages ([22407a3](https://github.com/Sebas200702/anidev-v2/commit/22407a30d110edf91b379f4a2c4cdc204d788f75))
- **i18n:** cross review Indonesian with the earlier languages ([d9597d0](https://github.com/Sebas200702/anidev-v2/commit/d9597d0fc9c906287fd66797144f76d44647d12d))
- **i18n:** cross review Italian with the earlier languages ([05f7147](https://github.com/Sebas200702/anidev-v2/commit/05f714733933bf7b03c113242a926e5338dfa39c))
- **i18n:** cross review Japanese with the earlier languages ([31473e4](https://github.com/Sebas200702/anidev-v2/commit/31473e44d4a8708662718f0bd98364ab2b98ef34))
- **i18n:** cross review Spanish, Portuguese and French ([82cf3a2](https://github.com/Sebas200702/anidev-v2/commit/82cf3a231d718020a291b96372ccb082706204ea))
- **i18n:** finish the review of Spanish and Portuguese ([8950497](https://github.com/Sebas200702/anidev-v2/commit/89504970cc10fed4a8160b90764a061a89cc5c9f))
- **i18n:** offer every site language, each named in itself ([736220f](https://github.com/Sebas200702/anidev-v2/commit/736220f1411cf34a4914c6ec2c5658995331f873))
- **i18n:** shorten the French bottom bar labels ([94aeb81](https://github.com/Sebas200702/anidev-v2/commit/94aeb81d71b607928187d8553b92e494c1207215))
- **i18n:** translate the battery pause notice into every language ([cbe0cc0](https://github.com/Sebas200702/anidev-v2/commit/cbe0cc0a88079c65e33d0dea8a615b99116ef5af))
- **i18n:** write numbers in the page language ([c6c13fa](https://github.com/Sebas200702/anidev-v2/commit/c6c13fabdbd90955254c7801dc22618a269252ff))

## [0.94.1](https://github.com/Sebas200702/anidev-v2/compare/v0.94.0...v0.94.1) (2026-12-30)

### Bug Fixes

- **player:** stop reporting battery pause as casting ([d9d5437](https://github.com/Sebas200702/anidev-v2/commit/d9d5437c83a39101181696c5fb5176a26d3b76cd))

## [0.94.0](https://github.com/Sebas200702/anidev-v2/compare/v0.93.0...v0.94.0) (2026-12-30)

### Features

- **i18n:** add a language picker to the header ([ec06c99](https://github.com/Sebas200702/anidev-v2/commit/ec06c99c6d39b57bee3dab7b6c36174ef0c7e38c))
- **i18n:** add closed catalog dictionaries for Spanish ([8615a1b](https://github.com/Sebas200702/anidev-v2/commit/8615a1b1e4aac9804ccc0bf083ca2d1b327f9d95))
- **i18n:** add staff roles, relations and other catalog values ([1b3321b](https://github.com/Sebas200702/anidev-v2/commit/1b3321b422ba280bb5151ffda102589916b09e78))
- **i18n:** open the site in the preferred or browser language ([e29f4a1](https://github.com/Sebas200702/anidev-v2/commit/e29f4a1fe353d30bbb5846a642065858c4f5fe74))
- **i18n:** serve pages under a language prefix and add typed dictionaries ([bab0e87](https://github.com/Sebas200702/anidev-v2/commit/bab0e87cb068eb423ee7a74ddfec8c812ae742ba))
- **i18n:** split Spanish texts by area and translate islands on the server ([5274db7](https://github.com/Sebas200702/anidev-v2/commit/5274db7f58a7377a963349b26fe60ef80cad544a))
- **i18n:** translate catalog values and dates on detail pages ([40d8054](https://github.com/Sebas200702/anidev-v2/commit/40d8054462f601ea7955058a12fdf2b651275f84))
- **i18n:** translate every closed catalog value and fix meaning in context ([a0c34ce](https://github.com/Sebas200702/anidev-v2/commit/a0c34cee78f38b98e287249a53e3399fca5912b3))
- **i18n:** translate the account menu and quick search into Spanish ([3e62b1c](https://github.com/Sebas200702/anidev-v2/commit/3e62b1cfb7b25f745a2f42d164717f2ff4732cbd))
- **i18n:** translate the header, footer and tab bar into Spanish ([2627b1b](https://github.com/Sebas200702/anidev-v2/commit/2627b1b74a89a6fcb6b50eaa5755dcfe92b16959))
- **i18n:** translate the home page and the anime pages into Spanish ([6ecf4d2](https://github.com/Sebas200702/anidev-v2/commit/6ecf4d2bed801c169297c2a6783a80e317f1f429))
- **i18n:** translate the rest of the interface and long pages into Spanish ([13fda40](https://github.com/Sebas200702/anidev-v2/commit/13fda403ff2246dad0b53ddc32666d842e7033f3))
- **i18n:** translate the toaster and confirmation defaults ([153b182](https://github.com/Sebas200702/anidev-v2/commit/153b18298bc497fa041fcd9cde11f1073792a739))

### Bug Fixes

- **i18n:** apply the second review of the Spanish translations ([c7f9d21](https://github.com/Sebas200702/anidev-v2/commit/c7f9d21282b9a7ebe68f252699ca778338b97b99))
- **i18n:** finish merging the shared party lobby ([e55e78a](https://github.com/Sebas200702/anidev-v2/commit/e55e78adf1479de31c7ddc7f0dee2748744d05d1))
- **i18n:** keep the language on rewritten pages and translate the home title ([6cdb376](https://github.com/Sebas200702/anidev-v2/commit/6cdb376eb0cebcdde0672255a16aefb992e25e90))
- **i18n:** keep the server dictionaries out of the client bundle ([0206b5e](https://github.com/Sebas200702/anidev-v2/commit/0206b5ef830880d90c5e3be4aa78655a78b20eb4))
- **i18n:** merge a duplicate quick search import ([14eacb5](https://github.com/Sebas200702/anidev-v2/commit/14eacb51a6a2f363c8d0edae8b0c9e46f565aa48))
- **i18n:** spell the first place as a word ([1993abb](https://github.com/Sebas200702/anidev-v2/commit/1993abb6e85d34f423b2cf76c550453e009ccbcc))
- **i18n:** translate alt text and counted labels ([ca48559](https://github.com/Sebas200702/anidev-v2/commit/ca4855980277de1fe45d1cc7aad45e4c635c9611))
- **i18n:** translate cut credit lines and the month of May ([1ee3935](https://github.com/Sebas200702/anidev-v2/commit/1ee3935f97eb019c35d10d13262df0244584e1f4))
- **i18n:** translate shared leftovers and unify wording ([b1aa280](https://github.com/Sebas200702/anidev-v2/commit/b1aa280c6dbbb3e912b7cedc0e67fdd44fe70683))
- **i18n:** translate text composed in code across the Spanish pages ([2700a99](https://github.com/Sebas200702/anidev-v2/commit/2700a9910c2b1b31bb68121c549c7c1c840d1049))
- **i18n:** translate the discover group and chapter counts ([6c77d66](https://github.com/Sebas200702/anidev-v2/commit/6c77d6690deba83b41a39c68383c58f911d0e06f))

### Performance Improvements

- **build:** merge the small helpers of the smaller domains ([65aa63a](https://github.com/Sebas200702/anidev-v2/commit/65aa63a05cfdf935426c9d24745c037e8755357a))
- **build:** shorten client chunk names and drop shader padding ([be855c4](https://github.com/Sebas200702/anidev-v2/commit/be855c407f8365a393e06fc35b6bb29dab5c5740))
- **build:** use base36 hashes and drop leading zeros in shaders ([75f42a0](https://github.com/Sebas200702/anidev-v2/commit/75f42a00051abd08bc7d7319e9a01604ff54a15f))

### Code Refactoring

- **build:** use replaceAll for the shader padding ([ca5437d](https://github.com/Sebas200702/anidev-v2/commit/ca5437d8864192162631b74bb633e5d3989ffbb9))
- **i18n:** clear the style findings on the translation code ([d1acf5f](https://github.com/Sebas200702/anidev-v2/commit/d1acf5fe6827d7521609d84610eed60659ad876f))

### Tests

- **i18n:** give the source scan time to finish ([b725b28](https://github.com/Sebas200702/anidev-v2/commit/b725b284a3172114fa63543e1f7f9fd274521243))

### Documentation

- **i18n:** add a catalog translation sample for review ([7d54937](https://github.com/Sebas200702/anidev-v2/commit/7d54937080b3167b175ca0f9b84e8592ac76e6cb))
- **i18n:** add the Spanish review sample and update the task log ([d0c39fe](https://github.com/Sebas200702/anidev-v2/commit/d0c39fe7c3f4e8fadef44607f15a99d55fd945eb))
- **i18n:** record the manual check and the catalogs left ([0fbc9b0](https://github.com/Sebas200702/anidev-v2/commit/0fbc9b09f80c7c4ca472dbe645c5fb2b8439d5e8))
- **i18n:** record the repeated end-to-end run ([5aae3dd](https://github.com/Sebas200702/anidev-v2/commit/5aae3dd0402c37e067b8de2acd1db8cc2992383f))
- **i18n:** refresh the catalog translation sample ([85d5568](https://github.com/Sebas200702/anidev-v2/commit/85d5568b69ea0dfb69a3ad8d2584104aefbc12a3))

## [0.93.0](https://github.com/Sebas200702/anidev-v2/compare/v0.92.0...v0.93.0) (2026-12-29)

### Features

- **cache:** keep detail pages a day at the edge and cache the party lobby ([d620115](https://github.com/Sebas200702/anidev-v2/commit/d620115e5372eb3c9ff87ae5d6b02311372b322d))
- **party:** serve one lobby to everybody and resolve the visitor in the browser ([f40a32f](https://github.com/Sebas200702/anidev-v2/commit/f40a32f01cda5d650f85d1717abb51063225f52d))

### Bug Fixes

- **cache:** keep an incomplete anime page 5 minutes even when a release is near ([4a09638](https://github.com/Sebas200702/anidev-v2/commit/4a09638f317e5811f3d7ea7479db22028eb92540))
- **party:** ask before leaving a room ([2779907](https://github.com/Sebas200702/anidev-v2/commit/27799079f936427407fe5bb5530297758457cf5a))

## [0.92.0](https://github.com/Sebas200702/anidev-v2/compare/v0.91.2...v0.92.0) (2026-12-28)

### Features

- **seo:** redirect v1 anime and song URLs to their canonical page ([b60b465](https://github.com/Sebas200702/anidev-v2/commit/b60b4652c052bdd7f59f71c18ef0f00a2ed2242a))
- **seo:** submit only songs, artists, studios and magazines worth indexing ([fbd54a0](https://github.com/Sebas200702/anidev-v2/commit/fbd54a0fc713732a45cbe1ef5e491c2e810b8137))

## [0.91.2](https://github.com/Sebas200702/anidev-v2/compare/v0.91.1...v0.91.2) (2026-12-28)

### Bug Fixes

- **ui:** return tabs to their scroll position and soften the closing CTAs ([4a040b2](https://github.com/Sebas200702/anidev-v2/commit/4a040b21ddeb7e768a43bf4ac92d2dea78b8637f))

## [0.91.1](https://github.com/Sebas200702/anidev-v2/compare/v0.91.0...v0.91.1) (2026-12-28)

### Bug Fixes

- **anime:** deal a fresh hand on "Deal again" and clamp the titles ([e331713](https://github.com/Sebas200702/anidev-v2/commit/e331713c7a693bf345a87f8fc9eb90a8af9b50b3))
- **music:** draw new quiz rounds instead of the same five openings ([4184487](https://github.com/Sebas200702/anidev-v2/commit/418448760ea0987ab0e371c16455bbf7e1a9ddd3))
- **player:** keep previews playing when the card duration is too long ([d3a95b4](https://github.com/Sebas200702/anidev-v2/commit/d3a95b4b40f90d56f607b627d079a519fe213308))
- **ui:** stop the document from scrolling past the footer ([0a330d5](https://github.com/Sebas200702/anidev-v2/commit/0a330d5aa43430bfbf453072f265e355c9a85d5f))

## [0.91.0](https://github.com/Sebas200702/anidev-v2/compare/v0.90.0...v0.91.0) (2026-12-28)

### Features

- **anime:** lay out the detail page and rebuild the watch order ([63ba0f6](https://github.com/Sebas200702/anidev-v2/commit/63ba0f65a477c65ade3d911df567cb10f5ee608f))
- **cards:** move episode, chapter, gallery, award and news cards to the shared base ([731c636](https://github.com/Sebas200702/anidev-v2/commit/731c636a4ed6ec3ee1dfc29d80c4f6425093294e))
- **cards:** redraw the continue cards and the adaptation rows ([5118af3](https://github.com/Sebas200702/anidev-v2/commit/5118af358de68fab17f511326b5b98b5bb256f69))
- **cards:** redraw the player, reader, onboarding and image search cards ([7b354a0](https://github.com/Sebas200702/anidev-v2/commit/7b354a03a8f7c693ce73b7fa64d8d5ec5ec11825))
- **cta:** close the home, anime and manga pages with their own CTA ([efde43a](https://github.com/Sebas200702/anidev-v2/commit/efde43ac077dbe5340c285a898844c7cbede1284))
- **cta:** close the music, calendar, news and AniParty pages with their own CTA ([dddb95b](https://github.com/Sebas200702/anidev-v2/commit/dddb95b0d77cdde47d72af2fe26680d38c434920))
- **detail:** lay out the character, staff, artist, studio and magazine pages ([b012355](https://github.com/Sebas200702/anidev-v2/commit/b012355001ec9dae1e3e24d82394f43afd42a515))
- **detail:** share one information card and one view preference across every list ([eb2a97a](https://github.com/Sebas200702/anidev-v2/commit/eb2a97a858dbacef23db4e4df89235947ffeac77))
- **home:** rebuild the home with its lead pieces and the Discord section ([968c6f3](https://github.com/Sebas200702/anidev-v2/commit/968c6f3913a279b9536b5f8048a4ddea2b77bca8))
- **landing:** redraw the anime, manga and music landings ([f01abdd](https://github.com/Sebas200702/anidev-v2/commit/f01abdddb93ab0a181e79bdf72d1c6244ffcf618))
- **manga:** lay out the detail page and add the full reading order ([4cd88ab](https://github.com/Sebas200702/anidev-v2/commit/4cd88ab704b4e418f024e0032efb890d69b01428))
- **manga:** use the shared order list and draw the volume spine in the order row ([159abc7](https://github.com/Sebas200702/anidev-v2/commit/159abc7b04a7a366dbe33a03db1e2735735661bb))
- **music:** lay the song sections under the player ([f03110f](https://github.com/Sebas200702/anidev-v2/commit/f03110f71b54a0ec85fefe3d046bc014e74d1e5b))
- **music:** move the song cards to the shared tile and row ([4142e59](https://github.com/Sebas200702/anidev-v2/commit/4142e59cde3da8066dea2b763effd9caba029caf))
- **party:** redraw the AniParty tickets, rooms and notices ([e596bfa](https://github.com/Sebas200702/anidev-v2/commit/e596bfa5222d89c2235c610f085bba92001364d5))
- **people:** show people, studio and magazine cards on the shared base ([00301de](https://github.com/Sebas200702/anidev-v2/commit/00301de96664594e6270faa0ca0b94459b22a94e))
- **settings:** list the home sections in the order of the page ([91b339d](https://github.com/Sebas200702/anidev-v2/commit/91b339ddbbd8f48bd5e6fda5a89a0f2c51f71899))
- **ui:** add the shared card tile and row and move anime and manga cards to them ([14822ea](https://github.com/Sebas200702/anidev-v2/commit/14822ea6eed70def293803b6a523fabafbc54541))
- **ui:** put the heading kanji beside the title and square every icon ([6dc34c3](https://github.com/Sebas200702/anidev-v2/commit/6dc34c39c9f6903d993ab021619b6af289c35547))
- **ui:** rebuild the header, footer and phone tab bar ([993e7a9](https://github.com/Sebas200702/anidev-v2/commit/993e7a96b2cea22c823ed8ab5f04f85fbb42a379))
- **ui:** show the no image look on anime and manga cards and fix a settings label ([d06003a](https://github.com/Sebas200702/anidev-v2/commit/d06003a98ae20331aef5a7c64c327b53e9edb3bd))
- **welcome:** add the product landing at /welcome ([cb28ed5](https://github.com/Sebas200702/anidev-v2/commit/cb28ed5c7a0d0d3de535372ffed498bd2e0e4b36))
- **welcome:** show airing times in the visitor's time zone ([deadf08](https://github.com/Sebas200702/anidev-v2/commit/deadf08678285d14892cf153a3fff0f470621d0c))
- **welcome:** show manga with covers only ([b2b3fcc](https://github.com/Sebas200702/anidev-v2/commit/b2b3fcc26443a25ff72bd6edefc33d681719a1a5))

### Bug Fixes

- **detail:** fill the rows, order the artist page on phones and skip missing logos ([2922845](https://github.com/Sebas200702/anidev-v2/commit/29228454a8d7bba7d284a5508b4f35104554bd9c))
- **landing:** keep the episode time readable on phones ([9cae189](https://github.com/Sebas200702/anidev-v2/commit/9cae1892e520b9bf75375f338c8367069c056cce))
- **landing:** link the new shelves to the full calendar ([c78dbbe](https://github.com/Sebas200702/anidev-v2/commit/c78dbbe41955aa357cd588658673c130f556e145))
- **media:** never pick or serve the artwork listed as unsafe ([ba3ffb9](https://github.com/Sebas200702/anidev-v2/commit/ba3ffb9ea0f8eea1ab2fcb7e4165dc8b30301217))
- **redesign:** clear the SonarCloud findings of the redesign ([1cd33a2](https://github.com/Sebas200702/anidev-v2/commit/1cd33a226c358cfe4b4633c26e40e7fb55a3d1b9))
- **redesign:** clear the type, convention and browser test failures ([d471784](https://github.com/Sebas200702/anidev-v2/commit/d471784fbbd8120db8b0f9d6e99531c7464cdaf7))
- **search:** keep the title probe free of offset and seed its specs ([df5fd84](https://github.com/Sebas200702/anidev-v2/commit/df5fd84b858e4e79a43706cd98df6a978a28ca85))
- **settings:** apply the saved home order when a preference is broken ([c256c2b](https://github.com/Sebas200702/anidev-v2/commit/c256c2bf2370e4975e2f158d197297b96e412fb8))
- **ui:** fit long year charts on phones and show the magazine logo ([e811402](https://github.com/Sebas200702/anidev-v2/commit/e811402521b157412a1b144aea10d41b1359fec5))

### Performance Improvements

- **anime:** page the cast tab and compress large cached values ([fcb2de7](https://github.com/Sebas200702/anidev-v2/commit/fcb2de7a1d80c0a628c5bdd15113d2f98480bcab))
- **db:** index the landing counts and read only what party, manga and welcome show ([e7b6a7a](https://github.com/Sebas200702/anidev-v2/commit/e7b6a7a571a71d3c5d6c5d4d5a6e4ff6663c1743))
- **db:** index the works of a studio or publisher ([96c39b9](https://github.com/Sebas200702/anidev-v2/commit/96c39b92499dac7791b3fb916923e39be0c5da24))
- **search:** fold each title once and share concurrent home pool builds ([d113313](https://github.com/Sebas200702/anidev-v2/commit/d1133134a11c921aea7aae3dc120321c37099d5c))
- **search:** narrow people and producer queries and cache the home shelves ([32c0b03](https://github.com/Sebas200702/anidev-v2/commit/32c0b03ceaed151c886992415dcaf1ca5bf39502))
- **search:** stop reading voice actors for character cards ([1b3bf19](https://github.com/Sebas200702/anidev-v2/commit/1b3bf1935faec48abd4809fa02432856a75317b5))
- **server:** precompress static text, compress captions and playlists, inline used emblems ([66fbfd3](https://github.com/Sebas200702/anidev-v2/commit/66fbfd339cd222b6ff640ddcd026ad5a3edb8e59))
- **ui:** size small images, preload landing art and trim the client bundle ([749ecee](https://github.com/Sebas200702/anidev-v2/commit/749eceeb96211d3054df4c837f01a8c5513f863f))

### Tests

- **e2e:** pick the list switch of the music section ([6087d23](https://github.com/Sebas200702/anidev-v2/commit/6087d239065d37cfc62ce99c09e1e6f89424fc0f))

### Code Refactoring

- **home:** remove the leftovers of the old lead pieces ([e6fe55d](https://github.com/Sebas200702/anidev-v2/commit/e6fe55d43e4f7d7f986fe5c02cb58bb46e4ad2f6))
- **music:** move the artist voice card to the shared tile ([6211000](https://github.com/Sebas200702/anidev-v2/commit/6211000a70282383b20dccb6d4d4e82449809b3e))
- **search:** drop the unused view flags of the search page ([a292850](https://github.com/Sebas200702/anidev-v2/commit/a292850104d3beaf65cceade37ea88faeb6e11b1))
- **styles:** split the information card styles ([951b41a](https://github.com/Sebas200702/anidev-v2/commit/951b41af614418d9ae037bc3012c9d7a781f0f38))
- **ui:** drop the unused emblem props of the section headings ([eda3cbf](https://github.com/Sebas200702/anidev-v2/commit/eda3cbfc1a5914c2a9cc5e18e5f79d171d141e4a))
- **welcome:** import the artist helper from its barrel ([1a7d572](https://github.com/Sebas200702/anidev-v2/commit/1a7d572009003ecf6dde221937529136ddabb500))

### Documentation

- **odd:** add the performance budget and its tasks ([9f1ff9e](https://github.com/Sebas200702/anidev-v2/commit/9f1ff9e0d9e320ac2f87b1b3d09de540c862f1b2))
- **odd:** close the detail pages and the landing ([3e1d369](https://github.com/Sebas200702/anidev-v2/commit/3e1d3693ad727e5c239b8a094b2914e260d06a53))
- **odd:** drop the artwork deletion script ([4ad9504](https://github.com/Sebas200702/anidev-v2/commit/4ad9504353aca3114c74c86f9b9b77a2f9810537))
- **odd:** record the approvals and progress of the redesign ([f433ada](https://github.com/Sebas200702/anidev-v2/commit/f433adabbb303324d63f136fc50938cdb8e61b0d))
- **odd:** record the final measurements ([5210a49](https://github.com/Sebas200702/anidev-v2/commit/5210a49919d89d964d682c3805dd903ca34e0e76))
- **odd:** record the landing covers and task progress ([6222550](https://github.com/Sebas200702/anidev-v2/commit/6222550b8d94be20651f78e17aa06be7f599ece5))
- **odd:** record the performance fixes and the image decision ([6b8f22d](https://github.com/Sebas200702/anidev-v2/commit/6b8f22d92598d41f86bc0361f0eb56b7b0283a65))
- **redesign:** add the plan for the approved mockups ([3285357](https://github.com/Sebas200702/anidev-v2/commit/328535708a50dc22c77cee9b2412bea580e7cd98))
- **redesign:** record approvals and the detail page change ([826fb93](https://github.com/Sebas200702/anidev-v2/commit/826fb93de57e14925547b5143c371b89edfe4fd3))
- **redesign:** record the people card and view switch decisions ([a447c29](https://github.com/Sebas200702/anidev-v2/commit/a447c293edda34ddf0f6a2486082feb113299873))

## [0.90.0](https://github.com/Sebas200702/anidev-v2/compare/v0.89.2...v0.90.0) (2026-12-28)

### Features

- **calendar:** pick a season year directly ([4c16701](https://github.com/Sebas200702/anidev-v2/commit/4c167015438ac49f74c854bd2a130fc3a71d2891))

### Bug Fixes

- **theme:** make the pixel scenes follow the accent colour ([730db37](https://github.com/Sebas200702/anidev-v2/commit/730db3768d96bab452cf34ff187ed21a14960628))

## [0.89.2](https://github.com/Sebas200702/anidev-v2/compare/v0.89.1...v0.89.2) (2026-12-28)

### Bug Fixes

- **media:** tell Wikimedia how to reach the site ([c65ecaf](https://github.com/Sebas200702/anidev-v2/commit/c65ecaf508548fd5834b3f4356f6117443d5d507))
- **media:** treat a refused original as throttled and ask once ([168d41f](https://github.com/Sebas200702/anidev-v2/commit/168d41fe734047895443835b87a00364817ad5a5))

### Documentation

- **media:** note that Wikimedia wants a contact ([39c391d](https://github.com/Sebas200702/anidev-v2/commit/39c391d24d87a76bffe82692f0ecab26366c9ad5))

## [0.89.1](https://github.com/Sebas200702/anidev-v2/compare/v0.89.0...v0.89.1) (2026-12-28)

### Bug Fixes

- **ai:** read news pages in one request, on Groq only ([11209ed](https://github.com/Sebas200702/anidev-v2/commit/11209ed768042942059aef9efefaec8f8bae7db0))
- **news:** stop asking models twice about one story ([ec37b83](https://github.com/Sebas200702/anidev-v2/commit/ec37b83406e2bc21babe1b8dcb91b666d2645160))

### Code Refactoring

- **news:** share the gate mocks and sort reading keys by code unit ([9f52003](https://github.com/Sebas200702/anidev-v2/commit/9f52003524b4368d82e0f6234609b810ee04e37c))

## [0.89.0](https://github.com/Sebas200702/anidev-v2/compare/v0.88.0...v0.89.0) (2026-12-28)

### Features

- **media:** credit Wikimedia Commons pictures on person and artist pages ([dfd65e6](https://github.com/Sebas200702/anidev-v2/commit/dfd65e6fb8080a34f0b7433d1c9cd27a6c29e175))

## [0.88.0](https://github.com/Sebas200702/anidev-v2/compare/v0.87.1...v0.88.0) (2026-12-28)

### Features

- **anime:** draw initials in cast, staff lists and the artist card ([d155f8e](https://github.com/Sebas200702/anidev-v2/commit/d155f8e131bceb322e0cc639bcde3b8a94086563))
- **people:** draw initials for people without a picture and credit X portraits ([e987e41](https://github.com/Sebas200702/anidev-v2/commit/e987e41583ca00eef069b3328ac3e2d20b2d6219))

## [0.87.1](https://github.com/Sebas200702/anidev-v2/compare/v0.87.0...v0.87.1) (2026-12-27)

### Bug Fixes

- **news:** replace outdated drafts and stop telling event dates as premieres ([d3a922f](https://github.com/Sebas200702/anidev-v2/commit/d3a922fa4f13786808619f96f54fd844f18c34bc))

## [0.87.0](https://github.com/Sebas200702/anidev-v2/compare/v0.86.0...v0.87.0) (2026-12-27)

### Features

- **db:** record which entities had pictures replaced or removed ([e5bcca2](https://github.com/Sebas200702/anidev-v2/commit/e5bcca2789daa7c1dcacb9fac254f6dc73bbfb4f))
- **media:** carry the entity picture revision in URLs and cached payloads ([f1e69fd](https://github.com/Sebas200702/anidev-v2/commit/f1e69fd32e66a286254071086f6bd7b28889a3e2))
- **media:** keep the current picture revision for a year ([91f14ac](https://github.com/Sebas200702/anidev-v2/commit/91f14ac875156c68b4ec0885d893d43cc27fc125))

### Bug Fixes

- **media:** never keep a year bytes older than the revision named ([578f476](https://github.com/Sebas200702/anidev-v2/commit/578f476fecec06c39d7daaa8e4ea4a3b221076a3))

### Tests

- **cache:** expect the new picture payload keys ([d7c5738](https://github.com/Sebas200702/anidev-v2/commit/d7c573898e5c753b7168a1e450f8c1c7532d6554))
- **media:** keep stored paths unstamped in cached payloads ([544a5d0](https://github.com/Sebas200702/anidev-v2/commit/544a5d0d31e0ab66611fc4d3a7ff65366450685d))

## [0.86.0](https://github.com/Sebas200702/anidev-v2/compare/v0.85.1...v0.86.0) (2026-12-27)

### Features

- **music:** show the artist's Wikipedia biography with its credit ([6593a55](https://github.com/Sebas200702/anidev-v2/commit/6593a55ecdb4583f48a82e051079e0a24ba8e32e))

## [0.85.1](https://github.com/Sebas200702/anidev-v2/compare/v0.85.0...v0.85.1) (2026-12-27)

### Bug Fixes

- **news:** choose the entry by the season or the name of the news ([06b49c0](https://github.com/Sebas200702/anidev-v2/commit/06b49c031057b67b395ab11eda3c5d7b9bb03785))
- **news:** say the headline once and name a video as its source does ([bd68678](https://github.com/Sebas200702/anidev-v2/commit/bd6867882533d234690df749ff2f57898f3cc62a))
- **news:** tell plain sentences and never a new cast member no source says ([42b1ea1](https://github.com/Sebas200702/anidev-v2/commit/42b1ea1c73de341bd7777b1c62ad91054057b692))

### Documentation

- **news:** describe deceased people, known names and entry choice ([5ebd152](https://github.com/Sebas200702/anidev-v2/commit/5ebd15272c50eeadff0873e8028079e439265891))

## [0.85.0](https://github.com/Sebas200702/anidev-v2/compare/v0.84.0...v0.85.0) (2026-12-27)

### Features

- **media:** stamp a revision and name the stored picture in URLs ([0912119](https://github.com/Sebas200702/anidev-v2/commit/091211941ec593bd58cffa3003fcf5fcbad74f68))

### Bug Fixes

- **media:** store and compare picture paths without their revision ([790b83a](https://github.com/Sebas200702/anidev-v2/commit/790b83aa7e61442ad61ccfc87c3fa59c740a1c3e))

### Tests

- **media:** share the route and optimize mocks ([6581aad](https://github.com/Sebas200702/anidev-v2/commit/6581aade6b562ff73684db67e275070502e25a61))

## [0.84.0](https://github.com/Sebas200702/anidev-v2/compare/v0.83.0...v0.84.0) (2026-12-27)

### Features

- **media:** sign the stored pictures of a slot ([0726aac](https://github.com/Sebas200702/anidev-v2/commit/0726aac317f9bed6e117221fd6c60da209838d89))

### Bug Fixes

- **media:** file optimized bytes under the rows they came from and bound the resize queue ([fadf366](https://github.com/Sebas200702/anidev-v2/commit/fadf366a10783d6b133832f8a43f93ba25e3a6c8))
- **media:** import the music cover through its barrel ([e785b89](https://github.com/Sebas200702/anidev-v2/commit/e785b89e526fa3524d1311e6b94ca713427e5fcf))
- **media:** keep picture lists for an hour and document the rollback ([97e3bb5](https://github.com/Sebas200702/anidev-v2/commit/97e3bb5e811ee021c726fa61dbecc55e8c3b837f))
- **media:** revalidate corrected pictures and accept named URLs ([6dc0f42](https://github.com/Sebas200702/anidev-v2/commit/6dc0f42a5ee073729659e200aefb1d3d1799f4f6))

## [0.83.0](https://github.com/Sebas200702/anidev-v2/compare/v0.82.0...v0.83.0) (2026-12-27)

### Features

- **news:** choose among the candidates of a story ([d7e464d](https://github.com/Sebas200702/anidev-v2/commit/d7e464d5afced5834c8595bd04951c06916abda0))
- **news:** link candidates and keep one-sentence stories as briefs ([5dbb83d](https://github.com/Sebas200702/anidev-v2/commit/5dbb83de754c91a778810de3050457b33285bbfe))
- **news:** write with the facts of the work and our catalog ([9b5e32b](https://github.com/Sebas200702/anidev-v2/commit/9b5e32b692e4498ad004e755bfc19cb8e8371936))

### Bug Fixes

- **news:** keep a link chosen among candidates below the gate ([be5f26e](https://github.com/Sebas200702/anidev-v2/commit/be5f26e8e0f684ef13c27a070464fed878ba6832))
- **news:** make no draft and no AI call for an unreadable story ([fc64361](https://github.com/Sebas200702/anidev-v2/commit/fc64361d766ce5e65024f584b6aedec67c94793c))

## [0.82.0](https://github.com/Sebas200702/anidev-v2/compare/v0.81.1...v0.82.0) (2026-12-27)

### Features

- **about:** credit TMDB and AnimeThemes as data sources ([132cb24](https://github.com/Sebas200702/anidev-v2/commit/132cb24adbab0b359b3145242a9079414f52c24d))
- **ai:** add eight free providers and image understanding ([0b1872c](https://github.com/Sebas200702/anidev-v2/commit/0b1872c8eaccaa9a833fd77ca84e1e52a99b1a8a))
- **ai:** add read-only tools built from domain services ([0a34569](https://github.com/Sebas200702/anidev-v2/commit/0a345690607f511b43b32f562dd25c951ccf37ed))
- **ai:** add the AI call history table ([6fb798b](https://github.com/Sebas200702/anidev-v2/commit/6fb798bca4b2533ed6898e33058ae9b64c273048))
- **ai:** add the ai domain and fix provider rotation ([6dacff6](https://github.com/Sebas200702/anidev-v2/commit/6dacff645a7d8a3cbb5319d9d62626c728f27057))
- **ai:** add the news writer agent and its draft check ([2403b34](https://github.com/Sebas200702/anidev-v2/commit/2403b348d478212d2856f5cab86694b1d23f1af9))
- **ai:** let models search the whole catalog ([d63e6cc](https://github.com/Sebas200702/anidev-v2/commit/d63e6cc43d7f35ecefb78fc77e2b42affdf48c7f))
- **ai:** rotate free LLM services within their quotas ([560e83a](https://github.com/Sebas200702/anidev-v2/commit/560e83ab0daf8b2c3ee0afe772b413cd88c99281))
- **ai:** tune the news writer after a live test ([5523765](https://github.com/Sebas200702/anidev-v2/commit/55237652a7e5900f524ad502b30f3eac48577407))
- **db:** add artist images, artist external ids and duplicate marks ([dbfb9c3](https://github.com/Sebas200702/anidev-v2/commit/dbfb9c3727784a836edabbdf661def3cce57bf50))
- **db:** add entity facts, person_tmdb and the artist merge pointer ([eee58b7](https://github.com/Sebas200702/anidev-v2/commit/eee58b77f05f93088b3f3cf277700ddc6b90b7fa))
- **db:** add profile fields and links for artists, staff and studios ([c5a017e](https://github.com/Sebas200702/anidev-v2/commit/c5a017e3c5de1beed73bf185f2dcf61ce9582ff8))
- **db:** add the magazine images table ([0b6eb94](https://github.com/Sebas200702/anidev-v2/commit/0b6eb94354f659a4a55fc2235f142ad71af279bc))
- **db:** give magazines their own tables and a repeatable copy ([e18b022](https://github.com/Sebas200702/anidev-v2/commit/e18b022661c68f5b85c2e057cf3fed102ef35f95))
- **music:** add the media tab and own images to artists ([41a70c9](https://github.com/Sebas200702/anidev-v2/commit/41a70c904df744c23be090e08df404969c7de12c))
- **news:** add news tables and the published read side ([9ce1030](https://github.com/Sebas200702/anidev-v2/commit/9ce10300ebd87e40464e36949d14aa1c5773a01a))
- **news:** add the private review queue for editors ([c15e5a6](https://github.com/Sebas200702/anidev-v2/commit/c15e5a6b88c4ce85f1ac1633240630ed60ce41e5))
- **news:** add the public news pages ([9fbe0aa](https://github.com/Sebas200702/anidev-v2/commit/9fbe0aa70f9d4d0b0471f160b1d90f1d90c66c1b))
- **news:** compose English drafts from stories ([47249da](https://github.com/Sebas200702/anidev-v2/commit/47249da5516e14bac077450ffb0b6758d1580c1d))
- **news:** compose on a schedule in a worker container ([dcf88b2](https://github.com/Sebas200702/anidev-v2/commit/dcf88b299685b6f8d6b1de55f98f8faa142aca08))
- **news:** join the source reader ([fa8d529](https://github.com/Sebas200702/anidev-v2/commit/fa8d529b803a649588fa3cf33d0babea8ec6ec24))
- **news:** lay out the article in two columns under a lower header ([1b51daf](https://github.com/Sebas200702/anidev-v2/commit/1b51daf94e840715d4f3d50dd1ca60b81ea78adf))
- **news:** publish clean articles and review only the doubtful ones ([b143361](https://github.com/Sebas200702/anidev-v2/commit/b143361167a28fef34df8ec539121753bf442ab4))
- **news:** read the sources through sanitised tools and publish only verified text ([12911fe](https://github.com/Sebas200702/anidev-v2/commit/12911fe55a5b2758e952ae6d11959f93592b30fd))
- **news:** review drafts as readers will see them, with the doubt in place ([9a38859](https://github.com/Sebas200702/anidev-v2/commit/9a388598e26845e07d37146a2e582cbf0b5a06ff))
- **news:** write from richer labelled facts and catalog context ([1aa6899](https://github.com/Sebas200702/anidev-v2/commit/1aa68993f4fb18ef5452bf67747916ce34fcf646))
- **people:** add the media tab to characters and staff ([eca3ee0](https://github.com/Sebas200702/anidev-v2/commit/eca3ee0cd7da1b076df97b594b07858b27fb193d))
- **people:** show awards as cards grouped by awarding body ([9b34e92](https://github.com/Sebas200702/anidev-v2/commit/9b34e92b38afbad7ad4c6c20de4810c58d394f41))
- **people:** show notable works as posters and awards with year and work ([c5e02c6](https://github.com/Sebas200702/anidev-v2/commit/c5e02c6b3a627e6c889fd582ec8f63c4f841effd))
- **people:** show the full profile of artists, staff, characters and studios ([a27ea3e](https://github.com/Sebas200702/anidev-v2/commit/a27ea3ea83b9149c136d8f82369ff754e7233d99))
- **people:** show the new facts and hide merged artists ([85d8c40](https://github.com/Sebas200702/anidev-v2/commit/85d8c40d8d0df548d6e5bb74923972bb55eacc9b))
- **people:** word the facts for readers and find merged artist names ([44b7a1c](https://github.com/Sebas200702/anidev-v2/commit/44b7a1cfd990c7dda7bacafc19fcb977a780f402))
- **producer:** add the media tab and stored logos to magazines ([9e7b2c6](https://github.com/Sebas200702/anidev-v2/commit/9e7b2c6f90bb6120ce3b98f1e2e273f6bd4661d6))
- **producer:** add the media tab to studios ([9b039e1](https://github.com/Sebas200702/anidev-v2/commit/9b039e144615e2e0b4235139f880877538756538))
- **producer:** read magazines from their own table ([64e0130](https://github.com/Sebas200702/anidev-v2/commit/64e013097589a9059ae536254c74ce435a60f46c))
- **search:** identify images through the AI module ([9bd31e8](https://github.com/Sebas200702/anidev-v2/commit/9bd31e800a05bb8d656977f7987f0e6436f30381))
- join the news section and the AI module with the entity data ([84940a0](https://github.com/Sebas200702/anidev-v2/commit/84940a0fee7eaa225bc417a8b54fb24f03c1f3f8))

### Bug Fixes

- **ai:** bound the safety checks of the catalog search ([bae1d96](https://github.com/Sebas200702/anidev-v2/commit/bae1d9620bc5dc18a86ef4e43cd3e1f6bc2f194f))
- **ai:** close the gaps found in the tools review ([0b93c0f](https://github.com/Sebas200702/anidev-v2/commit/0b93c0fd20b7d4a314d0500e01f298422aa21d73))
- **ai:** correct providers after the first live trial ([b07de1b](https://github.com/Sebas200702/anidev-v2/commit/b07de1bff9043645add6cad8aff46ce29fc8fbb3))
- **ai:** rotate when one provider rejects a request ([16d410f](https://github.com/Sebas200702/anidev-v2/commit/16d410f089afa1485e738aa01ed30f64b9cce045))
- **news:** check the subject, every name and the whole sentence of a claim ([3df1e70](https://github.com/Sebas200702/anidev-v2/commit/3df1e703757f2b50c7935f2cd5984d5fc560fb11))
- **news:** hold headline-only facts and links, and read with another model ([7035755](https://github.com/Sebas200702/anidev-v2/commit/7035755ff42b5eb55525d61753ca57ffc481823b))
- **news:** join the stricter claim checks ([c6ab739](https://github.com/Sebas200702/anidev-v2/commit/c6ab739bbd4ef92db25f77595136ce168d3b0c72))
- **news:** keep people's edits, hold changed facts, send no headline to models ([410c35c](https://github.com/Sebas200702/anidev-v2/commit/410c35c51470b59eff9eaa58f357ee7f265a7ce1))
- **news:** one note per doubt, no bare years, thin stories apart ([8ceae2c](https://github.com/Sebas200702/anidev-v2/commit/8ceae2c398dde4f32293423c58af672e845ca2b6))
- **news:** write and publish only from facts that say what they mean ([91908e2](https://github.com/Sebas200702/anidev-v2/commit/91908e28c015148139999a5d1f6fdc044f10a629))
- **people:** give groups no birth date and each fact its icon ([8ff98fb](https://github.com/Sebas200702/anidev-v2/commit/8ff98fbc73ab1d406ed2e19ef5002839281834db))
- **people:** hide ambiguous id links and name official websites ([ad5cec3](https://github.com/Sebas200702/anidev-v2/commit/ad5cec3d3abb87ed3322eecf3628c4a088af6d4c))
- **people:** keep the hover of one poster to itself ([5b70594](https://github.com/Sebas200702/anidev-v2/commit/5b705940bff6e6078e4e4230dd1b1c23dd8ae7be))
- **producer:** draw studio logos on a plate that keeps dark art readable ([085aa02](https://github.com/Sebas200702/anidev-v2/commit/085aa02fedaf35ad73dcf6347c31a3dac26d1c95))
- **producer:** show one name per magazine and keep its search fast ([20ee762](https://github.com/Sebas200702/anidev-v2/commit/20ee762f57276dc22606e15dac495648361f89e5))
- **search:** protect image search quota and visitor photos ([7e72eec](https://github.com/Sebas200702/anidev-v2/commit/7e72eec70f910441a700a29a99a3439b8b49daf1))
- **search:** word a model-only image match as a guess ([1325ecd](https://github.com/Sebas200702/anidev-v2/commit/1325ecd6c49cd9adcfde4d8dabdee1201181b699))
- **ui:** keep the active tab in view on narrow screens ([e065f40](https://github.com/Sebas200702/anidev-v2/commit/e065f40647258123be3a703fcaccaee5878cd404))
- settle the static analysis findings ([2f58756](https://github.com/Sebas200702/anidev-v2/commit/2f587564547a3c7678527c3cad1a5ab43c6d84b6))

### Code Refactoring

- **news:** tell only new facts and confirm the main claim ([18dcc09](https://github.com/Sebas200702/anidev-v2/commit/18dcc09ad4469fe93c6cf88b3dc101fadabc0028))

### Tests

- **e2e:** expect the News link in the navigation ([ed57503](https://github.com/Sebas200702/anidev-v2/commit/ed575039489f0a82ada6d60b93a9bb59f4610461))
- **news:** rest the auto-publish article on verified claims ([3bee980](https://github.com/Sebas200702/anidev-v2/commit/3bee980fe16ab46d40333823c85ffeae4f91da35))
- **producer:** mock the facts in the studio media test ([dc4f2d7](https://github.com/Sebas200702/anidev-v2/commit/dc4f2d78fdf87afc699a835b907723477ce54df6))

### Documentation

- **ai:** log the catalog search review ([69f428f](https://github.com/Sebas200702/anidev-v2/commit/69f428f1aae497a0cd4ade291bcd26f4582d9d2f))
- **ai:** log the image search review and provider research ([a66b0bb](https://github.com/Sebas200702/anidev-v2/commit/a66b0bb379bbf703ce7d442761bab32896dee9e5))
- **ai:** log the live trial ([536cd32](https://github.com/Sebas200702/anidev-v2/commit/536cd326485cb53b27d34aca828b31ff4746ddfe))
- **ai:** log the news writer live test ([2d63a83](https://github.com/Sebas200702/anidev-v2/commit/2d63a8379901e8256d22cf4a04bf66ff0931d41b))
- **ai:** log the tools review and catalog search ([4622ab0](https://github.com/Sebas200702/anidev-v2/commit/4622ab08130f5ea663f9b71bf372a574a541d9b4))
- **ai:** plan tools, modalities and image search ([1cbdf4b](https://github.com/Sebas200702/anidev-v2/commit/1cbdf4ba448a211e1c98b20ef8e0f6037e37c54f))
- **ai:** specify the AI module ([bb7431d](https://github.com/Sebas200702/anidev-v2/commit/bb7431d9a36a72a0257e13b4c5f00e6c6e95c408))
- **news:** format the composer readme ([8741eac](https://github.com/Sebas200702/anidev-v2/commit/8741eac649539406c8ed211e821a33a4ef403332))
- **news:** log the approved review redesign ([735b285](https://github.com/Sebas200702/anidev-v2/commit/735b285b003a97bd6937e75f225ae9ab6d3f411c))
- **news:** log the decision to let the agent read the sources ([417d3c9](https://github.com/Sebas200702/anidev-v2/commit/417d3c9352f652434d6140784f246a01a608fab2))
- **news:** log the first real trial and add the facts task ([4d1348c](https://github.com/Sebas200702/anidev-v2/commit/4d1348c35f3fab92deb9817a40cc72c8ad04e574))
- **news:** log the publishing gate and the schedule worker ([2662aea](https://github.com/Sebas200702/anidev-v2/commit/2662aeacfa44db86a4f9ac1c98c6953dbaee2320))
- **news:** log the review redesign and the live trial ([1d3351c](https://github.com/Sebas200702/anidev-v2/commit/1d3351c7a350c2a9583a916a93ee5f7d12ba9837))
- **news:** log the scraper source and its review ([f006357](https://github.com/Sebas200702/anidev-v2/commit/f00635700cf64543171e8ef636bff1ec9f994fca))
- **news:** log the second trial and the request for richer facts ([0c95f16](https://github.com/Sebas200702/anidev-v2/commit/0c95f164bd68d3edf9c60ba1a6406072a43e517b))
- **news:** log the third trial and the new hypothesis ([49c9713](https://github.com/Sebas200702/anidev-v2/commit/49c9713cae61fce940fcdaf90227b2ac43929bd1))
- **news:** mark the composer done ([ceb69c5](https://github.com/Sebas200702/anidev-v2/commit/ceb69c59435c47276f9fed31cf42228104d47111))
- **news:** record the approved design and English articles ([728ad46](https://github.com/Sebas200702/anidev-v2/commit/728ad46e171b09b67dba8b628f065c8509a65474))
- **news:** record the public pages and the review queue decisions ([9e14c47](https://github.com/Sebas200702/anidev-v2/commit/9e14c47aff131eea6ad781325191b24c31e9b941))
- **news:** review only doubtful articles, by two editor accounts ([3659617](https://github.com/Sebas200702/anidev-v2/commit/3659617d939b2515fd5aa72e115a56a36b701f12))
- **news:** specify the news section ([df15250](https://github.com/Sebas200702/anidev-v2/commit/df152503ea71a7de672d74448d4241c8e426f06c))

## [0.81.1](https://github.com/Sebas200702/anidev-v2/compare/v0.81.0...v0.81.1) (2026-12-27)

### Bug Fixes

- **calendar:** hide an episode total the schedule already passed ([823d45a](https://github.com/Sebas200702/anidev-v2/commit/823d45ab4debfa6b95892c620b05f3a3bda713b0))

## [0.81.0](https://github.com/Sebas200702/anidev-v2/compare/v0.80.0...v0.81.0) (2026-12-27)

### Features

- **calendar:** split the week into Anime and Manga ([36cae54](https://github.com/Sebas200702/anidev-v2/commit/36cae5487b68e244625cd48c65eea060b95a465f))

### Bug Fixes

- **calendar:** count every chapter of a day, not only the listed ones ([31f6899](https://github.com/Sebas200702/anidev-v2/commit/31f6899cfb479aaf196eb27a3e104053e736863c))
- **calendar:** stop the page jumping when the viewer's zone applies ([be38c44](https://github.com/Sebas200702/anidev-v2/commit/be38c442176a14d5aff153223a1137e71b9a47e7))
- **search:** draw the quick-search idle state with the pixel scene ([a21b6a1](https://github.com/Sebas200702/anidev-v2/commit/a21b6a10c7402bcaac702558c61760cf431936a7))

### Performance Improvements

- **manga:** read the sequel chain and reader groups through their indexes ([a4d6d13](https://github.com/Sebas200702/anidev-v2/commit/a4d6d134a27aed8699285fa37006788aa2e4233c))
- **search:** read only what the search landing shows ([60b9154](https://github.com/Sebas200702/anidev-v2/commit/60b91547b7bc427302f4f2ba0c21328039eecd5f))
- **ui:** load first-viewport images first, at the size they are drawn ([ace27be](https://github.com/Sebas200702/anidev-v2/commit/ace27be5b6313714efa5f02588c822f513a7bb1e))

## [0.80.0](https://github.com/Sebas200702/anidev-v2/compare/v0.79.0...v0.80.0) (2026-12-26)

### Features

- **anime:** add the /anime landing with season, airing today and browse sections ([490068a](https://github.com/Sebas200702/anidev-v2/commit/490068a870bd984f453522a43b24f928ead90143))
- **anime:** add the 80s and shrink the decade cards ([c6652a9](https://github.com/Sebas200702/anidev-v2/commit/c6652a99c7164cd380679a4974e327da4ec1a5fb))
- **anime:** detail tabs with Grid/List switch, tag groups and timeline rail ([2f1a132](https://github.com/Sebas200702/anidev-v2/commit/2f1a132cbb346e499057e14da88b372584f5690f))
- **anime:** show the next episodes in the viewer's time zone ([0c6f17d](https://github.com/Sebas200702/anidev-v2/commit/0c6f17d75b7edc22187c87560e28f9a23f66da53))
- **calendar:** add the season view with filters and load on scroll ([622c439](https://github.com/Sebas200702/anidev-v2/commit/622c439634f00f479c370405de4fbcf6e350d0f7))
- **calendar:** add the week view with viewer-zone hours, countdown and now line ([bfe72b8](https://github.com/Sebas200702/anidev-v2/commit/bfe72b82989a13f697ee01b47246496d66946a0e))
- **calendar:** add the week view with viewer-zone hours, countdown and now line ([b768a43](https://github.com/Sebas200702/anidev-v2/commit/b768a437e24a4cd84fc00773e66d22ba4d9553e6))
- **calendar:** add week and season queries with JST to viewer time-zone logic ([dd880e6](https://github.com/Sebas200702/anidev-v2/commit/dd880e67716b4b3635feb28fa8553d583e68b440))
- **calendar:** link the landing, add showcase entries and end-to-end coverage ([14494f9](https://github.com/Sebas200702/anidev-v2/commit/14494f96b94e0184338b8e2f49edb228ea12836a))
- **entities:** five-column grids, grid/list switches and tag genres on entity pages ([ed826b8](https://github.com/Sebas200702/anidev-v2/commit/ed826b8c8f2c371752d830cd288dbead52d12125))
- **episodes:** refuse playback of episodes that have not aired ([d7e00ad](https://github.com/Sebas200702/anidev-v2/commit/d7e00adc3b5091825b8cc36d6b5d565c1d4a51c9))
- **episodes:** show unaired episodes as coming soon with their date ([c6497c2](https://github.com/Sebas200702/anidev-v2/commit/c6497c26f6e846ee56cb101348bcc65dee794110))
- **home:** raised dithered bands, hero header and rail, phone trending and search plane ([3734d1d](https://github.com/Sebas200702/anidev-v2/commit/3734d1dd4e1ba61d485e4ac85ed9dd3bbd8e868f))
- **manga:** add the /manga landing with readable works, groups, ranked lists and adaptations ([7a2234f](https://github.com/Sebas200702/anidev-v2/commit/7a2234febe10e57043456ac160fd20ef0000ac04))
- **manga:** chapters by volume, anime adaptation and reading order sections ([dfc7295](https://github.com/Sebas200702/anidev-v2/commit/dfc7295f31474cd4dac703b9ccb73fdd809a80e0))
- **manga:** full-width hero actions on phones; record T7 ([7de944b](https://github.com/Sebas200702/anidev-v2/commit/7de944bbebe43288dd55efa1d629602438df26cf))
- **manga:** show magazine logos on the landing and their pages ([6b17f98](https://github.com/Sebas200702/anidev-v2/commit/6b17f98068d22c4dd47d43711165686725c5d9cd))
- **manga:** show the most read magazines that have a logo ([fa168ef](https://github.com/Sebas200702/anidev-v2/commit/fa168ef9d0cb9b355dd244ef8440c19c541e33ea))
- **music:** add the /music landing with top themes, season, artists, anime and years ([0049750](https://github.com/Sebas200702/anidev-v2/commit/004975058c905c2da56b8685781e663ccf7450fa))
- **music:** turn the by-year section into a record crate ([a347032](https://github.com/Sebas200702/anidev-v2/commit/a34703231355c3181816b8ea812e10cc58312034))
- **nav:** point the menus to the landings and the calendar ([f983706](https://github.com/Sebas200702/anidev-v2/commit/f983706bd285121633b766e3dc03fffda14c3b33))
- **party:** invite friends under the player, code cells and the redesigned lobby ([3970a36](https://github.com/Sebas200702/anidev-v2/commit/3970a363f0a678ecd3ec7ded2ee0b264eee25bd5))
- **player:** larger queue, section headers, order paths and the song themes under the players ([08cf577](https://github.com/Sebas200702/anidev-v2/commit/08cf5779be8ffd5f4de6044d2954d0b39d0ba7eb))
- **search:** designed landing, section headers in All, voice portraits and pixel empty states ([3c04f1d](https://github.com/Sebas200702/anidev-v2/commit/3c04f1da4718b6084ef704db66eb64e35f8495de))
- **settings:** pixel headings and scenes on the preferences pages ([cfa2d64](https://github.com/Sebas200702/anidev-v2/commit/cfa2d64e48337b76f0e5409db251afe7e50e6e12))
- **showcase:** rebuild the design system page from its board ([d51766b](https://github.com/Sebas200702/anidev-v2/commit/d51766b10cbaa954365d47c42d5230e6063cf1c9))
- **showcase:** redesign the catalog and the component page ([d48370e](https://github.com/Sebas200702/anidev-v2/commit/d48370eb1ff576a8a8c6340f1af0213e495d1045))
- **ui:** add pixel emblems, pixel scenes and square-cut icons ([efa6ece](https://github.com/Sebas200702/anidev-v2/commit/efa6eceffa37b2cf60a6c22df30424fbf6674706))
- **ui:** add the stepped score corner, record arc and manga spines ([ef79f0e](https://github.com/Sebas200702/anidev-v2/commit/ef79f0e396675d5d98e594083ef483272fc2c36c))
- **ui:** pixel scenes on information, access and not-found pages ([3bd159a](https://github.com/Sebas200702/anidev-v2/commit/3bd159a7d249e08ed977066c959edaf533d6cf11))
- **ui:** redesign the section header and the slider controls ([f8f8c68](https://github.com/Sebas200702/anidev-v2/commit/f8f8c68437e3b2394570241a230cf146d32b7723))
- **ui:** replace the song row in every view with the plain horizontal row ([8df6e36](https://github.com/Sebas200702/anidev-v2/commit/8df6e3693d76aa7952bf84f5aaf346ba7bcb4695))
- **ui:** show people as portraits and add manga spines and editorial thumbs ([2652e41](https://github.com/Sebas200702/anidev-v2/commit/2652e41cd1ed6500f63764e52a0daafadca4fec2))
- continue saved progress from the anime and manga hero button ([f49d6c2](https://github.com/Sebas200702/anidev-v2/commit/f49d6c2d025ba84ace04c099778b66183884b927))

### Bug Fixes

- **anime:** draw the episode list rows as the card views board ([38d7446](https://github.com/Sebas200702/anidev-v2/commit/38d7446b0a84caaa0704c1ad921bcfaf16bf2cb8))
- **anime:** give the season leaders their own width ([9117c0b](https://github.com/Sebas200702/anidev-v2/commit/9117c0b699237e96114576a49d942ec9c9271d72))
- **anime:** mark the episode to resume on the episodes tab ([ec38e3c](https://github.com/Sebas200702/anidev-v2/commit/ec38e3c2003f3408b3cb5f200107bb53b086b3b2))
- **anime:** open the calendar from the season shelf ([b038652](https://github.com/Sebas200702/anidev-v2/commit/b0386524e1c4a884cd121405f48a9383a878b324))
- **anime:** show fewer overview cards on phones ([1a19f0a](https://github.com/Sebas200702/anidev-v2/commit/1a19f0ab5367a2ca086b18cbcec11d4ce98252b6))
- **calendar:** dim and fold past entries and draw the All tab icon ([510b546](https://github.com/Sebas200702/anidev-v2/commit/510b546b26b8999cfc1fb728799bed64011394ae))
- **calendar:** hide premiere days nobody has confirmed ([e12f50c](https://github.com/Sebas200702/anidev-v2/commit/e12f50c3663b8ce62bb88ecfda9f9b91cbf37b04))
- **calendar:** list each day's chapters with their covers ([a99c9ff](https://github.com/Sebas200702/anidev-v2/commit/a99c9ff3b13cf469d6951ff41e24c341e8c65bcd))
- **calendar:** sort season genres with an explicit comparator ([5b256ee](https://github.com/Sebas200702/anidev-v2/commit/5b256ee5b4187c3d00781f8df2448c8170f2b2a4))
- **home:** keep the hero copy clear of the header and the rail ([75ed6f3](https://github.com/Sebas200702/anidev-v2/commit/75ed6f34ead6c42f36f5fc6d37d11a4b52f56785))
- **home:** match the phone hero, search closer and artist icon to the board ([692c660](https://github.com/Sebas200702/anidev-v2/commit/692c660b2ed7bd5b8e3d8964c1da606e6553360d))
- **manga:** add the related list view, volume spines and chapter progress on first visit ([3d5f624](https://github.com/Sebas200702/anidev-v2/commit/3d5f62453a62511384471a084c20f265631fbef9))
- **manga:** fill reader groups, magazine names and type covers ([d264e89](https://github.com/Sebas200702/anidev-v2/commit/d264e895dc94e2969b1c05b503b67d5cbafd6c0e))
- **manga:** keep the magazine banner out of the logo treatment ([2e4905e](https://github.com/Sebas200702/anidev-v2/commit/2e4905e6d2864d4e094b552a339a045010f6e243))
- **manga:** match the landing hero to its board ([82eabf8](https://github.com/Sebas200702/anidev-v2/commit/82eabf8fa12edb69aea81748ccacc94430b66638))
- **music:** filter and sort songs by their anime's year ([4fb9ab4](https://github.com/Sebas200702/anidev-v2/commit/4fb9ab4229cdc96122e2c23b49f7ec458afddb5b))
- **music:** let the song row preview button take clicks ([15c0a1d](https://github.com/Sebas200702/anidev-v2/commit/15c0a1d821fc862e7a33930a08e733bfdddb4274))
- **music:** match the landing hero, rows, season themes and cassettes to the board ([0bfb3c2](https://github.com/Sebas200702/anidev-v2/commit/0bfb3c2335ad500765da970660318e15a9d33742))
- **party:** let the failed player show under the room and match the tab icons ([725f2a6](https://github.com/Sebas200702/anidev-v2/commit/725f2a6cc1c1a8625f5a8d624583cabde5891742))
- **party:** match the lobby to its board ([ca91d9a](https://github.com/Sebas200702/anidev-v2/commit/ca91d9a0deb52576494528dd24da4db7e67414a7))
- **player:** draw the mini player in flow on its showcase card ([b2be341](https://github.com/Sebas200702/anidev-v2/commit/b2be3413b3888d49e48f7a7e8e0412332f4e7d0d))
- **player:** keep chapter titles and covers on the reader neighbour cards ([fde70f9](https://github.com/Sebas200702/anidev-v2/commit/fde70f9ed6ecaa636a513fe855946a4da6edd10d))
- **player:** match the watch order header to the episode board ([53822ae](https://github.com/Sebas200702/anidev-v2/commit/53822ae6325f9f4b6a025bcb140ed9c35d83cdeb))
- **player:** phone links of the order paths; record T9 ([6aa90ae](https://github.com/Sebas200702/anidev-v2/commit/6aa90ae3f57fdca3d4636736aecc358b3ae2ea40))
- **search:** keep the landing when the query holds no search ([13306b3](https://github.com/Sebas200702/anidev-v2/commit/13306b36600b265b477b7424e3f1aa9cc43a6675))
- **search:** label artist and staff cards and keep studio dates as stored ([3cf8efe](https://github.com/Sebas200702/anidev-v2/commit/3cf8efed41a77f20ffb0c37942eb306ef4ff56e0))
- **search:** link the songs, roles and manga of the top result ([7e29661](https://github.com/Sebas200702/anidev-v2/commit/7e296610d50d45fef2473a68e4f16708877962b7))
- **search:** match the landing spacing, images and empty scene to the board ([edf6b8d](https://github.com/Sebas200702/anidev-v2/commit/edf6b8d729c33415eaf03108dd89cddaa0bfb04c))
- **search:** open music results as a list and tighten the landing hero ([4cb4c5a](https://github.com/Sebas200702/anidev-v2/commit/4cb4c5ad125102b04ad2944fab61c489b450761e))
- **search:** shrink large images before an image search ([0526766](https://github.com/Sebas200702/anidev-v2/commit/0526766be4bc05fdea453118060dd1825d0c8083))
- **shared:** keep long titles inside the about list mock ([4894b13](https://github.com/Sebas200702/anidev-v2/commit/4894b13a2ccfe97880bfc7cdc0cfc1ed891421f3))
- **showcase:** match the catalog previews and controls to the boards ([cec17ad](https://github.com/Sebas200702/anidev-v2/commit/cec17adf4fca235c3980889040db549a2e7460c2))
- **ui:** keep the section line under its emblem and word ([7b9b29a](https://github.com/Sebas200702/anidev-v2/commit/7b9b29a091fd84e01004f96b067dc3f9656660a6))
- **ui:** keep two cast cards per row on phones and the record arc behind the cover ([115ef0c](https://github.com/Sebas200702/anidev-v2/commit/115ef0c71d9a04d90d3835422cac4b8ba3acc28c))
- **ui:** match portrait, tag, song chip and shelf card details to the boards ([140562c](https://github.com/Sebas200702/anidev-v2/commit/140562cb246a0e937afd564b259fd9efdde19d28))
- **ui:** match section headers and view-all links to the boards ([56fa941](https://github.com/Sebas200702/anidev-v2/commit/56fa9413371e2d621730acf0d642994c62e24d22))
- **ui:** match the anime and manga landings to the boards ([c331107](https://github.com/Sebas200702/anidev-v2/commit/c331107ed30b3309e003f408baef22389d29b4da))
- **ui:** match the character, song and artist pages to the boards ([cd8dd14](https://github.com/Sebas200702/anidev-v2/commit/cd8dd14d64dcfa2759af37ff21a442e3b1d2d13d))
- **ui:** match the design system and docs blocks to their boards ([855ab0b](https://github.com/Sebas200702/anidev-v2/commit/855ab0b429656269dababa1bcc02dcd6d636bf8e))
- **ui:** match the phone staff credits and showcase episode emblems to the boards ([4d8c773](https://github.com/Sebas200702/anidev-v2/commit/4d8c773feaa65a19c9d164a783a9f28e1192c80f))
- **ui:** match the preference titles, profile banner and phone chapter filters to the boards ([04f5961](https://github.com/Sebas200702/anidev-v2/commit/04f5961fba321510e6f933e7911075920e4b0d07))
- **ui:** match the timeline tab, hero button, portraits and adaptation rows to the boards ([cd69854](https://github.com/Sebas200702/anidev-v2/commit/cd698544e62a1a3779e5aa52da2ca277dba9f6b1))
- **ui:** stop tablet layouts from squeezing portraits, hero stats and the room code ([63d7ad4](https://github.com/Sebas200702/anidev-v2/commit/63d7ad4bc8a1fb33f55cb01aac0b1142e13b5ea5))
- **user:** match the onboarding and preference headers to the boards ([da45e0e](https://github.com/Sebas200702/anidev-v2/commit/da45e0e8da2b9425795de7eac1fec3b973873abf))

### Performance Improvements

- **anime:** size the landing thumbnails and top rated cards ([f343142](https://github.com/Sebas200702/anidev-v2/commit/f3431420c987c1f36089db55f3380c93535bbbda))
- **build:** stop shipping unused server tables to the browser ([e896c59](https://github.com/Sebas200702/anidev-v2/commit/e896c59a1c4268a9e79657848bb77d8615bfc64f))
- **calendar:** download images at the size they are drawn ([24ea2c0](https://github.com/Sebas200702/anidev-v2/commit/24ea2c0e5fe63edf976b1470283519aea114cd5b))
- **calendar:** keep the hidden days inert until opened ([2b70192](https://github.com/Sebas200702/anidev-v2/commit/2b70192e81d57deaf2cfae8b194d62cd13a02cb6))

### Code Refactoring

- **search:** drop the image section from the landing ([d0de141](https://github.com/Sebas200702/anidev-v2/commit/d0de141f2e9488f9d4c12ccb5c76317568916a23))
- **search:** share the image search controls between popover and landing ([545e02f](https://github.com/Sebas200702/anidev-v2/commit/545e02fb6a7977cb5df87904c994da6c5ca67788))
- meet the code conventions the lint checks ([7de56e8](https://github.com/Sebas200702/anidev-v2/commit/7de56e8df9042536b78a94720d891820da0c48e8))

### Styles

- **manga:** merge the duplicate repository import ([4109dd3](https://github.com/Sebas200702/anidev-v2/commit/4109dd38520e977ded105ad8c6702d9aaf6b202c))

### Tests

- **catalog:** cover the landings with showcase entries and e2e ([e0f2731](https://github.com/Sebas200702/anidev-v2/commit/e0f27310d46deba03acfb87a2e9027b202566734))
- **manga:** give the reader group spec its own genre and demographic ([d43f60d](https://github.com/Sebas200702/anidev-v2/commit/d43f60d80efa37934eee40a90cd91bfd053a8060))

### Documentation

- **odd:** record T11 of the site redesign ([bb4f499](https://github.com/Sebas200702/anidev-v2/commit/bb4f4990879ceb4378b7c126ee2957b199474400))
- **odd:** record the episode release gate and the episode audit ([3a2c091](https://github.com/Sebas200702/anidev-v2/commit/3a2c0919532ba2967b238083beccfff2c1dd8420))
- **odd:** record the mockup fidelity pass ([58d4c1e](https://github.com/Sebas200702/anidev-v2/commit/58d4c1ec8b022b659a1d1b51ac80fd5a24b5cb37))
- **redesign:** add the redesign progress list ([552d633](https://github.com/Sebas200702/anidev-v2/commit/552d63397f5194a05671344c491a0cbc2d9af1cf))

## [0.79.0](https://github.com/Sebas200702/anidev-v2/compare/v0.78.0...v0.79.0) (2026-12-25)

### Features

- **seo:** identify the site brand in the home structured data ([c54dae5](https://github.com/Sebas200702/anidev-v2/commit/c54dae5bee3805000e3fd52676c298c011205e48))
- **seo:** submit only popular entity pages in the sitemap ([ba4f65e](https://github.com/Sebas200702/anidev-v2/commit/ba4f65e9738f1009cf293daa721871aad0579302))

### Bug Fixes

- **footer:** use the official Discord invite and drop the wrong YouTube link ([4daef02](https://github.com/Sebas200702/anidev-v2/commit/4daef023465720201745f908a7f8755b2de5bc9b))

### Documentation

- **readme:** link the live site ([a54836e](https://github.com/Sebas200702/anidev-v2/commit/a54836ed19af7297700f847ab2609f6830f5c63e))

## [0.78.0](https://github.com/Sebas200702/anidev-v2/compare/v0.77.0...v0.78.0) (2026-12-25)

### Features

- **auth:** keep the sign-in artwork set for a day ([17ae317](https://github.com/Sebas200702/anidev-v2/commit/17ae3175bd6b1e1d5f52d4223d4035f9c82f00ed))

## [0.77.0](https://github.com/Sebas200702/anidev-v2/compare/v0.76.1...v0.77.0) (2026-12-25)

### Features

- **continue:** confirm a removal and offer undo ([d9fd2b7](https://github.com/Sebas200702/anidev-v2/commit/d9fd2b77cb5b60dbfd2aca29fa8bdb839d59ea3a))
- **feedback:** add the shared toaster and confirmation ([848d06b](https://github.com/Sebas200702/anidev-v2/commit/848d06bfd27dab7047bfd76b31eaef1fee617ebd))
- **party:** ask and report through the shared feedback ([fb9aab1](https://github.com/Sebas200702/anidev-v2/commit/fb9aab1aa04037042be16a4d7329d9ec6ca2a5bd))
- **player:** report queue and player actions in the toaster ([423c6cb](https://github.com/Sebas200702/anidev-v2/commit/423c6cbc8a136ed9d66af7f9021361236b8a901a))
- **settings:** report account and settings actions in the toaster ([486758f](https://github.com/Sebas200702/anidev-v2/commit/486758f316d2be998cb1ed1afdd42ac4992c6c25))

### Bug Fixes

- **feedback:** close the gaps found on the running app ([bb66fcb](https://github.com/Sebas200702/anidev-v2/commit/bb66fcb408354855a54d0e510697e64de99ffbf1))
- **feedback:** keep undo and retry from overriding later changes ([692c186](https://github.com/Sebas200702/anidev-v2/commit/692c186a82f12dc717b0343cd1326879107b851a))
- **feedback:** settle refused changes per field ([809f87e](https://github.com/Sebas200702/anidev-v2/commit/809f87eebb8696e8f28afad6e7004105816c60ec))
- **party:** mark the room calls that report their own failures ([13d92b6](https://github.com/Sebas200702/anidev-v2/commit/13d92b6a2bfe5531b783523ab46e1dcd42a9940c))
- **picture:** keep absolute figures out of the document flow ([8be0cdc](https://github.com/Sebas200702/anidev-v2/commit/8be0cdca47acc43ca215f508b03d02d15392d919))

### Performance Improvements

- **build:** merge widely shared client modules ([2c34c8b](https://github.com/Sebas200702/anidev-v2/commit/2c34c8b05e46d63ae6a1ed3121512d7b0b633788))

### Tests

- **e2e:** give the registration journey its own rate limit ([b8255e0](https://github.com/Sebas200702/anidev-v2/commit/b8255e0caba0852dc58cb9fc7079d70cb0cae13c))

### Documentation

- **feedback:** record the verification of the shared feedback ([859ec99](https://github.com/Sebas200702/anidev-v2/commit/859ec9900a9e4a11ffb397b007cb05bd1ad37fe1))

## [0.76.1](https://github.com/Sebas200702/anidev-v2/compare/v0.76.0...v0.76.1) (2026-12-25)

### Bug Fixes

- **party:** converge a late joiner whose seeks cost buffering ([a0e4fd6](https://github.com/Sebas200702/anidev-v2/commit/a0e4fd60f59f5167a8277842b910f570d8b50e5a))
- **party:** report an ended episode only when the room is at its end ([dc5e338](https://github.com/Sebas200702/anidev-v2/commit/dc5e338288d1c86f5935046b23b6a8caed4fb446))
- **player:** reload skip chapters after every source open ([0b31449](https://github.com/Sebas200702/anidev-v2/commit/0b31449a0458ae61739fc0b76f3a19d0e76b5437))

### Tests

- **e2e:** cover a late joiner with slow media in a party room ([1651569](https://github.com/Sebas200702/anidev-v2/commit/1651569b141f76c271e43f0f8c3366248654f54a))

## [0.76.0](https://github.com/Sebas200702/anidev-v2/compare/v0.75.1...v0.76.0) (2026-12-25)

### Features

- **continue:** remove titles from the list and fall back to other artwork ([e50e00c](https://github.com/Sebas200702/anidev-v2/commit/e50e00c29f578e3c5266024f5651fa0eaf811ba2))

### Documentation

- **monitoring:** explain Cloudflare's connect-src 'none' CSP warnings ([c3fb2d4](https://github.com/Sebas200702/anidev-v2/commit/c3fb2d4c57a6b292e8d81b0f2e77d3bd34ea81de))

## [0.75.1](https://github.com/Sebas200702/anidev-v2/compare/v0.75.0...v0.75.1) (2026-12-24)

### Bug Fixes

- **media:** let Cloudflare cut ranges of the music it keeps ([13799b2](https://github.com/Sebas200702/anidev-v2/commit/13799b2d6a752165e7f12497fca14d4d955ef634))
- **player:** level songs, episodes and films by measured loudness ([2758f97](https://github.com/Sebas200702/anidev-v2/commit/2758f97d0c83b869ff944d943117d7ed7a996c6d))
- **player:** previous and next follow the queue ([a986d3f](https://github.com/Sebas200702/anidev-v2/commit/a986d3f649fcd4f4df34b7ede6b05419c1e4f9e8))

### Code Refactoring

- **player:** address the SonarQube remark in the loudness meter ([051817e](https://github.com/Sebas200702/anidev-v2/commit/051817e182411777085a95cab1198038c60f7858))

### Documentation

- **odd:** place the log entry apart from the one of [#322](https://github.com/Sebas200702/anidev-v2/issues/322) ([2affd51](https://github.com/Sebas200702/anidev-v2/commit/2affd51a90724c894821e48ce356995dfd7d4e1b))
- **odd:** record that previous and next follow the queue ([2bb2e6d](https://github.com/Sebas200702/anidev-v2/commit/2bb2e6d57e350aeafec33455f6fbfb1191a29bd5))
- **odd:** record why the copies at Cloudflare could not be seeked ([0ef60a7](https://github.com/Sebas200702/anidev-v2/commit/0ef60a7086e9239e38aae2c5235347e2dc2f6e31))

## [0.75.0](https://github.com/Sebas200702/anidev-v2/compare/v0.74.0...v0.75.0) (2026-12-24)

### Features

- **media:** download each music file once and serve it from disk ([e598587](https://github.com/Sebas200702/anidev-v2/commit/e5985877a6d9fa73b452220333f730854165bc63))
- **media:** keep music at Cloudflare only, not on the server ([8fa3734](https://github.com/Sebas200702/anidev-v2/commit/8fa3734513bc54aa23bf8ab512d6974c29849915))
- **party:** agree on the version before starting ([b2fcf4b](https://github.com/Sebas200702/anidev-v2/commit/b2fcf4bafc934ea32b750ecd5ed320cf2e1f5855))
- **party:** fix the version of the episode a room watches ([89e875f](https://github.com/Sebas200702/anidev-v2/commit/89e875fadbc6af1e404fd7e9390a844b391b6b7a))
- **player:** only play the room's cut of an episode ([c0cb2ba](https://github.com/Sebas200702/anidev-v2/commit/c0cb2baed524c2aab66760ed4d52b7b8a7f96c3f))
- **streaming:** tell how long each source of an episode lasts ([63439e7](https://github.com/Sebas200702/anidev-v2/commit/63439e7389f2e68d32067aca75a811d6f3d79639))

### Bug Fixes

- **layout:** keep the header inside narrow screens ([43e02e0](https://github.com/Sebas200702/anidev-v2/commit/43e02e0f83552c551c30451ecce436ee2de91296))
- **logger:** find the pretty printer on Windows ([4957dd0](https://github.com/Sebas200702/anidev-v2/commit/4957dd033487aa8195b88b242a98e5a43ca0ba8c))
- **party:** give up on a WebSocket nobody answers ([9c38f0a](https://github.com/Sebas200702/anidev-v2/commit/9c38f0a86d65583d5c6efd7a3c952839b5fe36f6))
- **party:** say what this device is really doing ([85c06a2](https://github.com/Sebas200702/anidev-v2/commit/85c06a20cc6c43a5828a7638d6fe46f141b0ad35))
- **player:** ask the server to get a song ready without a range ([f8626fe](https://github.com/Sebas200702/anidev-v2/commit/f8626fe808cea36a0fcc32f7ab75b73c132d1e17))
- **player:** keep what was removed from the queue out of it ([953911e](https://github.com/Sebas200702/anidev-v2/commit/953911e21e100934ea5002e0cb87f7a6ba1bf12e))
- **player:** leave a music video that cannot keep up ([e5bd8aa](https://github.com/Sebas200702/anidev-v2/commit/e5bd8aa42faf22cf39990264df18a50b0fda5e02))
- **player:** mini player drag, reader keys and narrow bars ([6039865](https://github.com/Sebas200702/anidev-v2/commit/603986543289bde6307a8100d82618754a29ad2c))
- **player:** try another language when a server is down ([5835454](https://github.com/Sebas200702/anidev-v2/commit/58354548d5241ad1fbe2e92c725ab39235e48ee4))
- **player:** wait for a slow music video instead of leaving it ([5624980](https://github.com/Sebas200702/anidev-v2/commit/56249806216eafa09152ae4233749cc58fec08c5))
- **streaming:** cut an upstream body that goes silent ([373d0cf](https://github.com/Sebas200702/anidev-v2/commit/373d0cf1623267b8aeb20fb56efd1a7e5267d7db))
- **ui:** remove the account notice ([2180aea](https://github.com/Sebas200702/anidev-v2/commit/2180aea42614344fa1a73a444be3ccc6c8941516))

### Performance Improvements

- **media:** bring the end of a music file with its beginning ([b4b4071](https://github.com/Sebas200702/anidev-v2/commit/b4b40713ef09f8f52e7b7605ff4ee2e0dcc58e39))
- **player:** get the next song and the video ready ahead ([27c19e6](https://github.com/Sebas200702/anidev-v2/commit/27c19e6c9ff29e0f662909dd358f2acc9ede9d84))

### Code Refactoring

- **player:** address the SonarQube remarks ([0d5acce](https://github.com/Sebas200702/anidev-v2/commit/0d5acce8e47c64f7ff9c92c4100b53708295a657))

### Styles

- **e2e:** format the shortcuts spec ([ed32629](https://github.com/Sebas200702/anidev-v2/commit/ed326297e147c538c702102254398ed67a51781b))

### Tests

- **e2e:** shortcuts reach the player with nothing focused ([13225d0](https://github.com/Sebas200702/anidev-v2/commit/13225d0f45808244be1e25b2a0bc0bac01f02d95))
- **e2e:** the next episode of the same anime keeps playing ([1f08170](https://github.com/Sebas200702/anidev-v2/commit/1f08170d2abe197bdf616add4f288bf85a4055f4))

### Documentation

- **odd:** music is kept by Cloudflare only ([367a55e](https://github.com/Sebas200702/anidev-v2/commit/367a55ed3c64444fd11263e9095607a2d68c0f87))
- **odd:** record the AnimeThemes measurements ([3a2a0de](https://github.com/Sebas200702/anidev-v2/commit/3a2a0de1625d5a2e5108e6ce131d3c3bff4669aa))
- **odd:** record the commits of the room version ([c0ca879](https://github.com/Sebas200702/anidev-v2/commit/c0ca87964211f6a46aa392cf22f0390c13aabcec))
- **odd:** record the music source measurements ([08262fa](https://github.com/Sebas200702/anidev-v2/commit/08262fa1f3b0c9732ab144b73cab5522116101b2))
- **odd:** record the player robustness pass ([ce11cb5](https://github.com/Sebas200702/anidev-v2/commit/ce11cb5800c613ce22f9eab6cca108401caaab72))
- **party:** one cut of the episode per room ([7fc4971](https://github.com/Sebas200702/anidev-v2/commit/7fc49719dd1a84154c668fa954f19875c535d1ef))

## [0.74.0](https://github.com/Sebas200702/anidev-v2/compare/v0.73.0...v0.74.0) (2026-12-23)

### Features

- **party:** reconnecting WebSocket client with SSE fallback ([5629871](https://github.com/Sebas200702/anidev-v2/commit/56298714e799326e0b8119c5cd3e68ea13a6cab2))
- **party:** serve the room stream over a Bun WebSocket ([cc2a7e8](https://github.com/Sebas200702/anidev-v2/commit/cc2a7e8751b1dd53f1e5b23ae404f196d03b8889))
- **server:** serve Astro from a Bun.serve entrypoint ([27d54ca](https://github.com/Sebas200702/anidev-v2/commit/27d54ca9c741daabe8469030b4b2ff5140a0143f))

### Bug Fixes

- **monitoring:** collect no cookies under Sentry 11 ([7728f75](https://github.com/Sebas200702/anidev-v2/commit/7728f759615109e8efb9c909e8092f6ea2e8b2cb))

### Documentation

- **odd:** record the Bun 1.5 and WebSocket feature ([92e7988](https://github.com/Sebas200702/anidev-v2/commit/92e798896b1671e7bd7c41734ecd9551678fdc4e))

### Code Refactoring

- **party:** extract a transport-neutral room feed from the SSE stream ([9d40500](https://github.com/Sebas200702/anidev-v2/commit/9d40500cf468704ad4291d3c62903c585df09646))

### Tests

- **e2e:** sign party guests up with a password that is not in their email ([baaaefd](https://github.com/Sebas200702/anidev-v2/commit/baaaefd2e44f7c7b0f97493c8d0086ebd742ff4f))

## [0.73.0](https://github.com/Sebas200702/anidev-v2/compare/v0.72.1...v0.73.0) (2026-12-23)

### Features

- **party:** allow, ask or block each permission ([d32b92a](https://github.com/Sebas200702/anidev-v2/commit/d32b92a132820f7667b20e79ecb6077fb1400dc8))
- **party:** keep a browser in step with its room ([c26bdb2](https://github.com/Sebas200702/anidev-v2/commit/c26bdb26f9d087b5dee613bf2f5ee559f4a1d4c7))
- **party:** lobby, create dialog and door ([531ea42](https://github.com/Sebas200702/anidev-v2/commit/531ea42bebe1a0fa9b85dfa6590747ddd1467d27))
- **party:** one player at a time, the room's panel anywhere and chat over the video ([c19a389](https://github.com/Sebas200702/anidev-v2/commit/c19a389438d75af60807fc71e4a47db2ea96961a))
- **party:** opening a page changes the room, and notices say what it is ([e29050d](https://github.com/Sebas200702/anidev-v2/commit/e29050d2a428c994d746a83054e9c285cf10cbff))
- **party:** per-room and per-person permissions, previews and asks ([be5d647](https://github.com/Sebas200702/anidev-v2/commit/be5d64708d3d41e28d03b373201fc9e9f274a332))
- **party:** playing something goes to the room, which starts once loaded ([6a2c424](https://github.com/Sebas200702/anidev-v2/commit/6a2c42413a1f16b9b52afde21b7723ebc0bfd68f))
- **party:** room chat and who queued each item ([030ec67](https://github.com/Sebas200702/anidev-v2/commit/030ec67db49bac57d683764f81e1032216a82c49))
- **party:** rooms need an account ([8a74be6](https://github.com/Sebas200702/anidev-v2/commit/8a74be68fd591b8310cf914d6d9c591aac00a783))
- **party:** screens as in the mockups, on desktop and phones ([d0aee70](https://github.com/Sebas200702/anidev-v2/commit/d0aee708e7e3ea42af15675f69b17c1576ec9373))
- **party:** start a room from the player and manage it from the browser ([88340ae](https://github.com/Sebas200702/anidev-v2/commit/88340ae63b7128c246f3af20219fb9b4af7288b4))
- **party:** the room page with queue, people, chat and permissions ([66e51f7](https://github.com/Sebas200702/anidev-v2/commit/66e51f7305e9fb3622b69b843b5342cb8dbf4889))
- **player:** closing the floating player leaves the room ([d2c0560](https://github.com/Sebas200702/anidev-v2/commit/d2c0560624f97fa31c016db524ac37c02df49fa9))
- **player:** let a shared room drive the player ([2682810](https://github.com/Sebas200702/anidev-v2/commit/268281023705e119788294392d64ef6d87453ae6))
- **player:** watch together button on every player bar ([ead1547](https://github.com/Sebas200702/anidev-v2/commit/ead1547909cf244e148fc94ff5cb1b88996bc275))

### Bug Fixes

- **auth:** signing up keeps the rooms a guest was removed from closed ([16cbd20](https://github.com/Sebas200702/anidev-v2/commit/16cbd20fd8068905e2e574634be31b3ec4e1d02c))
- **deps:** clear the better-auth and domutils audit advisories ([2c78546](https://github.com/Sebas200702/anidev-v2/commit/2c78546ab3ff991ffc3d8f1521a5a4d00e059f35))
- **party:** close the permissions sheet from a listener on the dialog ([51a7284](https://github.com/Sebas200702/anidev-v2/commit/51a7284bfa403a83ccac67f968565d8e6867d26a))
- **player:** small room corrections reach the video through the cast wrapper ([9046d50](https://github.com/Sebas200702/anidev-v2/commit/9046d508ad560023b962aa7dab2ffef375ea57ac))
- **player:** watch together only where the bar has room; client budget ([b7c812e](https://github.com/Sebas200702/anidev-v2/commit/b7c812e07c4c3e43a6b94327bd58e95235636157))

### Performance Improvements

- **party:** open streams say who is here, in one write for everybody ([9c1931d](https://github.com/Sebas200702/anidev-v2/commit/9c1931db320000314cb14eee103f73e39d7f6431))

### Tests

- **party:** cover ask services, page-item, cache and client scripts ([f6d4c1d](https://github.com/Sebas200702/anidev-v2/commit/f6d4c1d3c5d75201873c6030b8d59ebedb4e4632))
- **party:** cover people, chat and room-portal components ([785789b](https://github.com/Sebas200702/anidev-v2/commit/785789bfda13e0c6a90f0e25ae1623906bba8a08))
- **party:** cover queue, stage, panel and now-playing components ([49ffc5d](https://github.com/Sebas200702/anidev-v2/commit/49ffc5d2e0f15d3ca4ab8e66c8a739d9871f6322))
- **party:** cover session runtime, sync loop, asks and commands ([1aa7a0c](https://github.com/Sebas200702/anidev-v2/commit/1aa7a0c672bef5804cc37290fe6a43afbf574fae))
- **party:** fix type and convention findings in new specs ([49dcad6](https://github.com/Sebas200702/anidev-v2/commit/49dcad6bf58591cd4c308ebeedeaf488a31df6f6))
- **party:** two people share a room end to end ([37f7048](https://github.com/Sebas200702/anidev-v2/commit/37f7048d054bfd2bf69d7a841d7da3b005c8a401))

### Documentation

- **party:** align the endpoint table ([dac3e39](https://github.com/Sebas200702/anidev-v2/commit/dac3e398d6b4a28252d724c87661340269b0cf50))
- **party:** record the commit of the presence change ([5ad64cf](https://github.com/Sebas200702/anidev-v2/commit/5ad64cf3e22f7bb2489fff7708557fec530f0f43))
- **party:** record the commits of the last round ([61ed83a](https://github.com/Sebas200702/anidev-v2/commit/61ed83a86328ec0d2c6a22ead4f438350dd10992))
- **party:** showcase entries for the AniParty components ([dbc41dc](https://github.com/Sebas200702/anidev-v2/commit/dbc41dc8960dbbd77d28f79514d8f36edf3e5f3d))

### Code Refactoring

- **party:** access and broadcast units, shared Picture, cards over the player ([568ce71](https://github.com/Sebas200702/anidev-v2/commit/568ce71d3ad8a7e212ee353a52586f81786b753c))
- **party:** clear the remaining SonarCloud findings ([c5a606b](https://github.com/Sebas200702/anidev-v2/commit/c5a606bd786654700b088613fe0c1ce239143381))
- **player:** queue rows can carry a badge and be read only ([496779a](https://github.com/Sebas200702/anidev-v2/commit/496779aacaa15818ee5eebec01b1dcc649f07a94))
- **player:** room state in its own unit, smaller files ([0a2a29a](https://github.com/Sebas200702/anidev-v2/commit/0a2a29a9d588c9dd4c2f0d4cba83637193b91877))

## [0.72.1](https://github.com/Sebas200702/anidev-v2/compare/v0.72.0...v0.72.1) (2026-12-21)

### Performance Improvements

- **search:** decode the query image once and give the scene layer 5 s ([644fa4d](https://github.com/Sebas200702/anidev-v2/commit/644fa4d13f83e63c144401cd14b38826fc61e088))

## [0.72.0](https://github.com/Sebas200702/anidev-v2/compare/v0.71.0...v0.72.0) (2026-12-21)

### Features

- **scene-index:** add a container image for the crowd scene verifier ([6acdc5e](https://github.com/Sebas200702/anidev-v2/commit/6acdc5e5b5a83383d1dd37face18e5c7804af668))

### Bug Fixes

- **player:** keep sampling frames when the browser stops frame callbacks and expose crowd diagnostics ([f745056](https://github.com/Sebas200702/anidev-v2/commit/f7450564d10eee3e9c9b0f21e192ca2fef5e56b8))
- **scene-index:** copy the lockfile explicitly in the verifier image ([24de711](https://github.com/Sebas200702/anidev-v2/commit/24de71109034ef1d9eb63ab868dfbd7dcd18d710))
- **scene-index:** keep the crowd verifier loop alive on an empty queue ([b8cc041](https://github.com/Sebas200702/anidev-v2/commit/b8cc041e48c552d30ef1dffed003c3b795aa7b72))

## [0.71.0](https://github.com/Sebas200702/anidev-v2/compare/v0.70.0...v0.71.0) (2026-12-21)

### Features

- **player:** contribute scene fingerprints while an episode plays ([a5dda87](https://github.com/Sebas200702/anidev-v2/commit/a5dda87a0c8ff286ec49c98e8deeccf1a5e36248))
- **scene-index:** add a bench for server spot-check cost ([1a3198c](https://github.com/Sebas200702/anidev-v2/commit/1a3198ca7ac430eaa82befd8de0dbdb4d399945f))
- **scene-index:** verify queued crowd batches with a random spot-check before storing them ([7f86f94](https://github.com/Sebas200702/anidev-v2/commit/7f86f9437f91a1bbdbb0c9682b94bbd367b5e691))
- **search:** accept crowd scene fingerprints through a signed session and a bounded queue ([c641b5e](https://github.com/Sebas200702/anidev-v2/commit/c641b5eb8c4b0cd049d79661b9b3d83eb40f5da0))
- **search:** add a dev lab that measures in-browser scene hashing ([4acc295](https://github.com/Sebas200702/anidev-v2/commit/4acc295e38d49ac2766a0ef9bd39c68d3f71c5af))
- **search:** add a frame probe that compares browser frames with ffmpeg decodes ([37e7a40](https://github.com/Sebas200702/anidev-v2/commit/37e7a4083398b9d5ea46a749d0363947532efefa))
- **search:** add capture, rendition and diagnostics controls to the scene hash lab ([9a6be02](https://github.com/Sebas200702/anidev-v2/commit/9a6be0206d2482cef001b370af3ee7b7f325a1f6))
- **search:** answer franchise-first with a watch order when the entry is unknown ([927981c](https://github.com/Sebas200702/anidev-v2/commit/927981c847113d8a45a287b000875758eb052545))
- **search:** answer multi-anime hash matches with franchise-grouped candidates ([f05e5d1](https://github.com/Sebas200702/anidev-v2/commit/f05e5d10821b8e630a20009b56c9c3f83230e5ed))
- **search:** ask the vision LLM for season cues and group franchise entries when unsure ([b7d8d6b](https://github.com/Sebas200702/anidev-v2/commit/b7d8d6b7768f776d528e6ed7fcc36b45ef49981f))
- **search:** ground the vision LLM with catalog posters and nearest-hash cues ([dc36890](https://github.com/Sebas200702/anidev-v2/commit/dc368903807f655372c19133aab6b6ca9a8bbaac))
- **search:** hard negatives, degraded queries and Postgres bench for the scene pilot ([263b80e](https://github.com/Sebas200702/anidev-v2/commit/263b80e15a75645aea1394eceb711460654ecd74))
- **search:** image search cascade with perceptual-hash layer and learned memory ([978306d](https://github.com/Sebas200702/anidev-v2/commit/978306d3d718fc80cecc25bb306f4465925b0e78))
- **search:** image search result page with drag and drop ([ffc038e](https://github.com/Sebas200702/anidev-v2/commit/ffc038e1282c38f3e63986712cf6a3b195df4a05))
- **search:** index each opening and ending once using AniSkip intervals ([2b02c1c](https://github.com/Sebas200702/anidev-v2/commit/2b02c1c0c8695fa8aefbd2ef13a8f4a0917e888f))
- **search:** keep the image search entry discreet ([c0acad4](https://github.com/Sebas200702/anidev-v2/commit/c0acad432fdb96236d33c4edc859ff6125a4a46a))
- **search:** measure keyframe, sampled and VAAPI decode modes for the scene index ([b91fd03](https://github.com/Sebas200702/anidev-v2/commit/b91fd038ee9f1146809f47371672f9b9b1821965))
- **search:** opt-in adult rows in the media hash backfill ([ee1871f](https://github.com/Sebas200702/anidev-v2/commit/ee1871f7194495b381ab6f17937d95ea878d57f0))
- **search:** require two users before a candidate pick serves everyone ([0447332](https://github.com/Sebas200702/anidev-v2/commit/044733233298e64b10879446c060be775d43520e))
- **search:** run image searches inside the search page ([d5e248b](https://github.com/Sebas200702/anidev-v2/commit/d5e248b6ca6783592fe372e8de2d5814a2c2972f))
- **search:** scene fingerprint descriptor and scene index pilot tooling ([11ddb9d](https://github.com/Sebas200702/anidev-v2/commit/11ddb9dda066a2f0982a18601a29ebdc86774c95))
- **search:** scene index layer with banded scene_frame lookup and incremental loader ([36375c4](https://github.com/Sebas200702/anidev-v2/commit/36375c48b553a842fd8fadc96010b434790259e1))
- **search:** scene index pilot evaluator with trace.moe grouping and config sweep ([37ee839](https://github.com/Sebas200702/anidev-v2/commit/37ee839af822dfb34e5a3055948605aa20b3cee5))
- **search:** shard the scene index pilot run across processes ([d6a832a](https://github.com/Sebas200702/anidev-v2/commit/d6a832aca7a904b29dd558784bc47a5958190cc8))
- **search:** shared-frame filter, hash trim default and banded Postgres lookup for the scene index ([027bd85](https://github.com/Sebas200702/anidev-v2/commit/027bd858d158d39c314e1fcec9e0113bca4da1aa))
- **search:** top-N manifest, full-episode indexing and direct parallel downloads for the scene index ([857daa2](https://github.com/Sebas200702/anidev-v2/commit/857daa2c116685a265d468b25bccaa85ddb0a3f7))
- **settings:** let viewers opt out of image search fingerprinting and explain it in the privacy policy ([ccb8eab](https://github.com/Sebas200702/anidev-v2/commit/ccb8eab7765aa0c41d21e87f59ea05ac935d3188))

### Bug Fixes

- **config:** read the crowd scene flags from the environment ([3fa2d64](https://github.com/Sebas200702/anidev-v2/commit/3fa2d64c40c8a996102a5fd629e6766b22d0bc89))
- **player:** resolve fetch at call time in the scene contributor and add dev diagnostics ([c6d7025](https://github.com/Sebas200702/anidev-v2/commit/c6d70259e2e14fc581146b87750c120464be3ad6))
- **search:** accept any indexed episode as the scene hash lab pick ([ff53f42](https://github.com/Sebas200702/anidev-v2/commit/ff53f424ec3f55f24b29f666d66b08c93dfcf6f6))
- **search:** bound crowd batches by bytes, range and source and guard the queue against floods ([d1a6818](https://github.com/Sebas200702/anidev-v2/commit/d1a681889ad50632dd9806835f1ae759c9a7a795))
- **search:** feature the image's own entry when it is known ([6091456](https://github.com/Sebas200702/anidev-v2/commit/609145623411dcc7d27920ba5a5b1bb07ee7fb5d))
- **search:** guard empty reduces and validate script paths flagged by SonarCloud ([2943b72](https://github.com/Sebas200702/anidev-v2/commit/2943b7216f99b65a28c378cce2f66d6cf8014a99))
- **search:** keep image search out of shared chunks, make integration specs self-seeding and size the client budget ([b5f5952](https://github.com/Sebas200702/anidev-v2/commit/b5f5952bf19e980d7ca92ff1ee9ada6c9c1ad101))
- **search:** keep the franchise answer a guide, not a question ([2ca147f](https://github.com/Sebas200702/anidev-v2/commit/2ca147f592162f17bfa67ececfc9b9302a51a48a))
- **search:** pass HLS-only ffmpeg input flags only to HLS sources ([887150c](https://github.com/Sebas200702/anidev-v2/commit/887150c9bd0978f570180ededdb06aa5c1e111df))
- **search:** re-check eligibility when confirming a hash candidate ([a41236e](https://github.com/Sebas200702/anidev-v2/commit/a41236e7171304e65664ddb2a7d677cb16588279))
- **search:** report activation per caller and bound the franchise walk ([869e313](https://github.com/Sebas200702/anidev-v2/commit/869e313bbd283541e5750562c7b03f214d686438))
- **search:** resume lab sampling after a backward seek and add a dev automation hook ([65b0e57](https://github.com/Sebas200702/anidev-v2/commit/65b0e5782b3f88c699cfdfc535d3649a2093097d))
- **search:** run hash calibration through the production hash step ([a5c6ca0](https://github.com/Sebas200702/anidev-v2/commit/a5c6ca0c572564cadc8d063a021ce6342657dd65))
- **search:** satisfy lint rules in the scene lab, probe and diagnostics ([789b5d8](https://github.com/Sebas200702/anidev-v2/commit/789b5d8cbc6cee2a8695c194628fb795e4449598))
- **search:** stop crossover specials from merging franchises ([9e0ce86](https://github.com/Sebas200702/anidev-v2/commit/9e0ce86ed2f3f490a260e0c2a1c60535cbb50ab4))

### Code Refactoring

- **search:** rebuild the image search dialog on the quick search design system ([efa9840](https://github.com/Sebas200702/anidev-v2/commit/efa98403ae13be57fcbdcb76b0fd37563b9355bf))
- **search:** split oversized crowd and lab files and fix the lab without a pick ([7fbb2fd](https://github.com/Sebas200702/anidev-v2/commit/7fbb2fdc5899777ca272da2f0088ba9b9f366d81))
- use aliases in scene tests and split the env schema and rate-limit rules ([75ec452](https://github.com/Sebas200702/anidev-v2/commit/75ec4522f219e70adf1c68d408051819c7a6c55d))
- **search:** follow the repo conventions in image search code ([3a95d3c](https://github.com/Sebas200702/anidev-v2/commit/3a95d3c914ea12a41f09f6f27b22413016be7af3))

### Documentation

- **odd:** add the production SQL for the image search migrations ([67d9ad9](https://github.com/Sebas200702/anidev-v2/commit/67d9ad9aa0acb128346f1b7790f2753014ea88ff))
- **odd:** image search feature log and handoff steps ([d4c65df](https://github.com/Sebas200702/anidev-v2/commit/d4c65dfe668a75f265dfc9eab60160880f1b72f1))
- **odd:** log image search page integration and resume state ([a30ebec](https://github.com/Sebas200702/anidev-v2/commit/a30ebec7a398fd08b6ede654ae028f59bfdd15e4))
- **odd:** log the crowd scene indexing build and its end-to-end check ([eadaff6](https://github.com/Sebas200702/anidev-v2/commit/eadaff6c5745c4a8a5e246ed3fe181f119133252))
- **odd:** log the master merge, cleanup and green gate ([7717cc9](https://github.com/Sebas200702/anidev-v2/commit/7717cc95ec6bbf6fa54df2683ebb9831bc0d53b2))
- **odd:** log the production migration run ([ed9bce3](https://github.com/Sebas200702/anidev-v2/commit/ed9bce3a93cc43a2a477507009098292e2d9d3ea))
- **research:** scene index lite pilot results ([8bed65e](https://github.com/Sebas200702/anidev-v2/commit/8bed65e7df22a00c5619aaeeb9b811123d95ed84))
- **research:** scene index pilot at 100 anime ([d867151](https://github.com/Sebas200702/anidev-v2/commit/d867151a58f75f13cb7d81ff76e2422a43bc4bec))

## [0.70.0](https://github.com/Sebas200702/anidev-v2/compare/v0.69.0...v0.70.0) (2026-12-20)

### Features

- **cast:** cast music in audio mode and manga pages ([2d75d8f](https://github.com/Sebas200702/anidev-v2/commit/2d75d8f03d7cd9bbadf04cc29b9fddde85d362d4))
- **cast:** send playback rate and subtitle style to the TV ([a422034](https://github.com/Sebas200702/anidev-v2/commit/a4220348ed917b5a91299d97b68f211dd7da70d9))
- **cast:** show title, episode and artwork on the TV ([577e9e5](https://github.com/Sebas200702/anidev-v2/commit/577e9e5819a4be475297429a27da6746a96907ad))
- **streaming:** fetch rangeless music video with bytes=0- and rank failing sources last ([af40d71](https://github.com/Sebas200702/anidev-v2/commit/af40d71eeb2431cec4e13b9f1c5904556d81b29e))

### Bug Fixes

- **cast:** keep the session across players, resync on a source switch and surface TV errors ([7df472a](https://github.com/Sebas200702/anidev-v2/commit/7df472a13cccf1b8ed7be6d8970f06974f46f82e))
- **cast:** keep warm music engines off the TV and serialize session loads ([a235c1d](https://github.com/Sebas200702/anidev-v2/commit/a235c1dde6fa6669c444cec23c019b75c933dea6))
- **cast:** resume local playback after a stop whatever order the SDK reports the disconnect ([ec583bf](https://github.com/Sebas200702/anidev-v2/commit/ec583bfbb1466b91bdea3d760992ff02248736dd))
- **player:** keep the playback speed across source loads and resume playing after casting stops ([28880d3](https://github.com/Sebas200702/anidev-v2/commit/28880d3f5a8549e03ef0b03f2041bc1b9d732a1d))
- **search:** answer 404 for an unknown facet when the query is too short ([1d5e80f](https://github.com/Sebas200702/anidev-v2/commit/1d5e80f6e34a3b152db1a815eff20c51f3c79301))
- **search:** keep non-ASCII queries and reject short or control-character input ([78252d9](https://github.com/Sebas200702/anidev-v2/commit/78252d9d099dfda4286c7657291a7819dba4bb80))

### Code Refactoring

- **cast:** resume local playback without a try around a caught promise ([baf93e8](https://github.com/Sebas200702/anidev-v2/commit/baf93e86faafa5bb00901b924348b878427c58b9))

### Documentation

- **search:** document the 3-character minimum for every search type ([3713fbe](https://github.com/Sebas200702/anidev-v2/commit/3713fbea4d7b79623474d3e70a78af3b678f33f3))

## [0.69.0](https://github.com/Sebas200702/anidev-v2/compare/v0.68.5...v0.69.0) (2026-12-20)

### Features

- **player:** add an audio/video toggle to the music dock and fullscreen bars ([d6b13c0](https://github.com/Sebas200702/anidev-v2/commit/d6b13c0b08bdc4334cca16445c45556f42556af1))
- **player:** show the music mode toggle on touch fullscreen and the mini card, and a busy play button ([3dca455](https://github.com/Sebas200702/anidev-v2/commit/3dca45579676ad711e168d351847e27b2ed9ebbe))

### Bug Fixes

- **api:** reject malformed user input with 400 instead of 5xx ([59aaeb7](https://github.com/Sebas200702/anidev-v2/commit/59aaeb71e6004a1fb562ccb5089e5296a76b76b2))
- **cast:** send episode subtitles to the TV again ([36dbdcc](https://github.com/Sebas200702/anidev-v2/commit/36dbdcc40e49b866dd34a805fea7b2a0837747f7))
- **party:** close streams on leave, throttle room password guesses and cap rooms per owner ([86f9661](https://github.com/Sebas200702/anidev-v2/commit/86f9661817d94a91539a8ae33db42854172a81e3))
- **party:** never lock a first password attempt out and count rooms by current host ([7ecfe87](https://github.com/Sebas200702/anidev-v2/commit/7ecfe8749ab51e5690f96673501b4c7a43df0a16))
- **player:** cancel a warm engine's video switch when the user goes back to audio ([8fca235](https://github.com/Sebas200702/anidev-v2/commit/8fca235de5af924cdd663dee278ae1e4f1f26793))
- **player:** fall back to audio when the music video dies mid-playback ([258de52](https://github.com/Sebas200702/anidev-v2/commit/258de52ff43d159af98f6bfbb50e3f818b64339b))
- **player:** finish the warm music engine handover safely ([fd510f6](https://github.com/Sebas200702/anidev-v2/commit/fd510f6ec2ba84604a338ec1aa4e2f673121baac))
- **player:** follow the latest play intent during the music video fallback ([99e74ee](https://github.com/Sebas200702/anidev-v2/commit/99e74ee1cc76544c1fc810a4d88aff9dbc01601b))
- **player:** keep episode playback and progress consistent across reloads ([41623d1](https://github.com/Sebas200702/anidev-v2/commit/41623d150484dccd75101085cf669d9fe9d28cae))
- **player:** keep episode playback through rapid episode and server changes ([22b3c8a](https://github.com/Sebas200702/anidev-v2/commit/22b3c8aa05f98422e3377b4456d3b729dd8af8b6))
- **player:** keep playing on Previous and keep the last seek and language pick ([4eb5d76](https://github.com/Sebas200702/anidev-v2/commit/4eb5d766f314999886e8c2c557ac18bfbf27c533))
- **player:** keep the chosen music mode across tracks and pause while switching ([23048c9](https://github.com/Sebas200702/anidev-v2/commit/23048c9732f660b6aa2cd5ac7b8e996bfaa256ef))
- **player:** keep the play state through overlapping failovers ([e6249e0](https://github.com/Sebas200702/anidev-v2/commit/e6249e09e66e389ddef175ac9f4c0355312a6bd1))
- **player:** keep the timeline seekable during a source switch and abort fallback page fetches ([920c0a7](https://github.com/Sebas200702/anidev-v2/commit/920c0a73cc155ae7996df0f21a8571be56643109))
- **player:** load the full hls.js build so alternate audio renditions play ([3e8d0ff](https://github.com/Sebas200702/anidev-v2/commit/3e8d0ffc6022b275ace32d1b16dbae43e5ff1c10))
- **player:** music mode toggle in the lyrics touch fullscreen and a readable buffering ring ([f613699](https://github.com/Sebas200702/anidev-v2/commit/f613699958cd054370a6a9381c4d61175fc1eac1))
- **player:** open the manga chapter the URL names and agree on the next one ([41ab155](https://github.com/Sebas200702/anidev-v2/commit/41ab1556c27a4e67f57fe942b9b0b10dbf003751))
- **player:** play the HLS audio rendition that matches the source language ([9688cda](https://github.com/Sebas200702/anidev-v2/commit/9688cdac08c4c3399080b031e4f1c83dca82c061))
- **player:** reset the manga reader between chapters and titles ([d5a3180](https://github.com/Sebas200702/anidev-v2/commit/d5a318083d81bb393269af1a14b641e65b29b739))
- **player:** retry a transient video failure when switching music to video ([8d44a67](https://github.com/Sebas200702/anidev-v2/commit/8d44a679c6ed4b20b6994b8f70fe9e2ef91044a5))
- **player:** show the manga chapter the URL names when it has no pages ([c49738d](https://github.com/Sebas200702/anidev-v2/commit/c49738d01a58776667c8c6057934f08f3c69a67f))
- **player:** stop the warm next track from hijacking the music player ([bec90e3](https://github.com/Sebas200702/anidev-v2/commit/bec90e3c6c1f03eaf72ed811928b7e9511d0668c))
- **ui:** restore scroll on Back and fix small navigation and form issues ([b6cc9b9](https://github.com/Sebas200702/anidev-v2/commit/b6cc9b9567dc7bdabd52913062e5aea902ef71ef))

### Documentation

- **odd:** format the player-stability feature document ([7836261](https://github.com/Sebas200702/anidev-v2/commit/78362612b3d6f3445e3041d027967555bdca82a5))

### Code Refactoring

- **player:** split the hls attach and default cast backends out ([6a8df00](https://github.com/Sebas200702/anidev-v2/commit/6a8df00b1ef546b0dca4882cba66e989775f556f))

## [0.68.5](https://github.com/Sebas200702/anidev-v2/compare/v0.68.4...v0.68.5) (2026-12-19)

### Bug Fixes

- **streaming:** send the real media type for disguised HLS segments ([9da068a](https://github.com/Sebas200702/anidev-v2/commit/9da068acd9aeedeb80e1074ea25303d02d309289))

## [0.68.4](https://github.com/Sebas200702/anidev-v2/compare/v0.68.3...v0.68.4) (2026-12-19)

### Bug Fixes

- **cast:** prefer Google Cast over Remote Playback ([630fed3](https://github.com/Sebas200702/anidev-v2/commit/630fed378166cf3d721186ec8b3c18169c940663))
- **manga-reader:** fit whole pages and accept finger jitter on phones ([d9586c2](https://github.com/Sebas200702/anidev-v2/commit/d9586c21aa69157170a2eb7aaecad55e4b8b5b04))

## [0.68.3](https://github.com/Sebas200702/anidev-v2/compare/v0.68.2...v0.68.3) (2026-12-19)

### Bug Fixes

- **manga-reader:** native pinch, swipe page turns and single page on phones ([dcf7c96](https://github.com/Sebas200702/anidev-v2/commit/dcf7c96120f9c6f4b54e80d438852be62b14321e))
- **manga-reader:** show the loading state when a new chapter is bound ([dbf31fd](https://github.com/Sebas200702/anidev-v2/commit/dbf31fdc658885d5898ccdb3304baf432487695f))
- **manga-reader:** skip the unavailable notice for the same base language ([7953f75](https://github.com/Sebas200702/anidev-v2/commit/7953f75cf0d50db5ef8a589146aacc8107d85e74))
- **media-shell:** fall back to JS placement when the anchored layer drifts ([10e89fc](https://github.com/Sebas200702/anidev-v2/commit/10e89fce73f33714e486871169576bf6de8346fe))

### Tests

- **manga-reader:** share the double page reader rig between specs ([97941cb](https://github.com/Sebas200702/anidev-v2/commit/97941cb6fe51c15593c7b6e813ebba532e95ffea))

## [0.68.2](https://github.com/Sebas200702/anidev-v2/compare/v0.68.1...v0.68.2) (2026-12-19)

### Bug Fixes

- **cast:** stop treating an idle receiver as the end of the episode ([a868597](https://github.com/Sebas200702/anidev-v2/commit/a8685975e5a1e02149d8bed9f9657703d74484fb))

### Tests

- **cast:** share the starting-idle receiver setup between idle tests ([b89f2ad](https://github.com/Sebas200702/anidev-v2/commit/b89f2ad0f59683fc5e1e28bce7a06314866fe6cb))

## [0.68.1](https://github.com/Sebas200702/anidev-v2/compare/v0.68.0...v0.68.1) (2026-12-19)

### Bug Fixes

- **api-docs:** handle Try it submits before the client router navigates ([7977db3](https://github.com/Sebas200702/anidev-v2/commit/7977db391d18abc2c227452f0b75b4dec6dd69bd)), closes [#302](https://github.com/Sebas200702/anidev-v2/issues/302) [#304](https://github.com/Sebas200702/anidev-v2/issues/304)
- **cast:** declare MPEG-TS segments when casting HLS ([de5b4d2](https://github.com/Sebas200702/anidev-v2/commit/de5b4d2e696b8257ad68c2166bab2ef8b032279f))
- **failover:** import the full-variant verifier through the streaming barrel ([bb264f8](https://github.com/Sebas200702/anidev-v2/commit/bb264f817adff03033fd2e4889969687b39fe697))
- **failover:** report edge-warm mp4 failures with the full-variant signature ([8d85459](https://github.com/Sebas200702/anidev-v2/commit/8d85459d8830aeb1f077a34b6262a5ae032ddafe))

## [0.68.0](https://github.com/Sebas200702/anidev-v2/compare/v0.67.1...v0.68.0) (2026-12-19)

### Features

- **picture:** make Picture universal and drop raw img tags ([7d03d41](https://github.com/Sebas200702/anidev-v2/commit/7d03d4181aae38ac38ca757afc6704b306f42482))
- **showcase:** redesign the playground on the docs layout and link it ([25e764f](https://github.com/Sebas200702/anidev-v2/commit/25e764f40bb12b1ee4254a81eeb03ba689837a5b))

### Bug Fixes

- **security:** harden CSP, client IP parsing and cache conventions ([79146dc](https://github.com/Sebas200702/anidev-v2/commit/79146dceb738c915d048c4a3a76c4f0ec66476c5))
- resolve remaining SonarCloud issues and ban duplicate imports ([81239d5](https://github.com/Sebas200702/anidev-v2/commit/81239d559a511688bd62507ef92fea9c30829c7f))
- resolve SonarCloud issues and enforce noNestedTernary ([21188b9](https://github.com/Sebas200702/anidev-v2/commit/21188b91295d0af9aaedc426510f2def0f26b2b0))
- **api-docs:** stop aborting Try it requests on a late astro:page-load ([24e0eca](https://github.com/Sebas200702/anidev-v2/commit/24e0eca5d791cd48807dc7024fb6c25e3aa075d7))
- **playback:** accept the edge-warm /full stream URL in the response schema ([dd5ccd0](https://github.com/Sebas200702/anidev-v2/commit/dd5ccd035f24136f56bbf64a6cbe5797ee240060))

### Performance Improvements

- **home:** load hidden dossier panels on demand and draw equalizers in CSS ([cc6e674](https://github.com/Sebas200702/anidev-v2/commit/cc6e674f6dcd99968dbd1c121fb36003a9f7b0ba))
- **ui:** render repeated icons from the sprite and size responsive images ([278d6b5](https://github.com/Sebas200702/anidev-v2/commit/278d6b5f352da976c8d4ccbffd6c71c6cd75b68b))

### Tests

- **e2e:** restore the player specs after the showcase redesign ([78b8616](https://github.com/Sebas200702/anidev-v2/commit/78b86160928713aa8b9c25a046f3c1bad99e9b82))

### Documentation

- **agents:** document layers, naming, streaming props and aliases ([f707a00](https://github.com/Sebas200702/anidev-v2/commit/f707a00cfb74a97dc876c27a40025702ff4c85fe))
- **showcase:** register missing components and guard coverage ([67558d2](https://github.com/Sebas200702/anidev-v2/commit/67558d260805486f4bac6349769a3336189be6a7))

### Code Refactoring

- **barrels:** import logic units through their barrels ([ce5f03b](https://github.com/Sebas200702/anidev-v2/commit/ce5f03b44891fcde93fe8678b3eab6ceb19d18aa))
- **data-flow:** keep queries in repositories and mappers pure ([36d2800](https://github.com/Sebas200702/anidev-v2/commit/36d280005ebd4a45035a8711f5cd9e3ded83c9ca))
- **imports:** replace relative imports with path aliases ([df9d04a](https://github.com/Sebas200702/anidev-v2/commit/df9d04a1e32acdd43bf4a13eb7d56cf741144ba0))
- **layers:** move app shell out of shared ([89bf1ff](https://github.com/Sebas200702/anidev-v2/commit/89bf1ff308613d6a21c347ee74b980646ac32ddd))
- **settings:** load the guest profile from a service, not a component ([4547707](https://github.com/Sebas200702/anidev-v2/commit/45477076d35b629abb2b042bef2bc833282e4014))
- **ui:** name ad-hoc sizes and colors as design tokens ([e567400](https://github.com/Sebas200702/anidev-v2/commit/e56740015d70363fcb6bd125bae12e5b8c3fee4e))
- split files over 150 lines by responsibility ([1997cab](https://github.com/Sebas200702/anidev-v2/commit/1997cab6c25d6026ef5e08b59d59174a4186633f))
- use toSorted for chained sorts ([c56bdf1](https://github.com/Sebas200702/anidev-v2/commit/c56bdf15b0b2ec26374581827a9bb82e95da6c13))

## [0.67.1](https://github.com/Sebas200702/anidev-v2/compare/v0.67.0...v0.67.1) (2026-12-19)

### Bug Fixes

- **continue:** offer the next chapter after finishing one ([c8be24f](https://github.com/Sebas200702/anidev-v2/commit/c8be24f897a6a0281c7a774d5083912e182792c6))
- **continue:** offer the next episode after finishing one ([b108265](https://github.com/Sebas200702/anidev-v2/commit/b1082653cd7cb8d14987bdd1fb0375a846afb69c))

### Documentation

- **odd:** record sonar zero debt tasks ([10fefe5](https://github.com/Sebas200702/anidev-v2/commit/10fefe5e75ea6c980bacbea4f52f433669789764))

### Tests

- fix e2e skip hook and compact duplicated test tables ([06107a0](https://github.com/Sebas200702/anidev-v2/commit/06107a08e666b212a50af9f7318ef106fc420f94))
- remove duplicated test setup and showcase entries ([ac8a1d8](https://github.com/Sebas200702/anidev-v2/commit/ac8a1d84967e24494942431ec3c12e0bb27547fa))

### Code Refactoring

- **auth:** simplify guards and share credential throttling ([5ec72ba](https://github.com/Sebas200702/anidev-v2/commit/5ec72ba64c0b562c7792a72e39c73a9aeb1e816c))
- **player:** resolve Sonar findings in player components and engines ([13d51e8](https://github.com/Sebas200702/anidev-v2/commit/13d51e8705afaea6bac298639c176c9f77af50c3))
- resolve remaining Sonar findings ([ae7f4bc](https://github.com/Sebas200702/anidev-v2/commit/ae7f4bcc6d005458d1f31f3b06c79214051b949d))

### Build Systems

- remove build and test warnings ([cd32094](https://github.com/Sebas200702/anidev-v2/commit/cd32094697b39ebb94368e7fd8ad31daa91131eb))

## [0.67.0](https://github.com/Sebas200702/anidev-v2/compare/v0.66.0...v0.67.0) (2026-12-19)

### Features

- **health:** expose the served release version ([80a26a6](https://github.com/Sebas200702/anidev-v2/commit/80a26a6e666cd5e0460852d6463d51f45f882571))

### Bug Fixes

- **cache:** purge cached HTML by tag after each deploy ([909ab02](https://github.com/Sebas200702/anidev-v2/commit/909ab024f7a1267a49eed476abf7a740892d5052))

## [0.66.0](https://github.com/Sebas200702/anidev-v2/compare/v0.65.0...v0.66.0) (2026-12-19)

### Features

- **ui:** blur-in freshly loaded images without an extra placeholder request ([ba62fc5](https://github.com/Sebas200702/anidev-v2/commit/ba62fc5bac41d0a41b0457148d3df8b05f2b8374))

### Bug Fixes

- **anime:** let hash links bypass the section nav click handler ([1c112d4](https://github.com/Sebas200702/anidev-v2/commit/1c112d4bdb7a02801da964dffe49eb70badf7d94))
- **media:** keep full AVIF quality for small thumbnails to preserve color ([def9cf7](https://github.com/Sebas200702/anidev-v2/commit/def9cf768c572121705fe39b55c3c4a997b6589a))
- **media:** never degrade small widths to originals, no-store degraded responses and deepen optimize queue ([b642bc2](https://github.com/Sebas200702/anidev-v2/commit/b642bc225649ca790052ee5d86dc13ce431fea4d))
- **media:** retry handshake timeouts, honor Retry-After, and omit MAL Referer for animethemes ([cf94dec](https://github.com/Sebas200702/anidev-v2/commit/cf94dec13350d858f76b99c4333c0698a464f997))
- **media,player:** lower AVIF quality, size queue/nav thumbnails and stop breadcrumb wrap CLS ([0a92ad8](https://github.com/Sebas200702/anidev-v2/commit/0a92ad8de26e1a950bdec7f96abf566cdd0f73ae))
- **music:** deduplicate concurrent in-flight source resolves ([102e1aa](https://github.com/Sebas200702/anidev-v2/commit/102e1aa0f121d63c29327416b0477a2e4926f4e9))
- **player:** auto-reload once on stale post-deploy chunk import errors ([36c8666](https://github.com/Sebas200702/anidev-v2/commit/36c8666491169a2c90abde9aef78095eba7b6efd))
- **player:** hide docked queue button on desktop and open QueueDrawer on mobile ([df5d148](https://github.com/Sebas200702/anidev-v2/commit/df5d14853b55d6eab877ef3c254ea5337ae36991))
- **security:** validate perf bench paths and origins, resolve Sonar code smells ([e200f1b](https://github.com/Sebas200702/anidev-v2/commit/e200f1b0e107f68f336f06b1be9ebad7b5628dab))

### Performance Improvements

- **cache,media:** add AVIF negotiation, parallel disk cache, memory media rate-limit, BFCache/edge HTML cache and client SWR ([5b5287d](https://github.com/Sebas200702/anidev-v2/commit/5b5287db20ad1aa4796cbe227a446776808a5e82))
- **client:** defer MediaShell, fix lazy boundaries, strip client Zod, lazy quick-search and update perf skill ([2ee4bdc](https://github.com/Sebas200702/anidev-v2/commit/2ee4bdc3020195329cec898e5f2dd38cafcbc2c9))
- **media:** serve WebP only and tune encoder effort and large-image quality ([961d9f4](https://github.com/Sebas200702/anidev-v2/commit/961d9f4432c544a548590b7a6204f636d14209a2))
- **pages:** eager entity LCP, drop LQIP img, lazy carousel/profile gallery, cap dock SSR queue, SVG waveform and sprite icons ([78c9c78](https://github.com/Sebas200702/anidev-v2/commit/78c9c78c6f7a78452a9e00d38c8092207c22e80f))
- **player:** import openQueue from leaf module to avoid pulling QueueDrawer barrel ([5a5afae](https://github.com/Sebas200702/anidev-v2/commit/5a5afae8bf3e77bda5b131390e6dd6f8ff614c05))
- **ssr,css:** parallelize page loaders, cache popular genres, split route CSS and dedupe button styles ([a11eb48](https://github.com/Sebas200702/anidev-v2/commit/a11eb489282c5416b563bd129d1059e4c827b3a8))
- **ui:** convert ScrollTop and 7 components to pure HTML/CSS and remove PreviewButton/TryIt React islands ([307513f](https://github.com/Sebas200702/anidev-v2/commit/307513fd8e693fb8f37f0edae95c6ea82a6b3c2f))

### Tests

- **cache:** share cache mocks and compact the frozen key table ([9c1e257](https://github.com/Sebas200702/anidev-v2/commit/9c1e257a3df5f638be6b05ede8207e09fe6b54ae))

### Documentation

- **odd:** close js-and-page-optimization log ([46a46ad](https://github.com/Sebas200702/anidev-v2/commit/46a46ad5233f2fcb945121789e1549a880ac8f63))
- **odd:** record music-player-resilience tasks and commits ([1539746](https://github.com/Sebas200702/anidev-v2/commit/153974622e25e6d23f726252f823c20fe5f91856))
- **odd:** track the cache and db wrappers feature ([754cd38](https://github.com/Sebas200702/anidev-v2/commit/754cd38619ba6ac1bb035db71fedf0b2798877f4))

### Code Refactoring

- **anime:** wrap anime repositories with wrapDb and freeze cache keys in a table test ([0cbc7d4](https://github.com/Sebas200702/anidev-v2/commit/0cbc7d4c04d9fc0268bf80958afaa7d00efb0dcf))
- **cache:** add defineCache factory and migrate anime caches ([66672c4](https://github.com/Sebas200702/anidev-v2/commit/66672c40ec0c838e29e9534b31937c0d79566ffa))
- **cache:** add schema and shouldCache options to defineCache and migrate search caches ([ed70c12](https://github.com/Sebas200702/anidev-v2/commit/ed70c12df6e923a4baa4077d19d2abc61d2ffd63))
- **catalog:** move seo, producer and people caches to defineCache ([5e30a78](https://github.com/Sebas200702/anidev-v2/commit/5e30a78d91c4fc8a8a51a661b9bbe53db40bbb2c))
- **db:** add wrapDb and use it in people repositories ([9ed1451](https://github.com/Sebas200702/anidev-v2/commit/9ed14513fa4c2f13aa68843859cbac9864e596fc))
- **manga:** move manga caches to defineCache and repositories to wrapDb ([eb03f62](https://github.com/Sebas200702/anidev-v2/commit/eb03f62391b35663c10222728207c556365ed174))
- **media:** wrap streaming and media repositories with wrapDb ([587fe4b](https://github.com/Sebas200702/anidev-v2/commit/587fe4b2e79a85ec97c28bf6695d8831d8c6149a))
- **music:** move music caches to defineCache and repositories to wrapDb ([4cb8ea0](https://github.com/Sebas200702/anidev-v2/commit/4cb8ea0d51cca1e94c12c912803883b3a7df10c6))
- **perf:** simplify bench proxy handler and dash trimming ([cbf7414](https://github.com/Sebas200702/anidev-v2/commit/cbf7414054161b2c167a0c02d046bfa41da7672b))
- **user:** move user caches to defineCache and user and party repositories to wrapDb ([1d002a5](https://github.com/Sebas200702/anidev-v2/commit/1d002a58b58d16cdc138a41bb9c6e73098f04205))
- **user:** wrap user list and watch progress reads with wrapDb ([350be69](https://github.com/Sebas200702/anidev-v2/commit/350be69943398ec7ab7749fce68f65d41336364c))

## [0.65.0](https://github.com/Sebas200702/anidev-v2/compare/v0.64.0...v0.65.0) (2026-12-19)

### Features

- **security:** add a hash-only report-only CSP and a CSP report endpoint ([7f78042](https://github.com/Sebas200702/anidev-v2/commit/7f780427d24711b8a59aa3c9321f07aa32cf4417))
- **security:** externalize module scripts and hash Astro runtime scripts in the report-only CSP ([1d22319](https://github.com/Sebas200702/anidev-v2/commit/1d22319c4faec63e3fa52705272e5bbf621d5247))

### Documentation

- **odd:** record the CSP verification ([ec76b96](https://github.com/Sebas200702/anidev-v2/commit/ec76b96cad6757abdd7d1d3303344a48643610e8))
- **odd:** track the CSP report-only feature ([ec81aca](https://github.com/Sebas200702/anidev-v2/commit/ec81aca7ba69f4ae191e4f9a1790cb22d9a2d896))

## [0.64.0](https://github.com/Sebas200702/anidev-v2/compare/v0.63.3...v0.64.0) (2026-12-18)

### Features

- **auth:** anonymous users with lazy sign-in, guest import and account linking ([2ef747d](https://github.com/Sebas200702/anidev-v2/commit/2ef747daec1de2a473f7a52f489df429c9745c99))
- **auth:** route guests to sign-in, mount the account notice site-wide and verify linking on Postgres ([c93af96](https://github.com/Sebas200702/anidev-v2/commit/c93af96eacabb2b6599e2048d2be9a2a0b86b968))
- **client:** lazy anonymous session, guest progress upload and visitor UI for anonymous users ([786b1a1](https://github.com/Sebas200702/anidev-v2/commit/786b1a12004d6b069878b38b7bf91949cb1a5fc8))

### Bug Fixes

- **auth:** normalize gated paths, require a real user in account handlers and guard the link source ([d3329b3](https://github.com/Sebas200702/anidev-v2/commit/d3329b392e64157b635091784098fd6a882859f1))
- **client:** recover a stale guest session once before retrying a write ([3c55aed](https://github.com/Sebas200702/anidev-v2/commit/3c55aed15fae59d0ce10f5ee83cf67bb2ae88234))

### Performance Improvements

- **client:** trim the guest session code and expect the add-to-list form for visitors ([4038597](https://github.com/Sebas200702/anidev-v2/commit/4038597aa02f10d94b4c4af41e97d7fcbe2c7f4c))

### Documentation

- **odd:** record the anonymous users verification ([df0e697](https://github.com/Sebas200702/anidev-v2/commit/df0e6973e94de480d8e76e4f12dd8bf92e4be163))
- **odd:** track the anonymous users feature ([0f25ebd](https://github.com/Sebas200702/anidev-v2/commit/0f25ebde15282da3404ff4575e7bde0fe9ff3550))

## [0.63.3](https://github.com/Sebas200702/anidev-v2/compare/v0.63.2...v0.63.3) (2026-12-18)

### Bug Fixes

- **anime:** apply title language on anime detail and mount watcher globally ([4b59c86](https://github.com/Sebas200702/anidev-v2/commit/4b59c869906042343be7d052d15d743a44458730))
- **home:** apply title language on carousel, features, dossier and auth artwork ([fc2c7e4](https://github.com/Sebas200702/anidev-v2/commit/fc2c7e48e72f4b5ad8563832741669e6a05f8077))
- **player:** apply title language on continue shelf, watch chrome, people and favorites ([a9f1748](https://github.com/Sebas200702/anidev-v2/commit/a9f1748476639bcfce031bf27238856a5183e1ad))
- **search:** apply title language on manga detail, search cards and quick search ([695ed17](https://github.com/Sebas200702/anidev-v2/commit/695ed17aa495f4713a43598348a5fd4271121522))

### Tests

- **people:** include titleEnglish and titleJapanese in person integration expectations ([1dd2bba](https://github.com/Sebas200702/anidev-v2/commit/1dd2bba49e65121d35bc1b45c3c83b03e2c75b6e))

### Documentation

- **odd:** track the quick-wins simplification feature ([3ac71fb](https://github.com/Sebas200702/anidev-v2/commit/3ac71fbeb2e0320272bb9ee2494b0e983bd69dc8))

### Code Refactoring

- **auth:** detect session cookie with better-auth getSessionCookie and pin the auth CLI to 1.7.14 ([d8412a6](https://github.com/Sebas200702/anidev-v2/commit/d8412a6d14bba9c43e47cd31e73f373c17a8c7ed))
- **db:** drop unused drizzle relations and stamp updatedAt with $onUpdate ([060f1ed](https://github.com/Sebas200702/anidev-v2/commit/060f1ed2bf835417e12a6bc4abab8141c406710f))
- **middleware:** use Astro trailingSlash instead of a custom redirect middleware ([709f68a](https://github.com/Sebas200702/anidev-v2/commit/709f68a1c6da232ad37eda90c6a1d737055a95dd))
- **player:** share media query and idle timer hooks ([1321d19](https://github.com/Sebas200702/anidev-v2/commit/1321d199edbdbd8dfc7d21906ff03f8c7738bad5))
- **providers:** share one provider POST helper across manga, music and streaming ([4d85eee](https://github.com/Sebas200702/anidev-v2/commit/4d85eee66837b2b721cfb48e0308ca22e0fdea8b))
- remove exports that only tests or nobody used ([ea1a119](https://github.com/Sebas200702/anidev-v2/commit/ea1a1190d6719853afcda49ad5f12b5d6dbe7274))

## [0.63.2](https://github.com/Sebas200702/anidev-v2/compare/v0.63.1...v0.63.2) (2026-12-18)

### Bug Fixes

- **progress:** keep device-local watch and read history per account ([6b2aceb](https://github.com/Sebas200702/anidev-v2/commit/6b2aceba2455abe02c04a2aa5e0b639789146148))

## [0.63.1](https://github.com/Sebas200702/anidev-v2/compare/v0.63.0...v0.63.1) (2026-12-18)

### Bug Fixes

- **player:** stop the silent freeze on Android hidden and restored tabs ([2e8a369](https://github.com/Sebas200702/anidev-v2/commit/2e8a3693ba562842549b290fcbc29d851efe6f99)), closes [#185](https://github.com/Sebas200702/anidev-v2/issues/185)

## [0.63.0](https://github.com/Sebas200702/anidev-v2/compare/v0.62.0...v0.63.0) (2026-12-18)

### Features

- **streaming:** warm the CDN with a full mp4 copy and serve it once cached ([e0edadd](https://github.com/Sebas200702/anidev-v2/commit/e0edadd5e7ddc012724add509600e37482c86722))

### Styles

- **docs:** format the changed docs with Biome ([dfa14ef](https://github.com/Sebas200702/anidev-v2/commit/dfa14ef38a57f47a6f07efcbdcaa7376ac6e4719))

### Documentation

- **roadmap:** refresh the status and set the next priorities ([ffa9f33](https://github.com/Sebas200702/anidev-v2/commit/ffa9f33308bfe6057fb589910b12a9cf5d57ce20))
- align the stack description with the code ([49c05f4](https://github.com/Sebas200702/anidev-v2/commit/49c05f49590d7f57337f27e7e2fbaad3798d4111))
- credit both creators in the license and the README ([38d4dff](https://github.com/Sebas200702/anidev-v2/commit/38d4dffa9336f837b58bd1236077bcba6d6e9302))
- fix the remaining stale stack and party notes ([4157f5e](https://github.com/Sebas200702/anidev-v2/commit/4157f5edf443dbcd1499d55c64c596f7f67432cc))
- **readme:** restyle the README with the app's visual language ([7ae533b](https://github.com/Sebas200702/anidev-v2/commit/7ae533be627ceab8cbdfa4521dca4dae71c241a4))

## [0.62.0](https://github.com/Sebas200702/anidev-v2/compare/v0.61.0...v0.62.0) (2026-12-18)

### Features

- **player:** switch to the preferred language when it arrives after playback starts ([f02ec6c](https://github.com/Sebas200702/anidev-v2/commit/f02ec6c5782705630a9767b61f6fffe2f13bd592))

## [0.61.0](https://github.com/Sebas200702/anidev-v2/compare/v0.60.0...v0.61.0) (2026-12-18)

### Features

- **shell:** add a local profile menu for guests ([26fed0f](https://github.com/Sebas200702/anidev-v2/commit/26fed0f701e98d38eca408578ad25b2eecb188f4))

### Bug Fixes

- **shell:** link the account menu to the preferences pages ([665c44c](https://github.com/Sebas200702/anidev-v2/commit/665c44ce2bc4bc7292aa57b55155a520a8c71b05))

### Tests

- **e2e:** open the local profile menu before signing in ([cea3807](https://github.com/Sebas200702/anidev-v2/commit/cea380761682458bb8aedb904afef8d849caa357))

## [0.60.0](https://github.com/Sebas200702/anidev-v2/compare/v0.59.0...v0.60.0) (2026-12-18)

### Features

- **home:** continue where you left off for anime and manga ([6750e36](https://github.com/Sebas200702/anidev-v2/commit/6750e36ffdd975d28ff503f067e14246eae72c5c))
- **user:** add the continue list and manga progress on the account ([8d5b2c1](https://github.com/Sebas200702/anidev-v2/commit/8d5b2c1b24a4f12dfad1815ba49216b110935db0))

### Bug Fixes

- **user:** apply the parental filter to the continue list ([09c2cad](https://github.com/Sebas200702/anidev-v2/commit/09c2cadc2b90c3f1b03d6c527d96364ba651e9de))
- **user:** keep adult progress rows and make the parental floor optional ([2fdd9c3](https://github.com/Sebas200702/anidev-v2/commit/2fdd9c30e558efa6f9c3d7c45fead6dc659a8e95))
- **user:** tighten manga progress input and page thumb load ([a87d1f0](https://github.com/Sebas200702/anidev-v2/commit/a87d1f02e88429c82c5a8644c2a22a11467d35f4))

### Documentation

- **continue:** plan the continue section ([b07f846](https://github.com/Sebas200702/anidev-v2/commit/b07f846c627cf9fa908cfcf64dcf630b4ffbfe9c))
- **continue:** record the tasks and checks ([cdaec65](https://github.com/Sebas200702/anidev-v2/commit/cdaec65aa684bedead36ab6f367dd12a3c626705))

## [0.59.0](https://github.com/Sebas200702/anidev-v2/compare/v0.58.1...v0.59.0) (2026-12-18)

### Features

- **player:** add global audio preferences with equalizer and per-kind volume ([a373967](https://github.com/Sebas200702/anidev-v2/commit/a373967335086bdbf87ca4048df7df0b1c0813dc))
- **player:** add next season and exit when the queue ends ([0151137](https://github.com/Sebas200702/anidev-v2/commit/0151137ac7e6cb377436c057f58d9aef15ad6093))
- **player:** announce the next season before it starts ([6313277](https://github.com/Sebas200702/anidev-v2/commit/6313277709d83a6116e783beeae2ab95bcbfde0a))
- **player:** apply the player, language and data preferences ([ed8a112](https://github.com/Sebas200702/anidev-v2/commit/ed8a112ee50a8cfd09b4456581003f514103968d))
- **player:** show the next season notice before the episode ends ([6cc8b4a](https://github.com/Sebas200702/anidev-v2/commit/6cc8b4a59bba84265fe264817a7d9154acf43e6e))
- **settings:** add card, search and title language preferences ([be8564b](https://github.com/Sebas200702/anidev-v2/commit/be8564bf5f8e4f0d2ba9d65c40b6bf1ebff8f6a1))
- **settings:** add controls, own shortcut keys and skips for endings and recaps ([2bd5aaa](https://github.com/Sebas200702/anidev-v2/commit/2bd5aaad0b456b53debcf02b9f89cd715d3f2cdd))
- **settings:** add the language, queue and mini player preferences ([a591c20](https://github.com/Sebas200702/anidev-v2/commit/a591c203d0eef60cc4a6b70660b23a143ba030ff))
- **settings:** add the preferences page with synced settings and account security ([67de42b](https://github.com/Sebas200702/anidev-v2/commit/67de42ba7237657d171d47e2c7fe05014c3f1c69))
- **settings:** cover spoilers, hide formats and order the home sections ([c832a77](https://github.com/Sebas200702/anidev-v2/commit/c832a77c1a25b828fe77a8f8301ce171f5541257))
- **settings:** match the preferences pages to the mockup (P8) ([cce371b](https://github.com/Sebas200702/anidev-v2/commit/cce371bea649e1f3e3055b321ae3e4bbdff7c969))
- **settings:** move titles in the list as episodes are watched ([23481e2](https://github.com/Sebas200702/anidev-v2/commit/23481e24873ee091cbe7e1c7bba824e45f3a5948))
- **settings:** show anime titles as text when chosen ([215c574](https://github.com/Sebas200702/anidev-v2/commit/215c57420952c720b6fceb946e998894caf626d1))
- **settings:** show the settings components in the showcase ([23e817b](https://github.com/Sebas200702/anidev-v2/commit/23e817b6088e447597390268dacaa23694a4a961))
- **settings:** tint detail pages from the banner when the portrait has no colour ([89f27dd](https://github.com/Sebas200702/anidev-v2/commit/89f27dd5f44bfd3c22662a2fd09b4aa2577d5013))
- **user:** sync the play queue to the account ([452e679](https://github.com/Sebas200702/anidev-v2/commit/452e679de2754aebf685be4f8e7f362b896c2c96))

### Bug Fixes

- **player:** keep episode metadata on the next season and similar items ([328b7a6](https://github.com/Sebas200702/anidev-v2/commit/328b7a6f7e8b4a289e749acb331587d383657316))
- **settings:** stop the account sync recursion after the master merge ([982db3e](https://github.com/Sebas200702/anidev-v2/commit/982db3e6496ddb21cac7cc523838fa6051274557))
- resolve SonarCloud findings on the preferences branch ([13e7fff](https://github.com/Sebas200702/anidev-v2/commit/13e7fff26679836757afd0fdd864a0149662420a))
- **player:** apply the mini player preferences while it is open ([cef2003](https://github.com/Sebas200702/anidev-v2/commit/cef20037ec68afc5e33af52bbcef8866a3407a48))
- **player:** clear the media session and playback when the player closes ([65f15c4](https://github.com/Sebas200702/anidev-v2/commit/65f15c4709a35c02edb749c2943f4692fbc97641))
- **player:** keep the mini player off after a reload ([5f27cdc](https://github.com/Sebas200702/anidev-v2/commit/5f27cdce8e3fb0864455ba5788580f071d0c660b))

### Performance Improvements

- **client:** stop injecting Sentry debug ids without a sourcemap upload ([5c948d8](https://github.com/Sebas200702/anidev-v2/commit/5c948d84210378fe66b960cf0aae71327e27df9c))

### Tests

- **e2e:** follow the Space shortcut, the es-419 default and slow tab hydration ([86cf467](https://github.com/Sebas200702/anidev-v2/commit/86cf46731ff7da7460258cfb38ed41ec8b3cdced))
- cover the preferences branch to the CI thresholds ([69292e9](https://github.com/Sebas200702/anidev-v2/commit/69292e9b904c7d68eb02c9c8cdccad7db18bc119))

### Documentation

- **preferences:** choose the layout and sort every preference into one page ([6a34ae5](https://github.com/Sebas200702/anidev-v2/commit/6a34ae50bbfcadd2e07541ce504d5b342d64846b))
- **preferences:** define what works without an account ([f13539d](https://github.com/Sebas200702/anidev-v2/commit/f13539dff0150faf7cc050d90fdbe7ff73b22efb))
- **preferences:** drop the section shuffle and set the edge cache rules ([e5de82c](https://github.com/Sebas200702/anidev-v2/commit/e5de82c62a08c7e58edfcbea910d233f5d26e08d))
- **preferences:** leave taste to the onboarding ([dfc752e](https://github.com/Sebas200702/anidev-v2/commit/dfc752e2c86d4601b29ad88a4dd2fe5d2480a86c))
- **preferences:** merge the overlapping preferences and record the second review ([286fdfd](https://github.com/Sebas200702/anidev-v2/commit/286fdfda54ee8697a5863cffd41d22fc15941470))
- **preferences:** plan the global audio preferences ([575a9b9](https://github.com/Sebas200702/anidev-v2/commit/575a9b9621cca61600fa0e754fc5d83d7bcb0f7d))
- **preferences:** record the inventory and specs of the preferences page ([b5787d5](https://github.com/Sebas200702/anidev-v2/commit/b5787d5043f827dc28f1ade36264f760467659c2))
- **preferences:** record the master merge and the verification ([e01b628](https://github.com/Sebas200702/anidev-v2/commit/e01b628111a269fb541290305b5dd928aeb3228a))

## [0.58.1](https://github.com/Sebas200702/anidev-v2/compare/v0.58.0...v0.58.1) (2026-12-17)

### Bug Fixes

- **auth:** re-fetch /api/user/me when session hint cookie appears and reload on sign-in link ([76f8992](https://github.com/Sebas200702/anidev-v2/commit/76f8992d2ab81bc9e6a56dcbc93a13968f85a98e))

## [0.58.0](https://github.com/Sebas200702/anidev-v2/compare/v0.57.0...v0.58.0) (2026-12-17)

### Features

- **anime:** hydrate add-to-list and episode progress on client for edge caching ([73afd84](https://github.com/Sebas200702/anidev-v2/commit/73afd8410a2a92f7dda437391655db5863222903))
- **cache:** serve session-free edge-cached catalog HTML and add /api/user/me ([85a2fa0](https://github.com/Sebas200702/anidev-v2/commit/85a2fa0efde0c98ba918b4e0e48d479a4e07dfe4))
- **media:** swap light title logos on client and sync player auth state ([1895d49](https://github.com/Sebas200702/anidev-v2/commit/1895d490da07de09b6c34735dbf88423e6d5da46))
- **ui:** hydrate user theme and account menu on client across view transitions ([c60e3c3](https://github.com/Sebas200702/anidev-v2/commit/c60e3c3e38a4e678d120dceed9d995cfc2d33cae))

### Bug Fixes

- **cache:** gate /api/user/me on session hint cookie, raise client-session coverage, and fix Sonar dataset hints ([bae9319](https://github.com/Sebas200702/anidev-v2/commit/bae931977a39200178161b1c95cd358cb3b29727))

## [0.57.0](https://github.com/Sebas200702/anidev-v2/compare/v0.56.0...v0.57.0) (2026-12-17)

### Features

- **auth:** add the sign-in and registration pages ([0d69472](https://github.com/Sebas200702/anidev-v2/commit/0d69472352275f3e155391acde731457b0899f11))
- **auth:** verify emails, harden passwords and add sign-in providers ([ed3c128](https://github.com/Sebas200702/anidev-v2/commit/ed3c128324b51aa42bcf4ae961ec5968653dcfe8))
- **header:** open an account menu and make the registration shorter ([b6ab655](https://github.com/Sebas200702/anidev-v2/commit/b6ab655617f95691eb2562e0ed91d35a717b2fea))
- **media:** make the placeholders fit light surfaces too ([da50eb3](https://github.com/Sebas200702/anidev-v2/commit/da50eb3533aa5759fcbd2e3b14703743affe8655))
- **theme:** redesign the light scheme, fit logos to it and keep form answers on reload ([c304f53](https://github.com/Sebas200702/anidev-v2/commit/c304f535589c4029dfcd6b41348d506a6b9843bc))
- **user:** add the profile step of the onboarding ([c781d17](https://github.com/Sebas200702/anidev-v2/commit/c781d1751499a4a3cc1526e56d7b8a54347d8f8e))
- **user:** add the taste, favorites and habits steps of the onboarding ([0c2a33e](https://github.com/Sebas200702/anidev-v2/commit/0c2a33eb5779b78dbd51e6a9147d2055a67b5ac2))
- **user:** add themes and the last onboarding step ([1362a4e](https://github.com/Sebas200702/anidev-v2/commit/1362a4ecbe05733509e4381f485d5f0820198af5))

### Bug Fixes

- **anime:** prefer backgrounds without a printed title ([d76a876](https://github.com/Sebas200702/anidev-v2/commit/d76a87622bb38a25047ce42d67b837ec25346e08))
- **auth:** prevent password draft leaks and harden email verification throttle ([3f2bb0c](https://github.com/Sebas200702/anidev-v2/commit/3f2bb0cbfb6dc2942bfd990a3412fe6f63723713))
- **cache:** revalidate anonymous HTML in browser and mark authenticated HTML private no-store ([afae0a6](https://github.com/Sebas200702/anidev-v2/commit/afae0a689d85a9753e2744cb0df8c48c8a505cb5))
- **media:** handle blank light logos, version carousel cache, and fix light UI polish ([3986213](https://github.com/Sebas200702/anidev-v2/commit/39862132d45c19a4c537836523a77622c0c2a722))
- **user:** validate background banners, filter unsafe cast, and guard keyless image picks ([b9afa30](https://github.com/Sebas200702/anidev-v2/commit/b9afa30dfac0a27fe9e5fc4cfca8d7aa32e098fe))

### Code Refactoring

- **form-draft:** use dataset instead of hasAttribute for no-draft check ([e6a8751](https://github.com/Sebas200702/anidev-v2/commit/e6a8751c4e1c3cd830bd601219463c7ed2c0a4be))

### Tests

- **onboarding:** cover the form scripts and the step services ([570a8bc](https://github.com/Sebas200702/anidev-v2/commit/570a8bca0e2bb619ed273646aa6dad45ed6dba81))

### Documentation

- **db:** add the production step of migrations 0040 and 0041 ([714e951](https://github.com/Sebas200702/anidev-v2/commit/714e951b2fc99ac89f96c859e3bc91d5b89e15aa))
- **env:** show the shape and redirect of each sign-in variable ([70cf074](https://github.com/Sebas200702/anidev-v2/commit/70cf074db5d68d487dc2f7ef8278f2baf1600899))

## [0.56.0](https://github.com/Sebas200702/anidev-v2/compare/v0.55.0...v0.56.0) (2026-12-17)

### Features

- **player:** sharper video enhancement with five presets and full tuning ([06765e1](https://github.com/Sebas200702/anidev-v2/commit/06765e1c60ce12d05fd9475b42c61086c13eec8d))
- **player:** show live enhancement figures and keep notices clickable ([db8ff13](https://github.com/Sebas200702/anidev-v2/commit/db8ff1351f8081d291178e3e86a7bb6fd01fe053))

### Documentation

- **player:** format the live comparison table ([8bdddf2](https://github.com/Sebas200702/anidev-v2/commit/8bdddf26cd33af70ff136aafd068b3714ef676a1))
- **player:** record live frame rate and latency against the previous version ([1829502](https://github.com/Sebas200702/anidev-v2/commit/18295023b65d7ce0ea3e6a04b3d67412fb3a8c6f))

## [0.55.0](https://github.com/Sebas200702/anidev-v2/compare/v0.54.3...v0.55.0) (2026-12-17)

### Features

- **entity-page:** give every entity tab an icon ([7736bb2](https://github.com/Sebas200702/anidev-v2/commit/7736bb2d220231af3815ac31a3b17050e1df64f8))

### Bug Fixes

- **add-to-list:** name the menu List row Add to list ([ed14764](https://github.com/Sebas200702/anidev-v2/commit/ed14764ede4b6e458fd35853fb9a77775568428f))
- **add-to-menu:** render List as a menu row like Queue ([e515ded](https://github.com/Sebas200702/anidev-v2/commit/e515dedc7ea0d91fa1d13052830ef5c6f98d63a4))
- **entity-page:** size the info label column to its longest label ([ba66d50](https://github.com/Sebas200702/anidev-v2/commit/ba66d50252f9561af2acf88bc8a6bfa745eefbe6))
- **people:** drop the facts table repeated in the character overview ([ad6b8a4](https://github.com/Sebas200702/anidev-v2/commit/ad6b8a4fe8795725a5c645377f0ea1fe2ffdf41b))

## [0.54.3](https://github.com/Sebas200702/anidev-v2/compare/v0.54.2...v0.54.3) (2026-12-17)

### Bug Fixes

- **db:** delete false manga chapters when loading the metadata export ([72e1bc0](https://github.com/Sebas200702/anidev-v2/commit/72e1bc0a1ac02b53af30d5d5d273bb6ba523e54e))

### Styles

- **docs:** format the manga audit tables ([e8b0bf2](https://github.com/Sebas200702/anidev-v2/commit/e8b0bf208b4ffae3a4d0005deb278182cf0e9af1))

### Documentation

- **manga:** record the metadata repair results ([0dfe7b2](https://github.com/Sebas200702/anidev-v2/commit/0dfe7b2ed74c1e5161cdfb7656e6899fa5e45957))

## [0.54.2](https://github.com/Sebas200702/anidev-v2/compare/v0.54.1...v0.54.2) (2026-12-17)

### Bug Fixes

- **media:** load the blur placeholder with its image's loading mode ([d6ece15](https://github.com/Sebas200702/anidev-v2/commit/d6ece15504b569161aac9db89645cb3ceb3f8545))

## [0.54.1](https://github.com/Sebas200702/anidev-v2/compare/v0.54.0...v0.54.1) (2026-12-16)

### Bug Fixes

- **player:** list servers with their own subtitles first ([581200c](https://github.com/Sebas200702/anidev-v2/commit/581200c2e716f828738bcaac8d0736fb0e9098a5))

### Code Refactoring

- **player:** extract the subtitle carrier lookup ([e435363](https://github.com/Sebas200702/anidev-v2/commit/e4353638bb19c9e7758330d1e644a1ec88f88feb))

## [0.54.0](https://github.com/Sebas200702/anidev-v2/compare/v0.53.0...v0.54.0) (2026-12-16)

### Features

- **db:** store character.is_safe maintained by triggers ([ca88e88](https://github.com/Sebas200702/anidev-v2/commit/ca88e8855e2cb0b96fe425cfeed145606b376513))
- **seo:** 301 trailing-slash page URLs and require image alt text ([10d2cff](https://github.com/Sebas200702/anidev-v2/commit/10d2cff547287f0ab8a096710dfc602a689b6f19))
- **seo:** emit JSON-LD graphs and answer 503 on music and bare manga outages ([3195ee1](https://github.com/Sebas200702/anidev-v2/commit/3195ee188a9386603f6ae0973281487ffa9ef054))
- **seo:** give every entity tab its own title, description and canonical ([3c53b60](https://github.com/Sebas200702/anidev-v2/commit/3c53b6084c438c020775148de8ef1118d2085594))
- **seo:** list manga, people, studios, artists and music in the sitemap ([81bb34b](https://github.com/Sebas200702/anidev-v2/commit/81bb34be0fd266b0ca3e179a0ef933308536decf))
- **seo:** make Open Graph cards bolder with tab-specific details ([0d5d60c](https://github.com/Sebas200702/anidev-v2/commit/0d5d60cba311b3bbacfe99f51cb156c20c979f55))
- **seo:** rebuild Open Graph cards as each entity page's own hero ([dffe4f8](https://github.com/Sebas200702/anidev-v2/commit/dffe4f8e337cb3fe877a4521028493d618c064c5))
- **seo:** render branded Open Graph cards per entity and tab ([a52757d](https://github.com/Sebas200702/anidev-v2/commit/a52757ddae96b6eada2604a83132dbf1e187de1e))
- **seo:** switch Open Graph cards to a standalone poster layout ([e852ce7](https://github.com/Sebas200702/anidev-v2/commit/e852ce71abf3d51688cb3ebf0cede49af9c4df34))

### Bug Fixes

- **seo:** make the is_safe backfill race-free and bound sitemap pages ([d47b757](https://github.com/Sebas200702/anidev-v2/commit/d47b75703103d1e23f1938e5e48e00ab92ba8bcb))

### Performance Improvements

- **seo:** load only what Open Graph cards render ([49dbbbf](https://github.com/Sebas200702/anidev-v2/commit/49dbbbf185202948b106268a2bebbe8e1d0acc7f))
- **seo:** page entity sitemaps by id range and cache small segments ([f36d4de](https://github.com/Sebas200702/anidev-v2/commit/f36d4def61557dd1716fd6bb9e0adfea54b05299))

### Tests

- **seo:** build sitemap paging fixtures inside the late-insert probe ([3775bd8](https://github.com/Sebas200702/anidev-v2/commit/3775bd8e543d6157a5b0ef8e2113dcd5ff1d1d2b))

### Documentation

- **odd:** record SEO improvements plan, evidence and follow-ups ([e58a2e3](https://github.com/Sebas200702/anidev-v2/commit/e58a2e35d4c80e655f3f7f46b952cc0adc7f0d0e))
- **odd:** record SEO performance ledger and prod rollout order ([763c9f9](https://github.com/Sebas200702/anidev-v2/commit/763c9f9af48024908c1093a19a85a19e4b68c3c6))

## [0.53.0](https://github.com/Sebas200702/anidev-v2/compare/v0.52.4...v0.53.0) (2026-12-16)

### Features

- **site:** add about, faq, docs, contact, privacy and terms pages ([ea2167f](https://github.com/Sebas200702/anidev-v2/commit/ea2167f9669405efbb3463937497e05819ab7400))
- **site:** interactive API docs and illustrated content pages ([4044426](https://github.com/Sebas200702/anidev-v2/commit/4044426eb254079d5e4023a77c26c901b34ac968))
- **site:** rebuild the about page as a product showcase ([dc61283](https://github.com/Sebas200702/anidev-v2/commit/dc6128310ae137aa3f27a21b0b3e85e30f516ddb))

### Bug Fixes

- **site:** drop the regex g flag shadowed by y in the JSON tokenizer ([6de0584](https://github.com/Sebas200702/anidev-v2/commit/6de0584670b5105169e1cb8a8ebcbe06ac534148))
- **site:** polish the API docs hero illustration ([e45e704](https://github.com/Sebas200702/anidev-v2/commit/e45e7040b20a525a5ca46d04c6727812f3dbe78b))

### Tests

- **e2e:** assert the FAQ accordion, not the xl-hidden mobile topics menu ([095e54d](https://github.com/Sebas200702/anidev-v2/commit/095e54d9a3be916d2d1909628d1d4bac559da4bf))

### Documentation

- **odd:** log the reverted entity page rebuild ([2c5df26](https://github.com/Sebas200702/anidev-v2/commit/2c5df264c73d24d79c1616c4d522859abb297055))

## [0.52.4](https://github.com/Sebas200702/anidev-v2/compare/v0.52.3...v0.52.4) (2026-12-16)

### Bug Fixes

- **media:** throttle upstream streams and recover playback on seek ([60668f6](https://github.com/Sebas200702/anidev-v2/commit/60668f68773100853a80b70b6f15d7dcdffae617))
- **search:** carry the shelf era into View all with a year range filter ([c2d5759](https://github.com/Sebas200702/anidev-v2/commit/c2d575921bfb7c7264be65ea516d7bf8d852345c))

### Continuous Integration

- publish images to GHCR and pull base images from mirror.gcr.io ([1d87602](https://github.com/Sebas200702/anidev-v2/commit/1d87602f1950d34c2aa0c6f0002f768afd1385aa))
- pull the e2e postgres image from mirror.gcr.io ([4013317](https://github.com/Sebas200702/anidev-v2/commit/4013317e8c306fb524d4f0311f378018bdf8ce6e))
- pull the e2e postgres image from mirror.gcr.io ([3103610](https://github.com/Sebas200702/anidev-v2/commit/31036108050c0c92045575168ca761ed265102a3))
- pull the e2e postgres image from the ECR Public mirror ([47e4010](https://github.com/Sebas200702/anidev-v2/commit/47e401052be211d0a8650a268a59ac5a8ada074a))
- pull the e2e postgres image from the ECR Public mirror ([dece431](https://github.com/Sebas200702/anidev-v2/commit/dece431326589cad1d7956dc163bb7680d5affaa))

## [0.52.3](https://github.com/Sebas200702/anidev-v2/compare/v0.52.2...v0.52.3) (2026-12-16)

### Bug Fixes

- **anime:** stop repeating the anime title in the trailer caption ([814de0a](https://github.com/Sebas200702/anidev-v2/commit/814de0af167ee45f0f1e8da09e9a04390510956f))
- **observability:** log expected 4xx at debug and warn on provider resolve failures ([cff0186](https://github.com/Sebas200702/anidev-v2/commit/cff0186d3d16b725c68f5c4cd488d449684272af))
- **player:** skip account progress for anonymous viewers and retry failed items on page entry ([2ca3faf](https://github.com/Sebas200702/anidev-v2/commit/2ca3faf1223e8dfa37974d8d1797800cd1d98937))
- **player:** suspend video enhancement while Document PiP is open ([35f880d](https://github.com/Sebas200702/anidev-v2/commit/35f880df44fb871f65da23fa509d012dfb8c64f1))
- **search:** fold query params on catalog paths into the canonical URL ([894d455](https://github.com/Sebas200702/anidev-v2/commit/894d45559cdf1a388491069153fad4216613650c))

## [0.52.2](https://github.com/Sebas200702/anidev-v2/compare/v0.52.1...v0.52.2) (2026-12-16)

### Bug Fixes

- **search:** fold stored text like the query before comparing ([3aa81f5](https://github.com/Sebas200702/anidev-v2/commit/3aa81f587101360dfe65f4967ae6ac8e5d957ec6))

## [0.52.1](https://github.com/Sebas200702/anidev-v2/compare/v0.52.0...v0.52.1) (2026-12-16)

### Bug Fixes

- **streaming:** start the source resolve from the playback endpoint ([40b3ef2](https://github.com/Sebas200702/anidev-v2/commit/40b3ef2ec40c2ecb4411a5c5c7f5aabb643baf62))

## [0.52.0](https://github.com/Sebas200702/anidev-v2/compare/v0.51.0...v0.52.0) (2026-12-16)

### Features

- **manga:** add a spoiler-safe media tab with volume covers ([1eb2816](https://github.com/Sebas200702/anidev-v2/commit/1eb28169193356b7582061bcef48301cc1038e86))
- **manga:** list catalog chapters on load and find their source on open ([596ed12](https://github.com/Sebas200702/anidev-v2/commit/596ed128e58648dfd43c016ce601b171af069a3b))
- **manga:** show every volume cover without a spoiler filter ([c5b826d](https://github.com/Sebas200702/anidev-v2/commit/c5b826d1b28fda0ef5bc1deaee16ed9c8347fc48))
- **media:** swipe between images in the viewer ([3d0d1d3](https://github.com/Sebas200702/anidev-v2/commit/3d0d1d3da8e4f53d18bd809c702f704956c22f0a))
- **media:** turn the gallery into a full bento grid and reuse loaded images in the viewer ([5186b23](https://github.com/Sebas200702/anidev-v2/commit/5186b2306a78be4f11a6231a3d0a0355658e509b))

### Bug Fixes

- **anime:** close the gallery hole a lone banner leaves ([d268c19](https://github.com/Sebas200702/anidev-v2/commit/d268c19dbf71aa1dacb91fc9d455384690e2555b))
- **media:** name the client when fetching MangaDex covers ([e4c6c6b](https://github.com/Sebas200702/anidev-v2/commit/e4c6c6bd53120ef7b51781e9439de3661aacfdfa))

### Code Refactoring

- **manga:** show every image in the shared media gallery ([c657ab5](https://github.com/Sebas200702/anidev-v2/commit/c657ab57a69ff2fefe1a9f620276e00cc2d8ebb7))
- **media:** keep the viewer files within the size limit ([2c312a7](https://github.com/Sebas200702/anidev-v2/commit/2c312a7e87fd5813e977b15bfefa6e531134a960))

## [0.51.0](https://github.com/Sebas200702/anidev-v2/compare/v0.50.0...v0.51.0) (2026-12-15)

### Features

- **bottom-nav:** add mobile tab bar with hide-on-scroll ([cba8aad](https://github.com/Sebas200702/anidev-v2/commit/cba8aadc4629871e1e312165139f2a6403a8194a))
- **header:** show an icon next to each catalog nav link ([34c3090](https://github.com/Sebas200702/anidev-v2/commit/34c3090d2caa81b85ba9cdb20de9305a706db655))
- **player:** touch controls and compact settings and queue panels ([ca07388](https://github.com/Sebas200702/anidev-v2/commit/ca0738801f14193e43c5f5a09855ec254182bd32))
- **scroll-top:** add floating back-to-top button with progress rail ([025352d](https://github.com/Sebas200702/anidev-v2/commit/025352df0426ec4c66f1e9f06f211e2c9fb9ff3c))
- **shell:** mount tab bar and FAB and stack them with the player bar ([5148474](https://github.com/Sebas200702/anidev-v2/commit/514847410684262b6f547f6e43e288e932c4734f))

### Bug Fixes

- **player:** stay on the item when it fails to play ([315b99b](https://github.com/Sebas200702/anidev-v2/commit/315b99b8e3ee114f1303943b79de53bb285ca945))

### Code Refactoring

- **shell:** remove the floating toolbar and its play event ([f841e81](https://github.com/Sebas200702/anidev-v2/commit/f841e81e2c8b414fcd71072b53accbfe4b9ff1bd))

### Documentation

- **odd:** add bottom nav and scroll-top feature doc ([bcaf015](https://github.com/Sebas200702/anidev-v2/commit/bcaf015907f72270f69cdbcce2e5c0b3baf3b465))

## [0.50.0](https://github.com/Sebas200702/anidev-v2/compare/v0.49.0...v0.50.0) (2026-12-15)

### Features

- **db:** add manga chapter and publication metadata catalog (0036) ([412c512](https://github.com/Sebas200702/anidev-v2/commit/412c5124e463492ebabe5fbb9e83932104a15db4))
- **db:** add manga_volume_info to migration 0036 and the production SQL ([7c9a5be](https://github.com/Sebas200702/anidev-v2/commit/7c9a5be289c0b1bc299e806a54c6fe6bc63d283e))
- **manga:** show batch catalog metadata in the chapter list and detail aside ([54b413c](https://github.com/Sebas200702/anidev-v2/commit/54b413c2929857a4c60f9a26af52882e8dd7882b))

### Bug Fixes

- **sonar:** name the positional parameters of the metadata exporter ([b112fc8](https://github.com/Sebas200702/anidev-v2/commit/b112fc81a9dceaace05e28102a4765953b85cab4))

## [0.49.0](https://github.com/Sebas200702/anidev-v2/compare/v0.48.1...v0.49.0) (2026-12-15)

### Features

- **people:** render description markdown and link catalog references ([5d44bfd](https://github.com/Sebas200702/anidev-v2/commit/5d44bfd1b4e3575ba250070b6b0aab0bfee1fecd))
- **seo:** redirect legacy entity paths to their canonical pages ([cdb2be1](https://github.com/Sebas200702/anidev-v2/commit/cdb2be1314a102871084ac5f2834e2042df4b503))

### Bug Fixes

- **anime:** dedupe and slim the cast API, floor related titles ([57f2098](https://github.com/Sebas200702/anidev-v2/commit/57f2098c42f37c94c6dd87518ad3b6f3bb1946f1))
- **api:** bound free-text and facet list parameters ([ebae7c9](https://github.com/Sebas200702/anidev-v2/commit/ebae7c9d3f698ad0c71c62ff38a14fd580d345f4))
- **api:** emit canonical entity URLs from every mapper ([b5d217e](https://github.com/Sebas200702/anidev-v2/commit/b5d217ee6b6bf1870ddfb66d78894acf7faf5bd4))
- **api:** no-store playlist detail and non-blocking search history ([42bff14](https://github.com/Sebas200702/anidev-v2/commit/42bff147035873d57ded439f1cd2bc16e563773a))
- **api:** stop edge-caching the episode route with signed stream URLs ([0e92db5](https://github.com/Sebas200702/anidev-v2/commit/0e92db5f299ce933c588d39a2e1f8688bd99b761))
- **ci:** resolve biome format error and sonarcloud issues on PR 257 ([461f428](https://github.com/Sebas200702/anidev-v2/commit/461f42821e8b3f54a603e3a044047c4431fc83c0))
- **music:** null for unknown artist ids and media URLs ([7cd5f9f](https://github.com/Sebas200702/anidev-v2/commit/7cd5f9ffd7c9949767341550b39d926266e6c8b1))
- **people:** apply the parental floor to manga-only characters ([32f5055](https://github.com/Sebas200702/anidev-v2/commit/32f50558380ada5bc3809c515f99e65bc6c75730))
- **search:** consistent people payloads and safer search caching ([b2a7416](https://github.com/Sebas200702/anidev-v2/commit/b2a7416b6276245f2d92e6d4938853c7aade08e3))
- **security:** reject dot-segment hrefs and close stale cache gaps ([5b1af02](https://github.com/Sebas200702/anidev-v2/commit/5b1af02f0b6458d3c1e7312884aa279516e379b6))
- **user:** show only public profile fields to non-owners ([08d0dde](https://github.com/Sebas200702/anidev-v2/commit/08d0dde35fcf3df4df669f4bad27fa021d8f1932))

### Performance Improvements

- **manga:** index the default list, edge-cache detail, floor backdrops ([81dde7a](https://github.com/Sebas200702/anidev-v2/commit/81dde7af8895358f74801ae54c94e45074122901))

### Documentation

- **odd:** record entity URL, description and API audit work ([b41577e](https://github.com/Sebas200702/anidev-v2/commit/b41577e547b98dfee5277cc9c3343784ff64d04a))

### Code Refactoring

- **cache:** centralize cache versions with a shape fingerprint guard ([6e1240c](https://github.com/Sebas200702/anidev-v2/commit/6e1240caefd0fbc3f053e6a9997d46bc6504ca29))

### Tests

- **e2e:** expect capitalized cast roles ([c60b63d](https://github.com/Sebas200702/anidev-v2/commit/c60b63d05f73f2d58719d39d040be14f44e87ecb))

## [0.48.1](https://github.com/Sebas200702/anidev-v2/compare/v0.48.0...v0.48.1) (2026-12-15)

### Bug Fixes

- **player:** keep one subtitle visible when the browser turns on its own track ([25fd5f7](https://github.com/Sebas200702/anidev-v2/commit/25fd5f7e05dc3e5e209ce845f101357042178b0f))
- **player:** list each language only on the sources that carry it; offer hardsub servers ([2193e5c](https://github.com/Sebas200702/anidev-v2/commit/2193e5c0baced8a7b792befb9afdfe481a267d04))

## [0.48.0](https://github.com/Sebas200702/anidev-v2/compare/v0.47.0...v0.48.0) (2026-12-15)

### Features

- **anime:** Add to menu holds queue and list in the hero ([9993998](https://github.com/Sebas200702/anidev-v2/commit/9993998bb9056d55fef6f9ea515a1d4e57ee2f08))
- **media:** song covers fall back to the anime poster when no store has art ([f8fec0a](https://github.com/Sebas200702/anidev-v2/commit/f8fec0a3e1d1c698d0500221007a47b12a78d0ac))
- **music:** richer song page with anime and artist cards, more songs and icons ([31108bc](https://github.com/Sebas200702/anidev-v2/commit/31108bcc26209c06c6d179af72bdb5dfacfd5e77))
- **music:** song details page on the entity layout at /music/:id/:slug ([25503bf](https://github.com/Sebas200702/anidev-v2/commit/25503bf7f7a115de1bd53ebbe9ca2076818a2a46))
- **music:** songs with no audio stay visible but cannot play ([d8ef383](https://github.com/Sebas200702/anidev-v2/commit/d8ef383c0f2f027cc8ea3975b87fa0f47e3d0c03))
- **people:** add-to-queue button on character work cards ([53bc926](https://github.com/Sebas200702/anidev-v2/commit/53bc9261565d6011a5c81c69ed52149536ab9a5d))
- **player:** add one episode or chapter from the episodes and chapters tabs ([1e1becb](https://github.com/Sebas200702/anidev-v2/commit/1e1becbcf96a1260531e6710fc3931110d10612d))
- **player:** add-to-queue request, window event and queue item builders ([8efe83c](https://github.com/Sebas200702/anidev-v2/commit/8efe83cb092201144cd7888e586f5321db419783))
- **player:** hero add-to-queue opens the picker; song page adds directly ([c440bbb](https://github.com/Sebas200702/anidev-v2/commit/c440bbb024677e0f8a3eb2d5c940741d021ed8cf))
- **player:** queue add picker, toast and shell listener ([7e77dd1](https://github.com/Sebas200702/anidev-v2/commit/7e77dd162358b5b7c84ed0e489e1242bfdc50c4e))
- **search:** add-to-queue buttons on anime, manga and song cards ([00f477c](https://github.com/Sebas200702/anidev-v2/commit/00f477c0545d20379529e048ade6e1d352eae27a))

### Bug Fixes

- **ci:** tolerate release write-backs when deploying the CI-validated commit ([cba04de](https://github.com/Sebas200702/anidev-v2/commit/cba04defc92d562c045a0fb70f83338b1d08ea3a))
- **player:** clear the SonarCloud findings on the add-to-queue work ([534ec04](https://github.com/Sebas200702/anidev-v2/commit/534ec0486bfe6c051d2f8cdb059e33289cd4c927))
- **player:** keep shift ranges and early clicks in the queue picker ([3ee3e21](https://github.com/Sebas200702/anidev-v2/commit/3ee3e2109eda0b15d3ef62d16ea91802cbea5851))
- **player:** song player at /music/:id/play opens without a mini-player flash ([e845f2c](https://github.com/Sebas200702/anidev-v2/commit/e845f2c38d190fb775708222f3c25542d59c380e))
- **search:** song rows and the top result open the song page, not the anime ([9b46de4](https://github.com/Sebas200702/anidev-v2/commit/9b46de4f1b731738651f5ff347ad85b7bdaef5bf))

### Performance Improvements

- **music:** responsive song row covers, canonical share link and parallel episode pages ([6bd4093](https://github.com/Sebas200702/anidev-v2/commit/6bd4093835163dc3ea77720aae7c44fecdb0932b))

### Code Refactoring

- split the entity hero, the manga page actions and the long tests under 150 lines ([07f3b52](https://github.com/Sebas200702/anidev-v2/commit/07f3b528986cb848c58232a8abdfbf4b64d53f4f))
- **music:** drop the song details page; /music/:id/:slug is the player again ([889d35a](https://github.com/Sebas200702/anidev-v2/commit/889d35a1fa7a5e6a3056c6ed28ef220093dff801))

### Tests

- **e2e:** open the hero's Add to menu before Add to list ([e1be6e4](https://github.com/Sebas200702/anidev-v2/commit/e1be6e422fd2efccd2dd378002ac57c716368563))
- seed theme versions now that lists only show playable songs ([979ffbe](https://github.com/Sebas200702/anidev-v2/commit/979ffbe727ed5dd9ae6578f33c06c6472942ca56))
- **e2e:** give the fixture themes a theme version ([d3ab68e](https://github.com/Sebas200702/anidev-v2/commit/d3ab68ef5b23eca2cff52ca33700fcb57926a8d3))
- **e2e:** insert theme versions after their music rows ([186663b](https://github.com/Sebas200702/anidev-v2/commit/186663bcf893bdd7faeed005e8ab8fd0875c50e1))

### Documentation

- **music:** record the player route commit ([77d5d3b](https://github.com/Sebas200702/anidev-v2/commit/77d5d3b73ca3338f46311db04e0e3bd4171d22db))
- **music:** record the song details page commits ([0cb09a8](https://github.com/Sebas200702/anidev-v2/commit/0cb09a88f42253a0122487b6da483ddc52f4c0a3))
- **music:** record the song page redesign commit ([b9ca1d3](https://github.com/Sebas200702/anidev-v2/commit/b9ca1d354733ab7ebae0513f91859281b6c97b4e))
- **player:** record the add-to-queue commits and testing log ([6e9e73b](https://github.com/Sebas200702/anidev-v2/commit/6e9e73ba10d0ff9e3c31c125efb253197119ef9d))
- **player:** showcase entries for the queue button and picker ([3f01a50](https://github.com/Sebas200702/anidev-v2/commit/3f01a501ca3eeb76acb9e184222cf1c60e0797f7))
- **player:** testing log for the add-to-queue menu and song page ([1a3ceac](https://github.com/Sebas200702/anidev-v2/commit/1a3ceac992ffbfb0534966858abf162eabb6f029))

## [0.47.0](https://github.com/Sebas200702/anidev-v2/compare/v0.46.0...v0.47.0) (2026-12-15)

### Features

- **manga:** chapter page on the shared player layout with the manga card ([892eed5](https://github.com/Sebas200702/anidev-v2/commit/892eed55a52995f623798f24f643b80bbf9072a5))
- **media:** song covers fall back to the anime poster when no store has art ([c09b854](https://github.com/Sebas200702/anidev-v2/commit/c09b8544743dd6fdea6b9495a946568bccf33391))
- **music:** resolve AnimeThemes files on demand only ([ce57659](https://github.com/Sebas200702/anidev-v2/commit/ce5765952c7ec340603cc4e5bd9448da6c7508ca))
- **music:** song page on the shared player layout with the artist card ([3676dcb](https://github.com/Sebas200702/anidev-v2/commit/3676dcb6a88f8d9ea11f326a00ce912f3373348a))
- **player:** add item context, parent entity card and icon meta list blocks ([2a2d598](https://github.com/Sebas200702/anidev-v2/commit/2a2d598c41ac428ed50c34d11a7f63615b80aca5))
- **player:** bars laid out as the mockup figures, manga on the shared bar ([14016c9](https://github.com/Sebas200702/anidev-v2/commit/14016c90c4d4b2b213b19864c4e3049c5ab66d98))
- **player:** chapter artwork from the reader and a readable manga status ([cfddb38](https://github.com/Sebas200702/anidev-v2/commit/cfddb38c8faac3cc2a0e1a53834d2ec4568889e0))
- **player:** dissolve between songs during the crossfade, never a black cut ([e0cf930](https://github.com/Sebas200702/anidev-v2/commit/e0cf9309f3fd4ea868725853773c5fc58679df76))
- **player:** every fullscreen player opens the queue panel ([4f9e750](https://github.com/Sebas200702/anidev-v2/commit/4f9e7503d13a91d91e44a74c1896c264ddefd5dc))
- **player:** fullscreen bars on the settings gear, aside motion and scrim, bar painted on the server ([50f2205](https://github.com/Sebas200702/anidev-v2/commit/50f2205bb65c2285644fa0066cd39b051805e6c9))
- **player:** image enhancement and playback as settings aside levels, next card before the end ([36db2b4](https://github.com/Sebas200702/anidev-v2/commit/36db2b45f61e23c2e9a3cde1551916aed41b1960))
- **player:** music bar on the shared control bar, music settings aside ([e6b469d](https://github.com/Sebas200702/anidev-v2/commit/e6b469dadc84dafb1bd004bef6ac20d7ca5f3fc0))
- **player:** music lyric view as MusicAudio draws it, settings in the aside ([869dbbc](https://github.com/Sebas200702/anidev-v2/commit/869dbbc23b748d4c24f2dd98420e992e52fb0ba4))
- **player:** one queue column for server and client, phone queue peek ([fd9feed](https://github.com/Sebas200702/anidev-v2/commit/fd9feed618ecc819ac14cbfe66fd262ab38f50b7))
- **player:** opening the settings aside no longer pauses playback ([aee5dcc](https://github.com/Sebas200702/anidev-v2/commit/aee5dcc866495bf7da64a004f616e3895c07d939))
- **player:** previous and next item cards and watched progress in the item context ([55a8373](https://github.com/Sebas200702/anidev-v2/commit/55a837365160a2f4316d20e5ab90577277c77eea))
- **player:** queue column splits Up next and History, each with its own scroll ([28ead9d](https://github.com/Sebas200702/anidev-v2/commit/28ead9d501ab048bebcfd4639000202e1d9e2296))
- **player:** shared control bar and the settings aside, episode first ([a7b53b2](https://github.com/Sebas200702/anidev-v2/commit/a7b53b22a1960622d4294b98a7ca797fc4ee354b))
- **player:** shared player page layout with the queue beside every player ([fd9b4b8](https://github.com/Sebas200702/anidev-v2/commit/fd9b4b866994e121a7cc1a9525bac3b8a90fb1b9))
- **player:** trailer bar on the shared control bar, trailer settings aside ([d05be14](https://github.com/Sebas200702/anidev-v2/commit/d05be1437d9829b801e5da9a02ef70e90f43ddf1))
- **streaming:** subtitles stay bound to the source that plays the video ([2c4ae67](https://github.com/Sebas200702/anidev-v2/commit/2c4ae6796e409ea5e1b27add64faf36612f659b4))

### Bug Fixes

- **header:** stop the condense bounce caused by scroll anchoring ([790162c](https://github.com/Sebas200702/anidev-v2/commit/790162cfcf0b7180cb8ca4ceb680e105af0c7185))
- **media:** serve music files resolved on demand when none are stored ([9d0ae50](https://github.com/Sebas200702/anidev-v2/commit/9d0ae5075a04439bbd9c55da99cfdfcfe96667a4))
- **player:** a click on a music video toggles playback ([40ecb1f](https://github.com/Sebas200702/anidev-v2/commit/40ecb1ff4dd59446d6b1e30e68609e0a8c82ebb3))
- **player:** a player page follows the next item of any kind, never the mini ([5e4b704](https://github.com/Sebas200702/anidev-v2/commit/5e4b704f2ec911e8cfbb387eb84f275b01f8e3c7))
- **player:** crossfade again from a track that came in by crossfade ([0539b7f](https://github.com/Sebas200702/anidev-v2/commit/0539b7fee3e4ce48b3030a73775b7668d4f58a19))
- **player:** divide the queue column from the player with a rule ([54d9ac1](https://github.com/Sebas200702/anidev-v2/commit/54d9ac135d5986e3923d8ee2145078e588b8fa65))
- **player:** drop the big manga Up next card from the queue ([2f56e9f](https://github.com/Sebas200702/anidev-v2/commit/2f56e9f5c3ca6e487b41660def1e0711bd75800f))
- **player:** full-height queue column, single entity kicker and wrapping phone meta ([b2df8ba](https://github.com/Sebas200702/anidev-v2/commit/b2df8ba87de770f8dfea1b8a974b94e833cfb857))
- **player:** History keeps its share of the queue column while empty ([d93c9d6](https://github.com/Sebas200702/anidev-v2/commit/d93c9d624c7addad356322a46e4795bfdd75b993))
- **player:** keep a warming video hidden and transparent until it paints ([82dab84](https://github.com/Sebas200702/anidev-v2/commit/82dab84c9a8285cbec630b9d6a0ae523b14658e9))
- **player:** keep music video letterboxing dark ([975c1c4](https://github.com/Sebas200702/anidev-v2/commit/975c1c47cd2e8d5647daa97ac1c8b4d5a2cf1187))
- **player:** keep the outgoing video under the incoming one ([d50f5c4](https://github.com/Sebas200702/anidev-v2/commit/d50f5c4f07f9172122b20b43e462f2ee47279d6f))
- **player:** let the page scroll under the docked player ([83543f5](https://github.com/Sebas200702/anidev-v2/commit/83543f5e8e30bb7023cf39626d5a912bc585cbfa))
- **player:** lint of the option group role and the aside views test ([be58a52](https://github.com/Sebas200702/anidev-v2/commit/be58a5274aa2ae15bd2d58fa37a5e44a36565796))
- **player:** next card counts the episode's time left and advances once at its end ([280806b](https://github.com/Sebas200702/anidev-v2/commit/280806b1bb749f57343a070c729339667471ce93))
- **player:** Next is disabled when nothing follows the song ([a28936d](https://github.com/Sebas200702/anidev-v2/commit/a28936de13859ab6351471171f75c64782894cef))
- **player:** paint the queue column with content on every player page ([5c851fd](https://github.com/Sebas200702/anidev-v2/commit/5c851fd457425515accc43a1c7a3d0983655a5dc))
- **player:** queue and settings aside hand the wheel to the page at their ends ([edb4208](https://github.com/Sebas200702/anidev-v2/commit/edb420885d00282a8ba07ffe1f1d9d12d1c23b56))
- **player:** run crossfade dissolves as script animations ([093ec24](https://github.com/Sebas200702/anidev-v2/commit/093ec24424d8fcb67846f17ba132a2642e5d77f2))
- **player:** settings aside under the header, closes outside and on play, wider and with icons ([7528f56](https://github.com/Sebas200702/anidev-v2/commit/7528f568b87d1c077033c0eab5b5d36213093fe0))
- **player:** stay docked while the page follows the queue to the next episode ([be0e26c](https://github.com/Sebas200702/anidev-v2/commit/be0e26cb9379b22687f0e5efce61f6d4f16425fc))
- **player:** the crossfade fits the time the outgoing song has left ([9a97170](https://github.com/Sebas200702/anidev-v2/commit/9a97170d02ae542bbf72c384f46d609e1cb56356))
- **player:** the end of an episode respects auto-play next ([f67b0a1](https://github.com/Sebas200702/anidev-v2/commit/f67b0a185bc577c541e6031192f2ad794ddbdc98))
- **player:** the lyric view keeps the cover and title when there are no lyrics ([5957175](https://github.com/Sebas200702/anidev-v2/commit/595717563f4e3f5e172c1be6986012d4117a463c))
- **player:** the lyrics scroll before the page takes the wheel ([b72c773](https://github.com/Sebas200702/anidev-v2/commit/b72c7738e31a2030ed7063f07ba4db16f1a4d02b))
- **player:** the no-lyrics notice fits the phone frame ([9ac259b](https://github.com/Sebas200702/anidev-v2/commit/9ac259b138e5d7acb4958367da5e93d0214cb74c))
- **search:** version caches that stored pre-slug hrefs ([f938e5b](https://github.com/Sebas200702/anidev-v2/commit/f938e5bc2069abf5ea892f46332a37b5af07d9f5))

### Performance Improvements

- **anime:** slug the source manga link ([2d2248a](https://github.com/Sebas200702/anidev-v2/commit/2d2248a61150a35bdf869ce3aeebb9c58b9b5967))
- **people:** link character and staff credits to slug URLs ([ed91ec1](https://github.com/Sebas200702/anidev-v2/commit/ed91ec1c0e5d1f5d54f5e20fa6b5c367b80270ca))
- **player:** load settings per kind on first open, parallel song lookups ([43dd462](https://github.com/Sebas200702/anidev-v2/commit/43dd462b885ff5e5adc7bb7e5969129509fe779a))
- **streaming:** version the playback cache key so source-bound subtitles apply at once ([987616a](https://github.com/Sebas200702/anidev-v2/commit/987616acf2329cfd525ff2002b6010d013325397))

### Reverts

- Revert "feat(player): music audio mode is a lyrics box, not a 16:9 frame" ([5699dc2](https://github.com/Sebas200702/anidev-v2/commit/5699dc20f6d82c90559df6a596bcb2e0cd55850c))

### Styles

- **player:** format the crossfade fit files ([6115c4c](https://github.com/Sebas200702/anidev-v2/commit/6115c4c920716af00e55473069628bed3256dcd3))
- **player:** format the music settings tree test ([0db3d9f](https://github.com/Sebas200702/anidev-v2/commit/0db3d9facd9b763191a9d93744a327c8fb868a26))

### Documentation

- **odd:** format player-controls tables ([f0357ef](https://github.com/Sebas200702/anidev-v2/commit/f0357ef26b6ee99445b994cd9f33223ed7042bcc))
- **odd:** format player-music tables ([c414022](https://github.com/Sebas200702/anidev-v2/commit/c414022fe2ccfc9d8403110816e33e287549a601))
- **odd:** format subs-bound-to-source tables ([ff7b6e6](https://github.com/Sebas200702/anidev-v2/commit/ff7b6e6741ed6792917f0194627de0acd7c80c23))
- **odd:** log the music lyric view, its settings and the bug fixes ([a8a4a40](https://github.com/Sebas200702/anidev-v2/commit/a8a4a4078e0707a5ce7606da74e68a34f2812071))
- **odd:** subtitles bound to their source ([6e18cdf](https://github.com/Sebas200702/anidev-v2/commit/6e18cdf7cc751ac184feaa145b8012645f2d43ed))
- **skills:** require a cache key bump when a cached value changes shape ([28f5581](https://github.com/Sebas200702/anidev-v2/commit/28f558187bbe27cba8ba90008cc051fdbe5c7d79))

### Code Refactoring

- **music:** load the song's anime and themes in a helper, no nested promise ([6adad87](https://github.com/Sebas200702/anidev-v2/commit/6adad878d80262989ac144318d3d8a6b6c71a96b))
- **player:** clear the SonarCloud findings on the shared controls ([a1aaf58](https://github.com/Sebas200702/anidev-v2/commit/a1aaf5854c76c595f5abc0eb6cdc0926fa786782))
- **player:** merge the duplicate store import of the karaoke sheet ([819441c](https://github.com/Sebas200702/anidev-v2/commit/819441c58ffb4c30b5b658fb693f49619afcc6ba))
- **player:** remove the A-B loop ([30a296c](https://github.com/Sebas200702/anidev-v2/commit/30a296c85112b2ce12d818fb506e1c3f0d916ba4))
- **player:** remove the panels and menus the settings aside replaced ([cf88c1e](https://github.com/Sebas200702/anidev-v2/commit/cf88c1e327c75af8732b32bcfb3ebf51dfb7b584))
- **player:** split oversized player files by responsibility ([e5a7ac0](https://github.com/Sebas200702/anidev-v2/commit/e5a7ac038126fc4f0b19e647cb2d00b035dfcaca))
- **player:** split use-dock and the fullscreen music bar view ([43aae04](https://github.com/Sebas200702/anidev-v2/commit/43aae04e0db907a1fb7a8b6ff02cb92fb9ec7bed))

### Tests

- **e2e:** drive the player specs through the settings aside ([8c70444](https://github.com/Sebas200702/anidev-v2/commit/8c70444ec49d1aaae4d492a33f1ed4a826fe2774))
- **music:** add the bio field to the artist details fixture ([10c840c](https://github.com/Sebas200702/anidev-v2/commit/10c840ced02f42d7ad19a35bcd0fbcc0a291e0a4))
- **toolbar:** drop the preferences button case; record the controls work in the feature doc ([467dea9](https://github.com/Sebas200702/anidev-v2/commit/467dea9296617f9a5d06bb42401b242a77757317))
- **user:** the unplayable for-you track has no theme version ([5205902](https://github.com/Sebas200702/anidev-v2/commit/5205902f263173bb4e2f5a77a801c777395ef9b0))

## [0.46.0](https://github.com/Sebas200702/anidev-v2/compare/v0.45.1...v0.46.0) (2026-12-15)

### Features

- **anime:** automatic story order for the franchise timeline ([09e9701](https://github.com/Sebas200702/anidev-v2/commit/09e97017f37914f48c328996e903c0ada6d85346))
- **anime:** reorder overview sections and drop timeline titles from related ([87f9e30](https://github.com/Sebas200702/anidev-v2/commit/87f9e30da28efa2cb85f2b96748e8af8f6a011e5))
- **anime:** timeline summary on overview and full timeline tab (WIP) ([ae7e9b2](https://github.com/Sebas200702/anidev-v2/commit/ae7e9b2da1023031e170e77719e850eae663ec98))

### Performance Improvements

- **anime:** cache related cards and trim duplicate detail page lookups ([710a55b](https://github.com/Sebas200702/anidev-v2/commit/710a55bfb4e87cd2c4018d35c7f340faf731aae4))
- **anime:** cache the franchise timeline and load branches and edges in parallel ([18efa5f](https://github.com/Sebas200702/anidev-v2/commit/18efa5febda0ec94d24c6ef775364cfdd73796eb))

### Documentation

- **odd:** format anime timeline task table ([721360c](https://github.com/Sebas200702/anidev-v2/commit/721360ca66df458ac4ca8b776e021389ef0b0d9c))
- **odd:** record anime timeline T4-T6 progress ([9a20f49](https://github.com/Sebas200702/anidev-v2/commit/9a20f49ccc262b33494103d7044b9ae8dd84f129))
- **odd:** record anime timeline T7 results ([4f3d892](https://github.com/Sebas200702/anidev-v2/commit/4f3d892fce6c53ec2eb04b5f079ed8208dff951f))

## [0.45.1](https://github.com/Sebas200702/anidev-v2/compare/v0.45.0...v0.45.1) (2026-12-15)

### Bug Fixes

- **anime:** stop matching source manga on blank titles ([005e861](https://github.com/Sebas200702/anidev-v2/commit/005e86180e7dca25b03d89947b3d1ea373dfeec0))

### Performance Improvements

- **anime:** cache list totals across pages and skip adult-only genres ([29a70a2](https://github.com/Sebas200702/anidev-v2/commit/29a70a22289af36af65e9c441d346ed233e097e4))
- **anime:** check carousel media types with EXISTS per type ([22dc95c](https://github.com/Sebas200702/anidev-v2/commit/22dc95c861fbf07409ad5758bd8a83e1df485e35))
- **anime:** fetch only the artwork types the carousel renders ([875ec99](https://github.com/Sebas200702/anidev-v2/commit/875ec99d0c2b1537260c77201f6d7e207885fa16))
- **anime:** filter anime lists by genre ids without DISTINCT ([9720118](https://github.com/Sebas200702/anidev-v2/commit/9720118531e8fba52c2f88bf1c93e962a200b099))
- **db:** index manga serialization for producer magazine lookups ([b7a70c4](https://github.com/Sebas200702/anidev-v2/commit/b7a70c4baff0eb1451cb14815f070a2c17d5f0e5))
- **manga:** read the stored adult flag in detail and related filters ([5969c7e](https://github.com/Sebas200702/anidev-v2/commit/5969c7e1226a335d3147ca68481aa7dffeca0ee5))
- **people:** cache the character browse total ([81b706d](https://github.com/Sebas200702/anidev-v2/commit/81b706d3e6d9bdfe80ef13cb1d095409213dc3b2))

### Documentation

- **odd:** record round 2 query optimizations and evidence ([11a1d45](https://github.com/Sebas200702/anidev-v2/commit/11a1d45797b177765eca25bc0d8500451dc7baa8))
- **player:** add the music artist and playlist page mockups ([8188936](https://github.com/Sebas200702/anidev-v2/commit/8188936624bc7c4bdf7eca54590ef8ea32af67da))
- **player:** add the music song page mockup ([1897417](https://github.com/Sebas200702/anidev-v2/commit/1897417a795f487545badfd510464e8a866bf9b2))
- **player:** apply the playlist page review ([3531f6a](https://github.com/Sebas200702/anidev-v2/commit/3531f6a0151f3217a8688650255641f739e952fd))
- **player:** rebuild the music pages on the master detail layout ([f0537e5](https://github.com/Sebas200702/anidev-v2/commit/f0537e55f41b6bb23f5c187078ac1a459e932056))
- **player:** rebuild the playlist page on the entity page layout ([dd866a0](https://github.com/Sebas200702/anidev-v2/commit/dd866a092087f79f35b1843a0146d836174b0496))
- **skills:** add anidev-performance project skill ([344ddf3](https://github.com/Sebas200702/anidev-v2/commit/344ddf356c41a06a10c38139bc5ee6bcca70fd5f))

## [0.45.0](https://github.com/Sebas200702/anidev-v2/compare/v0.44.1...v0.45.0) (2026-12-15)

### Features

- **manga:** skeleton loader and give-up state for the chapter list ([dc193d2](https://github.com/Sebas200702/anidev-v2/commit/dc193d292e3103619459346adad0d332f5ba9f4f))
- **music:** canonical slug URLs for music and artist pages ([cf4c554](https://github.com/Sebas200702/anidev-v2/commit/cf4c5547b189c0dabc9b773850090cdab5395f52))

### Bug Fixes

- **db:** close race windows in the stored adult flag triggers ([978afa3](https://github.com/Sebas200702/anidev-v2/commit/978afa3fa0609bfee81f5243217f15dd92331901))

### Performance Improvements

- **anime:** cache the source-manga lookup and make it index-friendly ([d334a8b](https://github.com/Sebas200702/anidev-v2/commit/d334a8b35095e858ed3b9f3a1008706ac542e9d7))
- **db:** add indexes for catalog sorts and title lookups ([d7fb64b](https://github.com/Sebas200702/anidev-v2/commit/d7fb64b2b454169d5f1147d056d456c2577c0cf9))
- **db:** store adult and music popularity flags maintained by triggers ([d10ff62](https://github.com/Sebas200702/anidev-v2/commit/d10ff62b377e8d47cd731cc240b15c02f13e19ca))
- **manga:** stop blocking the detail page on chapter refresh ([ecb015e](https://github.com/Sebas200702/anidev-v2/commit/ecb015e46d835aac0a45d8c770c4d5d07365e0ea))
- **search:** cache shelf pools for a day and facet counts in Redis ([db2778e](https://github.com/Sebas200702/anidev-v2/commit/db2778e290558fdab92987d44edffcd06799041c))
- **search:** link catalog entities to their canonical slug URL ([5b7eeb1](https://github.com/Sebas200702/anidev-v2/commit/5b7eeb1ee803b8fa1b5a271784f7113305fbfbb2))
- **search:** skip discarded list totals on home shelves ([14b939a](https://github.com/Sebas200702/anidev-v2/commit/14b939a505e6f7cb832b04b17b8a943ad3261ae2))

### Tests

- **db:** seed the adult genres the trigger specs need ([9254d9a](https://github.com/Sebas200702/anidev-v2/commit/9254d9af90e3478a8f2ba7701e08e79555b69044))

### Documentation

- **odd:** record the db query optimization plan and evidence ([b4ab34a](https://github.com/Sebas200702/anidev-v2/commit/b4ab34a3fcedcd247b79c03e0f23f6a05ed30b8b))

## [0.44.1](https://github.com/Sebas200702/anidev-v2/compare/v0.44.0...v0.44.1) (2026-12-15)

### Bug Fixes

- **media:** isolate rate-limited leaders and harden the disk cache ([d7ddbba](https://github.com/Sebas200702/anidev-v2/commit/d7ddbbaa90025aed68fd556877759b411c1b095c))

### Performance Improvements

- **media:** coalesce identical misses and degrade when the Sharp queue is full ([cf63b9f](https://github.com/Sebas200702/anidev-v2/commit/cf63b9ffe25a394fbcf1d87d67ee051967aba0af))
- **media:** offer seven srcset widths ([68a5945](https://github.com/Sebas200702/anidev-v2/commit/68a5945b09c4c6ebba808bd062ea9ad7000af191))
- **media:** persistent configurable disk cache with background eviction ([26fa766](https://github.com/Sebas200702/anidev-v2/commit/26fa7666599c60d174603094166a63047048b1cb))

### Documentation

- **odd:** record media-image-perf verification ([ab60187](https://github.com/Sebas200702/anidev-v2/commit/ab601877b65392d9e6d663b44be71284ea2aa608))

## [0.44.0](https://github.com/Sebas200702/anidev-v2/compare/v0.43.4...v0.44.0) (2026-12-14)

### Features

- **anime:** franchise watch order with quick access to every season/part ([79cd217](https://github.com/Sebas200702/anidev-v2/commit/79cd217665a1c0435c7663a266b4c96c07c2dc95))
- **anime:** hero shortcut to the watch order and full current title ([3d1c1d7](https://github.com/Sebas200702/anidev-v2/commit/3d1c1d7feebfb2d45a730c03f89f944d4192b06d))

## [0.43.4](https://github.com/Sebas200702/anidev-v2/compare/v0.43.3...v0.43.4) (2026-12-14)

### Performance Improvements

- **middleware:** add Server-Timing header with db and cache breakdown ([f42d0a2](https://github.com/Sebas200702/anidev-v2/commit/f42d0a2bf23d0e4f594626d1d5495a6e3a518bbe))
- **middleware:** cache anonymous home HTML at the edge for one hour ([68d4f5e](https://github.com/Sebas200702/anidev-v2/commit/68d4f5e84fcc3d79cc0145a93f1796af59e43e7b))

## [0.43.3](https://github.com/Sebas200702/anidev-v2/compare/v0.43.2...v0.43.3) (2026-12-14)

### Bug Fixes

- **middleware:** keep search pages out of the anonymous HTML cache ([6379588](https://github.com/Sebas200702/anidev-v2/commit/637958881e20e7046d93b3c7fa5a7b1a161fb1f5))

### Performance Improvements

- **home:** overlap home data loads and keep theme pools warm longer ([67b4eb1](https://github.com/Sebas200702/anidev-v2/commit/67b4eb18b2f493ac0d83ec4731286d074ae036c3))
- **middleware:** cache catalog HTML for an hour and include manga detail ([8d52df4](https://github.com/Sebas200702/anidev-v2/commit/8d52df4f46e625373783f077d57d0658a9ab9efc))
- **middleware:** edge-cache anonymous catalog HTML ([157f9a4](https://github.com/Sebas200702/anidev-v2/commit/157f9a44181c9c338c958de6a1cfbaa804b36b11))
- **streaming:** make stream segments edge-cacheable ([89da8a0](https://github.com/Sebas200702/anidev-v2/commit/89da8a0ba12b91c7bec754f9e1d0b85f83ea4c55))

### Documentation

- **odd:** align prod-latency task table ([635e9cf](https://github.com/Sebas200702/anidev-v2/commit/635e9cf389b3c88926f81e3598ebce9074b4ec2a))

## [0.43.2](https://github.com/Sebas200702/anidev-v2/compare/v0.43.1...v0.43.2) (2026-12-14)

### Performance Improvements

- **media:** cap concurrent Sharp work with a FIFO queue and snap widths to buckets ([49c84e5](https://github.com/Sebas200702/anidev-v2/commit/49c84e50bb7a166803686acd673afb6c9a6a6a2d))

## [0.43.1](https://github.com/Sebas200702/anidev-v2/compare/v0.43.0...v0.43.1) (2026-12-13)

### Bug Fixes

- **media:** answer 404 for raw media that only has a placeholder ([2b9d3d6](https://github.com/Sebas200702/anidev-v2/commit/2b9d3d67516fed837ff05c37c54a29d68335caf1))

### Performance Improvements

- **player:** prime music previews on intent and surface failures ([cb9994c](https://github.com/Sebas200702/anidev-v2/commit/cb9994c1b17fadad25664a37db6fed3ccb545bfe))

## [0.43.0](https://github.com/Sebas200702/anidev-v2/compare/v0.42.1...v0.43.0) (2026-12-13)

### Features

- **anime:** dock the trailer on the overview and launch the gallery trailer from the catalog id ([11287a4](https://github.com/Sebas200702/anidev-v2/commit/11287a4e346b42140ecd5545ba4b4cf58c072863))
- **anime:** episode page queue slot, trailer launcher and detail tweaks ([57392ae](https://github.com/Sebas200702/anidev-v2/commit/57392ae314792c3b4aee2199a0379994b172ebbe))
- **anime:** launch gallery trailers in the player with a secondary YouTube link ([78fe33b](https://github.com/Sebas200702/anidev-v2/commit/78fe33be6a83296943620ba0e6816ad965fc42e2))
- **anime:** link an anime's source to its manga page ([30119fe](https://github.com/Sebas200702/anidev-v2/commit/30119fe5bb49f38e69aa450aea99e170ed30c68f))
- **lyrics:** drop syllable animation, default to line sync, stop the active line from shifting its neighbours and add a lyrics style panel ([087bc1b](https://github.com/Sebas200702/anidev-v2/commit/087bc1b890a84cd6bb18ecf9e62a68915de1f04f))
- **lyrics:** fullscreen karaoke header, anime backdrop, centred lyrics, queue and volume in the bar, and a working lyrics style panel ([31f4afb](https://github.com/Sebas200702/anidev-v2/commit/31f4afb122a28007a2355f65fa9e14ea69c8e01d))
- **lyrics:** gate per-word karaoke by a timing quality score and add a Word sync / Line only toggle ([431a045](https://github.com/Sebas200702/anidev-v2/commit/431a045cfcb3e006c96164d6add7fbd9659937d6))
- **manga:** image host profiles, language labels and language picker for the new sources ([f4b7a02](https://github.com/Sebas200702/anidev-v2/commit/f4b7a02ae698161ca8a253c2f365db81a0b011e6))
- **manga:** reader chrome, chapter list, chapter and detail pages per mockup ([1b55f6c](https://github.com/Sebas200702/anidev-v2/commit/1b55f6cfb99064d324cfe923c520e2d4835e66ea))
- **manga:** show cast, staff, related works and linked tags on the manga page ([541845d](https://github.com/Sebas200702/anidev-v2/commit/541845d5a8ead59d5ba346c434c1effe2ff60806))
- **media:** serve music video in 8 MiB range chunks and switch mode with immediate loading state ([4717de3](https://github.com/Sebas200702/anidev-v2/commit/4717de377fa3106b81de1daba3972cd5abc608f0))
- **music:** button-only 30s preview, song page and card click flow ([4c5ea48](https://github.com/Sebas200702/anidev-v2/commit/4c5ea486b75edd3df3a6ba28fe8c2af4b766bbb2))
- **music:** carry the anime id, title and theme label on music queue items ([51cd538](https://github.com/Sebas200702/anidev-v2/commit/51cd538d49b08ac6813f2744a76457872238b9b0))
- **music:** keep aligned lyric cut timing fields and serve pending cuts most-requested first ([863e313](https://github.com/Sebas200702/anidev-v2/commit/863e3135e2948a0871324da5c8e31864c7ac079a))
- **music:** preview failure handling, no-audio themes and animated card waveform ([525d2d5](https://github.com/Sebas200702/anidev-v2/commit/525d2d5d6401aaf9e6b4a12406154bd35947c30c))
- **music:** romaji, machine translation provider and lyrics sync controls ([78486c0](https://github.com/Sebas200702/anidev-v2/commit/78486c040ec6a92645ea4484e4d379b68bcc68fe))
- **people:** decade chart and positions list redesign with click-through credit drill-down ([301e5f6](https://github.com/Sebas200702/anidev-v2/commit/301e5f6dac1d87fcbd722a9085139ae3e8a241ff))
- **player:** add Anime4K CNN shader port (vendored shaders, hook parser, pass graph, GLSL and WGSL translation) ([ef07cc7](https://github.com/Sebas200702/anidev-v2/commit/ef07cc798de806ed91270b5af7b0bb7ce63c5a9b))
- **player:** add Anime4K Light and Quality passes on WebGL2 and WebGPU ([d968b9c](https://github.com/Sebas200702/anidev-v2/commit/d968b9ce5dde97782b32eea2e178d9116ecf271d))
- **player:** add engine registry and the music audio engine ([198b7a0](https://github.com/Sebas200702/anidev-v2/commit/198b7a0080bde39b80142d9ad5713960cde877aa))
- **player:** add enhancement pipeline logic (capabilities, presets, sizes, passes, frame loop) ([77a0890](https://github.com/Sebas200702/anidev-v2/commit/77a08907e4f625240bb4810716ae5ee01180c6c2))
- **player:** add lazy backend loader, video enhancer and still-image mode ([7a478b9](https://github.com/Sebas200702/anidev-v2/commit/7a478b90fc18ccb0cc1312f3f8a721e82052752f))
- **player:** add local transport and safe persistence ([667450d](https://github.com/Sebas200702/anidev-v2/commit/667450d87bf400f0fcdabd5b7ccda3a422b803b2))
- **player:** add manga reading, preload, language and progress logic ([0eab7a0](https://github.com/Sebas200702/anidev-v2/commit/0eab7a0dd41f39aea52cfa47d6140786421e3ce0))
- **player:** add manga source contract with API and fixture sources ([9cfb3e9](https://github.com/Sebas200702/anidev-v2/commit/9cfb3e9c57d7183cb764b28c2a28b0cb58808725))
- **player:** add Más menu, fullscreen button and fullscreen bar to the trailer ([a86e6ef](https://github.com/Sebas200702/anidev-v2/commit/a86e6eff59ee5c25446613b73c4e55ea249e8cca))
- **player:** add mini size, swipe and item route rules plus the float-on-scroll preference ([ecb4fcc](https://github.com/Sebas200702/anidev-v2/commit/ecb4fcc0c37dd0b24cd2c26efdd12f9848ea417d))
- **player:** add mini-player geometry and the dock item codec ([5eceba9](https://github.com/Sebas200702/anidev-v2/commit/5eceba921a1bb1403f6052c1379b14780483c664))
- **player:** add music source URLs, karaoke timing and loudness helpers ([f55ecce](https://github.com/Sebas200702/anidev-v2/commit/f55ecce533aa4c8cf84da0fd6e62f552d7563945))
- **player:** add paged manga engine over the MediaEngine contract ([57ccff6](https://github.com/Sebas200702/anidev-v2/commit/57ccff649e0009054bce4884f2d888156c2f6c3d))
- **player:** add player domain types, constants and seeded shuffle ([f93fe25](https://github.com/Sebas200702/anidev-v2/commit/f93fe251cddadcc79038d6eaaf381db344de6c46))
- **player:** add pure queue reducer ([b2d8f10](https://github.com/Sebas200702/anidev-v2/commit/b2d8f101b977c1ad0a10da5d14c22993d0ceb4e5))
- **player:** add shortcut map, skip ticket visibility, bar text and the episode item mapper ([03a8f51](https://github.com/Sebas200702/anidev-v2/commit/03a8f51541b303dcb0eff88654857ff8de7e2672))
- **player:** add showcase entries and an E2E spec for the persistent shell ([e32ba96](https://github.com/Sebas200702/anidev-v2/commit/e32ba968b2c42cc17e3635bbeb725a3491598b7e))
- **player:** add showcase entries for the MEJORA ticket, image settings and overlays ([a482312](https://github.com/Sebas200702/anidev-v2/commit/a482312fb2c05ce8eec1b5e80d7f5501a0d5a44d))
- **player:** add sleep and A-B loop tickets, chips and timeline markers to the music bar ([ce036cf](https://github.com/Sebas200702/anidev-v2/commit/ce036cff72de0d3ee3738d1116bbaf4c710d5654))
- **player:** add sleep timer and A-B loop commands and a gapless hand-over to the coordinator ([0115837](https://github.com/Sebas200702/anidev-v2/commit/011583798f3fcf3914ef6e8755c77a3c259fdc80))
- **player:** add sleep timer, A-B loop and gapless scheduling rules ([0b93e45](https://github.com/Sebas200702/anidev-v2/commit/0b93e45927d220232305449d47444f2569b1e2e5))
- **player:** add the cast availability machine, receiver media and the Remote Playback, AirPlay and Google Cast backends ([1fbbc0d](https://github.com/Sebas200702/anidev-v2/commit/1fbbc0d5b53c1d963750c2af6e2163870ec39f84))
- **player:** add the cast button, the cast scrim and their showcase entries ([71f5a0d](https://github.com/Sebas200702/anidev-v2/commit/71f5a0d73945e0f5a827d2a4e58c7209ebbec9d2))
- **player:** add the cast controller, the engine decorator and the enhancer suspension ([03eabfd](https://github.com/Sebas200702/anidev-v2/commit/03eabfd5e77646294877671fae78dc75ee82fc10))
- **player:** add the coordinator, Media Session and play log services ([d58b35b](https://github.com/Sebas200702/anidev-v2/commit/d58b35b9ab1f4dd01dcc877ec283aaf567abc5ce))
- **player:** add the docked episode bar, over-video tickets and fullscreen bar ([8c6c7c6](https://github.com/Sebas200702/anidev-v2/commit/8c6c7c69d693250b385d122c821f493562b38d03))
- **player:** add the docked manga reader, bar and mini page to the shell ([ad4aa8a](https://github.com/Sebas200702/anidev-v2/commit/ad4aa8aa67319fe3d38370df8a4cc12cf138f892))
- **player:** add the episode engine with silent failover, resume and quality ([fc6b436](https://github.com/Sebas200702/anidev-v2/commit/fc6b4361dbf409f96758d39178545de63e221b79))
- **player:** add the hover-preview toggle to the preferences panel ([afca6fb](https://github.com/Sebas200702/anidev-v2/commit/afca6fbe5c50de9f601e6d46143c67fdbbda4a40))
- **player:** add the karaoke lyric view to the audio dock ([37f78a3](https://github.com/Sebas200702/anidev-v2/commit/37f78a3803e3ae879e622f3c11bfad1fe97e5fd5))
- **player:** add the lyrics service and the karaoke language layers ([dafecc9](https://github.com/Sebas200702/anidev-v2/commit/dafecc92b4267c5bef5bedd581404506a93650ab))
- **player:** add the manga reader display, zoom, animation and visual helpers ([5799e21](https://github.com/Sebas200702/anidev-v2/commit/5799e216260f1b0163695fdd04bcf522cf8d4c4c))
- **player:** add the menu model and the enable, suspend and disable flow of the image enhancement ([eec9704](https://github.com/Sebas200702/anidev-v2/commit/eec97049fbceab1d989552a6df093d62390a32ae))
- **player:** add the music fullscreen bar and the phone karaoke sheet ([340c238](https://github.com/Sebas200702/anidev-v2/commit/340c2389fb5786e6eea050f540bdcf4447f25b35))
- **player:** add the music tickets to the docked audio bar ([5463fa9](https://github.com/Sebas200702/anidev-v2/commit/5463fa98d157105a73b8beb54a3dcae6e72b5508))
- **player:** add the persistent media shell, dock, mini-player and audio bar ([370ccef](https://github.com/Sebas200702/anidev-v2/commit/370cceff7bd04685a03c784f51f709de8c0c8b69))
- **player:** add the preferences panel with skip, resume, mini and reader settings ([762e3cf](https://github.com/Sebas200702/anidev-v2/commit/762e3cf8527f4491d1f5dfb3fed4b6924ac3a973))
- **player:** add the queue drawer, the mobile bottom bar and the mini-player resize and expand ([4120375](https://github.com/Sebas200702/anidev-v2/commit/4120375406e383a302a0bb10401edcc0a84a7105))
- **player:** add the transient preview slot and its ring button ([72c9367](https://github.com/Sebas200702/anidev-v2/commit/72c936762d381317da86d2a25fbc76e6677b875f))
- **player:** add trailer items, link feedback and the playTrailer command ([0da90ae](https://github.com/Sebas200702/anidev-v2/commit/0da90ae3d5f37b29034b67ea2957c3cf2b2923fa))
- **player:** add vanilla player store and dispatch API ([b7dcb9a](https://github.com/Sebas200702/anidev-v2/commit/b7dcb9aa895c7bac2abdb1decb18cde0c487d1cd))
- **player:** add WebGL2 backend with CAS, FSR 1.0, deband and cleanup passes ([d475d77](https://github.com/Sebas200702/anidev-v2/commit/d475d77740cb88aab2c10afe2e5c796fd51cea5e))
- **player:** add WebGPU backend behind the same filter interface ([b73a574](https://github.com/Sebas200702/anidev-v2/commit/b73a57472d20daa915f87e372fc334a7baa7812f))
- **player:** add YouTube link parser and poster URL helper ([8158847](https://github.com/Sebas200702/anidev-v2/commit/8158847a4ed073ecd57a64ab9fc0d379933e348f))
- **player:** add YouTube trailer engine over a validated postMessage channel ([660d523](https://github.com/Sebas200702/anidev-v2/commit/660d523cec607fe90f7d8ae79547a524dbd41e46))
- **player:** animate the active lyric syllable with lift, scale and glow ([0107940](https://github.com/Sebas200702/anidev-v2/commit/01079400ebf9c606d09d0c9e88e494cd3ee3f818))
- **player:** centered play button per DESIGN.md with pause ping and larger loading spinner ([003e379](https://github.com/Sebas200702/anidev-v2/commit/003e37914d9192cde5f9bf6c59076586fe08ebe4))
- **player:** compact tickets with icon and value and borderless fullscreen bar ([ecff2e1](https://github.com/Sebas200702/anidev-v2/commit/ecff2e1aa5a88c473051aedbc039e86139da6f4d))
- **player:** cover and resume automatically when the episode source or language changes ([8b81742](https://github.com/Sebas200702/anidev-v2/commit/8b8174284586081d93fd3b6ff3c7f24d64bc1d6f))
- **player:** crossfade music to music with two engines and gain ramps ([9986f7c](https://github.com/Sebas200702/anidev-v2/commit/9986f7c081d3e1f64aad2ffbde969ca3e6e30095))
- **player:** dock the trailer with a poster facade, bar and link field ([8b6fd27](https://github.com/Sebas200702/anidev-v2/commit/8b6fd2728557a8faeaefa84bcb015edbec4151ea))
- **player:** document picture-in-picture with minimal controls and native PiP subtitles ([146f6c6](https://github.com/Sebas200702/anidev-v2/commit/146f6c66277ba08cc2a620047e59611026405a84))
- **player:** editable queue column with drag and keyboard reorder, modes and crossfade slider ([06161cd](https://github.com/Sebas200702/anidev-v2/commit/06161cdc897b4c97f480e7bc7483cb3841100160))
- **player:** enhance manga pages with the per-page cache and type the page filter style ([f3031f3](https://github.com/Sebas200702/anidev-v2/commit/f3031f3c67f1ea332b939b9a43d03e42b317e9d8))
- **player:** language matrix of mode, audio and subtitles with a per-anime preference ([a10092f](https://github.com/Sebas200702/anidev-v2/commit/a10092fd7cbd98cd7616028f76195bd2c97bc399))
- **player:** look up the title of a pasted YouTube link after the first play ([c5ea16e](https://github.com/Sebas200702/anidev-v2/commit/c5ea16e34868d54a26571cfdb039ac45d630dabf))
- **player:** make the MEJORA ticket live in the episode and manga bars ([604ea49](https://github.com/Sebas200702/anidev-v2/commit/604ea496c9bdd27386158b513dee1d0062b52df7))
- **player:** move the theme and quick-search launchers to dispatch ([e869e1b](https://github.com/Sebas200702/anidev-v2/commit/e869e1beb290928db35331ca696c6b7a2c4c1370))
- **player:** offer the cast button in the music video bar ([bd2a613](https://github.com/Sebas200702/anidev-v2/commit/bd2a613ff79d77c3c77eb6b39e09ccac14164425))
- **player:** open manga chapters in the shell from the chapter route and list, with showcase entries ([f447dfc](https://github.com/Sebas200702/anidev-v2/commit/f447dfc8070a61f6a11675bcf67eca1b5bdac4ac))
- **player:** own subtitle renderer over a DOM overlay with a style panel ([f75c813](https://github.com/Sebas200702/anidev-v2/commit/f75c813f5e769584bda577c1575122a504e6d40a))
- **player:** per-syllable and per-letter karaoke lyrics with syllable fallback ([657e752](https://github.com/Sebas200702/anidev-v2/commit/657e752ceddb0cb9358db91f23624fe3e0f38ab3))
- **player:** preview a music card after a sustained hover or a long press ([98d6f18](https://github.com/Sebas200702/anidev-v2/commit/98d6f1829e206ff670be94ee54b9ade95e207e1c))
- **player:** queue the next episode on start, ask before resuming and play the next one through the queue ([3614508](https://github.com/Sebas200702/anidev-v2/commit/361450885314c6a041f96e9619ccc3381eacfd49))
- **player:** register the manga engine with a reader session for the shell ([6915eee](https://github.com/Sebas200702/anidev-v2/commit/6915eeea3bce71364000527c1321bf8134e52c20))
- **player:** register the trailer engine and surface its speeds, quality and captions ([11adde6](https://github.com/Sebas200702/anidev-v2/commit/11adde6f620c25c4c1a043259fca35b5deec8027))
- **player:** render episodes through the filters and add the image settings panel, readout and notices ([ea10db2](https://github.com/Sebas200702/anidev-v2/commit/ea10db24bc7aeadab4abe9362cb2fb119d2fb434))
- **player:** render the episode page through the persistent player and drop the legacy players ([5ea8dd8](https://github.com/Sebas200702/anidev-v2/commit/5ea8dd81745df589f6203a5e7e70598fac32a82f))
- **player:** resume prompt per mockup with ghost ticket, ask card and countdown ([d0ca65a](https://github.com/Sebas200702/anidev-v2/commit/d0ca65a27176fc979b2cf36e514a610709b3be78))
- **player:** run the real Anime4K CNN passes on WebGL2 and WebGPU and port FSR RCAS faithfully ([a2b9ce2](https://github.com/Sebas200702/anidev-v2/commit/a2b9ce2dee882ac3a00c798868440626d46959b8))
- **player:** show the current lyric line in the mini-player and the mobile bar ([bb6443a](https://github.com/Sebas200702/anidev-v2/commit/bb6443af1f573686f0fa7929d6269c23f36bf2ae))
- **player:** skip the storyboard and hidden-video previews when the browser asks to save data ([9498051](https://github.com/Sebas200702/anidev-v2/commit/9498051cfe40526fecb03e75079f624d4a139efa))
- **player:** store the image enhancement settings in the player prefs ([5657771](https://github.com/Sebas200702/anidev-v2/commit/565777195ceab14c9209e169295d863b02df6eff))
- **player:** subtitle edge style with outline, shadow, width and color ([b30f220](https://github.com/Sebas200702/anidev-v2/commit/b30f220a5b54eb0267fb6dd9c3748959b9a83c1d))
- **player:** suspend the enhancement filters while casting ([9e1a3d8](https://github.com/Sebas200702/anidev-v2/commit/9e1a3d89ccb6761408f85e61e7006694d978c2cc))
- **player:** switch music between audio and video keeping the position ([d43130a](https://github.com/Sebas200702/anidev-v2/commit/d43130ab38d6848423fa87b29a5c2b31694e5a25))
- **player:** timeline previews from storyboards with a lazy hidden video fallback ([ccbe3c8](https://github.com/Sebas200702/anidev-v2/commit/ccbe3c8666f3313445ebb1a999540f1b58598f0a))
- **player:** trailer fills the column with custom controls and clipped YouTube chrome ([89da326](https://github.com/Sebas200702/anidev-v2/commit/89da326d5a2835e1c58e1b84abd47cbd25ac6fdc))
- **player:** unified media player, queue, dock modes, mini and parity pass ([8ae143b](https://github.com/Sebas200702/anidev-v2/commit/8ae143b98b4bdafdef2e64964ffbd5e1adc3dcfa))
- **search:** open the manga page from manga cards, rows and the home pick ([023a577](https://github.com/Sebas200702/anidev-v2/commit/023a577479999cdb53733f41c8a737a8707f8d7a))
- **streaming:** allow cross-origin reads of the signed stream proxy for the Cast receiver ([de016bd](https://github.com/Sebas200702/anidev-v2/commit/de016bd0c50f6050f16e7a63944890c84ca43684))
- **streaming:** classify HLS quality cases and synthesize master playlists ([931009c](https://github.com/Sebas200702/anidev-v2/commit/931009cc00e5a86760edc56fd8f793b50846f030))
- **streaming:** expose alternative qualities across single-quality sources ([94bf1f6](https://github.com/Sebas200702/anidev-v2/commit/94bf1f66041f56790ecabd34da7eba900c9eed84))
- **streaming:** probe sibling variants and normalize playlists in the stream proxy ([ce88045](https://github.com/Sebas200702/anidev-v2/commit/ce880451d32c2c5c3ad410d234575a665b8aca29))
- **streaming:** serve provider storyboards through the signed proxy ([097860f](https://github.com/Sebas200702/anidev-v2/commit/097860f2bd3e971afb6604fbbff30d0a920bf4d4))

### Bug Fixes

- **anime:** drop the unused slug from the watch link builder ([8577586](https://github.com/Sebas200702/anidev-v2/commit/85775861f90432f7922be1167733b7fe65b5e740))
- **anime:** open the first episode from the hero instead of a missing watch route ([eb6410f](https://github.com/Sebas200702/anidev-v2/commit/eb6410fd9c4395aebeb1465637d88241f12b3a78))
- **ci:** merge the React runtime into one chunk and raise the client JS ceiling for the lazy player islands ([bfb2f88](https://github.com/Sebas200702/anidev-v2/commit/bfb2f880e62b9c7c05ab64285ee4cff8fd96544c))
- **lyrics:** smooth the playback clock, normalize word timings and stop jumps on resume and seek ([58a64f4](https://github.com/Sebas200702/anidev-v2/commit/58a64f44e999a99d2798de37256189f1c2f14b7a))
- **manga:** hook the hero read link so it switches to the first chapter or Continue once chapters load ([4a088c0](https://github.com/Sebas200702/anidev-v2/commit/4a088c05157f3b6c9aa5a6d54363ab4312973eb1))
- **manga:** make Start reading open the reader on every tab, wait for a pending chapter list and survive swaps and Back ([09991ea](https://github.com/Sebas200702/anidev-v2/commit/09991ea86e3c7288dd7f6ebdf8f7dd8308f44828))
- **manga:** read the chapters page param, build pager links on the chapters tab and always start at the lowest chapter ([db9df3d](https://github.com/Sebas200702/anidev-v2/commit/db9df3dc72c052a5cf1f4598f5c85da773b17cf0))
- **manga:** resume saved reader page and pass title and cover to the chapter list ([e6b7411](https://github.com/Sebas200702/anidev-v2/commit/e6b741167191700946f1395e6fdc86d7a7f19cd7))
- **manga:** send an honest user agent to MangaDex nodes so cold images stop returning 404, and drop the egress proxy pool ([1626605](https://github.com/Sebas200702/anidev-v2/commit/1626605377e99c0f3c6096cafe5903971d0123eb))
- **manga:** show a retry error instead of opening a chapter from a partial list when the wait times out ([2f440eb](https://github.com/Sebas200702/anidev-v2/commit/2f440eb58970cffc74ab46e800ff4fe08dfccda5))
- **player:** a trailer facade never loads or queues itself on page entry ([393c5a3](https://github.com/Sebas200702/anidev-v2/commit/393c5a38e9d6d5f2f1d58fa743ff21ad97ff5923))
- **player:** a trailer facade on page entry no longer replaces the active playback ([ff355e3](https://github.com/Sebas200702/anidev-v2/commit/ff355e3cec295646c649c3e3f7c9aab830d435c0))
- **player:** accept the callback argument in LocalTransport.onRemote ([2ea5666](https://github.com/Sebas200702/anidev-v2/commit/2ea566684a29ec0bb599998e98767b12b58ecd00))
- **player:** captions shortcut language, stall spinner, deduped queue history ([ef74d2b](https://github.com/Sebas200702/anidev-v2/commit/ef74d2b030d195d6ee41a0c7f40758107f74d7e2))
- **player:** close ticket menus on pick and lift the karaoke sheet over the toolbar ([90ed41f](https://github.com/Sebas200702/anidev-v2/commit/90ed41f8608b10906be54896ff6f5af94eddd257))
- **player:** drop an unused import of the language matrix ([5923a3c](https://github.com/Sebas200702/anidev-v2/commit/5923a3c1054b96446e0b01693d01fcd6e6f12ede))
- **player:** fade out, snap and fade in the layer between dock and mini; larger touch targets ([fffaf41](https://github.com/Sebas200702/anidev-v2/commit/fffaf41f44b333a7193eacc13bd4b6981760089d))
- **player:** fade the docked layer out at before-swap so it never hangs over the next page ([e9e7a96](https://github.com/Sebas200702/anidev-v2/commit/e9e7a96d8f6b1721fee7a8e75ff34690c385a5b8))
- **player:** fall back to the track audio for previews and wait for user activation ([f4ee181](https://github.com/Sebas200702/anidev-v2/commit/f4ee181726e04d099323d22638b5c000910402bc))
- **player:** flip menus upward when there is no room below ([35f9c8b](https://github.com/Sebas200702/anidev-v2/commit/35f9c8b7ed9199bac95a580189a1cab62df98d20))
- **player:** header above dock overlay, anchored media layer, poster until first play and capped auto-skip ([e28a803](https://github.com/Sebas200702/anidev-v2/commit/e28a80320387293f4bf84955499fd9b74b0ae374))
- **player:** isolate the queue per tab and guard foreign-anime enqueue ([6ad541b](https://github.com/Sebas200702/anidev-v2/commit/6ad541bdee047bf191f33007454ff75d21cb5d2d))
- **player:** keep the dock mode resolution and quick-search sync lint-clean ([277385d](https://github.com/Sebas200702/anidev-v2/commit/277385df15b6b147bed592b2c952b33c91aa474e))
- **player:** keep the docked bar icons clear of the site toolbar on phones ([85ee26b](https://github.com/Sebas200702/anidev-v2/commit/85ee26bb98edd65affe6b94147c71588128b150c))
- **player:** keep the episode artwork behind a loader until the video has a frame ([9e726ed](https://github.com/Sebas200702/anidev-v2/commit/9e726edf30394ef5437545ba3973121f5dbf574f))
- **player:** keep the episode poster over the enhance canvas until the first real play ([ee18b7d](https://github.com/Sebas200702/anidev-v2/commit/ee18b7d62452007e7e42b967d2f2857de954b016))
- **player:** keep the manga page centred while its turn animation plays ([cacce1b](https://github.com/Sebas200702/anidev-v2/commit/cacce1b53e519fc5816b5c0ecc5d862e97f52bb9))
- **player:** keep the ticket's accessible name when its label collapses to an icon ([826d5ae](https://github.com/Sebas200702/anidev-v2/commit/826d5aef25eb4fec3393122173182c3f06da2828))
- **player:** lift the site toolbar above the mini-player and log the integration ([fc40ada](https://github.com/Sebas200702/anidev-v2/commit/fc40ada0d216aab948346ee60f3f4ab1acb1d239))
- **player:** morph the centered play button glyph before it fades out ([61a80f0](https://github.com/Sebas200702/anidev-v2/commit/61a80f0a50f8563024806f4b6c59bdab989e18ae))
- **player:** move the docked layer with the page scroll and put the episode title above the player ([e24f7b8](https://github.com/Sebas200702/anidev-v2/commit/e24f7b8668bc0d55b119fb42a77da0b0cac002df))
- **player:** music crossfade warm-up, song-page follow, lyrics loader and language toggles ([bd44d99](https://github.com/Sebas200702/anidev-v2/commit/bd44d99bd36114d8e6336b7c62a0ae1bfe74d8b9))
- **player:** music video switch loader, transient failure notice with retry, safe rapid toggles ([9150780](https://github.com/Sebas200702/anidev-v2/commit/9150780b06b29ad4277c768b3535708ef14a13d2))
- **player:** pad the page bottom so the mobile bar does not hide content ([e946615](https://github.com/Sebas200702/anidev-v2/commit/e946615fd97b9e013e5a429b4ba5913acdf8c297))
- **player:** raise the fullscreen episode bar above the click overlay ([50947fd](https://github.com/Sebas200702/anidev-v2/commit/50947fd7f7b523634a95f6b0fb4210a487942f62))
- **player:** re-anchor the playback position on every playing/paused status change ([d16e7ae](https://github.com/Sebas200702/anidev-v2/commit/d16e7ae9f719974703461e0bf7b35e9b5fcf69c8))
- **player:** re-render the enhanced manga page when its box grows so Expand never keeps the tiny mini-size copy ([f75d84d](https://github.com/Sebas200702/anidev-v2/commit/f75d84db0e7a09fec14bbe34d144d633628601e3))
- **player:** remember the Audio/Video choice across tracks and reloads, fall back to audio when the video fails ([c1b9d01](https://github.com/Sebas200702/anidev-v2/commit/c1b9d017896e01adf2ae575358f1fcc4164f98cc))
- **player:** restore manga reading position as a whole page instead of extrapolating elapsed time, so the counter and page render stay valid ([dc9bd02](https://github.com/Sebas200702/anidev-v2/commit/dc9bd02409dfc1e4639ca9b242e618c9d86eafd5))
- **player:** size manga enhancement by page shape, never below the source, and surface its status and fallback reason on the Anime4K ticket ([b4964de](https://github.com/Sebas200702/anidev-v2/commit/b4964de2a82adef3f93cfae2cf2ad23ce4c14960))
- **player:** stop follow loops on showcase docks and dedupe queued songs by resource ([45143d5](https://github.com/Sebas200702/anidev-v2/commit/45143d55c2d9d1f5e1749cb25a418ebd47658a52))
- **player:** use a fieldset for the mode tabs ([2e099fd](https://github.com/Sebas200702/anidev-v2/commit/2e099fd27057cbf48ef96bf75717164ffcea3fba))
- **player:** use fieldsets for the image settings groups ([69c1798](https://github.com/Sebas200702/anidev-v2/commit/69c1798779518cd3bda6383d2a84be2562328029))
- **player:** wrap docked tickets to icons in narrow bars and keep the site toolbar off phone docks ([86fbc82](https://github.com/Sebas200702/anidev-v2/commit/86fbc82a625a055a61295e0dd29c2bfbc19be4d7))
- **player): settle crossfade on pause; feat(manga:** tab and button icons ([a37c1b2](https://github.com/Sebas200702/anidev-v2/commit/a37c1b21c5f0216f686f950f2896d52061527d6f))
- **search:** send anime and manga themes to the name search instead of a dead genre url ([ab311bb](https://github.com/Sebas200702/anidev-v2/commit/ab311bb555c742f842c46cd40ff1f48c9240751d))
- **streaming:** accept more quality labels and move case D helpers into their unit ([977463c](https://github.com/Sebas200702/anidev-v2/commit/977463c5885882e14e9fa9714bcf2dd5d1188ff9))
- **streaming:** harden the sibling probe and keep synthesized ladders coherent ([b54b51a](https://github.com/Sebas200702/anidev-v2/commit/b54b51a04a8f3c075368a42c67335790dc046e89))
- **streaming:** keep the storyboard when reading the playback cache ([72da0ee](https://github.com/Sebas200702/anidev-v2/commit/72da0eee7985834d33aa308e2c65a6d984317ce5))
- **streaming:** repair double-encoded subtitle text from the provider ([7554f73](https://github.com/Sebas200702/anidev-v2/commit/7554f73f471cc6dc4b7623ea823cdbe41c735d7c))
- **streaming:** try each validated upstream address in turn with a 2s connect budget so cold IPv6 timeouts fall back to IPv4 on Node and Bun ([64ccdd4](https://github.com/Sebas200702/anidev-v2/commit/64ccdd405fe9e50688b44be9167a26c241612701))
- **toolbar:** keep the site toolbar visible on pages with a docked player bar ([fd07266](https://github.com/Sebas200702/anidev-v2/commit/fd072661fd410398167c861612d2c879b19b7fa4))
- **ui:** anchor person and character photo crops near the top so faces fit ([0d7a699](https://github.com/Sebas200702/anidev-v2/commit/0d7a6993c5928b73ed41aa56045bfd8fd90aabcf))
- resolve SonarCloud bugs and code smells (floating promises, reduce seed, nested ternaries, readonly props, regexes) ([8d92b7e](https://github.com/Sebas200702/anidev-v2/commit/8d92b7e7859320f19deac16639e4cab67c1095bf))

### Performance Improvements

- **player:** paint the up-next rows from the persisted queue before hydration ([0579615](https://github.com/Sebas200702/anidev-v2/commit/0579615a29b75f7036be00b5d392376d692d8af4))
- **player:** seed the up-next queue from the page without waiting for play ([d77f677](https://github.com/Sebas200702/anidev-v2/commit/d77f677e327a6c9158dfe9e57862d60e42d3c0dd))
- **player:** ship the manga up-next rows in the server HTML and seed the queue from the chapter page ([e45b122](https://github.com/Sebas200702/anidev-v2/commit/e45b122154c33a1ec49b5365a05ad762d4b5ceac))

### Styles

- **anime:** drop an unused import in the detail section helpers ([eb43583](https://github.com/Sebas200702/anidev-v2/commit/eb4358336876688c4fbd5f967f8b67bc2b41708a))
- **docs:** format spec and ODD task documents with Biome ([9c90a44](https://github.com/Sebas200702/anidev-v2/commit/9c90a447d8cb5c31144d494a45ff4aff3920fb63))
- **docs:** format the feature log ([c227f7c](https://github.com/Sebas200702/anidev-v2/commit/c227f7c477324d706b7bc6c0ede8716fbdd3f70e))
- **docs:** realign the skills table in AGENTS.md ([6bfa411](https://github.com/Sebas200702/anidev-v2/commit/6bfa41183d6e6a69547fbcd791a37ed6da220ce1))

### Code Refactoring

- **anime:** stop minting signed playback on the episode page and keep the source refresh ([0ca0064](https://github.com/Sebas200702/anidev-v2/commit/0ca00645a2a4088ce24fb0f173d565e086a893c8))
- **manga:** split the chapter list into language picker, resume card and rows ([b0745c8](https://github.com/Sebas200702/anidev-v2/commit/b0745c83777adea3624abf10aa08bc0e55062d5b))
- **people:** drill the decade chart and positions into the Roles and Credits tabs instead of the overview ([dfc4996](https://github.com/Sebas200702/anidev-v2/commit/dfc4996132141e7c6abffba176c81d6666a24b24))
- **player:** move the episode helpers into the engine and add quality and resume rules ([15f2de0](https://github.com/Sebas200702/anidev-v2/commit/15f2de09efef710849f207f60152549c6df4755c))
- **player:** move the filter reference image helpers to their own script ([244c260](https://github.com/Sebas200702/anidev-v2/commit/244c260f569bbddbdfee30acbc67b92bbfca3080))
- **player:** split the cast controller types and fix lint in the cast tests ([f6b951c](https://github.com/Sebas200702/anidev-v2/commit/f6b951c8a6cf1c513946d38eef22c951f8330629))
- **player:** split the coordinator, audio engine and showcase entries by responsibility ([6368750](https://github.com/Sebas200702/anidev-v2/commit/63687503b7b5ec1b8402b258196050e95fedbcda))
- **player:** split the episode load out of the engine and trim the manga bar view ([bc42dd3](https://github.com/Sebas200702/anidev-v2/commit/bc42dd3d6d2642409d052d2556bb793b2c2d337e))
- **player:** split the fixtures, episode menus, bar props and source driver wait under 150 lines ([d46b15e](https://github.com/Sebas200702/anidev-v2/commit/d46b15e6afaa9dfb4fd427aec8cd5df9aa130ebe))
- **player:** split the mini-player frame helpers and transport row ([1d5c24c](https://github.com/Sebas200702/anidev-v2/commit/1d5c24c5447d5b982e16e3c5040630ac8b066dcc))
- **player:** split the preview refresh and the episode showcase entries under 150 lines ([1e4f2e1](https://github.com/Sebas200702/anidev-v2/commit/1e4f2e1de073cf5919845868baf596129dc386c2))
- **player:** split the trailer stage, captions helper and showcase entries ([fb84ef8](https://github.com/Sebas200702/anidev-v2/commit/fb84ef8c97015ba5a626f6080b6edf43b6ce259b))
- **player:** split the zoom hook types out of the reader gestures ([c975119](https://github.com/Sebas200702/anidev-v2/commit/c9751192dd497a4c40e39a0d00613a2f7da0909b))
- remove discarded LibreTranslate path, the lang/onDemand lyrics contract, authClient and other dead code ([6e6050d](https://github.com/Sebas200702/anidev-v2/commit/6e6050d33ddace706539651bf38adb9ac966072b))

### Documentation

- **odd:** correct F10 test count ([9b9a6c4](https://github.com/Sebas200702/anidev-v2/commit/9b9a6c4f2386fbea23aab462cd3842d702f230dd))
- **odd:** log the manga and entity link audit ([83c21fe](https://github.com/Sebas200702/anidev-v2/commit/83c21fe23ed2bc8a2cba1a692aa07307f06be3c3))
- **odd:** record F10 quality normalization as done ([7080631](https://github.com/Sebas200702/anidev-v2/commit/7080631d93ed588f73b8f1ecfca047e1aef8bdef))
- **odd:** record F10 review fixes and update the quality normalization notes ([f79c4b4](https://github.com/Sebas200702/anidev-v2/commit/f79c4b40e5fa40304004e898ca0ecdc6ad937469))
- **odd:** record the storyboard integration and the save-data rule ([19c4104](https://github.com/Sebas200702/anidev-v2/commit/19c410439b6ee995115bf19cc602ba1b3608d7f9))
- **player:** add the manual test guide and log the trailer and manga follow-ups ([a885dba](https://github.com/Sebas200702/anidev-v2/commit/a885dbac40984219b7e19643798f311007e124e3))
- **player:** log the MEJORA wiring and mark the F9 UI done ([3bc8415](https://github.com/Sebas200702/anidev-v2/commit/3bc8415606920364b11fdb98f8bfe0d3476b8625))
- **player:** log the music extras (sleep, A-B loop, gapless, previews) ([d79171b](https://github.com/Sebas200702/anidev-v2/commit/d79171b15bef0dfeb9426199a6e7a13b230a4474))
- **player:** log the preferences panel and shell polish ([8839c23](https://github.com/Sebas200702/anidev-v2/commit/8839c23a68efd68c8539b6197c7ac28d9ecb8810))
- **player:** log the wave 4 integration ([98c1f31](https://github.com/Sebas200702/anidev-v2/commit/98c1f31b05a2113b74e51653e92d3a0855cfe662))
- **player:** mark F0 done in the unified media player feature doc ([d0de395](https://github.com/Sebas200702/anidev-v2/commit/d0de3954dc41e466d611a0e6729414c2de8f3291))
- **player:** mark F1 done in the unified media player feature doc ([0f2b828](https://github.com/Sebas200702/anidev-v2/commit/0f2b828e8afc5aaf2c1872d7a0b5788295734e17))
- **player:** mark F2 done in the unified media player feature doc ([4664cad](https://github.com/Sebas200702/anidev-v2/commit/4664cad29b4ba51d60ec03afd2862b5c3f08e469))
- **player:** mark F3 done in the unified media player feature doc ([737a587](https://github.com/Sebas200702/anidev-v2/commit/737a587d907d14a3040dc0d146b79bc10e0b72d3))
- **player:** mark F6 done and log the trailer UI evidence ([770bfee](https://github.com/Sebas200702/anidev-v2/commit/770bfeed6e803658371a97bbadbe4a7a1ef7e2e7))
- **player:** mark F6 engine done in the unified media player feature doc ([a41896c](https://github.com/Sebas200702/anidev-v2/commit/a41896cbfc336606835d707682a3384ed6187ebb))
- **player:** mark F8 done and log the manga reader UI evidence ([c8a7ec8](https://github.com/Sebas200702/anidev-v2/commit/c8a7ec8aa434e605963bb1fcb85923fd94842f1f))
- **player:** mark F8 engine done in the unified media player feature doc ([b4d25a1](https://github.com/Sebas200702/anidev-v2/commit/b4d25a148df4648f7f1394294aa73435216d8f35))
- **player:** mark F9 pipeline core done in the unified media player feature doc ([2821d9e](https://github.com/Sebas200702/anidev-v2/commit/2821d9ed87ca4d5851a4eca0c6680a955dcd43ac))
- **player:** record Anime4K passes in the unified media player feature doc ([725f6ab](https://github.com/Sebas200702/anidev-v2/commit/725f6ab0c31b29899123661c890f4b3f05e606f9))
- **player:** record F4 evidence in the unified media player feature doc ([442dfc5](https://github.com/Sebas200702/anidev-v2/commit/442dfc5ddf147df7c0f4797b1c9feb141c36b7a0))
- **player:** record measured storyboard coverage and the saveData rule ([8546716](https://github.com/Sebas200702/anidev-v2/commit/8546716a378e45d99f11fe98a4ffccf6a142efd0))
- **player:** record real Anime4K and FSR 1.0 in the unified media player feature doc ([5235e92](https://github.com/Sebas200702/anidev-v2/commit/5235e926efc2d56f43573f4d39b7db750914b160))
- **player:** record the cast phase F7 in the unified media player feature doc ([8de1a21](https://github.com/Sebas200702/anidev-v2/commit/8de1a2177b4af2da21e597b6ef304e389c5df27c))
- **player:** record the music audio/video and karaoke phase ([79a8f81](https://github.com/Sebas200702/anidev-v2/commit/79a8f810cd869aff383cbbc46ed8f2ae7f4f7f49))
- **player:** research real Anime4K and FSR 1.0 upscalers for the filter pipeline ([3f61304](https://github.com/Sebas200702/anidev-v2/commit/3f61304ea0e6b5da1c7383c8e40c0ecedd5de828))
- **player:** update the manual test guide for the Dragonfly playback cache, the local scraper and the merged extras ([75e1ce8](https://github.com/Sebas200702/anidev-v2/commit/75e1ce8435b11b5756b21072479e0f7f794ca193))
- drop the removed manga image proxy variables from the env docs ([ac33425](https://github.com/Sebas200702/anidev-v2/commit/ac33425be701af5d4f009358c7ad289ce189f1a9))

### Tests

- **e2e:** a trailer opens in the player without requests to YouTube before play ([515c151](https://github.com/Sebas200702/anidev-v2/commit/515c151edf1b8a58f3c9d8009ac44939b248fd4b))
- **e2e:** align specs and seed data with the docked player and the CI database ([911437f](https://github.com/Sebas200702/anidev-v2/commit/911437f51459ca909ba4cdc3305815d8253a9dc4))
- **e2e:** cover the language matrix, ask-to-resume and the next episode through the queue ([26a26a4](https://github.com/Sebas200702/anidev-v2/commit/26a26a45db587e29ac43ef522cbdd9ef8a866f22))
- **e2e:** use composite source refs in the episode media mocks ([ee3117c](https://github.com/Sebas200702/anidev-v2/commit/ee3117c210cbe57d0759bdf38505e779640e44c2))
- **manga:** add the live browser check of manga links and format ([1b0292b](https://github.com/Sebas200702/anidev-v2/commit/1b0292b88f46e0e2fb3658f9699a8263885ad0d6))
- **music:** stored cut translations win over the request-time machine path ([b79b431](https://github.com/Sebas200702/anidev-v2/commit/b79b431e1ad7fa35384cfe0a55e0570d42619834))
- **player:** add an E2E spec for reordering the queue and playing the next theme ([c74ae10](https://github.com/Sebas200702/anidev-v2/commit/c74ae10b43475b41d9f37640ff9909abc342efa9))
- **player:** add the episode E2E spec and make seeking resilient to servers without ranges ([6acb58f](https://github.com/Sebas200702/anidev-v2/commit/6acb58fa85c952182d30eeeace5252e4b5c778d3))
- **player:** add the manga reader E2E spec and fix the fixtures encoding ([b8c37a2](https://github.com/Sebas200702/anidev-v2/commit/b8c37a26bc26519920ea4d4939861cdea9038fa3))
- **player:** align resume e2e specs and stub navigation in the tab-swap test ([58f11c7](https://github.com/Sebas200702/anidev-v2/commit/58f11c709058e49d754a044596dd4b2905907c78))
- **player:** cover the music audio and video switch and versions in the browser ([73178db](https://github.com/Sebas200702/anidev-v2/commit/73178db76caa221245d61f364bde37ff42b45845))
- **player:** list the episode loader in the registry test ([2c8772a](https://github.com/Sebas200702/anidev-v2/commit/2c8772a87015c62469df1fd72db1721d6db443e8))
- **player:** point the live manga image spec at the shell reader strip ([02973e4](https://github.com/Sebas200702/anidev-v2/commit/02973e47a596d9ed6366dcda3645206e91093f06))
- **player:** split queue mode tests into their own file ([980c64c](https://github.com/Sebas200702/anidev-v2/commit/980c64cd06d84176b717ca5620cd93ae136dafae))
- raise coverage above the CI thresholds with unit tests for player, music and data services ([a7bd43d](https://github.com/Sebas200702/anidev-v2/commit/a7bd43d5427943d9b2cdb2c11d50b3441eb75642))
- stub localStorage and the lazy browser module so the suite passes on Node 26 ([f4bd0b6](https://github.com/Sebas200702/anidev-v2/commit/f4bd0b6fa8d11b4f6c68b39a833b5fe8f306ae23))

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
