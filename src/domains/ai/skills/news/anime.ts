/**
 * News about an anime: announced, shown or dated.
 *
 * @module domains/ai/skills/news/anime
 */
import { defineSkill } from '@ai/skills/define-skill'

export const newWorkSkill = defineSkill({
  name: 'new-work',
  when: ['new-season', 'new-title', 'new-anime', 'film'],
  tools: ['find_subject', 'work_dossier', 'check_facts'],
  research:
    'work_dossier the work, or its source manga: premise, source, authors, earlier seasons with dates.',
  writing:
    'Order: what was announced and its date or window; studio and staff; the story; the source and earlier seasons as background.',
  checklist: [
    'An earlier season is not told as new.',
    'Sequel, spin-off or season number only if a page says it.',
    'Dates absolute, never "next year".',
    'Studio of an old season is not the new one.',
  ],
})

export const trailerVisualSkill = defineSkill({
  name: 'trailer-visual',
  when: ['trailer'],
  tools: ['find_subject', 'work_dossier'],
  research: 'work_dossier the work: premise, studio, date, theme songs.',
  writing:
    'Order: what was shown (video or visual) and what it reveals; premiere date; cast and staff named now; the story.',
  checklist: [
    'Do not describe a picture or video beyond the page.',
    'An older trailer is not this one.',
    'No reaction or expectation.',
  ],
})

export const premiereDateSkill = defineSkill({
  name: 'premiere-date',
  when: ['delay', 'premiere', 'stream'],
  tools: ['find_subject', 'work_dossier', 'check_facts'],
  research:
    'work_dossier the work: premise, format, earlier seasons. check_facts earlier dates.',
  writing:
    'Order: the date and where it airs or streams; time and region if given; what is new with it; the story.',
  checklist: [
    'Premiere, release and event dates are not mixed.',
    'A delay names old and new date only if stated.',
    'No "soon" or "this week".',
  ],
})
