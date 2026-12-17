# Login, registration and onboarding UI

Builds the approved mockups of the sign-in, registration and six-step onboarding screens on top of the existing auth and profile endpoints.
Branch: `claude/nostalgic-tereshkova-805053`. No push or PR until the user tests it. Runner: Vitest. Mockups: https://claude.ai/artifact/FVSXqDoc5tv93J7e4VrA9F

## Specs

- **S1** Sign-in and registration: "que ocupe la pantalla completa", banner beside the form with a soft fade ("haslo que llegue hasta el final de banner para que se sienta mas suave"), "que el fondo no sea fijo que la imagen vaya cambiando de varios animes", compact artwork card with its poster ("mas compacta, y que salga el poster").
- **S2** Fields: "mas iconos en los inputs y tambien todas las variantes del input" (default, hover, focus, valid, error, loading).
- **S3** Other sign-in methods: "evalua cuales se pueden añadir no solo con google y añade los mejores". The mockup has Google, Discord and Twitch. Only providers the deployment has configured are shown.
- **S4** Onboarding 1, profile: name, birthday and gender with a live preview; picture and banner "tengan un boton de edicion y la seccion de la derecha cambie a un selector de fotos … categorizadas por animes y la opcion para subir al guardar vueve a la vista previa". Round character card, no index, no search, no voice actor.
- **S5** Onboarding 2, lists: "desde anilist todas mis listas se importan a anidev y desde anidev puedo elegir que listas pasan a anilist y myanime list". AniList stays hidden until its credentials exist.
- **S6** Onboarding 3, tastes: what the user comes for (anime, manga, music, news) and genres. News stays hidden until the section exists ("las noticias estan planeadas pero no hay codigo").
- **S7** Onboarding 4, favourites: anime, manga and songs in tabs, with search ("aqui si pon buscador").
- **S8** Onboarding 5, habits: frequency, fan level and preferred format; icons sit beside the label in every option.
- **S9** Onboarding 6, interface: "cambiar el color de enfasis, el modo claro u oscuro, y selecionar un tema por ahora solo temas preestablecidos y la capacidad de que el usuario cree sus propios temas customs".
- **S10** Account security: "una verificacion de correo unaa ves que se termine el onboarding"; passwords checked like Kana "tanto en el frontend como backed", with "el indicador … con la estetica de anidev"; "el backen de gateway con las otras apps discord y twich y tambien con github"; "un campo para confirmar la contraseña"; "un mockup de correo para usarlo".

## Tasks

| ID  | Specs      | Work                                                                                                                 | Status                              | Commit                                                                    |
| --- | ---------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------- |
| T1  | S1, S2, S3 | `/login` and `/register`: bare layout, artwork rotation, form, Google, header link, provider errors back on the form | done, waiting for the user's test   | `feat(auth): add the sign-in and registration pages`                      |
| T2  | S4         | Onboarding shell, guard by `profileStatus`, step 1 with gallery and uploads                                          | done, waiting for the user's test   | `feat(user): add the profile step of the onboarding`                      |
| T3  | S6, S7, S8 | Storage for interests and for manga and song favourites; steps 3, 4 and 5                                            | done, waiting for the user's test   | `feat(user): add the taste, favorites and habits steps of the onboarding` |
| T4  | S9         | Theme engine, storage, step 6 and light-mode review of the site                                                      | done, waiting for the user's test   | `feat(user): add themes and the last onboarding step`                     |
| T5  | S5         | Step 2, after the list-sync branch is merged; manga lists need backend work there                                    | blocked by `odd/tasks/list-sync.md` |                                                                           |
| T6  | S3, S10    | Discord, Twitch and GitHub sign-in; each needs its app registered to be switched on                                  | done, waiting for the user's test   | `feat(auth): verify emails, harden passwords and add sign-in providers`   |
| T7  | S10        | Password policy on the server, strength meter and repeated password                                                  | done, waiting for the user's test   | same commit as T6                                                         |
| T8  | S10        | Email verification after the onboarding and the email template                                                       | done, waiting for the user's test   | same commit as T6                                                         |

## Log

