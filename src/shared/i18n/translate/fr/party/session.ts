/**
 * What the room tells its people: activity, questions and toasts.
 *
 * @module shared/i18n/translate/fr/party/session
 */
export const SESSION_FR: Record<string, string> = {
  // Names of what is queued.
  'Ep {number}': 'Ép. {number}',
  '{title} by {artist}': '{title}, de {artist}',
  '{count} episodes of {title}': '{count} épisodes de {title}',
  '{count} songs by {title}': '{count} morceaux de {title}',
  '{count} trailers of {title}': '{count} bandes-annonces de {title}',
  '{count} chapters of {title}': '{count} chapitres de {title}',
  '{title} and {count} more': '{title} et {count} de plus',
  // Asks.
  something: 'quelque chose',
  'add {title}': 'ajouter {title}',
  'put on {title}': 'lancer {title}',
  'take out {title}': 'retirer {title}',
  'move {title}': 'déplacer {title}',
  'clear the queue': 'vider la file',
  'skip ahead': 'passer au suivant',
  'go back': 'revenir au précédent',
  'press play': 'lancer la lecture',
  pause: 'mettre en pause',
  'jump to {time}': 'aller à {time}',
  'set the speed to {rate}×': 'régler la vitesse sur {rate}×',
  'Too many asks at once. Wait a moment.':
    'Trop de demandes à la fois. Patientez un instant.',
  'That could not be asked': 'Impossible d’envoyer la demande',
  'Too late for that one.': 'Trop tard pour celle-ci.',
  'said yes': 'a dit oui',
  'said not now': 'a dit « pas maintenant »',
  'Too late: the room moved on.':
    'Trop tard : la salle est passée à autre chose.',
  // Activity.
  'put on {item}': 'a lancé {item}',
  'added {title}': 'a ajouté {title}',
  'took out {title}': 'a retiré {title}',
  'moved {title}': 'a déplacé {title}',
  'to play next': 'pour la lecture suivante',
  'to number {place} in line': 'à la position {place} de la file',
  'cleared the queue': 'a vidé la file',
  'went back to {title}': 'est revenu à {title}',
  'went back': 'est revenu au précédent',
  'skipped to {title}': 'est passé à {title}',
  'skipped ahead': 'est passé au suivant',
  'pressed play': 'a lancé la lecture',
  paused: 'a mis en pause',
  'set the speed to {speed}': 'a réglé la vitesse sur {speed}',
  'came in': 'est entré',
  'was removed': 'a été retiré de la salle',
  'lost the connection': 'a perdu la connexion',
  left: 'est parti',
  'is a DJ now': 'est maintenant DJ',
  'is the host now': 'est maintenant l’hôte',
  'Now on: {title}': 'En cours de lecture : {title}',
  // Managing the room.
  'That did not go through': 'L’action n’a pas abouti',
  '{count} permission of their own will be lost.':
    '{count} permission personnelle sera perdue.',
  '{count} permissions of their own will be lost.':
    '{count} permissions personnelles seront perdues.',
  'Make {name} a DJ?': 'Nommer {name} DJ ?',
  'Make {name} a listener?': 'Nommer {name} auditeur ?',
  'Change role': 'Changer le rôle',
  "Reset {name}'s permissions?": 'Réinitialiser les permissions de {name} ?',
  Reset: 'Réinitialiser',
  'Apply "{title}"?': 'Appliquer « {title} » ?',
  'Your own mix for listeners will be replaced.':
    'Vos réglages personnalisés pour les auditeurs seront remplacés.',
  Apply: 'Appliquer',
  'Hand the room to {name}?': 'Confier la salle à {name} ?',
  'Only they can give it back.': 'Seule cette personne pourra vous la rendre.',
  'Remove {name} for good?': 'Retirer {name} définitivement ?',
  'They cannot come back to this room.':
    'Cette personne ne pourra pas revenir dans la salle.',
  'Close the room for everyone?': 'Fermer la salle pour tout le monde ?',
  '{count} person leaves it.': '{count} personne la quittera.',
  '{count} people leave it.': '{count} personnes la quitteront.',
  'Close room': 'Fermer la salle',
  '{name} was removed': '{name} a été retiré de la salle',
  'Room permissions changed': 'Les permissions de la salle ont changé',
  '{name} is a DJ now': '{name} est maintenant DJ',
  '{name} is a listener now': '{name} est maintenant auditeur',
  "{name}'s permissions changed": 'Les permissions de {name} ont changé',
  "{name} has the role's permissions again":
    '{name} a de nouveau les permissions du rôle',
  // Leaving, queue and pages.
  'Leave the room?': 'Quitter la salle ?',
  'The party goes on without you.': 'La fête continue sans vous.',
  '{name} becomes host and the party goes on. Closing ends it for all {count}.':
    '{name} devient l’hôte et la fête continue. La fermer y met fin pour les {count} personnes.',
  'Nobody else is here, so the room closes when you go.':
    'Il n’y a personne d’autre, la salle fermera donc à votre départ.',
  'Leave, {name} hosts': 'Partir, {name} prend le relais',
  'Leave and close it': 'Partir et fermer',
  Stay: 'Rester',
  'Close for everyone': 'Fermer pour tout le monde',
  'Added to the queue. Someone else picks what plays.':
    'Ajouté à la file. Quelqu’un d’autre choisit ce qui est lu.',
  'Could not reach the room': 'Impossible de joindre la salle',
  "Replace the room's queue with this?":
    'Remplacer la file de la salle par ceci ?',
  'There are things waiting in it.': 'Des éléments y sont en attente.',
  'Replace queue': 'Remplacer la file',
  'Keep queue': 'Garder la file',
  'Could not restore the order': 'Impossible de rétablir l’ordre',
  'Could not undo that': 'Impossible d’annuler',
  'Take out {title}?': 'Retirer {title} ?',
  '{name} added it.': 'Ajouté par {name}.',
  'Take out': 'Retirer',
  'Removed from the queue': 'Retiré de la file',
  "Clear the room's queue?": 'Vider la file de la salle ?',
  '{count} thing goes, for everyone.':
    '{count} élément sera retiré pour tout le monde.',
  '{count} things go, for everyone.':
    '{count} éléments seront retirés pour tout le monde.',
  'Room queue cleared': 'File de la salle vidée',
  'Your queue did not come along': 'Votre file n’a pas suivi',
}
