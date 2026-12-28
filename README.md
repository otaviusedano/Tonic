# Tonic · Prática livre

Treino de pronúncia do inglês norte-americano. Você digita ou fala uma palavra ou frase, vê as sílabas e a transcrição fonética, ouve a pronúncia de referência e repete quantas vezes quiser. Cada tentativa recebe uma nota de 0 a 100%.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # testes da lógica de sílabas e pontuação
npm run build
```

O microfone exige **Chrome, Edge ou Safari** (Web Speech API) e `localhost` ou HTTPS. O Firefox não tem reconhecimento de voz, então lá só funcionam as sílabas e o botão Ouvir. No Mac, navegadores WebKit que não são o Safari (como o Search) só reconhecem a fala com o **Ditado** ligado em Ajustes do Sistema → Teclado.

## Publicação

O site fica em <https://otaviusedano.github.io/Tonic/>. Cada push na `main` roda lint, testes e build e publica no GitHub Pages (`.github/workflows/deploy.yml`).

- O endereço base `/Tonic/` está em `vite.config.ts`; mude lá se o repositório trocar de nome.
- O GitHub Pages não aceita cabeçalhos próprios. Fora do iPhone e do iPad, `public/isolation-sw.js` acrescenta COOP/COEP para a voz neural usar vários núcleos; sem isso ela roda em um núcleo só, cerca de duas vezes mais devagar. Como a política é `require-corp`, todo arquivo de outro site precisa ser pedido com CORS (`crossorigin`); a fonte Satoshi é baixada por `src/services/fonts.ts` por causa disso.
- No Android, a sua voz não é gravada durante a tentativa, porque o microfone costuma servir a um só recurso por vez e a nota tem prioridade. No iPhone e no iPad, a gravação para se o reconhecimento não ouvir nada (`utils/micSharing.ts`).
- Salvos e notas ficam em cada navegador; não passam de um aparelho para outro.

## Fontes de dados (nada inventado)

| O quê | Fonte |
|---|---|
| Fonemas, sílaba tônica e número de sílabas | [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict) (pacote `cmu-pronouncing-dictionary`, 134 mil+ palavras, inglês dos EUA) |
| Conversão para IPA | Tabela padrão ARPABET → IPA |
| Divisão fonética das sílabas | Princípio do ataque máximo, com os ataques permitidos no inglês |
| Divisão escrita das sílabas | Padrões de hifenização en-US do TeX (pacote `hyphen`, algoritmo de Liang), exibida só quando bate com a contagem do CMUdict |
| **Voz neural** (padrão) | [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), voz americana `af_heart`, licença Apache 2.0. Roda dentro do navegador, lê os fonemas do CMUdict e devolve a duração de cada um. Baixa cerca de 93 MB do Hugging Face na primeira vez e depois fica em cache |
| Voz clássica: palavras soltas | Gravações humanas com sotaque dos EUA no Wikimedia Commons (`File:En-us-<palavra>.ogg`, as mesmas do Wiktionary), com crédito ao arquivo |
| Voz clássica: frases | A melhor voz `en-US` instalada no navegador/sistema (dá para escolher outra) |
| Tipografia | [Satoshi](https://www.fontshare.com/fonts/satoshi) (Fontshare, licença livre); Noto Sans para os símbolos IPA |
| Movimento da boca | Ilustração própria: uma posição típica para cada um dos 39 fonemas (`utils/mouthPoses.ts`). Com a voz neural, segue a duração real dos fonemas; com a clássica, o tempo é estimado |
| Tradução | [Translator API](https://developer.chrome.com/docs/ai/translator-api) do Chrome (138+) e do Edge (148+) para computador. Nos outros navegadores (Safari e navegadores WebKit, Firefox), ou quando a API não responde em 3 s, usa o [OPUS-MT en-ROMANCE](https://huggingface.co/Helsinki-NLP/opus-mt-en-ROMANCE) (Helsinki-NLP, CC-BY 4.0, versão 8 bits `Xenova/opus-mt-en-ROMANCE`, cerca de 115 MB), que roda dentro do navegador. Nos dois casos o texto não sai deste computador; o download acontece uma vez. Expressões idiomáticas e falsos cognatos que ela erra têm um glossário próprio em `utils/expressions.ts` |
| Transcrição da sua fala | Web Speech API com `lang = en-US` |
| Sua própria voz | Gravada com `MediaRecorder` junto com o reconhecimento e tocada antes da nota. Fica só na memória do navegador e some ao recarregar a página |

## Como a nota é calculada

1. A frase-alvo vira uma sequência de fonemas pelo CMUdict. Se a palavra tem mais de uma pronúncia registrada, vale a que mais se aproxima da sua.
2. O que o reconhecedor entendeu passa pelo mesmo dicionário e também vira fonemas.
3. As duas sequências são alinhadas pela distância de Levenshtein. **Nota = fonemas corretos ÷ (fonemas da referência + sons extras)**. Cada palavra também recebe a própria nota.

Limite: a nota mede o que o reconhecedor entendeu, não o som em si. Sotaque, ritmo e entonação que não mudam a transcrição não afetam a nota. Para avaliar acusticamente seria preciso um modelo de avaliação de pronúncia (por exemplo, Azure Pronunciation Assessment), que exige conta e chave de API.

## Salvos

O botão **Salvar**, abaixo do campo de texto, guarda a palavra ou frase na pasta **Salvos** (menu do topo). Cada card mostra a última nota e a melhor, tem Ouvir com velocidade Normal ou Devagar, e abre a frase com as sílabas, o áudio e a gravação. As notas se atualizam a cada nova tentativa.

Tudo fica no `localStorage` deste navegador (chave `tonic.saved-phrases`): texto, data e notas. A gravação da sua voz nunca é salva. Limpar os dados do navegador apaga a pasta.

## Tradução

A frase traduzida aparece em letra pequena abaixo das sílabas, e cada card de palavra mostra, ainda menor, a tradução da palavra isolada (falsos cognatos usam o glossário). Nos cards da pasta Salvos, a tradução fica embaixo da frase. Ao abrir uma palavra, mostra o sentido dela **naquela frase**. Para isso, o app traduz a frase com a palavra marcada de cinco jeitos e só aceita um sentido que também esteja na tradução da frase inteira (`utils/translation.ts`). Sem acordo, mostra a frase traduzida em vez de arriscar.

## Interface

- **Celular:** uma coluna, com Ouvir e Repetir fixos embaixo.
- **Desktop (a partir de 960 px):** grade Bento que ocupa a janela, definida em `FreePractice.module.css` e `SavedPhrases.module.css`.
- **Temas claro e escuro:** segue o sistema até você escolher no botão do topo. As cores ficam em `src/styles/tokens.css`.
- **Apóstrofos:** contrações digitadas sem apóstrofo são corrigidas (`Im` → `I'm`, `dont` → `don't`). As que também são outra palavra (`its`, `were`, `ill`) dependem das palavras vizinhas; as regras estão em `src/utils/contractions.ts`.

## Vozes

A voz de referência fala sozinha em três momentos: quando você termina de falar uma frase no microfone do campo de texto, depois da sua gravação em **Repetir** (para comparar) e quando você toca em uma palavra. Dentro da palavra, cada sílaba toca ao ser tocada.

O botão na tela inicial troca entre a voz neural e a clássica, e a escolha fica salva. Enquanto a neural baixa, ou quando uma palavra não está no CMUdict, toca a clássica.

A voz neural leva cerca de 2 s para gerar uma frase. Para o Ouvir tocar na hora, o app gera o áudio em segundo plano assim que você para de digitar (a frase na velocidade escolhida, depois cada palavra, depois a frase nas outras velocidades) e guarda os últimos 60 áudios na memória (`services/neuralVoice.ts`). Na pasta Salvos, prepara os 10 primeiros cards. Um clique passa na frente do que está sendo preparado.

Se o motor cair ou ficar em silêncio, ele reinicia sozinho (até duas vezes em cinco minutos) e, enquanto isso, a frase sai na voz clássica. O botão **Reparar voz**, no topo da página, faz isso à mão: reinicia o motor e a saída de som e, se os arquivos salvos não abrirem, baixa a voz de novo. Um ponto vermelho no botão avisa que o motor desistiu (`services/neuralVoice.ts`, `services/audioOutput.ts`).

Os cabeçalhos COOP/COEP em `vite.config.ts` deixam a voz neural usar vários núcleos do processador. Eles precisam ir também nas respostas 304: sem isso, o WebKit recusa o worker guardado em cache e a voz só carrega na primeira visita. No site publicado, quem faz isso é o service worker (veja Publicação); sem eles funciona, só mais devagar.

O modelo é o `onnx-community/Kokoro-82M-v1.0-ONNX-timestamped` (8 bits), que tem os mesmos pesos do Kokoro v1.0 e devolve a duração de cada fonema. Os fonemas do CMUdict são convertidos para a notação Misaki americana, a que o Kokoro usa (`utils/kokoroPhonemes.ts`).

## Estrutura

```
src/
├── components/   # UI (WordCard, PracticeControls, WordPracticeSheet…)
├── hooks/        # UseSpeechRecognition, UsePronouncer, UsePracticeSession…
├── pages/        # FreePractice (prática livre) e SavedPhrases (pasta de salvos)
├── services/     # dicionário CMU (lazy), voz neural (worker) e gravações do Commons
├── styles/       # tokens de design e reset
├── types/
└── utils/        # sílabas, IPA, alinhamento, pontuação (+ testes)
```
# Tonic
# Tonic
# Tonic
