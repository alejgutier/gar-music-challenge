import { useState } from "react";
import { Shuffle, Disc3, Users } from "lucide-react";
import { draw } from "../game/engine";
import type { StudioProps } from "./shared";
export function Teams({ g, edit, error }: StudioProps) {
  const [text, setText] = useState(g.people.join("\n")),
    [n, setN] = useState<number | null>(null);
  const names = text
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean),
    size = n ?? Math.max(1, Math.ceil(names.length / 5)),
    locked = !!g.started;
  return (
    <div className="pane">
      <div className="kicker">
        <Users /> PRODUCCIÓN
      </div>
      <h2>Equipos e integrantes</h2>
      <div className="columns">
        <div>
          <label>
            Participantes, uno por línea
            <textarea
              disabled={locked}
              rows={9}
              value={text}
              placeholder={"Alejandra\nAndrés\nCamila"}
              onChange={(e) => {
                const value = e.target.value;
                setText(value);
                edit((s) => {
                  s.people = value
                    .split("\n")
                    .map((p) => p.trim())
                    .filter(Boolean);
                });
              }}
            />
          </label>
          <label>
            Número de equipos
            <input
              type="number"
              min="1"
              max={names.length || 1}
              value={size}
              disabled={locked}
              onChange={(e) =>
                setN(e.target.value ? Number(e.target.value) : null)
              }
            />
          </label>
          {!locked &&
            g.teams.length > 0 &&
            JSON.stringify([...names].sort()) !==
              JSON.stringify(g.teams.flatMap((t) => t.members).sort()) && (
              <p>Vuelve a sortear para aplicar la lista actualizada.</p>
            )}
          <p>
            {names.length} participantes · Recomendación:{" "}
            {Math.max(1, Math.ceil(names.length / 5))} equipos
          </p>
          <button
            className="primary"
            disabled={locked}
            onClick={() => {
              if (
                new Set(
                  names.map((x) => x.normalize("NFC").toLocaleLowerCase()),
                ).size !== names.length
              )
                return error(
                  "Hay nombres duplicados. Diferéncialos antes del sorteo.",
                );
              edit((s) => {
                s.teams = draw(names, size);
                s.people = names;
              });
            }}
          >
            <Shuffle /> Sortear equipos
          </button>
        </div>
        <div>
          {g.teams.map((t) => (
            <fieldset key={t.id}>
              <legend>
                <Disc3 color={t.color} /> {t.name}
              </legend>
              <div className="row">
                <label>
                  Nombre
                  <input
                    value={t.name}
                    onChange={(e) =>
                      edit((s) => {
                        s.teams.find((v) => v.id === t.id)!.name =
                          e.target.value;
                      })
                    }
                  />
                </label>
                <label>
                  Color
                  <input
                    type="color"
                    value={t.color}
                    onChange={(e) =>
                      edit((s) => {
                        s.teams.find((v) => v.id === t.id)!.color =
                          e.target.value;
                      })
                    }
                  />
                </label>
              </div>
              <label>
                Capitán
                <select
                  value={t.captain}
                  onChange={(e) =>
                    edit((s) => {
                      s.teams.find((v) => v.id === t.id)!.captain =
                        e.target.value;
                    })
                  }
                >
                  {t.members.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
              {t.members.map((p) => (
                <label className="assign" key={p}>
                  {p}
                  <select
                    aria-label={"Equipo de " + p}
                    disabled={locked}
                    value={t.id}
                    onChange={(e) =>
                      edit((s) => {
                        const from = s.teams.find((v) => v.id === t.id)!,
                          to = s.teams.find((v) => v.id === e.target.value)!;
                        if (from.members.length === 1)
                          throw Error("Cada equipo necesita un integrante.");
                        from.members = from.members.filter((x) => x !== p);
                        if (from.captain === p) from.captain = from.members[0];
                        to.members.push(p);
                      })
                    }
                  >
                    {g.teams.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </div>
    </div>
  );
}
