export const DUEL_TITLE = 'Show Me What It Costs';
export const DUEL_AUDIO = '/assets/duel/audio/master.mp3';

export const duelScenes = [
  { title: 'The Upgrade', motif: 'NODE  /  REACT', lines: [
    'Quit stalling. Get Node up to date.',
    'Update on schedule, keep it current.',
    'Run the latest React with it.',
    'I want a date, not “someday.”',
  ] },
  { title: 'The Hold', motif: 'LTS  /  PEER DEPS', lines: [
    'Patch the LTS we run today.',
    'Which tools support that Node release?',
    'Check React against its peer deps.',
    'Name the teams that can’t upgrade.',
  ] },
  { title: 'The Cost of Waiting', motif: 'END OF SUPPORT', lines: [
    'You call each risk a reason to wait.',
    'Old code can lose its support.',
    'Share deps; stop shipping copies.',
    'We can move one step at a time.',
  ] },
  { title: 'The Cost of Moving', motif: 'TWO RELEASE LINES', lines: [
    'You say “one step.” Which apps move?',
    'Who patches both lines in between?',
    'How long can those builds coexist?',
    'Show me the end date, not the pitch.',
  ] },
  { title: 'One Fix', motif: 'TREE SHAKING', lines: [
    'Share one provider. Ship one fix.',
    'Shake the tree; cut dead weight.',
    'Show bundle bytes before we ship.',
    'I’ll prove the savings in a build.',
  ] },
  { title: 'The Price of Sharing', motif: 'BUNDLE SIZE  /  MFE', lines: [
    'One shared version can break a peer.',
    'Can each MFE roll back alone?',
    'An export list can’t prove a byte.',
    'Show each team’s shipped bundle size.',
  ] },
  { title: 'Raise the Floor', motif: 'MINIMUM VERSION', lines: [
    'Raise the floor. Let something move.',
    'If all can stall, we never ship.',
    'Pick dates, track Node, then React.',
    'I’m done with “soon” as our plan.',
  ] },
  { title: 'Leave a Way Back', motif: 'PILOT  /  ROLLBACK', lines: [
    'Which teams does that floor leave behind?',
    'Put owners next to every change.',
    'If tests pass, let one team go.',
    'Then name the rollback if it breaks.',
  ] },
];

export const duelSpanish = [
  'Deja de dar largas. Actualiza Node.', 'Ponle un calendario y mantenlo al día.', 'Mete también la última versión de React.', 'Quiero una fecha, no un «algún día».',
  'Parchea el LTS que usamos hoy.', '¿Qué herramientas soportan esa versión de Node?', 'Comprueba las dependencias peer de React.', 'Dime qué equipos no pueden actualizar.',
  'Para ti, cada riesgo es una excusa para esperar.', 'El código viejo puede quedarse sin soporte.', 'Comparte dependencias. Deja de enviar copias.', 'Podemos avanzar paso a paso.',
  'Dices «un paso». ¿Qué aplicaciones se mueven?', '¿Quién parchea ambas ramas mientras tanto?', '¿Cuánto pueden coexistir esas builds?', 'Dame la fecha de cierre. Ahórrate el discurso.',
  'Comparte un provider. Publica un solo arreglo.', 'Haz tree shaking. Quita el peso muerto.', 'Enséñame los bytes del bundle antes de publicar.', 'Te demuestro el ahorro con una build.',
  'Una versión compartida puede romper una dependencia.', '¿Cada MFE puede revertir el cambio por su cuenta?', 'Una lista de exports no demuestra cuánto pesa.', 'Enséñame cuánto pesa el bundle de cada equipo.',
  'Sube el mínimo. Que se mueva algo.', 'Si todos pueden frenarlo, nunca publicamos.', 'Pon fechas. Primero Node, luego React.', 'Se acabó el «pronto» como plan.',
  '¿A qué equipos dejas atrás con ese mínimo?', 'Pon un responsable a cada cambio.', 'Si pasan las pruebas, que empiece un equipo.', 'Y dime cómo volvemos atrás si falla.',
];