- L1 (2026-12-16): "vamos a hacer el frontend de inicio de secion, registro y onboarding, para eso necesito que me hagas mockups de las pestañas de login y registro en alta fidelidad, guiate de los otros componetes diseñados y la estetica de la web y el sistema de diseño"
- L2 (2026-12-16): "este omboarding no he visto que tenga en cuenta que hay mangas, musica y noticias en anidev"
- L3 (2026-12-17): mockups complete; "Sí, empieza".
- L4: the "last used" provider mark of the mockup is left out while Google is the only provider.
- L5: a Google failure used to land on the destination page with `?error=`. The sign-in route now accepts `errorCallbackURL`, so the login page can explain it.
- L6: banners with a printed logo looked wrong under the form. The artwork pool listed English backgrounds first, which are the ones with text; it now prefers those without a language. This also changes the home carousel and features (cache `animeFeature` bumped to 3).
- L7: "Add to list" for anonymous visitors now links to `/login` and returns, as its own comment asked for once the page existed.
- L8: gate: format, check, check:types, build and the auth/smoke E2E pass. `bun run test` has 4 failures in `media/__tests__/cache/disk-store.test.ts`; they also fail on Windows in the main checkout without this change.
- L9 (2026-12-17): "Sí, sigue" (T2). Every sign-in lands on `/onboarding`: a complete profile goes on to its destination, the rest to `/onboarding/profile`.
- L10: the API could only set one banner per anime (a 1900x400 strip). `PUT /api/user/:userId/banner/anime` now takes an optional `variant`, one of the four backgrounds the gallery shows.
- L11: the "Step 1 of 6" bar is left out until a second step exists.
- L12: scripts waited for `astro:page-load`, which waits for every image, so a fast visitor could submit a form before it was wired. `mountOnPage` starts them at once (sign-in included).
- L13: gate passes except the four Windows-only failures of L8. E2E ran on a temporary seeded database: 18 passed, 3 skipped (they need storage credentials).
- L14 (2026-12-17): "Sí, sigue" (T3). Migration `0040_profile_interests` adds `interests`, `favorite_mangas` and `favorite_music` to `profile`; production has to apply it before this code is deployed.
- L15: the order and the count of the steps live in `@user/utils/onboarding-steps`, so the bar says "of 4" until the list and theme steps are added there.
- L16: the favourites tab that opens first is the first interest chosen. The mockup group "You rated these highest" needs an imported list, so it waits for T5; the shelves are the most popular titles and up to three liked genres.
- L17: gate passes except the four Windows-only failures of L8. E2E on a temporary seeded database: 14 passed, 3 skipped (storage). `origin/master` (v0.55.0) is merged; "Add to list" keeps its sign-in link and takes the menu variant of master.
- L18 (2026-12-17): "Sí, sigue" (T4). `@utils/theme` computes every colour token from hue, intensity and accent; the middleware adds the style sheet of the signed-in user to each page. Anonymous pages stay dark because the edge caches them. Migration `0041_profile_appearance` adds `profile.appearance`.
- L19: in light mode both scales are reversed, so components follow without changes. Two rules came out of the review: text on an accent fill is `on-brand`, and what sits on video or photographs goes inside `.on-media` (both in `DESIGN.md`).
- L20: the copy "You can change it later" is left out until a settings page exists; `/onboarding/theme` can be opened again meanwhile.
- L21 (2026-12-17): "hay dos cosa, necesito que hagas una verificacion de correo unaa ves que se termine el onboarding y tambien que leas el repo de kana y mires como esta verifica la seguridad de las contraseñas tanto en el frontend como backed ademas de que crees el backen de gateway con las otras apps discord y twich y tambien con github"
- L22: "osea solo copia la estructura de verificacion el indicador dejalo con la estetica de anidev"
- L23: "coloca un campo para confirmar la contraseña"
- L24: "y diseñate un mockup de correo para usarlo, te puedes basar en los de kana". The structure follows Kana (card, picture, code, facts, safety note); colours, type and offset frame are AniDev's.
- L25: the verification uses a code and not a link, so the person stays in the onboarding tab. It can be left for later, and there is no way yet to correct a mistyped address.
- L26: a form sent before its script listened reloaded the page and lost the answers (found by the E2E). `SubmitButton` now starts disabled and the script enables it.
- L27: Astro's dev server answers 403 to pictures requested from another site. Mailpit on localhost shows them; a real inbox needs a public `APP_BASE_URL`.
- L28: "el boton de perfil est bug, no me deja abrirlo": the header button of a signed-in user never had an action. It now opens `AccountMenu` (edit profile, change theme, verify email, sign out) and shows the profile picture ("no se ve mi imagen de perfil").
- L29: "trata de acerlo mas compacto en altura" (the registration): logo beside the name, tighter gaps and one row of provider icons; it fits 650 px of height.
- L30: Twitch sign-in confirmed by the user with real credentials.
- L31: a page with every preference of the app was requested for a separate PR ("ES PARA OTRA PR").
- L32: "ahora que los logos carguen la version para fondo claro si estoy en modo claro": `/media/.../clearlogo?on=light` measures the stored variants and serves the first dark enough one in English or Japanese (`fetchLogoOnLight`); `Picture` asks for it with `isTitleLogo`. With the system scheme the browser picks through `<source media>`. Company logos sit on `--color-logo-plate`, light in every theme.
- L33: "los modos claro se ven feos, sobretodo en los degradados, mejoralos mas aya de solo invertir colores": the light scheme has its own neutral scale, accent tints, short multi-stop fades (`--fade-*`) and soft shadows (`@utils/theme/light`).
- L34: "recargar la pagina me borra los capos que iba llenado": the registration and every onboarding step keep their answers in `sessionStorage` (`@utils/form-draft`) until they are saved. Passwords and uploaded files are never stored.
- L35: Discord, Google and GitHub credentials are real now; all four providers accept the client id and redirect.
- L36: "unos placeholders claros faltan tambien": the files of `public/placeholders` are translucent greys now, so the same one fits a light and a dark surface.
