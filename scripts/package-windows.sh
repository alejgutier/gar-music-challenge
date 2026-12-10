#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
go_bin=$(command -v go)
go_root=$("$go_bin" env GOROOT)
output="$PWD/entrega"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

npm run build
mkdir -p "$output"
cp scripts/launcher/main.go "$stage/"
cp -R dist "$stage/"
mkdir "$stage/GAR Music Challenge"
cp WINDOWS.md "$stage/GAR Music Challenge/LEEME.md"
cp -R public/licencias "$stage/GAR Music Challenge/"
cp public/portada.txt "$stage/GAR Music Challenge/licencias/portada.txt"
cp "$go_root/LICENSE" "$stage/GAR Music Challenge/licencias/go.txt"

for arch in amd64 arm64; do
  case "$arch" in
    amd64) package=GAR-Music-Challenge-Windows-x64.zip ;;
    arm64) package=GAR-Music-Challenge-Windows-ARM64.zip ;;
  esac
  (
    cd "$stage"
    CGO_ENABLED=0 GOOS=windows GOARCH="$arch" "$go_bin" build -trimpath -ldflags="-s -w" -o "GAR Music Challenge/Iniciar GAR.exe" main.go
    zip -q -r "$package" "GAR Music Challenge"
  )
  mv "$stage/$package" "$output/$package"
done
