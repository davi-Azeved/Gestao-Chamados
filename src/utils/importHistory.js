/**
 * importHistory.js — Histórico de importações via localStorage
 *
 * Armazena os últimos MAX_RECORDS registros de importação no localStorage do
 * navegador. Isso é suficiente para a versão atual (dados locais por sessão).
 *
 * TODO (futuro): migrar para persistência no backend (ex: tabela Supabase
 * `import_history` por usuário) para histórico multi-dispositivo e auditoria.
 */

const STORAGE_KEY = 'nsg-import-history'
const MAX_RECORDS = 10

/**
 * @returns {Array} List of import history records (newest first)
 */
export function getHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

/**
 * @param {{ fileName: string, importedAt: string, total: number, bases: number, valorTotal: number }} entry
 */
export function addToHistory(entry) {
  try {
    const current = getHistory()
    const updated = [entry, ...current].slice(0, MAX_RECORDS)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // localStorage unavailable — silently ignore
  }
}

export function clearHistory() {
  localStorage.removeItem(STORAGE_KEY)
}

/**
 * Remove a specific entry by its timestamp
 * @param {string} importedAt 
 */
export function removeFromHistory(importedAt) {
  try {
    const current = getHistory()
    const updated = current.filter(entry => entry.importedAt !== importedAt)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {
    //
  }
}
