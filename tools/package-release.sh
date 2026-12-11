#!/usr/bin/env sh
# Builds release/fithub-<version>.tar.gz : the server, the built React app and a start guide.
# Run `npm run build` first so that client/dist exists.
set -eu

VERSION=$(node -p "require('./package.json').version")
NAME="fithub-${VERSION}"
OUT="release/${NAME}"

[ -d client/dist ] || { echo "client/dist is missing - run 'npm run build' first" >&2; exit 1; }

rm -rf release
mkdir -p "${OUT}/server" "${OUT}/client"
cp -r server/src server/package.json server/.env.example "${OUT}/server/"
cp -r client/dist "${OUT}/client/dist"
cp README.md LICENSE "${OUT}/"

cat > "${OUT}/RUN.txt" <<TXT
FitHub ${VERSION}

1. Install Node.js 20.19 or newer and start MongoDB (or get a MongoDB Atlas connection string).
2. cd server
3. cp .env.example .env     (set MONGODB_URI and a long random JWT_SECRET)
4. npm install --omit=dev
5. NODE_ENV=production node src/index.js
6. Open http://localhost:5000

Optional demo data: node src/seed/seed.js
TXT

tar -czf "release/${NAME}.tar.gz" -C release "${NAME}"
echo "Created release/${NAME}.tar.gz"
