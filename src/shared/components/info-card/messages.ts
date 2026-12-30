import { defineMessages } from '@shared/i18n/messages'
import { fieldsGerman } from './messages.de'
import { fieldsFrench } from './messages.fr'
import { fieldsIndonesian } from './messages.id'
import { fieldsItalian } from './messages.it'
import { fieldsJapanese } from './messages.ja'
import { fieldsSpanish } from './messages.es'
import { fieldsPortuguese } from './messages.pt'

/** Titles and field labels of the Information panel. */
export const fieldMessages = defineMessages(
  {
    Information: 'Information',
    'Information details': 'Information details',
    'Anime information': 'Anime information',
    'Manga information': 'Manga information',
    Audience: 'Audience',
    Details: 'Details',
    'Made by': 'Made by',
    'Based on': 'Based on',
    'Adapted into': 'Adapted into',
    'members have it on a list': 'members have it on a list',
    'Score votes': 'Score votes',
    Popularity: 'Popularity',
    Favorites: 'Favorites',
    Members: 'Members',
    Type: 'Type',
    Status: 'Status',
    Episodes: 'Episodes',
    Aired: 'Aired',
    Season: 'Season',
    Studio: 'Studio',
    Producers: 'Producers',
    'Licensed by': 'Licensed by',
    Source: 'Source',
    Rating: 'Rating',
    English: 'English',
    Japanese: 'Japanese',
    'Also known as': 'Also known as',
    Genres: 'Genres',
    Themes: 'Themes',
    Demographic: 'Demographic',
    Published: 'Published',
    Chapters: 'Chapters',
    Volumes: 'Volumes',
    Serialization: 'Serialization',
    'Latest chapter': 'Latest chapter',
    Publisher: 'Publisher',
    'English publishers': 'English publishers',
    Story: 'Story',
    Art: 'Art',
    'Story & Art': 'Story & Art',
    Height: 'Height',
    Weight: 'Weight',
    Role: 'Role',
    'Show all {count}': 'Show all {count}',
  },
  {
    'es-419': fieldsSpanish,
    'pt-BR': fieldsPortuguese,
    fr: fieldsFrench,
    id: fieldsIndonesian,
    de: fieldsGerman,
    it: fieldsItalian,
    ja: fieldsJapanese,
  }
)
