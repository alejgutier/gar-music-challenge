export function wavFixture(duration: number) {
  // Señal sintética corta para comprobar el reproductor y la persistencia de blobs.
  const rate = 8000,
    samples = rate * duration,
    wav = Buffer.alloc(44 + samples * 2);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++)
    wav.writeInt16LE(
      Math.round(1800 * Math.sin((i * 2 * Math.PI * 220) / rate)),
      44 + i * 2,
    );
  return { name: "senal-de-prueba.wav", mimeType: "audio/wav", buffer: wav };
}
