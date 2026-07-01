import { createClient } from '@supabase/supabase-js'

// Your Supabase project credentials.
// The publishable key is safe to expose in the browser — Row Level Security protects the data.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://jvxarquncunczdviphou.supabase.co'
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_dsg7yYda0z5NmWUp-XJ6LA_LVcgVJnm'

export const supabase = createClient(supabaseUrl, supabasePublishableKey)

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
