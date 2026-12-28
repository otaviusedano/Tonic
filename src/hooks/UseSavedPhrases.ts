import { useSyncExternalStore } from 'react'

import { getSavedPhrases, subscribeSavedPhrases } from '@/services/savedPhrases'

const useSavedPhrases = () => useSyncExternalStore(subscribeSavedPhrases, getSavedPhrases)

export default useSavedPhrases
