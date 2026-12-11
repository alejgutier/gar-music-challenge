# GAR Music Challenge · Christmas Edition 2026

**Diferentes generaciones. Una misma frecuencia.** Concurso musical local para los Viernes de GAR, con cabina privada, pantalla de proyección y cinco rondas. La quinta, Palabra cantada, tiene cinco vueltas de cuatro puntos cada una. La instalación está pensada para dos presentadores que comparten un equipo.

## Abrir el concurso

En **Windows**, usa Python 3.9 o posterior y abre [Descargas para Windows](https://github.com/alejgutier/gar-music-challenge/tree/descargas). Puedes extraer el ZIP o reconstruir la aplicación desde el TXT Kadabra con `py -3 .\kadabra_build.py`. Después abre PowerShell en la carpeta de la aplicación y ejecuta `py -3 .\iniciar.py`. La [guía de Windows](WINDOWS.md) explica ambos recorridos y cómo trasladar una sesión.

En **macOS**, la edición compilada para Python se abre con **Iniciar.command** o `python3 iniciar.py`. Necesita Python 3.

Para trabajar desde el código, utiliza Node.js 22.12 o posterior y npm:

```sh
npm ci
npm run build
npm start
```

Para desarrollo con recarga automática, usa `npm run dev`. Usa siempre la misma dirección, puerto, navegador y perfil para recuperar la sesión del evento. Las fuentes, ilustraciones y código se sirven desde el propio equipo. Tras la primera carga de producción, un service worker guarda los archivos de la interfaz para uso sin red.

## Preparar el viernes

1. En **Equipos**, pega los nombres uno por línea, elige la cantidad y pulsa **Sortear equipos**. Puedes editar colores, capitanes e integrantes.
2. En **Sesión**, puedes seleccionar Clásica (24), Extendida (selección editable) o Completa (36). Ajusta animaciones, sonido y atajos. Puedes cargar el afiche, la ambientación y un recurso para el momento Doom. En **Estudio**, usa **Poner «Ojitos hechiceros»** para repetir un fragmento de espera a volumen bajo. Se apaga al comenzar el concurso.
3. **Repertorio** incluye 36 grabaciones de YouTube con sus fragmentos preparados. «Ojitos hechiceros» viene activa en **Esto me suena** al abrir la cabina. Cada ficha muestra la grabación y sus tiempos. El concurso acepta 2008 para *A punta e’ copa*.
4. Abre **Pantalla pública** desde la cabina y proyecta o comparte **solo esa ventana** por Teams. En Teams incluye el sonido del equipo para compartir el audio que emite la cabina. Las ventanas se comunican por BroadcastChannel en el mismo navegador, perfil y origen. La pantalla pública ofrece pantalla completa en la esquina inferior derecha.
5. En **Estudio**, revisa el diagnóstico. Para música que reproducirás desde otro equipo, activa explícitamente el modo manual. **Ensayo** abre otra sesión con almacenamiento y proyección independientes. El primer ensayo toma los equipos, la configuración y el repertorio disponibles en la sesión oficial.
6. **Comenzar concurso** presenta primero los equipos. Abre la ronda y pulsa **Comenzar pregunta**. El fragmento se reproduce y abre el tiempo de respuesta al llegar al corte. Con música externa, pulsa el botón cuando los equipos puedan responder.

El [listado de grabaciones y tiempos](REPERTORIO.md) recoge las 36 preguntas.

## Reproducir desde YouTube

Pulsa **Comenzar pregunta** para reproducir desde la entrada preparada. En modo **Manual**, los videos preparados encadenan sus pasajes y los repiten hasta que pulses **Abrir respuestas**. Los archivos locales y los enlaces personalizados se reproducen desde la entrada hasta su fin. **Pausar pista** y **Reanudar pista** conservan el punto de reproducción. Si la pista termina sola, el reloj queda a la espera. Antes de reproducir puedes elegir **Duración de la pista → Corte automático** para usar los tiempos del repertorio, de unos 40 a 45 segundos en identificación. La cabina recuerda tu elección.

En **Esto me suena**, la primera pista usa un instrumental breve. La segunda trae un verso reconocible y una pista escrita. La tercera usa la melodía principal o un pasaje del coro y añade una pista más directa junto al intérprete. Los cortes se prepararon para evitar el título en el audio. El modo Manual repite la pista hasta que marques al equipo que acertó o pases a la siguiente pista. Con corte automático suena tres veces y el reloj se abre al terminar el fragmento. Los tiempos están en **Repertorio**. **No olvides la letra** abre el reloj al cortar justo antes de la frase. Usa **Repetir preludio** o **R** antes de revelar para escuchar el mismo pasaje y volver a abrir el reloj completo. La pista y el reloj siguen su curso al mostrar el marcador. Con el reloj abierto, pulsa **Saltar espera y puntuar** para pasar directamente a los resultados. Si el reloj ya cerró, usa **Revelar y puntuar**. La frase correcta aparece en la proyección y en la guía del conductor. Puedes editarla desde **Repertorio**. Los botones de puntuación aparecen al revelar la frase. Pulsa **Escuchar continuación** si quieres oír la respuesta desde el punto donde se detuvo la pista. También puedes puntuar mientras suena. El repertorio clásico de la ronda incluye Cariñito, Los sabanales, Las cuatro fiestas, El año viejo, El Niño Dios y Aires de Navidad.

En **Repertorio**, pega el enlace en **Enlace de YouTube** y pulsa **Usar enlace**. Si el enlace trae un instante de inicio, se copia al fragmento. **Probar video en la cabina privada** abre el reproductor integrado para revisar el corte.

Para jugar con archivos locales, deja desactivado **Sesión → Permitir video de YouTube en la cabina**. Si solo hay un enlace para la pregunta, puedes pulsar **Usar audio externo**. El reloj espera a que pulses **Abrir respuestas**. Si el conductor dispone de una pantalla privada, **Activar YouTube en la cabina privada** habilita el reproductor integrado para la partida. Comparte con los equipos únicamente **Pantalla pública**. Si el navegador pide interacción, pulsa **Activar sonido y reproducir** en el reproductor integrado.

Puedes usar **Asociar respaldo local** para guardar la misma versión de la grabación con los mismos tiempos de corte. Si el corte se traba, la cabina reintenta desde el último segundo reproducido. Si YouTube sigue sin funcionar, la cabina usa el respaldo local cuando está asociado. En corte automático, el reloj de respuesta empieza cuando termina la música. **Reintentar** y **Usar audio externo** siguen disponibles para el conductor.

## Dirigir y puntuar

La **Guía privada del conductor** muestra la solución de cada pregunta desde la cabina. Incluye el título, el intérprete, el año de referencia, la frase pendiente o la palabra del reto final, según la ronda. Puedes ocultarla con un clic. La pantalla pública revela la respuesta cuando corresponde.

En **La máquina del tiempo**, registra el año que dijo el equipo en **Año respondido**. Ese punto se suma solo si coincide con el año exacto del repertorio. **Título e intérprete** otorga sus dos puntos cuando el año falta o es incorrecto.

La **Escaleta del concurso** trae un guion para leer antes de cada ronda y un recordatorio de cómo registrar los resultados. En las primeras tres rondas, el capitán entrega una respuesta escrita por equipo al cerrar el tiempo. Para cerrar antes de tiempo, usa **Cerrar y revelar** en las rondas 1 y 2 y **Saltar espera y puntuar** en la 3. Si el reloj ya llegó a cero, pulsa **Revelar y puntuar**. Elige un resultado por equipo. En la primera ronda, por ejemplo, **Ambos +3** suma tres puntos. Mientras quedan equipos pendientes puedes corregir el resultado y cada equipo muestra sus puntos de la pregunta y su total. Si publicas al cierre de ronda, **En pantalla** indica el saldo visible al público.

En **Esto me suena**, los capitanes dicen el título en voz alta. Pulsa el botón del primer equipo que acierte, incluso mientras suena el fragmento. La app detiene la pista y el reloj, revela el título y registra 3, 2 o 1 punto según la pista. Si nadie acierta, pasa a la siguiente pista o pulsa **Revelar sin acierto** después de la tercera. Tras la última canción, **Mostrar clasificación** abre el marcador de cierre.

Para corregir el último resultado, usa **Revisar última puntuación** antes de avanzar. En **Sesión** puedes sumar o restar un ajuste justificado. También puedes omitir una pregunta o sustituirla en preparación.

- **Compacto.** Durante las preguntas aparece una banda con puesto, color, nombre y puntuación. Puedes desactivarla desde Marcador.
- **Completo.** Pulsa **M** o **Mostrar marcador** para abrir la clasificación. Vuelve a pulsar para regresar al mismo punto. El cronómetro y la reproducción del reto se suspenden mientras consultas la tabla. Se muestran los puntos de la última ronda cerrada, el cambio de puesto respecto a la publicación anterior, la distancia al líder y los empates. Al cerrar cada ronda el marcador queda fijo. **Continuar a la siguiente ronda** es la acción que permite avanzar.
- **Ronda 5.** Tras la última clasificación de canciones, pulsa **Abrir Palabra cantada**. Los equipos juegan cinco vueltas con palabras distintas. **Mostrar palabra** da 20 segundos para pensar en dos canciones diferentes de Navidad o fin de año. Valen villancicos y la palabra debe oírse en ambos fragmentos. Cuando aparezca **¡A cantar!**, da el turno al primer equipo que levante la mano. Selecciona al primero que cante dos fragmentos válidos para darle cuatro puntos y pasar de vuelta. Si nadie acierta, elige **Sin ganador**. Puedes cambiar la palabra antes de mostrarla. La clasificación se abre al terminar la quinta vuelta.
- **Final.** Pulsa **Presentar podio** cuando haya un único líder. Si el primer lugar queda empatado, pulsa **Jugar desempate**. Solo los líderes compiten con una palabra nueva y el ganador ocupa el primer lugar con los mismos puntos. Palabra cantada funciona sin internet.

Los atajos predeterminados incluyen espacio para reproducir o pausar, **R** para repetir, flechas para avanzar o retroceder cuando corresponda, **M** para el marcador, **D** para Doom y **F** para pantalla completa. Los campos de escritura conservan el uso normal del teclado. Los dos presentadores pueden repartirse el control musical y la validación en una misma cabina.

## Recuperación y resultados

IndexedDB guarda las acciones, respuestas, puntuaciones y archivos locales. Una recarga recupera la pregunta y los puntos. Si había un fragmento en reproducción, vuelve a **Preparación** para que el presentador decida cuándo repetirlo. Un cronómetro que venció con la ventana cerrada vuelve bloqueado.

**Reiniciar partida**, disponible arriba en la cabina y en Sesión, pide confirmar el alcance. **Reiniciar con la misma preparación** pone a cero el concurso y conserva equipos, repertorio, audios y ajustes. **Restablecer todo** recupera el catálogo original y la configuración inicial. El botón actúa sobre la sesión que tienes abierta, oficial o de ensayo.

**Sesión → Guardar copia** exporta configuración, metadatos y resultados en JSON. Los archivos de audio, afiches y videos permanecen en el navegador. Para migrar de equipo restaura el JSON y vuelve a asociar los archivos originales. **Resultados JSON** incluye clasificación, evolución de puntos, rondas, aciertos y duración. **Resultados CSV** genera una fila por equipo para Excel. El borrado de los datos del navegador elimina la sesión y sus archivos locales.

## Arquitectura y pruebas

React, TypeScript estricto, Vite, Tailwind, Motion y Lucide. El estado global se modifica mediante transacciones sobre una copia de la sesión. El motor en `src/game` mantiene el historial de puntuación, la máquina de estados y las reglas de desempate. `src/media` administra recursos y reproducción por segmentos. `src/stage/public.ts` construye el mensaje que recibe la proyección. `src/studio` contiene los controles privados.

```sh
npm test
npm run build
npx playwright install chromium
npm run e2e
```

Vitest cubre los límites de años, los tres niveles y el desempate, idempotencia, recuperación, pausas y clasificación. Playwright recorre las cinco rondas y el desempate, sincroniza dos ventanas, prueba un archivo WAV sintético, verifica el ensayo independiente y recarga el podio sin red. El archivo de prueba se genera en memoria. El repertorio distribuido contiene únicamente metadatos.

La portada de vinilo y micrófono se creó con ImageGen para este proyecto. Su descripción de producción se conserva en `public/portada.txt`.


## Construir la edición para Windows

Con Node.js y Python 3, ejecuta `npm ci`, `npm run build` y `python3 scripts/package_windows.py`. En Windows puedes usar `py -3 scripts/package_windows.py` para el último paso. El ZIP, el TXT Kadabra y el decodificador quedan en `entrega/`. El paquete incluye la aplicación compilada y sus archivos de inicio.
