#!/bin/zsh
cd "$(dirname "$0")"

if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js não encontrado. Instale com: brew install node  (ou baixe em https://nodejs.org)"
  read -k 1 "?Pressione qualquer tecla para fechar..."
  exit 1
fi

echo "Conferindo dependências..."
npm install --no-audit --no-fund || { read -k 1 "?Falhou. Pressione qualquer tecla para fechar..."; exit 1; }

echo "Abrindo o Tonic em http://localhost:5173 (feche esta janela para parar)"
npm run dev -- --open
