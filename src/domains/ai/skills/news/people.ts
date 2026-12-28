/**
 * News about people: a death, a casting or a staff member.
 *
 * @module domains/ai/skills/news/people
 */
import { defineSkill } from '@ai/skills/define-skill'

export const obituarySkill = defineSkill({
  name: 'obituary',
  when: ['death'],
  tools: ['find_subject', 'person_dossier', 'check_facts'],
  research:
    'find_subject the person (hints: birth year, a known work), then person_dossier: birth and best known works with years. check_facts the birth date.',
  writing:
    'Order: who died, when and at what age; cause and who announced it, only if stated; what they are known for; career by date.',
  checklist: [
    'Past tense: no present role or plan for the dead.',
    'Who announced it stays attributed.',
    'No pronoun the sources do not use.',
    'No praise or mourning words.',
  ],
})

export const castStaffSkill = defineSkill({
  name: 'cast-staff',
  when: ['cast', 'staff'],
  tools: ['find_subject', 'work_dossier', 'person_dossier'],
  research:
    'work_dossier the work: premise, studio, date, cast and staff already known. person_dossier only the main newcomer, for earlier works.',
  writing:
    'Order: who joins as what; the others named now, role beside name; the work and its date; what it is about.',
  checklist: [
    'Cast already announced is not told as joining.',
    '"Ken Mori as Rin", never "respectively".',
    'No career claim the catalog lines do not give.',
  ],
})
