/**
 * What the room tells its people: activity, questions and toasts.
 *
 * @module shared/i18n/translate/it/party/session
 */
export const SESSION_IT: Record<string, string> = {
  // Names of what is queued.
  'Ep {number}': 'Ep. {number}',
  '{title} by {artist}': '{title} di {artist}',
  '{count} episodes of {title}': '{count} episodi di {title}',
  '{count} songs by {title}': '{count} brani di {title}',
  '{count} trailers of {title}': '{count} trailer di {title}',
  '{count} chapters of {title}': '{count} capitoli di {title}',
  '{title} and {count} more': '{title} e altri {count}',
  // Asks.
  something: 'qualcosa',
  'add {title}': 'aggiungere {title}',
  'put on {title}': 'mettere {title}',
  'take out {title}': 'togliere {title}',
  'move {title}': 'spostare {title}',
  'clear the queue': 'svuotare la coda',
  'skip ahead': 'passare al successivo',
  'go back': 'tornare al precedente',
  'press play': 'premere play',
  pause: 'mettere in pausa',
  'jump to {time}': 'andare a {time}',
  'set the speed to {rate}×': 'impostare la velocità a {rate}×',
  'Too many asks at once. Wait a moment.':
    'Troppe richieste insieme. Attendi un momento.',
  'That could not be asked': 'Impossibile inviare la richiesta',
  'Too late for that one.': 'Troppo tardi per questa.',
  'said yes': 'ha detto sì',
  'said not now': 'ha detto «non ora»',
  'Too late: the room moved on.': 'Troppo tardi: la stanza è andata avanti.',
  // Activity.
  'put on {item}': 'ha messo {item}',
  'added {title}': 'ha aggiunto {title}',
  'took out {title}': 'ha tolto {title}',
  'moved {title}': 'ha spostato {title}',
  'to play next': 'come prossimo',
  'to number {place} in line': 'in posizione {place} nella coda',
  'cleared the queue': 'ha svuotato la coda',
  'went back to {title}': 'è tornato a {title}',
  'went back': 'è tornato al precedente',
  'skipped to {title}': 'è passato a {title}',
  'skipped ahead': 'è passato al successivo',
  'pressed play': 'ha premuto play',
  paused: 'ha messo in pausa',
  'set the speed to {speed}': 'ha impostato la velocità a {speed}',
  'came in': 'ha fatto ingresso',
  'was removed': 'è stato rimosso',
  'lost the connection': 'ha perso la connessione',
  left: 'ha lasciato la stanza',
  'is a DJ now': 'ora è DJ',
  'is the host now': 'ora è l’host',
  'Now on: {title}': 'Ora in riproduzione: {title}',
  // Managing the room.
  'That did not go through': 'L’azione non è andata a buon fine',
  '{count} permission of their own will be lost.':
    'Si perderà {count} permesso personale.',
  '{count} permissions of their own will be lost.':
    'Si perderanno {count} permessi personali.',
  'Make {name} a DJ?': 'Nominare {name} DJ?',
  'Make {name} a listener?': 'Nominare {name} ascoltatore?',
  'Change role': 'Cambia ruolo',
  "Reset {name}'s permissions?": 'Reimpostare i permessi di {name}?',
  Reset: 'Reimposta',
  'Apply "{title}"?': 'Applicare «{title}»?',
  'Your own mix for listeners will be replaced.':
    'Le tue impostazioni per gli ascoltatori saranno sostituite.',
  Apply: 'Applica',
  'Hand the room to {name}?': 'Affidare la stanza a {name}?',
  'Only they can give it back.': 'Solo questa persona potrà ridartela.',
  'Remove {name} for good?': 'Rimuovere {name} per sempre?',
  'They cannot come back to this room.':
    'Non potrà più tornare in questa stanza.',
  'Close the room for everyone?': 'Chiudere la stanza per tutti?',
  '{count} person leaves it.': '{count} persona uscirà.',
  '{count} people leave it.': '{count} persone usciranno.',
  'Close room': 'Chiudi stanza',
  '{name} was removed': '{name} è stato rimosso',
  'Room permissions changed': 'Permessi della stanza modificati',
  '{name} is a DJ now': '{name} ora è DJ',
  '{name} is a listener now': '{name} ora è ascoltatore',
  "{name}'s permissions changed": 'I permessi di {name} sono cambiati',
  "{name} has the role's permissions again":
    '{name} ha di nuovo i permessi del ruolo',
  // Leaving, queue and pages.
  'Leave the room?': 'Uscire dalla stanza?',
  'The party goes on without you.': 'La festa continua senza di te.',
  '{name} becomes host and the party goes on. Closing ends it for all {count}.':
    '{name} diventa host e la festa continua. Chiudendo, finisce per tutti i {count}.',
  'Nobody else is here, so the room closes when you go.':
    'Non c’è nessun altro, quindi la stanza si chiude quando esci.',
  'Leave, {name} hosts': 'Esci, {name} fa da host',
  'Leave and close it': 'Esci e chiudi',
  Stay: 'Resta',
  'Close for everyone': 'Chiudi per tutti',
  'Added to the queue. Someone else picks what plays.':
    'Aggiunto alla coda. Cosa riprodurre lo sceglie qualcun altro.',
  'Could not reach the room': 'Impossibile raggiungere la stanza',
  "Replace the room's queue with this?":
    'Sostituire la coda della stanza con questo?',
  'There are things waiting in it.': 'Ci sono elementi in attesa.',
  'Replace queue': 'Sostituisci coda',
  'Keep queue': 'Mantieni coda',
  'Could not restore the order': 'Impossibile ripristinare l’ordine',
  'Could not undo that': 'Impossibile annullare',
  'Take out {title}?': 'Togliere {title}?',
  '{name} added it.': 'Aggiunto da {name}.',
  'Take out': 'Togli',
  'Removed from the queue': 'Rimosso dalla coda',
  "Clear the room's queue?": 'Svuotare la coda della stanza?',
  '{count} thing goes, for everyone.':
    '{count} elemento verrà rimosso per tutti.',
  '{count} things go, for everyone.':
    '{count} elementi verranno rimossi per tutti.',
  'Room queue cleared': 'Coda della stanza svuotata',
  'Your queue did not come along': 'La tua coda non ti ha seguito',
}
