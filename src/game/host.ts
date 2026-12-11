import { useCallback, useEffect, useRef, useState } from "react";
import { fresh, removeRetiredRecordings, restoreSingingFinal } from "./engine";
import {
  prepareExistingSongs,
  prepareLineup,
  prepareRepertoireReplacements,
  prepareScoringRepertoire,
} from "./catalog";
import type { Game } from "./types";
import { readGame, saveGame } from "./storage";
import { channelName, publicState } from "../stage/public";
export function useHost(practice: boolean) {
  const [g, set] = useState<Game | null>(null),
    [err, error] = useState(""),
    [saved, status] = useState("Cargando sesión"),
    [connected, connect] = useState(false);
  const ref = useRef<Game | null>(null),
    chain = useRef(Promise.resolve()),
    ch = useRef<BroadcastChannel | null>(null),
    seen = useRef(0);
  const key = practice ? "ensayo" : "oficial";
  useEffect(() => {
    let live = true,
      release: () => void = () => {};
    const load = async () => {
      let game = await readGame(key);
      if (!game) {
        game = fresh();
        if (practice) {
          const official = await readGame("oficial");
          if (official) {
            game.songs = official.songs;
            game.teams = official.teams;
            game.people = official.people;
            game.settings = official.settings;
            game.mode = official.mode;
            game.manual = official.manual;
          }
        }
      }
      if (!live) return;
      const replaced = prepareRepertoireReplacements(game.songs, game);
      const prepared = prepareExistingSongs(game.songs);
      const migrated = prepareScoringRepertoire(game.songs, game.mode, game);
      const retired = removeRetiredRecordings(game);
      const restored = restoreSingingFinal(game);
      const rearranged = !game.started && prepareLineup(game.songs, game.mode);
      if (prepared || rearranged || migrated || retired || restored || replaced) {
        await saveGame(key, game);
        if (!live) return;
      }
      if (game.phase === "playing") {
        game.phase = "ready";
        game.resumePhase = null;
      }
      if (game.round === 3 && game.resumePhase) {
        game.resumePhase = null;
        if (game.phase === "answer")
          game.deadline = Date.now() + game.remaining;
      }
      if (game.deadline && game.deadline <= Date.now()) {
        game.phase = "locked";
        game.deadline = null;
        game.remaining = 0;
      }
      ref.current = game;
      set(game);
      status("Sesión local");
    };
    const init = async () => {
      if (navigator.locks) {
        await navigator.locks.request(
          "gar-host-" + key,
          { ifAvailable: true },
          async (lock) => {
            if (!lock) {
              if (live)
                error("Ya hay un panel de control abierto para esta sesión.");
              return;
            }
            await load();
            if (live)
              await new Promise<void>((r) => {
                release = r;
              });
          },
        );
      } else await load();
    };
    void init().catch(() =>
      error(
        "No se pudo abrir la sesión local. Comprueba el almacenamiento del navegador.",
      ),
    );
    const channel = new BroadcastChannel(channelName(practice));
    ch.current = channel;
    channel.onmessage = (e) => {
      if (e.data.type === "hello" && ref.current) {
        seen.current = Date.now();
        connect(true);
        channel.postMessage({ type: "view", view: publicState(ref.current) });
      }
    };
    const i = setInterval(
      () => connect(Date.now() - seen.current < 5500),
      2500,
    );
    return () => {
      live = false;
      release();
      ref.current = null;
      ch.current = null;
      clearInterval(i);
      channel.close();
    };
  }, [key, practice]);
  const edit = useCallback(
    (f: (draft: Game) => void) => {
      const old = ref.current;
      if (!old) return;
      try {
        const next = structuredClone(old);
        f(next);
        error("");
        ref.current = next;
        set(next);
        ch.current?.postMessage({ type: "view", view: publicState(next) });
        status("Guardando…");
        chain.current = chain.current
          .then(() => saveGame(key, next))
          .then(() => {
            if (ref.current === next) status("Guardado local");
          })
          .catch(() => {
            status("Error al guardar");
            error("No se pudo guardar. Exporta una copia desde Sesión.");
          });
      } catch (e) {
        error(e instanceof Error ? e.message : "No se pudo aplicar el cambio.");
      }
    },
    [key],
  );
  return { g, edit, ref, err, error, saved, connected };
}
