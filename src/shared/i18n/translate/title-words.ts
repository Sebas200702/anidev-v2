/**
 * The words of entity page titles, per language.
 *
 * @module shared/i18n/translate/title-words
 */
import type { Locale } from '@shared/i18n/locales'

interface TitleWords {
  home: string
  imageOf: string
  imageOfEpisode: string
  kinds: Record<string, string>
  tabs: Record<string, string>
}

export const TITLE_WORDS: Record<Exclude<Locale, 'en'>, TitleWords> = {
  'es-419': {
    home: 'AniDev - Descubre anime, manga y música de anime',
    imageOf: 'Imagen de ',
    imageOfEpisode: 'Imagen del episodio ',
    kinds: {
      Character: 'Personaje',
      'Anime Staff': 'Staff de anime',
      'Anime Studio': 'Estudio de anime',
      'Manga Magazine': 'Revista de manga',
      'Anime Music Artist': 'Artista de música de anime',
    },
    tabs: {
      'Watch order': 'Orden para ver',
      Episodes: 'Episodios',
      'Characters & Voice Actors': 'Personajes y actores de voz',
      'Staff & Crew': 'Staff y equipo',
      'Openings & Endings': 'Openings y endings',
      'Trailers & Media': 'Tráileres y multimedia',
      'Related Anime': 'Anime relacionado',
      'Reading order': 'Orden de lectura',
      Chapters: 'Capítulos',
      Media: 'Multimedia',
      Characters: 'Personajes',
      'Authors & Staff': 'Autores y staff',
      'Related Works': 'Obras relacionadas',
      Appearances: 'Apariciones',
      'Voice Actors': 'Actores de voz',
      Credits: 'Créditos',
      'Voice Roles': 'Papeles de voz',
      'Anime Productions': 'Producciones de anime',
      Series: 'Series',
      Songs: 'Canciones',
    },
  },
  'pt-BR': {
    home: 'AniDev - Descubra anime, mangá e música de anime',
    imageOf: 'Imagem de ',
    imageOfEpisode: 'Imagem do episódio ',
    kinds: {
      Character: 'Personagem',
      'Anime Staff': 'Equipe de anime',
      'Anime Studio': 'Estúdio de anime',
      'Manga Magazine': 'Revista de mangá',
      'Anime Music Artist': 'Artista de música de anime',
    },
    tabs: {
      'Watch order': 'Ordem para assistir',
      Episodes: 'Episódios',
      'Characters & Voice Actors': 'Personagens e dubladores',
      'Staff & Crew': 'Equipe técnica',
      'Openings & Endings': 'Aberturas e encerramentos',
      'Trailers & Media': 'Trailers e mídia',
      'Related Anime': 'Animes relacionados',
      'Reading order': 'Ordem de leitura',
      Chapters: 'Capítulos',
      Media: 'Mídia',
      Characters: 'Personagens',
      'Authors & Staff': 'Autores e equipe',
      'Related Works': 'Obras relacionadas',
      Appearances: 'Aparições',
      'Voice Actors': 'Dubladores',
      Credits: 'Créditos',
      'Voice Roles': 'Papéis de voz',
      'Anime Productions': 'Produções de anime',
      Series: 'Séries',
      Songs: 'Músicas',
    },
  },
  fr: {
    home: 'AniDev - Découvrez anime, mangas et musique d’anime',
    imageOf: 'Image de ',
    imageOfEpisode: 'Image de l’épisode ',
    kinds: {
      Character: 'Personnage',
      'Anime Staff': 'Équipe d’anime',
      'Anime Studio': 'Studio d’animation',
      'Manga Magazine': 'Magazine de manga',
      'Anime Music Artist': 'Artiste de musique d’anime',
    },
    tabs: {
      'Watch order': 'Ordre de visionnage',
      Episodes: 'Épisodes',
      'Characters & Voice Actors': 'Personnages et comédiens de doublage',
      'Staff & Crew': 'Équipe technique',
      'Openings & Endings': 'Openings et endings',
      'Trailers & Media': 'Bandes-annonces et médias',
      'Related Anime': 'Anime liés',
      'Reading order': 'Ordre de lecture',
      Chapters: 'Chapitres',
      Media: 'Médias',
      Characters: 'Personnages',
      'Authors & Staff': 'Auteurs et équipe',
      'Related Works': 'Œuvres liées',
      Appearances: 'Apparitions',
      'Voice Actors': 'Comédiens de doublage',
      Credits: 'Crédits',
      'Voice Roles': 'Rôles de doublage',
      'Anime Productions': 'Productions d’anime',
      Series: 'Séries',
      Songs: 'Chansons',
    },
  },
}
