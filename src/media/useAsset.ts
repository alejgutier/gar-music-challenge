import { useState, useEffect } from "react";
import { getAsset } from "../game/storage";
export function useAsset(key: string) {
  const [src, set] = useState("");
  useEffect(() => {
    let live = true,
      url = "";
    set("");
    if (key)
      void getAsset(key)
        .then((b) => {
          if (b && live) {
            url = URL.createObjectURL(b);
            set(url);
          }
        })
        .catch(() => {});
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key]);
  return src;
}
