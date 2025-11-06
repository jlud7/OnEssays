import { createClient } from '@supabase/supabase-js'

// Your Supabase project credentials
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://qxokfcjursuafzdyxdgs.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF4b2tmY2p1cnN1YWZ6ZHl4ZGdzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA2MzE2MTYsImV4cCI6MjA3NjIwNzYxNn0.KjvWf7hhaC25g7q63dNV2cKOxSyQUxXSK2twHtANhTg'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database helper functions
export const auth = {
  signUp: async (email, password) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    })
    return { data, error }
  },

  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    return { data, error }
  },

  signInWithGoogle: async () => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    })
    return { data, error }
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut()
    return { error }
  },

  getUser: () => {
    return supabase.auth.getUser()
  },

  onAuthStateChange: (callback) => {
    return supabase.auth.onAuthStateChange(callback)
  }
}

export const essays = {
  // Get all essays for the current user
  getAll: async () => {
    const { data, error } = await supabase
      .from('essays')
      .select('*')
      .order('updated_at', { ascending: false })
    return { data, error }
  },

  // Create a new essay
  create: async (essay) => {
    const { data, error } = await supabase
      .from('essays')
      .insert([essay])
      .select()
    return { data, error }
  },

  // Update an existing essay
  update: async (id, updates) => {
    const { data, error } = await supabase
      .from('essays')
      .update(updates)
      .eq('id', id)
      .select()
    return { data, error }
  },

  // Delete an essay
  delete: async (id) => {
    const { error } = await supabase
      .from('essays')
      .delete()
      .eq('id', id)
    return { error }
  },

  // Subscribe to real-time changes
  subscribe: (callback) => {
    return supabase
      .channel('essays')
      .on('postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'essays'
        },
        callback
      )
      .subscribe()
  }
}

export const versions = {
  // Get all versions for an essay
  getAll: async (essayId) => {
    const { data, error } = await supabase
      .from('essay_versions')
      .select('*')
      .eq('essay_id', essayId)
      .order('version_number', { ascending: false })
    return { data, error }
  },

  // Get a specific version
  getOne: async (versionId) => {
    const { data, error } = await supabase
      .from('essay_versions')
      .select('*')
      .eq('id', versionId)
      .single()
    return { data, error }
  }
}
