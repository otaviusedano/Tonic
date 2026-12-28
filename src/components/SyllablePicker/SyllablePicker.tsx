import type { PhoneticSyllable } from '@/types/pronunciation'
import { phoneToIpa } from '@/utils/arpabet'
import { syllableToIpa } from '@/utils/describeWord'
import { describePose } from '@/utils/mouthPoses'
import Icon from '@/components/Icon/Icon'
import styles from './SyllablePicker.module.css'

interface SyllablePickerProps {
  syllables: PhoneticSyllable[]
  written: string[] | null
  selectedSyllable: number | null
  selectedPhone: number | null
  playingSyllable: number | null
  onPlaySyllable: (index: number) => void
  onSelectPhone: (index: number) => void
  canVoiceSyllables: boolean
}

const SyllablePicker = ({
  syllables,
  written,
  selectedSyllable,
  selectedPhone,
  playingSyllable,
  onPlaySyllable,
  onSelectPhone,
  canVoiceSyllables,
}: SyllablePickerProps) => {
  const syllable = selectedSyllable !== null ? syllables[selectedSyllable] : null
  const phone = syllable && selectedPhone !== null ? syllable.phones[selectedPhone] : null
  const tips = phone ? describePose(phone.symbol) : []

  return (
    <section className={styles.picker} aria-label="Sílabas">
      <p className={styles.title}>Toque numa sílaba para ouvir e ver a boca</p>
      <div className={styles.syllables}>
        {syllables.map((item, index) => (
          <button
            key={index}
            type="button"
            className={[
              styles.syllable,
              item.stress === 1 ? styles.stressed : '',
              selectedSyllable === index ? styles.selected : '',
              playingSyllable === index ? styles.playing : '',
            ].join(' ')}
            onClick={() => onPlaySyllable(index)}
            aria-pressed={selectedSyllable === index}
          >
            <span className={styles.text}>{written ? written[index] : syllableToIpa(item)}</span>
            <span className={styles.ipa}>/{syllableToIpa(item)}/</span>
            <Icon name={playingSyllable === index ? 'stop' : 'speaker'} size={16} />
          </button>
        ))}
      </div>

      {!canVoiceSyllables && (
        <p className={styles.note}>
          O som de uma sílaba sozinha só sai com a voz neural. Com a clássica, a boca mostra os movimentos sem áudio.
        </p>
      )}

      {syllable && (
        <div className={styles.detail}>
          <p className={styles.label}>Sons desta sílaba: toque em um para ver a posição</p>
          <div className={styles.phones}>
            {syllable.phones.map((item, index) => (
              <button
                key={index}
                type="button"
                className={selectedPhone === index ? styles.phoneActive : styles.phone}
                onClick={() => onSelectPhone(index)}
                aria-pressed={selectedPhone === index}
              >
                /{phoneToIpa(item)}/
              </button>
            ))}
          </div>
          {phone && tips.length > 0 && (
            <ul className={styles.tips}>
              {tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

export default SyllablePicker
