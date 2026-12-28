import Icon from '@/components/Icon/Icon'
import styles from './MethodNote.module.css'

const MethodNote = () => (
  <details className={styles.note}>
    <summary>
      <Icon name="info" size={18} /> Como a nota é calculada
    </summary>
    <ul>
      <li>
        <strong>Referência:</strong> fonemas e sílaba tônica do <em>CMU Pronouncing Dictionary</em>, dicionário de
        pronúncia do inglês norte-americano (134 mil+ palavras). Quando uma palavra tem mais de uma pronúncia
        registrada, vale a que mais se aproxima da sua.
      </li>
      <li>
        <strong>Sua fala:</strong> o reconhecimento de voz do navegador (configurado em en-US) transcreve o que você
        disse; a transcrição é convertida em fonemas pelo mesmo dicionário.
      </li>
      <li>
        <strong>Nota:</strong> fonemas da referência alinhados aos seus (distância de Levenshtein). Nota = fonemas
        corretos ÷ (fonemas da referência + sons extras).
      </li>
      <li>
        <strong>Sílabas:</strong> contagem e tônica vêm do CMUdict; divisão fonética pelo princípio do ataque máximo;
        divisão escrita pelos padrões de hifenização en-US do TeX, exibida só quando bate com a contagem do CMUdict.
      </li>
      <li>
        <strong>Voz neural (padrão):</strong> Kokoro-82M, voz americana af_heart (Apache 2.0), rodando no seu
        navegador. Ela fala a partir dos fonemas do CMUdict e informa quanto dura cada fonema, que é o que move a
        boca. Baixa cerca de 93 MB na primeira vez.
      </li>
      <li>
        <strong>Voz clássica:</strong> palavras soltas tocam uma gravação humana com sotaque dos EUA do Wikimedia
        Commons quando existe; frases usam a melhor voz en-US do sistema. Aqui o tempo da boca é estimado.
      </li>
      <li>
        <strong>Tradução:</strong> Translator API do Chrome/Edge ou, nos outros navegadores, o modelo OPUS-MT
        (Helsinki-NLP), sempre no próprio computador. Embaixo de cada palavra fica a tradução dela isolada; o sentido só
        aparece quando cinco traduções com a palavra marcada concordam com a tradução da frase inteira. Expressões e
        falsos cognatos vêm de um glossário próprio.
      </li>
      <li>
        <strong>Limite:</strong> a nota mede o que o reconhecedor entendeu, não o som em si. Sotaque, ritmo e
        entonação que não mudam a transcrição não afetam a nota.
      </li>
    </ul>
  </details>
)

export default MethodNote
