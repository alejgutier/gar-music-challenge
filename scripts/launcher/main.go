// GAR sirve la aplicación compilada y abre la cabina en el navegador.
package main

import (
	"embed"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

//go:embed dist
var files embed.FS

const address = "127.0.0.1:4285"
const url = "http://" + address + "/"

func existingCabin() bool {
	client := http.Client{Timeout: 2 * time.Second}
	response, err := client.Get(url)
	if err != nil {
		return false
	}
	defer response.Body.Close()
	body, err := io.ReadAll(io.LimitReader(response.Body, 4096))
	return err == nil && strings.Contains(string(body), "<title>GAR Music Challenge")
}

func openCabin() {
	var command *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		command = exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", "rundll32.exe"), "url.dll,FileProtocolHandler", url)
	case "darwin":
		command = exec.Command("/usr/bin/open", url)
	default:
		command = exec.Command("xdg-open", url)
	}
	if err := command.Run(); err != nil {
		fmt.Println("Abre esta dirección en el navegador:", url)
	}
}

func serve(noBrowser bool) error {
	listener, err := net.Listen("tcp4", address)
	if err != nil {
		if !existingCabin() {
			return fmt.Errorf("el puerto 4285 está ocupado. Cierra el programa que lo utiliza y vuelve a iniciar")
		}
		fmt.Println("La cabina de GAR ya está abierta en", url)
		if !noBrowser {
			openCabin()
		}
		return nil
	}
	defer listener.Close()
	dist, err := fs.Sub(files, "dist")
	if err != nil {
		return err
	}
	static := http.FileServerFS(dist)
	server := http.Server{
		ReadHeaderTimeout: 5 * time.Second,
		Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path == "/" || strings.HasSuffix(r.URL.Path, ".html") || r.URL.Path == "/sw.js" {
				w.Header().Set("Cache-Control", "no-cache")
			}
			static.ServeHTTP(w, r)
		}),
	}
	fmt.Println("GAR Music Challenge ·", url)
	fmt.Println("Mantén esta ventana abierta durante el concurso. Ctrl+C para cerrar.")
	if !noBrowser {
		go openCabin()
	}
	return server.Serve(listener)
}

func main() {
	noBrowser := flag.Bool("sin-navegador", false, "sirve la aplicación sin abrir el navegador")
	flag.Parse()
	if err := serve(*noBrowser); err != nil {
		fmt.Fprintln(os.Stderr, "No se pudo abrir GAR:", err)
		if !*noBrowser && runtime.GOOS == "windows" {
			fmt.Print("Pulsa Enter para cerrar.")
			fmt.Scanln()
		}
		os.Exit(1)
	}
}
