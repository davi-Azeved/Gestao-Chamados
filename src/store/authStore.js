import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { supabase } from '../lib/supabase'

const ADMIN_EMAIL = 'davviazz@gmail.com'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          console.log('[AUTH] Iniciando signInWithPassword...')
          const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password
          })

          if (error) {
            console.error('[AUTH] Erro no signInWithPassword:', error)
            throw error
          }

          console.log('[AUTH] Login com sucesso, dados:', data)

          // Set user basic info first
          set({ 
            user: data.user, 
            isAuthenticated: true, 
            isLoading: false 
          })

          // Aguarda sincronização mas não deixa que um erro nela trave o login
          console.log('[AUTH] Iniciando syncSession (checkSession)...')
          try {
             await get().checkSession()
             console.log('[AUTH] checkSession finalizado')
          } catch (syncError) {
             console.error('[AUTH] Erro durante a sincronização inicial (ignorado para não travar):', syncError)
          }

          return { success: true }
        } catch (error) {
          console.error('[AUTH] Erro capturado no catch final do login:', error)
          set({ isLoading: false, error: error.message })
          return { success: false, message: error.message || 'Erro ao realizar login.' }
        }
      },

      logout: async () => {
        // Mudamos o estado para deslogado primeiro para o app reagir na hora
        set({ 
          user: null, 
          profile: null, 
          isAuthenticated: false, 
          isLoading: false 
        })

        // Destruição de todos os dados do navegador
        try {
          Object.keys(localStorage).forEach(key => {
            if (key.includes('supabase') || key.includes('nsg')) {
              localStorage.removeItem(key)
            }
          })
          Object.keys(sessionStorage).forEach(key => {
            sessionStorage.removeItem(key)
          })
          localStorage.clear()
          sessionStorage.clear()
          
          const cookies = document.cookie.split(";")
          for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i]
            const eqPos = cookie.indexOf("=")
            const name = eqPos > -1 ? cookie.substring(0, eqPos) : cookie
            document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/"
          }
        } catch (e) {
          console.warn('Erro na limpeza profunda:', e)
        }

        // Tenta avisar o servidor
        supabase.auth.signOut().catch(() => {})

        // Força recarregamento
        window.location.replace('/login')
      },

      checkSession: async () => {
        try {
          console.log('[SYNC] Iniciando validação de sessão...')
          const { data: { session }, error: sessionError } = await supabase.auth.getSession()
          
          if (sessionError) throw sessionError

          if (!session) {
            console.log('[SYNC] Nenhuma sessão ativa encontrada.')
            set({ isAuthenticated: false, isLoading: false })
            return
          }

          // Se já temos a sessão, buscamos/sync o perfil
          console.log('[SYNC] Buscando perfil do usuário: ', session.user.id)
          const { data: profile, error: profileErr } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle()

          if (profileErr) {
            console.error('[SYNC] Erro ao buscar perfil (talvez RLS?):', profileErr.message)
            // Se houver erro de RLS (ou recursão infinita), não impedimos o login básico
          }

          const isMainAdmin = session.user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
          const targetRole = isMainAdmin ? 'admin' : 'engineer'

          let finalProfile = profile

          // Somente tenta inserir se o profile retornou vazio e não foi um erro crashante
          if (!profile && !profileErr) {
            console.log('[SYNC] Perfil não existe, tentando criar com cargo:', targetRole)
            const { data: newProfile, error: insertErr } = await supabase
                .from('profiles')
                .insert([{ 
                  id: session.user.id, 
                  full_name: session.user.email.split('@')[0],
                  role: targetRole
                }])
                .select()
                .single()
            
            if (insertErr) {
               console.error('[SYNC] Erro ao tentar inserir perfil:', insertErr.message)
            } else {
               finalProfile = newProfile
               console.log('[SYNC] Perfil recém-criado com sucesso.')
            }
          } else if (profile && isMainAdmin && profile.role !== 'admin') {
            console.log('[SYNC] Atualizando cargo do admin principal...')
            const { data: updatedProfile, error: updateErr } = await supabase
                .from('profiles')
                .update({ role: 'admin' })
                .eq('id', session.user.id)
                .select()
                .single()
            if (updateErr) {
                console.error('[SYNC] Erro ao atualizar prioridade do admin:', updateErr.message)
            } else if (updatedProfile) {
                finalProfile = updatedProfile
            }
          }
          
          set({ 
            user: session.user, 
            profile: finalProfile || profile || { role: isMainAdmin ? 'admin' : 'engineer' }, // Fallback básico
            isAuthenticated: true, 
            isLoading: false 
          })

          // Atualizar last_seen_at de forma silenciosa (fire and forget)
          supabase
            .from('profiles')
            .update({ last_seen_at: new Date().toISOString() })
            .eq('id', session.user.id)
            .then(({ error }) => {
              if (error) console.warn('[SYNC] last_seen_at update skipped:', error.message)
            })

          console.log('[SYNC] Sincronização concluída.')
        } catch (error) {
          console.error('[SYNC] Erro total no sync de sessão:', error)
          set({ isLoading: false })
          throw error
        }
      }
    }),
    {
      name: 'nsg-auth',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ user: state.user, profile: state.profile, isAuthenticated: state.isAuthenticated }),
    }
  )
)
