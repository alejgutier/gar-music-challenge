// Eight half-beats at a steady tempo. The numbers specify the clap onsets.
export const rhythmPatterns = [
  [0, 2, 3, 6],
  [0, 1, 4, 6],
  [0, 3, 4, 7],
  [0, 2, 5, 6, 7],
  [0, 1, 3, 4, 6],
  [0, 2, 4, 5, 7],
  [0, 3, 5, 6, 7],
  [0, 1, 3, 5, 6],
] as const;

export const rhythmPrompt =
  "Escuchen el ritmo. Cuando aparezca «Repitan con palmas», el primer equipo que lo copie correctamente gana.";
