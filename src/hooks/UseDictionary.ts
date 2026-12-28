import { useEffect, useState } from 'react'

import { loadDictionary, type PronouncingDictionary } from '@/services/dictionary'

interface UseDictionaryReturn {
  dictionary: PronouncingDictionary | null
  isLoading: boolean
  error: string | null
}

const useDictionary = (): UseDictionaryReturn => {
  const [dictionary, setDictionary] = useState<PronouncingDictionary | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isActive = true
    loadDictionary()
      .then((loaded) => isActive && setDictionary(loaded))
      .catch(() => isActive && setError('Não foi possível carregar o dicionário de pronúncia.'))
    return () => {
      isActive = false
    }
  }, [])

  return { dictionary, isLoading: !dictionary && !error, error }
}

export default useDictionary
