// Each cue belongs to this specific YouTube upload. Times are seconds on its timeline.
export type Recording = {
  video: string;
  version: string;
  start: number;
  cut?: number;
  artist?: string;
  source?: string;
};
export const recordings: Record<string, Recording> = {
  "01": {
    video: "8XKWCugA5LQ",
    version: "Audio de Discos Fuentes · Rodolfo Aicardi con Los Hispanos",
    start: 2,
  },
  "02": {
    video: "W3epmwVU8Sk",
    version: "Audio de Discos Fuentes · Los Corraleros de Majagual",
    start: 1.5,
  },
  "03": {
    video: "X9dPCLioWMo",
    version: "Pastor López · audio del distribuidor",
    start: 1,
  },
  "04": {
    video: "eMO5FcPm4Ys",
    version: "Rodolfo Aicardi · audio del distribuidor",
    start: 1.5,
  },
  "05": {
    video: "72JtAWsmeNA",
    version: "Billo’s Caracas Boys · voz de Cheo García",
    start: 1,
  },
  "06": {
    video: "W069xaYzf2o",
    version: "Videoclip oficial · Ryan Castro «Richy» y SOG",
    start: 42,
    artist: "Ryan Castro y SOG",
  },
  "07": {
    video: "sQsdk68VAFc",
    version: "Grabación de estudio · Alcolirykoz",
    start: 47,
  },
  "08": {
    video: "c3Jj_Dz5CLw",
    version: "Aniversario 25 Años · fonograma de Kanora Records",
    start: 28,
  },
  "09": {
    video: "1ps-QIAtBe4",
    version: "Colección de Éxitos, Vol. 1 · Los 50 de Joselito",
    start: 26,
  },
  "10": {
    video: "Vk3wjfJDHcU",
    version: "Guayacán Orquesta · A verso y golpe",
    start: 51,
  },
  "11": {
    video: "HhFm8wCDm8s",
    version: "Audio de Discos Fuentes · Armando Hernández con El Combo Caribe",
    start: 39,
  },
  "12": {
    video: "rLW8rJUFUno",
    version: "Diomedes Díaz con Juancho Rois · Sony Music",
    start: 47.8,
    cut: 56.35,
  },
  "13": {
    video: "N-7wMQwpjWE",
    version: "Tony Camargo · RCA Records",
    start: 31.8,
    cut: 41.25,
  },
  "14": {
    video: "A9B1tEw8pdY",
    version: "Audio de Discos Fuentes · Rodolfo Aicardi con Los Hispanos",
    start: 18.8,
    cut: 26.7,
  },
  "15": {
    video: "ALKabDn8meM",
    version: "Diomedes Díaz con Colacho Mendoza · Sony Music",
    start: 26.8,
    cut: 37.85,
  },
  "16": {
    video: "gHnicIEs8fY",
    version: "Rodolfo Aicardi con Los Hispanos · audio del distribuidor",
    start: 6,
  },
  "17": {
    video: "WScy9U2UtSg",
    version: "Rodolfo Aicardi con La Típica RA7 · audio de Discos Fuentes",
    start: 2.5,
    artist: "Rodolfo Aicardi y La Típica RA7",
  },
  "18": {
    video: "d3ZfwY21suM",
    version: "Guillermo Buitrago · audio de Discos Fuentes",
    start: 40,
  },
  "19": {
    video: "YLjGoiOi8ac",
    version: "Grupo Niche · No Hay Quinto Malo · Codiscos",
    start: 232,
  },
  "20": {
    video: "ocU2Ygsi3FM",
    version: "Cinco pa’ las 12 · Néstor Zavarce · Sony Music Latin",
    start: 4.5,
  },
  "21": {
    video: "xI8s5eihefA",
    version: "Rodolfo Aicardi con Los Hispanos · audio del distribuidor",
    start: 1.5,
  },
  "22": {
    video: "tAZhmyY-BiE",
    version: "Pedro Salcedo y su Orquesta · voz de Wilson Choperena",
    start: 81.7,
  },
  "23": {
    video: "cgVZWNsyiAs",
    version: "Diomedes Díaz · grabación de estudio",
    start: 23.9,
    cut: 32.65,
  },
  "24": {
    video: "28pLCTA3chA",
    version: "Pastor López · grabación de estudio",
    start: 2,
  },
  "25": {
    video: "8bcNCsoZV7g",
    version: "Darío Gómez · audio de Discos Dago distribuido por ONErpm",
    start: 13.1,
  },
  "26": {
    video: "jQ9Y1uqTrhw",
    version: "Gabriel Romero con Los Black Stars · audio de Discos Fuentes",
    start: 11.55,
  },
  "27": {
    video: "Xutm-of1kjk",
    version: "Los Diablitos · audio de Codiscos",
    start: 4.8,
    cut: 14.65,
  },
  "28": {
    video: "BzkDz8oIj6o",
    version: "Nelson y sus Estrellas · video de letra del canal oficial",
    start: 33.8,
    cut: 40.8,
  },
  "29": {
    video: "TJw3I8LI_jk",
    version: "Billo’s Caracas Boys · voz de Cheo García",
    start: 111,
  },
  "30": {
    video: "YRsDY-OMvSw",
    version: "Rodolfo Aicardi con La Típica RA7 · audio de Discos Fuentes",
    start: 123.2,
  },
  "31": {
    video: "KDIsc1d_ytQ",
    version: "Binomio de Oro · audio de Codiscos",
    start: 20.4,
    cut: 30.82,
  },
  "32": {
    video: "1O1S039pk2Q",
    version:
      "Los 30 Mejores · Codiscos · voz de Gustavo Quintero con Los Graduados",
    start: 1.5,
    artist: "Gustavo Quintero y Los Graduados",
  },
  "33": {
    video: "EALW_KofAWE",
    version: "Video de Codiscos · Los Caporales del Magdalena",
    start: 11,
  },
  "34": {
    video: "2iImZjCHRfc",
    version: "Los Corraleros de Majagual · audio de Discos Fuentes",
    start: 17.1,
  },
  "35": {
    video: "4XctaL5aHPg",
    version: "The Latin Brothers · voz de Píper Pimienta · Discos Fuentes",
    start: 15.6,
  },
  "36": {
    video: "bkptbdUkVok",
    version:
      "Fruko, El Grande · voz de Wilson «Saoko» Manyoma · Discos Fuentes, 1975",
    source: "https://discosfuentes.com.co/artists/fruko_y_sus_tesos/",
    start: 14.1,
  },
  "37": {
    video: "xC-oRMeWd3I",
    version: "La Tierra del Olvido · Gaira Música Local, 1995",
    source:
      "https://carlosvives.com/carlos-vives-celebra-los-30-anos-de-la-tierra-del-olvido/",
    start: 8,
  },
  "38": {
    video: "zcPTjryvxJM",
    version: "Joe Arroyo y La Verdad · audio de Discos Fuentes",
    start: 17.55,
    cut: 34.05,
  },
  "39": {
    video: "V153dci3AQQ",
    version: "Asalto Navideño · audio oficial de Fania Records",
    start: 28.5,
    cut: 47.35,
  },
};
