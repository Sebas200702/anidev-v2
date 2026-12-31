/**
 * What the room tells its people: activity, questions and toasts.
 *
 * @module shared/i18n/translate/de/party/session
 */
export const SESSION_DE: Record<string, string> = {
  // Names of what is queued.
  'Ep {number}': 'Ep. {number}',
  '{title} by {artist}': '{title} von {artist}',
  '{count} episodes of {title}': '{count} Episoden von {title}',
  '{count} songs by {title}': '{count} Songs von {title}',
  '{count} trailers of {title}': '{count} Trailer von {title}',
  '{count} chapters of {title}': '{count} Kapitel von {title}',
  '{title} and {count} more': '{title} und {count} weitere',
  // Asks.
  something: 'etwas',
  'add {title}': '{title} hinzufügen',
  'put on {title}': '{title} starten',
  'take out {title}': '{title} entfernen',
  'move {title}': '{title} verschieben',
  'clear the queue': 'die Warteschlange leeren',
  'skip ahead': 'zum Nächsten springen',
  'go back': 'zum Vorherigen zurückgehen',
  'press play': 'die Wiedergabe starten',
  pause: 'pausieren',
  'jump to {time}': 'zu {time} springen',
  'set the speed to {rate}×': 'das Tempo auf {rate}× stellen',
  'Too many asks at once. Wait a moment.':
    'Zu viele Anfragen auf einmal. Warte kurz.',
  'That could not be asked': 'Anfrage nicht möglich',
  'Too late for that one.': 'Dafür ist es zu spät.',
  'said yes': 'hat zugestimmt',
  'said not now': 'hat „Jetzt nicht“ gesagt',
  'Too late: the room moved on.': 'Zu spät: Der Raum ist schon weiter.',
  // Activity.
  'put on {item}': 'hat {item} gestartet',
  'added {title}': 'hat {title} hinzugefügt',
  'took out {title}': 'hat {title} entfernt',
  'moved {title}': 'hat {title} verschoben',
  'to play next': '– läuft als Nächstes',
  'to number {place} in line': '– jetzt auf Platz {place} der Warteschlange',
  'cleared the queue': 'hat die Warteschlange geleert',
  'went back to {title}': 'ist zu {title} zurückgegangen',
  'went back': 'ist zurückgegangen',
  'skipped to {title}': 'ist zu {title} gesprungen',
  'skipped ahead': 'ist zum Nächsten gesprungen',
  'pressed play': 'hat die Wiedergabe gestartet',
  paused: 'hat pausiert',
  'set the speed to {speed}': 'hat das Tempo auf {speed} gestellt',
  'came in': 'ist reingekommen',
  'was removed': 'wurde aus dem Raum entfernt',
  'lost the connection': 'hat die Verbindung verloren',
  left: 'ist gegangen',
  'is a DJ now': 'ist jetzt DJ',
  'is the host now': 'ist jetzt Host',
  'Now on: {title}': 'Läuft jetzt: {title}',
  // Managing the room.
  'That did not go through': 'Das hat nicht geklappt',
  '{count} permission of their own will be lost.':
    '{count} eigenes Recht geht verloren.',
  '{count} permissions of their own will be lost.':
    '{count} eigene Rechte gehen verloren.',
  'Make {name} a DJ?': '{name} zum DJ machen?',
  'Make {name} a listener?': '{name} zum Zuhörer machen?',
  'Change role': 'Rolle ändern',
  "Reset {name}'s permissions?": 'Rechte von {name} zurücksetzen?',
  Reset: 'Zurücksetzen',
  'Apply "{title}"?': '„{title}“ anwenden?',
  'Your own mix for listeners will be replaced.':
    'Deine eigene Mischung für Zuhörer wird ersetzt.',
  Apply: 'Anwenden',
  'Hand the room to {name}?': 'Den Raum an {name} übergeben?',
  'Only they can give it back.': 'Nur diese Person kann ihn dir zurückgeben.',
  'Remove {name} for good?': '{name} endgültig entfernen?',
  'They cannot come back to this room.':
    'Die Person kann nicht in diesen Raum zurückkehren.',
  'Close the room for everyone?': 'Raum für alle schließen?',
  '{count} person leaves it.': '{count} Person verlässt ihn.',
  '{count} people leave it.': '{count} Personen verlassen ihn.',
  'Close room': 'Raum schließen',
  '{name} was removed': '{name} wurde entfernt',
  'Room permissions changed': 'Raumrechte geändert',
  '{name} is a DJ now': '{name} ist jetzt DJ',
  '{name} is a listener now': '{name} ist jetzt Zuhörer',
  "{name}'s permissions changed": 'Rechte von {name} geändert',
  "{name} has the role's permissions again":
    '{name} hat wieder die Rechte der Rolle',
  // Leaving, queue and pages.
  'Leave the room?': 'Raum verlassen?',
  'The party goes on without you.': 'Die Party geht ohne dich weiter.',
  '{name} becomes host and the party goes on. Closing ends it for all {count}.':
    '{name} wird Host und die Party geht weiter. Schließen beendet sie für alle {count}.',
  'Nobody else is here, so the room closes when you go.':
    'Sonst ist niemand da, also schließt der Raum, wenn du gehst.',
  'Leave, {name} hosts': 'Gehen, {name} übernimmt',
  'Leave and close it': 'Gehen und schließen',
  Stay: 'Bleiben',
  'Close for everyone': 'Für alle schließen',
  'Added to the queue. Someone else picks what plays.':
    'Zur Warteschlange hinzugefügt. Jemand anderes wählt, was läuft.',
  'Could not reach the room': 'Der Raum ist nicht erreichbar',
  "Replace the room's queue with this?":
    'Warteschlange des Raums hierdurch ersetzen?',
  'There are things waiting in it.': 'Darin warten noch Einträge.',
  'Replace queue': 'Ersetzen',
  'Keep queue': 'Behalten',
  'Could not restore the order':
    'Die Reihenfolge konnte nicht wiederhergestellt werden',
  'Could not undo that': 'Rückgängig machen fehlgeschlagen',
  'Take out {title}?': '{title} entfernen?',
  '{name} added it.': '{name} hat es hinzugefügt.',
  'Take out': 'Entfernen',
  'Removed from the queue': 'Aus der Warteschlange entfernt',
  "Clear the room's queue?": 'Warteschlange des Raums leeren?',
  '{count} thing goes, for everyone.':
    '{count} Eintrag wird für alle entfernt.',
  '{count} things go, for everyone.':
    '{count} Einträge werden für alle entfernt.',
  'Room queue cleared': 'Warteschlange geleert',
  'Your queue did not come along': 'Deine Warteschlange kam nicht mit',
}
