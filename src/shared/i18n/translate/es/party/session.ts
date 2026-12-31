/**
 * What the room tells its people: activity, questions and toasts.
 *
 * @module shared/i18n/translate/es/party/session
 */
export const SESSION_ES: Record<string, string> = {
  // Names of what is queued.
  'Ep {number}': 'Ep {number}',
  '{title} by {artist}': '{title}, de {artist}',
  '{count} episodes of {title}': '{count} episodios de {title}',
  '{count} songs by {title}': '{count} canciones de {title}',
  '{count} trailers of {title}': '{count} tráileres de {title}',
  '{count} chapters of {title}': '{count} capítulos de {title}',
  '{title} and {count} more': '{title} y {count} más',
  // Asks.
  something: 'algo',
  'add {title}': 'añadir {title}',
  'put on {title}': 'poner {title}',
  'take out {title}': 'quitar {title}',
  'move {title}': 'mover {title}',
  'clear the queue': 'vaciar la cola',
  'skip ahead': 'pasar al siguiente',
  'go back': 'volver al anterior',
  'press play': 'darle a reproducir',
  pause: 'pausar',
  'jump to {time}': 'saltar a {time}',
  'set the speed to {rate}×': 'poner la velocidad en {rate}×',
  'Too many asks at once. Wait a moment.':
    'Demasiadas peticiones a la vez. Espera un momento.',
  'That could not be asked': 'No se pudo pedir',
  'Too late for that one.': 'Ya es tarde para eso.',
  'said yes': 'dijo que sí',
  'said not now': 'dijo que ahora no',
  'Too late: the room moved on.': 'Demasiado tarde: la sala ya avanzó.',
  // Activity.
  'put on {item}': 'puso {item}',
  'added {title}': 'añadió {title}',
  'took out {title}': 'quitó {title}',
  'moved {title}': 'movió {title}',
  'to play next': 'para que vaya después',
  'to number {place} in line': 'al puesto {place} de la cola',
  'cleared the queue': 'vació la cola',
  'went back to {title}': 'volvió a {title}',
  'went back': 'volvió al anterior',
  'skipped to {title}': 'saltó a {title}',
  'skipped ahead': 'pasó al siguiente',
  'pressed play': 'le dio a reproducir',
  paused: 'pausó',
  'set the speed to {speed}': 'puso la velocidad en {speed}',
  'came in': 'entró',
  'was removed': 'quedó fuera de la sala',
  'lost the connection': 'perdió la conexión',
  left: 'salió',
  'is a DJ now': 'ahora es DJ',
  'is the host now': 'ahora es anfitrión',
  'Now on: {title}': 'Reproduciendo ahora: {title}',
  // Managing the room.
  'That did not go through': 'No se completó',
  '{count} permission of their own will be lost.':
    'Se perderá {count} permiso propio.',
  '{count} permissions of their own will be lost.':
    'Se perderán {count} permisos propios.',
  'Make {name} a DJ?': '¿Hacer DJ a {name}?',
  'Make {name} a listener?': '¿Hacer oyente a {name}?',
  'Change role': 'Cambiar rol',
  "Reset {name}'s permissions?": '¿Restablecer los permisos de {name}?',
  Reset: 'Restablecer',
  'Apply "{title}"?': '¿Aplicar "{title}"?',
  'Your own mix for listeners will be replaced.':
    'Se reemplazará tu combinación de permisos para oyentes.',
  Apply: 'Aplicar',
  'Hand the room to {name}?': '¿Pasar la sala a {name}?',
  'Only they can give it back.': 'Solo esa persona puede devolvértela.',
  'Remove {name} for good?': '¿Sacar a {name} definitivamente?',
  'They cannot come back to this room.': 'No podrá volver a esta sala.',
  'Close the room for everyone?': '¿Cerrar la sala para todos?',
  '{count} person leaves it.': 'Saldrá {count} persona.',
  '{count} people leave it.': 'Saldrán {count} personas.',
  'Close room': 'Cerrar sala',
  '{name} was removed': '{name} quedó fuera de la sala',
  'Room permissions changed': 'Se cambiaron los permisos de la sala',
  '{name} is a DJ now': '{name} ahora es DJ',
  '{name} is a listener now': '{name} ahora es oyente',
  "{name}'s permissions changed": 'Se cambiaron los permisos de {name}',
  "{name} has the role's permissions again":
    '{name} vuelve a tener los permisos de su rol',
  // Leaving, queue and pages.
  'Leave the room?': '¿Salir de la sala?',
  'The party goes on without you.': 'La fiesta sigue sin ti.',
  '{name} becomes host and the party goes on. Closing ends it for all {count}.':
    '{name} pasa a ser anfitrión y la fiesta sigue. Si la cierras, termina para las {count} personas.',
  'Nobody else is here, so the room closes when you go.':
    'No hay nadie más, así que la sala se cierra cuando salgas.',
  'Leave, {name} hosts': 'Salir, {name} queda al mando',
  'Leave and close it': 'Salir y cerrarla',
  Stay: 'Quedarme',
  'Close for everyone': 'Cerrar para todos',
  'Added to the queue. Someone else picks what plays.':
    'Añadido a la cola. Otra persona elige qué se reproduce.',
  'Could not reach the room': 'No se pudo conectar con la sala',
  "Replace the room's queue with this?":
    '¿Reemplazar la cola de la sala con esto?',
  'There are things waiting in it.': 'Hay cosas esperando en ella.',
  'Replace queue': 'Reemplazar cola',
  'Keep queue': 'Conservar cola',
  'Could not restore the order': 'No se pudo restaurar el orden',
  'Could not undo that': 'No se pudo deshacer',
  'Take out {title}?': '¿Quitar {title}?',
  '{name} added it.': 'Lo añadió {name}.',
  'Take out': 'Quitar',
  'Removed from the queue': 'Quitado de la cola',
  "Clear the room's queue?": '¿Vaciar la cola de la sala?',
  '{count} thing goes, for everyone.':
    'Se quitará {count} elemento para todos.',
  '{count} things go, for everyone.':
    'Se quitarán {count} elementos para todos.',
  'Room queue cleared': 'Cola de la sala vaciada',
  'Your queue did not come along': 'Tu cola no vino contigo',
}
