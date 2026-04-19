import fs from 'fs'

let content = fs.readFileSync('src/index.css', 'utf-8')

content = content.replace(/(:root\s*\{)([^}]+)(\})/, (match, open, vars, close) => {
  return open + `
    --bg-primary: #0B0F1A;
    --bg-secondary: #131A2B;
    --bg-card: #1C253D;
    --bg-card-hover: #252F4A;
    --accent: #3B82F6;
    --accent-light: #60A5FA;
    --accent-dark: #1D4ED8;
    --success: #10B981;
    --warning: #F59E0B;
    --danger: #EF4444;
    --text-primary: #F8FAFC;
    --text-muted: #94A3B8;
    --text-subtle: #64748B;
    --border: rgba(255, 255, 255, 0.08);
    --border-light: rgba(255, 255, 255, 0.12);
    
    --sidebar-bg: var(--bg-secondary);
    --sidebar-text: var(--text-muted);
    --sidebar-text-hover: var(--text-primary);
    --sidebar-active: rgba(59, 130, 246, 0.15);
    
    --topbar-bg: var(--bg-secondary);
    --topbar-border: var(--border);
    --topbar-shadow: none;
    
    --card-shadow: none;
    
    --table-row-odd: transparent;
    --table-row-even: rgba(255,255,255,0.02);
    
    --input-bg: var(--bg-card);
    --input-border: var(--border);
    --input-focus: var(--accent);
  ` + close
})

content = content.replace(/(\[data-theme="light"\]\s*\{)([^}]+)(\})/, (match, open, vars, close) => {
  return open + `
    --bg-primary: #DDE5F0;
    --bg-secondary: #C8D6EA;
    --bg-card: #FFFFFF;
    --bg-card-hover: #F8FAFC;
    --text-primary: #0A1628;
    --text-muted: #3A5272;
    --text-subtle: #4D6B92;
    --border: #A8BDD6;
    --border-light: #CBD5E1;
    --accent: #1A5EA8;
    --accent-light: #2E75B6;
    --accent-dark: #104C8E;
    
    --success: #059669;
    --warning: #D97706;
    --danger: #DC2626;

    --sidebar-bg: #0F2442;
    --sidebar-text: #F1F5F9;
    --sidebar-text-hover: #FFFFFF;
    --sidebar-active: #1A5EA8;
    
    --topbar-bg: #EBF1F8;
    --topbar-border: #A8BDD6;
    --topbar-shadow: 0 1px 3px rgba(15, 28, 46, 0.06);
    
    --card-shadow: 0 1px 4px rgba(15, 28, 46, 0.08);
    
    --table-row-odd: #FFFFFF;
    --table-row-even: #F4F7FB;
    
    --input-bg: #FFFFFF;
    --input-border: #C8D4E3;
    --input-focus: #2E75B6;
  ` + close
})

content = content.replace(/\.sidebar\s*\{\s*width:[^}]*background:\s*var\(--bg-secondary\);/g, match => match.replace('var(--bg-secondary)', 'var(--sidebar-bg)'))
content = content.replace(/\.nav-item\s*\{[^}]*color:\s*var\(--text-muted\);/g, match => match.replace('var(--text-muted)', 'var(--sidebar-text)'))
content = content.replace(/\.nav-item:hover\s*\{[^}]*color:\s*var\(--text-primary\);/g, match => match.replace('var(--text-primary)', 'var(--sidebar-text-hover)'))
content = content.replace(/\.nav-item.active\s*\{[^}]*background:\s*rgba\(59,\s*130,\s*246,\s*0\.15\);/g, match => match.replace('rgba(59, 130, 246, 0.15)', 'var(--sidebar-active)'))

content = content.replace(/\.topbar\s*\{[^}]*background:\s*var\(--bg-secondary\);\s*border-bottom:\s*1px solid var\(--border\);/g, match => {
  return match.replace(/background: var\(--bg-secondary\);[\s\S]*?border-bottom: 1px solid var\(--border\);/, 'background: var(--topbar-bg);\n  border-bottom: 1px solid var(--topbar-border);\n  box-shadow: var(--topbar-shadow);')
})

content = content.replace(/\.stats-card\s*\{[^}]*background:\s*var\(--bg-card\);\s*border:\s*1px solid var\(--border\);/g, match => {
  if (!match.includes('box-shadow: var(--card-shadow);')) {
     return match + '\n  box-shadow: var(--card-shadow);'
  }
  return match
})

content = content.replace(/\.chart-card\s*\{[^}]*background:\s*var\(--bg-card\);\s*border:\s*1px solid var\(--border\);/g, match => {
  if (!match.includes('box-shadow: var(--card-shadow);')) {
     return match + '\n  box-shadow: var(--card-shadow);'
  }
  return match
})

content = content.replace(/(\.chamados-table\s*td\s*\{[\s\S]*?border-bottom:\s*1px solid rgba\(45,\s*62,\s*80,\s*0\.5\);[\s\S]*?\})/, match => {
  if (!match.includes('nth-child')) {
    return match + '\n\n.chamados-table tr:nth-child(even) td {\n  background: var(--table-row-even);\n}\n.chamados-table tr:nth-child(odd) td {\n  background: var(--table-row-odd);\n}'
  }
  return match
})

// Finally, ensure we also apply correct status colors for light theme. Since we removed nesting, we can just declare the status modes inside data-theme=light as global scopes
const statusPatch = `
[data-theme="light"] .status-aberto { color: #1D4ED8; background: rgba(37, 99, 235, 0.15); }
[data-theme="light"] .status-atendimento, [data-theme="light"] .status-andamento { color: #B45309; background: rgba(217, 119, 6, 0.15); }
[data-theme="light"] .status-orcamento { color: #6D28D9; background: rgba(124, 58, 237, 0.15); }
[data-theme="light"] .status-rejeitado, [data-theme="light"] .status-pendente { color: #B91C1C; background: rgba(220, 38, 38, 0.15); }
[data-theme="light"] .status-concluido { color: #047857; background: rgba(5, 150, 105, 0.15); }
`

if (!content.includes('[data-theme="light"] .status-aberto')) {
  content += statusPatch
}

fs.writeFileSync('src/index.css', content, 'utf-8')
console.log('Styles patched properly')
