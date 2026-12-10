import { expect, it } from "vitest";
import { parseVideoLink } from "./youtubeLink";
it("normaliza enlaces y conserva el inicio compartido", () => {
  const video = "M7lc1UVf-VE";
  for (const link of [
    "https://youtu.be/" + video + "?t=1m3s",
    "https://www.youtube.com/watch?v=" + video + "&t=63",
  ])
    expect(parseVideoLink(link)).toEqual({
      id: video,
      url: "https://www.youtube.com/watch?v=" + video,
      seconds: 63,
    });
  for (const link of [
    "https://www.youtube.com.ejemplo.org/watch?v=" + video,
    "https://youtube.com/playlist?list=xx",
    "archivo.mp3",
    "https://youtu.be/x",
  ])
    expect(() => parseVideoLink(link)).toThrow();
});
