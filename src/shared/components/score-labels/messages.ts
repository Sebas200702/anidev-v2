import { defineMessages } from '@shared/i18n/messages'

/** Labels of the score plate at the end of an entity hero. */
export const scoreMessages = defineMessages(
  { Score: 'Score', RANK: 'RANK' },
  {
    'es-419': { Score: 'Puntuación', RANK: 'PUESTO' },
    'pt-BR': { Score: 'Nota', RANK: 'POSIÇÃO' },
    fr: { Score: 'Note', RANK: 'RANG' },
    id: { Score: 'Skor', RANK: 'PERINGKAT' },
    de: { Score: 'Bewertung', RANK: 'RANG' },
    it: { Score: 'Voto', RANK: 'POSTO' },
    ja: { Score: 'スコア', RANK: '順位' },
  }
)
