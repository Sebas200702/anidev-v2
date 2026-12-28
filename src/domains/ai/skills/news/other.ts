/**
 * Music, printed works, and whatever fits no other kind.
 *
 * @module domains/ai/skills/news/other
 */
import { defineSkill } from '@ai/skills/define-skill'

export const musicSkill = defineSkill({
  name: 'music',
  when: ['music'],
  tools: ['find_subject', 'work_dossier', 'search_catalog'],
  research:
    'work_dossier the anime: themes already known, date. search_catalog (artists) only if the performer is unknown.',
  writing:
    'Order: artist, song and slot (opening, ending, insert); date of release or broadcast; other songs named; the anime.',
  checklist: [
    'A theme of an earlier season is not new.',
    'Titles and artist names exactly as written.',
    'Release date is not the premiere.',
  ],
})

export const mangaPublishingSkill = defineSkill({
  name: 'manga-publishing',
  when: ['new-manga', 'ending', 'license'],
  tools: ['find_subject', 'work_dossier', 'check_facts'],
  research:
    'work_dossier the manga or novel: authors, magazine, start date, volumes, adaptations, premise.',
  writing:
    'Order: what happens (launch, ending, license) and when; author and magazine or publisher; publication history; the story.',
  checklist: [
    'Volume and chapter counts may be old: give them with no "now".',
    'Publisher, magazine and licensor are not swapped.',
    'An ending announced is not ended yet.',
  ],
})

export const generalSkill = defineSkill({
  name: 'general',
  when: [],
  tools: ['find_subject', 'work_dossier', 'search_catalog'],
  research:
    'find_subject what the title names, then its dossier. search_catalog only for a studio, magazine or artist.',
  writing:
    'Order: what happened, who and when; the details; the background of who or what it is about.',
  checklist: [
    'Claims keep who says them.',
    'Background is past, never news.',
    'Short when the material is short.',
  ],
})
