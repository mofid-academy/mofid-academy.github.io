set -e
node_modules/.bin/tsc --noEmit
node_modules/.bin/tailwindcss -i style.css --content './components/ui/*.tsx' --minify -o ../track.css
node_modules/.bin/esbuild main.tsx --bundle --minify --outfile=../track.js
