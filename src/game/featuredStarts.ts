// Entradas en la línea de tiempo del video de cada ficha. Los cortes de
// la ronda de letra mantienen la marca que separa pregunta y respuesta.
export const featuredStarts: Record<string, number> = {
  "01": 53.6,
  "02": 95,
  "03": 47,
  "05": 19,
  "08": 39,
  "09": 52.7,
  "10": 26,
  "11": 35.8,
  "12": 40.8,
  "13": 24.4,
  "14": 12.6,
  "15": 23.2,
  "16": 9.5,
  "17": 0.6,
  "18": 36,
  "19": 96,
  "20": 49.2,
  "21": 28,
  "22": 109,
  "23": 18,
  "24": 29.5,
  "27": 0.9,
  "28": 26.3,
  "30": 2,
  "31": 16,
  "32": 16,
};

// Ajustes de los cortes originales tras reproducir las publicaciones en la cabina.
export const reviewedCues: Record<
  string,
  | {
      start?: number;
      levelLengths?: readonly [number, number, number];
      revealLength?: number;
    }
  | undefined
> = {
  "01": { start: 36.2 },
  "02": { start: 35.7 },
  "03": { start: 45.4 },
  "04": { start: 40.6 },
  "07": { start: 44.3 },
  "09": { start: 10.9 },
  "12": { revealLength: 3.3 },
  "19": { start: 20.2 },
  "20": { start: 11.75 },
  "22": { start: 12.4 },
  "29": { start: 18.5 },
};

type Passages = {
  starts: readonly [number, number, number];
  lengths: readonly [number, number, number];
};

// The levels progress from a short interlude to a more distinctive passage
// and finish with the recognizable instrumental opening.
export const instrumentalClues: Record<
  string,
  | (Passages & {
      previous: readonly Passages[];
      title: string;
      hints: readonly [string, string];
    })
  | undefined
> = {
  "16": {
    title: "Daniela",
    starts: [150.4, 79.5, 15.55],
    lengths: [4.5, 6.2, 8.5],
    previous: [
      { starts: [24.65, 21.1, 15.55], lengths: [2.15, 3.25, 5.25] },
      { starts: [22.1, 18.2, 15.55], lengths: [4.5, 8, 11.4] },
    ],
    hints: ["El título es un nombre de mujer.", "El nombre empieza por D."],
  },
  "17": {
    title: "Tabaco y ron",
    starts: [193.4, 69.4, 0.65],
    lengths: [4.4, 5.5, 8],
    previous: [
      { starts: [6.15, 24.05, 0.65], lengths: [2.65, 4.65, 5.2] },
      { starts: [3.75, 24.05, 0.65], lengths: [4.8, 6.75, 8.35] },
    ],
    hints: [
      "El título junta dos cosas de una parranda.",
      "Una se fuma y la otra se bebe.",
    ],
  },
  "18": {
    title: "La víspera de Año Nuevo",
    starts: [72.5, 38.7, 0.7],
    lengths: [4.5, 6.2, 8.6],
    previous: [
      { starts: [7.4, 37.2, 0.7], lengths: [3.25, 5.2, 6.4] },
      { starts: [4.25, 37.2, 0.7], lengths: [5.2, 7, 10.15] },
    ],
    hints: [
      "El título se refiere a la última noche de diciembre.",
      "Busca cómo se llama el día anterior a una celebración.",
    ],
  },
  "19": {
    title: "Bella es la Navidad",
    starts: [238, 98.6, 22.3],
    lengths: [4.5, 6.5, 7.8],
    previous: [
      { starts: [28.5, 25.55, 21.45], lengths: [1.9, 2.7, 3.85] },
      { starts: [26.1, 23.8, 21.45], lengths: [4, 6.55, 9] },
    ],
    hints: [
      "El título celebra una fiesta de diciembre.",
      "Es un elogio a la Navidad y empieza por un adjetivo.",
    ],
  },
  "22": {
    title: "Grito vagabundo",
    starts: [109.6, 56.3, 12.7],
    lengths: [4.5, 6.2, 8.5],
    previous: [
      { starts: [22.1, 18.1, 12.7], lengths: [2.45, 3.7, 5.1] },
      { starts: [18.6, 16.1, 12.7], lengths: [5, 8.3, 12] },
    ],
    hints: [
      "El título junta un sonido con la idea de andar errante.",
      "La primera palabra es lo que sale cuando alzas mucho la voz.",
    ],
  },
  "26": {
    title: "La piragua",
    starts: [156.7, 79.3, 5.35],
    lengths: [3.8, 5.8, 6.9],
    previous: [
      { starts: [156.7, 79.3, 4.35], lengths: [3.8, 5.8, 7.9] },
      { starts: [11.55, 8.35, 4.35], lengths: [1.8, 2.9, 3.75] },
    ],
    hints: [
      "La historia recorre pueblos del río Magdalena.",
      "El título es el nombre de una embarcación tradicional.",
    ],
  },
  "29": {
    title: "Año Nuevo",
    starts: [118.4, 19.1, 0.75],
    lengths: [4.5, 6.25, 8.1],
    previous: [
      { starts: [18.8, 8.25, 0.75], lengths: [3.25, 3.85, 7.25] },
      { starts: [17.8, 9.5, 0.75], lengths: [4.9, 7.6, 11.35] },
    ],
    hints: [
      "La canción celebra un cambio de calendario.",
      "El título tiene dos palabras y nombra lo que empieza el primero de enero.",
    ],
  },
  "30": {
    title: "Parranda de Navidad",
    starts: [108.6, 155, 1.65],
    lengths: [4.35, 5.4, 8.35],
    previous: [
      { starts: [15.2, 9.45, 1.65], lengths: [3.7, 5.45, 7.55] },
      { starts: [13.9, 8.3, 1.65], lengths: [5.3, 8.6, 11.85] },
    ],
    hints: [
      "El título describe una reunión festiva de diciembre.",
      "La primera palabra también significa juerga.",
    ],
  },
};
