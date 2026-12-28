import styles from './PhraseIdeas.module.css'

const IDEAS = ["I'm on my way", 'Could you help me?', 'I thought about it', "It's a beautiful day"]

interface PhraseIdeasProps {
  onPick: (phrase: string) => void
}

const PhraseIdeas = ({ onPick }: PhraseIdeasProps) => (
  <div className={styles.ideas}>
    {IDEAS.map((idea) => (
      <button key={idea} type="button" className={styles.idea} onClick={() => onPick(idea)} lang="en">
        {idea}
      </button>
    ))}
  </div>
)

export default PhraseIdeas
