# News catalog tools, skills and researcher

## Tools (`@news/tools`)

Each answers a whole need in one call, as short lines, and keeps the parental
floor of what it reads. The plain functions (`findSubject`, `workDossier`,
`personDossier`, `checkFacts`) serve code without a model.

| Tool             | For                                                                                                                                                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `find_subject`   | The id of what the news names, by its whole name (either order, marks and long vowels apart). `sure` needs a second fact: a year, a birth date or a known work. Wraps `@news/services/subject-lookup` and adds characters. |
| `work_dossier`   | One anime or manga: titles, format, studio or magazine, source, status, dates, counts, authors, staff, unambiguous cast, other seasons, theme songs, premise (400 characters at most).                                     |
| `person_dossier` | One person: birth, death and up to 8 works with role, id and year.                                                                                                                                                         |
| `check_facts`    | Up to 12 claims of one entry: `confirmed`, `contradicted` or `unknown`.                                                                                                                                                    |

`check_facts` says `contradicted` only of what no news changes: a birth or death
date, the author of a manga (no word of the name in common), and original
against adapted. A cast, staff, studio, date, count or magazine that differs may
be newer than the catalog, so it is `unknown`.

## Skills (`@ai/skills`)

One per kind of news: `obituary`, `new-work`, `manga-publishing`,
`premiere-date`, `trailer-visual`, `music`, `cast-staff`, `general`.
`selectSkill(events)` picks one by code. `research` goes to the researcher;
`writing` and `checklist` to the author.

## Researcher (`researchNews`, `@ai/agents/news-researcher`)

Gets the feed title, its labelled facts, the subject code found and the skill's
`research`; never the text of a page. It calls the four tools and
`search_catalog` in 4 steps at most and answers with line numbers, so every fact
is a line a tool returned in that run, with its entry. It gives no prose, and
avoids the model the author needs. When it fails, the flow goes on with what
code gathers by itself.

It is off by default (`RESEARCHER_ON`, `@news/utils/newsroom/plan`): no
measurement has shown a better article with it. Run it only when the data lacks something: a story whose subject and background
code already holds needs no research request.

`producer` ids are shared by anime companies and manga magazines. The tools
keep only the company name of such an id, as the studio page gives it
(`@news/services/studio-names`).
