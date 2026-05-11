import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'

export function useFields({ activeOnly = true } = {}) {
  const [fields, setFields] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadFields = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('field_definitions')
      .select('*')
      .order('display_order', { ascending: true })
    if (activeOnly) query = query.eq('is_active', true)
    const { data, error } = await query
    if (error) setError(error.message)
    else {
      setError('')
      setFields(data || [])
    }
    setLoading(false)
  }, [activeOnly])

  useEffect(() => { loadFields() }, [loadFields])

  return { fields, loading, error, reload: loadFields }
}
