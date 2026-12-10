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
  "25": 42.5,
  "26": 132,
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
  "26": { start: 4.8, levelLengths: [6, 7, 8] },
  "29": { start: 18.5 },
};

// Start times and lengths are paired with the original YouTube publications.
export const instrumentalClues: Record<
  string,
  | {
      starts: readonly [number, number, number];
      lengths: readonly [number, number, number];
    }
  | undefined
> = {
  "16": { starts: [22.1, 18.2, 15.55], lengths: [4.5, 8, 11.4] },
  "17": { starts: [3.75, 24.05, 0.65], lengths: [4.8, 6.75, 8.35] },
  "18": { starts: [4.25, 37.2, 0.7], lengths: [5.2, 7, 10.15] },
  "19": { starts: [26.1, 23.8, 21.45], lengths: [4, 6.55, 9] },
  "22": { starts: [18.6, 16.1, 12.7], lengths: [5, 8.3, 12] },
  "26": { starts: [6.45, 4.75, 3.7], lengths: [4.7, 6.5, 8.3] },
  "29": { starts: [17.8, 9.5, 0.75], lengths: [4.9, 7.9, 11.35] },
  "30": { starts: [13.9, 8.3, 1.65], lengths: [5.3, 8.6, 11.85] },
};
