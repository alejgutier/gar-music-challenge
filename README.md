# Iniciar GAR Music Challenge en Windows

Descarga los archivos desde [Descargas para Windows](https://github.com/alejgutier/gar-music-challenge/tree/descargas). En el repositorio privado, abre el archivo que necesites y pulsa **Download raw file**.

## Requisito

Necesitas Python 3.9 o posterior. Para comprobarlo, abre PowerShell y escribe `py -3 --version`. Si el equipo no reconoce `py`, prueba `python --version`. Si falta, obtén [Python para Windows](https://www.python.org/downloads/windows/) o usa la versión aprobada para tu PC.

## Opción 1 · ZIP

1. Descarga **GAR-Music-Challenge-Windows.zip**.
2. Haz clic derecho sobre el ZIP, elige **Extraer todo** y abre la carpeta **GAR Music Challenge**.

## Opción 2 · TXT Kadabra

1. Guarda **GAR_Music_Challenge_KADABRA.txt** y **kadabra_build.py** en la misma carpeta. Conserva los nombres y las extensiones.
2. Abre PowerShell en esa carpeta y ejecuta:

   ```powershell
   py -3 .\kadabra_build.py
   ```

   Si usas `python`, ejecuta `python .\kadabra_build.py`. El builder comprueba el SHA-256 de cada archivo, crea una carpeta nueva llamada **GAR Music Challenge** y deja listos los archivos de la aplicación. Para usar otra carpeta, indica el destino como segundo argumento, por ejemplo `py -3 .\kadabra_build.py .\GAR_Music_Challenge_KADABRA.txt ".\GAR nuevo"`.

## Abrir la cabina

Dentro de **GAR Music Challenge**, escribe `powershell` en la barra de direcciones del Explorador y pulsa Enter. En PowerShell, ejecuta:

```powershell
py -3 .\iniciar.py
```

Si tu instalación de Python usa el comando `python`, ejecuta `python .\iniciar.py`. Mantén abierta la terminal durante el concurso. La cabina se abre en **http://127.0.0.1:4285/**.

- Pulsa **Pantalla pública** y mueve esa ventana a la segunda pantalla. Usa **Ensayo** para comprobar el audio y los altavoces.
- Para las canciones de YouTube, usa una conexión a internet y habilita el reproductor en la cabina privada. Las cinco vueltas de **Palabra cantada** funcionan sin conexión.
- Usa el mismo navegador y perfil durante el concurso. Para trasladar tu preparación desde otro equipo, exporta **Sesión → Guardar copia** e importa **Sesión → Restaurar copia**. Vuelve a asociar los respaldos de audio locales.
