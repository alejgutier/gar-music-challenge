import { bonusPoints, bonusTurns, singingPrompt } from "./singing";
import type { Round } from "./types";

export const roundBriefs: Record<
  Round,
  { instruction: string; results: string }
> = {
  1: {
    instruction:
      "Escuchen el fragmento. Escriban el título y el intérprete en una hoja.",
    results: "Recoge una hoja por equipo. Título +2, intérprete +1.",
  },
  2: {
    instruction: "Escriban en una hoja el título, el intérprete y el año exacto.",
    results:
      "Recoge una hoja por equipo. Cada dato correcto suma 1 punto. Puedes excluir el año.",
  },
  3: {
    instruction: "Escuchen hasta el corte y escriban en una hoja la frase que sigue.",
    results: "Compara cada hoja con la frase revelada. Frase correcta +3.",
  },
  4: {
    instruction: "Digan el título en voz alta. Gana el primer equipo que acierte.",
    results:
      "Marca al primer equipo que acierte. Las pistas valen 3, 2 y 1 punto, en ese orden.",
  },
  5: {
    instruction: singingPrompt,
    results: `Marca al primer equipo que cante dos fragmentos válidos. +${bonusPoints} por vuelta, en ${bonusTurns} vueltas.`,
  },
};
