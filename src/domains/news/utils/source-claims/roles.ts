/**
 * The jobs a sentence may give a person, and what a line about that very
 * person has to say for it.
 *
 * @module domains/news/utils/source-claims/roles
 */

/** What a sentence says, and what a line has to say to tie somebody to it. */
export const ROLES: [RegExp, RegExp][] = [
  [
    /\b(direct(s|ed|ing|ion|ors?)?|helm(s|ed|ing)?)\b/i,
    /\b(direct(s|ed|ing|ion|ors?)?|helm(s|ed|ing)?)\b/i,
  ],
  [
    new RegExp(
      [
        String.raw`\b(writ(e|es|er|ers|ing|ten)|(script|screen)writers?|wrote|`,
        String.raw`composition|screenplay|scripts?|authors?|creators?|(manga|`,
        String.raw`novels?) by)\b`,
      ].join(''),
      'i'
    ),
    /\b(writ\w*|(script|screen)writ\w*|wrote|author\w*|creator|composition|scripts?|screenplay)\b/i,
  ],
  [
    /\b(compos(e|es|ed|ing|ers?)|music|soundtrack)\b/i,
    /\b(compos(e|es|ed|ing|ers?)|music)\b/i,
  ],
  [
    new RegExp(
      [
        String.raw`\b(sing(s|ing|ers?)?|sang|sung|perform(s|ed|ing|ers?)?|(theme|`,
        String.raw`opening|ending|insert)( theme)?( songs?)?|songs?)\b`,
      ].join(''),
      'i'
    ),
    /\b(sing\w*|sang|sung|perform\w*|songs?)\b/i,
  ],
  [
    new RegExp(
      [
        String.raw`\b(voic(e|es|ed|ing)|play(s|ed|ing)?|star(s|red|ring)?|`,
        String.raw`portray(s|ed|ing)?|actors?|actress(es)?)\b|\b[Aa]s (the |a |`,
        String.raw`an )?["“']?(?=\p{Lu})`,
      ].join(''),
      'u'
    ),
    /\b(cast|voic\w*|play\w*|star\w*|as|actor|actress)\b/i,
  ],
  [/\b(design(s|ed|ing|ers?)?)\b/i, /design/i],
  [/\billustrat(e|es|ed|ing|ions?|ors?)\b/i, /illustrat/i],
  [/\banimat(ed|ors?)\b/i, /animat/i],
  [/\bproduc(e|es|ed|ing|ers?)\b/i, /produc/i],
  // Whoever is on the staff is no cast member.
  [/\b(cast( members?)?|roles?|characters?)\b/i, /\b(cast|voic\w*|as|role)\b/i],
  [
    /\bstaff\b/i,
    new RegExp(
      [
        String.raw`\b(staff|direct\w*|music|compos\w*|writ\w*|scripts?|design\w*|`,
        String.raw`art|sound|produc\w*)\b`,
      ].join(''),
      'i'
    ),
  ],
]

/** "A direct sequel" gives nobody a job. */
export const NOT_A_JOB = /\bdirect (sequel|continuation|adaptation)\b/gi

/** @returns The clause without the jobs its lines give, or `null` */
export const withoutJobs = (clause: string, lines: string[]): string | null => {
  let left = clause
  for (const [says, ties] of ROLES) {
    if (!says.test(clause)) continue
    if (!lines.some((line) => ties.test(line))) return null
    left = left.replace(new RegExp(says.source, `${says.flags}g`), ' ')
  }
  return left
}
