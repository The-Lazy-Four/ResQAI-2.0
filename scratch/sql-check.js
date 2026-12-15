
    // ===== STATE =====
    let currentResults = [];
    let currentQuery = '';
    let queryHistory = JSON.parse(localStorage.getItem('resqai_sql_history') || '[]');
    let currentView = 'table';
    let aiGeneratedQuery = '';
    let schemaData = [];

    const BASE_URL = window.location.origin;
    const API = `${BASE_URL}/api/custom-system`;
    const QUICK_QUERIES = [
      { label: '📋 All Systems', sql: 'SELECT id, organization_name, organization_type, location, status, created_at FROM custom_rescue_systems ORDER BY created_at DESC LIMIT 20' },
      { label: '🚨 Emergencies', sql: "SELECT id, description, location, severity, status, classified_type, created_at FROM emergencies ORDER BY created_at DESC LIMIT 20" },
      { label: '📢 Alerts', sql: "SELECT * FROM system_alerts ORDER BY created_at DESC LIMIT 20" },
      { label: '⚡ Events', sql: "SELECT * FROM system_events ORDER BY created_at DESC LIMIT 20" },
      { label: '📊 Status Count', sql: "SELECT status, COUNT(*) as count FROM custom_rescue_systems GROUP BY status" },
      { label: '📈 Today Activity', sql: "SELECT action, details, created_at FROM activity_logs WHERE DATE(created_at) = DATE('now') ORDER BY created_at DESC" },
      { label: '💬 Chats', sql: "SELECT user_message, bot_response, timestamp FROM chat_history ORDER BY timestamp DESC LIMIT 10" },
    ];

    // ===== INIT =====
    window.addEventListener('DOMContentLoaded', async () => {
      renderQuickQueries();
      renderQueryHistory();
      await loadSchema();
      await loadStats();
      checkAIStatus();
    });

    function toast(msg, type = 'info') {
      const el = document.getElementById('toast');
      const div = document.createElement('div');
      div.className = `toast-msg toast-${type}`;
      div.textContent = msg;
      el.appendChild(div);
      setTimeout(() => div.remove(), 3500);
    }

    // ===== SCHEMA LOADER =====
    async function loadSchema() {
      try {
        const resp = await fetch(`${API}/sql/tables`);
        if (!resp.ok) throw new Error('Failed');
        const data = await resp.json();
        schemaData = data.tables || [];
        renderSchema(schemaData);
      } catch (e) {
        document.getElementById('schema-loading').innerHTML = '<p class="text-slate-600 text-xs px-2">Schema unavailable</p>';
      }
    }

    function renderSchema(tables) {
      const tree = document.getElementById('schema-tree');
      const loading = document.getElementById('schema-loading');
      loading.classList.add('hidden');
      tree.classList.remove('hidden');
      tree.innerHTML = '';
      tables.forEach(table => {
        const wrapper = document.createElement('div');
        const header = document.createElement('div');
        header.className = 'schema-item';
        header.innerHTML = `
      <span class="material-symbols-outlined text-sm text-primary/60">table</span>
      <span class="flex-1 font-mono text-sm">${table.name}</span>
      <span class="text-[10px] text-slate-600 bg-white/5 px-1.5 py-0.5 rounded">${table.rowCount}</span>
    `;
        const cols = document.createElement('div');
        cols.className = 'hidden';
        (table.columns || []).forEach(col => {
          const c = document.createElement('div');
          c.className = 'schema-col';
          c.innerHTML = `<span>${col.name}</span><span class="col-type">${col.type}</span>`;
          cols.appendChild(c);
        });
        header.addEventListener('click', () => {
          const isOpen = !cols.classList.contains('hidden');
          cols.classList.toggle('hidden');
          header.classList.toggle('active', !isOpen);
          // Quick select
          if (!isOpen) {
            document.getElementById('sql-editor').value = `SELECT * FROM ${table.name} LIMIT 20;`;
          }
        });
        wrapper.appendChild(header);
        wrapper.appendChild(cols);
        tree.appendChild(wrapper);
      });
    }

    // ===== STATS BAR =====
    async function loadStats() {
      try {
        const resp = await fetch(`${API}/stats/overview`);
        if (!resp.ok) throw new Error();
        const { stats } = await resp.json();
        document.getElementById('stats-bar').innerHTML = `
      ${statCard('database', 'Total Systems', stats.total_systems || 0, 'text-primary')}
      ${statCard('check_circle', 'Active', stats.active_systems || 0, 'text-emerald-400')}
      ${statCard('emergency', 'SOS Events', stats.total_sos || 0, 'text-rose-400')}
      ${statCard('campaign', 'Alerts Sent', stats.total_alerts || 0, 'text-amber-400')}
      ${statCard('flash_on', 'Today Events', stats.events_today || 0, 'text-sky-400')}
    `;
      } catch {
        document.getElementById('stats-bar').innerHTML = `
      ${statCard('database', 'Systems', '—', 'text-primary')}
      ${statCard('check_circle', 'Active', '—', 'text-emerald-400')}
      ${statCard('emergency', 'SOS', '—', 'text-rose-400')}
      ${statCard('campaign', 'Alerts', '—', 'text-amber-400')}
      ${statCard('flash_on', 'Today', '—', 'text-sky-400')}
    `;
      }
    }

    function statCard(icon, label, value, colorClass) {
      return `
    <div class="bg-surface-container-low/70 border border-white/5 rounded-xl p-4">
      <div class="flex items-center gap-2 mb-1">
        <span class="material-symbols-outlined text-base ${colorClass}">${icon}</span>
        <span class="text-[10px] text-slate-500 uppercase tracking-widest font-headline">${label}</span>
      </div>
      <div class="text-2xl font-bold font-headline text-white">${value}</div>
    </div>
  `;
    }

    // ===== QUICK QUERIES =====
    function renderQuickQueries() {
      const container = document.getElementById('quick-queries');
      container.innerHTML = QUICK_QUERIES.map(q => `
    <button class="quick-query" onclick="setQuery(${JSON.stringify(q.sql)})">${q.label}</button>
  `).join('');
    }

    function setQuery(sql) {
      document.getElementById('sql-editor').value = sql;
    }

    // ===== QUERY RUNNER =====
    async function runQuery() {
      const sql = document.getElementById('sql-editor').value.trim();
      if (!sql) { toast('Please enter a SQL query', 'error'); return; }
      const upper = sql.toUpperCase();
      if (!upper.startsWith('SELECT') && !upper.startsWith('WITH') && !upper.startsWith('PRAGMA')) {
        toast('Only SELECT queries allowed for security', 'error');
        return;
      }
      const btn = document.getElementById('btn-run');
      btn.disabled = true;
      btn.innerHTML = '<span class="material-symbols-outlined text-sm animate-spin">refresh</span> Running...';
      document.getElementById('results-content').innerHTML = `<div class="flex items-center gap-3 justify-center py-16 text-slate-500"><span class="material-symbols-outlined animate-spin">refresh</span> Executing query...</div>`;
      const start = Date.now();
      try {
        const resp = await fetch(`${API}/sql/execute`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: sql }) });
        const data = await resp.json();
        const elapsed = Date.now() - start;
        if (!resp.ok || !data.success) throw new Error(data.error || 'Query failed');
        currentResults = data.results || [];
        currentQuery = sql;
        document.getElementById('row-count-badge').textContent = `${currentResults.length} rows`;
        document.getElementById('row-count-badge').classList.remove('hidden');
        document.getElementById('exec-time-badge').textContent = `${elapsed}ms`;
        document.getElementById('exec-time-badge').classList.remove('hidden');
        document.getElementById('results-count').textContent = `${currentResults.length} rows · ${elapsed}ms`;
        document.getElementById('btn-export').disabled = false;
        renderResults(currentView);
        addToHistory(sql, currentResults.length, elapsed, true);
        toast(`✅ Query returned ${currentResults.length} rows in ${elapsed}ms`, 'success');
      } catch (err) {
        document.getElementById('results-content').innerHTML = `
      <div class="flex flex-col items-center justify-center py-12">
        <span class="material-symbols-outlined text-4xl text-rose-500 mb-3">error</span>
        <p class="text-rose-400 font-bold mb-2">Query Error</p>
        <pre class="text-rose-300/70 text-xs bg-rose-500/5 border border-rose-500/15 rounded-xl p-4 max-w-xl w-full overflow-x-auto">${err.message}</pre>
      </div>`;
        addToHistory(sql, 0, Date.now() - start, false);
        toast('Query failed: ' + err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<span class="material-symbols-outlined text-sm">play_arrow</span> Run';
      }
    }

    // ===== RESULT VIEWS =====
    function switchView(view) {
      currentView = view;
      ['table', 'json', 'insights'].forEach(v => {
        document.getElementById(`tab-${v}`)?.classList.toggle('active', v === view);
      });
      renderResults(view);
    }

    function renderResults(view) {
      const container = document.getElementById('results-content');
      if (!currentResults.length) { container.innerHTML = '<p class="text-slate-600 text-sm text-center py-8">No results returned</p>'; return; }
      if (view === 'table') renderTable(container);
      else if (view === 'json') renderJSON(container);
      else if (view === 'insights') renderInsights(container);
    }

    function renderTable(container) {
      if (!currentResults.length) return;
      const cols = Object.keys(currentResults[0]);
      container.innerHTML = `
    <div class="overflow-x-auto rounded-xl border border-white/5">
      <table class="results-table">
        <thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead>
        <tbody>${currentResults.map(row => `<tr>${cols.map(c => `<td title="${escHtml(String(row[c] ?? ''))}">${escHtml(String(row[c] ?? ''))}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
  `;
    }

    function renderJSON(container) {
      container.innerHTML = `<pre class="bg-black/40 border border-white/8 rounded-xl p-5 text-green-300 font-mono text-xs overflow-x-auto leading-relaxed max-h-96 overflow-y-auto">${JSON.stringify(currentResults, null, 2)}</pre>`;
    }

    async function renderInsights(container) {
      container.innerHTML = `<div class="flex items-center gap-3 justify-center py-8 text-slate-500"><span class="material-symbols-outlined animate-spin">auto_awesome</span> AI is analyzing your data...</div>`;
      try {
        const resp = await fetch(`${API}/sql/ai-insights`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: currentResults, query: currentQuery })
        });
        if (!resp.ok) throw new Error('AI unavailable');
        const data = await resp.json();
        container.innerHTML = `
      <div class="space-y-4">
        <div class="flex items-center gap-2 text-tertiary">
          <span class="material-symbols-outlined text-lg">auto_awesome</span>
          <span class="font-bold font-headline text-sm uppercase tracking-wider">AI Data Insights</span>
          <span class="text-slate-500 text-xs font-mono">${data.rowCount} rows analyzed</span>
        </div>
        <div class="insights-box">${data.insights}</div>
        <button onclick="switchView('table')" class="text-slate-500 text-xs font-headline uppercase tracking-wider hover:text-slate-300 transition-all">← Back to Table</button>
      </div>`;
        toast('✅ AI insights generated', 'success');
      } catch {
        container.innerHTML = '<p class="text-slate-500 text-sm text-center py-8">AI insights unavailable. Check your API key configuration.</p>';
      }
    }

    // ===== AI ASSISTANT =====
    async function askAIAssistant() {
      const question = document.getElementById('ai-question').value.trim();
      if (!question) { toast('Please enter a question', 'error'); return; }
      const btn = document.getElementById('btn-ai');
      btn.disabled = true;
      btn.innerHTML = '<span class="material-symbols-outlined text-sm">hourglass_empty</span> Thinking...';
      try {
        const schema = schemaData.map(t => ({ table: t.name, columns: (t.columns || []).map(c => `${c.name} (${c.type})`) }));
        const resp = await fetch(`${API}/sql/ai-assist`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, schema })
        });
        if (!resp.ok) throw new Error('AI service unavailable');
        const data = await resp.json();
        aiGeneratedQuery = data.query || '';
        document.getElementById('ai-query-preview').textContent = aiGeneratedQuery;
        document.getElementById('ai-explanation').textContent = data.explanation || '';
        document.getElementById('ai-suggestion').classList.remove('hidden');
        toast('✅ AI query generated', 'success');
      } catch (err) {
        toast('AI assistant unavailable: ' + err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<span class="material-symbols-outlined text-sm">auto_awesome</span> Ask AI';
      }
    }

    function useAIQuery() {
      if (aiGeneratedQuery) {
        document.getElementById('sql-editor').value = aiGeneratedQuery;
        document.getElementById('ai-suggestion').classList.add('hidden');
        document.getElementById('ai-question').value = '';
        toast('Query loaded into editor', 'info');
      }
    }

    // ===== HISTORY =====
    function addToHistory(sql, rows, elapsed, success) {
      const entry = { sql, rows, elapsed, success, time: new Date().toISOString() };
      queryHistory.unshift(entry);
      if (queryHistory.length > 30) queryHistory.pop();
      localStorage.setItem('resqai_sql_history', JSON.stringify(queryHistory));
      renderQueryHistory();
    }

    function renderQueryHistory() {
      const el = document.getElementById('query-history');
      if (!queryHistory.length) { el.innerHTML = '<p class="text-slate-600 text-sm text-center py-4">No queries executed yet</p>'; return; }
      el.innerHTML = queryHistory.slice(0, 15).map((h, i) => `
    <div class="flex items-center gap-3 p-3 rounded-lg bg-white/2 border border-white/4 cursor-pointer hover:bg-white/4 transition-all group" onclick="loadFromHistory(${i})">
      <span class="material-symbols-outlined text-sm ${h.success ? 'text-emerald-500' : 'text-rose-500'}">${h.success ? 'check_circle' : 'error'}</span>
      <div class="flex-1 min-w-0">
        <p class="text-xs font-mono text-slate-400 truncate group-hover:text-slate-200 transition-colors">${escHtml(h.sql.substring(0, 80))}${h.sql.length > 80 ? '...' : ''}</p>
        <p class="text-[10px] text-slate-600 mt-0.5">${h.rows} rows · ${h.elapsed}ms · ${new Date(h.time).toLocaleTimeString()}</p>
      </div>
      <span class="material-symbols-outlined text-xs text-slate-700 group-hover:text-slate-500 transition-colors">north_west</span>
    </div>
  `).join('');
    }

    function loadFromHistory(idx) {
      document.getElementById('sql-editor').value = queryHistory[idx].sql;
      toast('Query loaded from history', 'info');
    }

    function clearHistory() {
      queryHistory = [];
      localStorage.setItem('resqai_sql_history', '[]');
      renderQueryHistory();
      toast('History cleared', 'info');
    }

    // ===== UTILITIES =====
    function clearEditor() {
      document.getElementById('sql-editor').value = '';
      document.getElementById('row-count-badge').classList.add('hidden');
      document.getElementById('exec-time-badge').classList.add('hidden');
    }

    function formatQuery() {
      let sql = document.getElementById('sql-editor').value;
      const keywords = ['SELECT', 'FROM', 'WHERE', 'ORDER BY', 'GROUP BY', 'HAVING', 'LIMIT', 'JOIN', 'LEFT JOIN', 'INNER JOIN', 'ON', 'AND', 'OR', 'NOT', 'IN', 'AS', 'DISTINCT', 'COUNT', 'SUM', 'AVG', 'MAX', 'MIN', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER'];
      keywords.forEach(kw => { sql = sql.replace(new RegExp(`\\b${kw}\\b`, 'gi'), kw); });
      document.getElementById('sql-editor').value = sql;
    }

    function exportResults() {
      if (!currentResults.length) return;
      const cols = Object.keys(currentResults[0]);
      const csvRows = [cols.join(','), ...currentResults.map(row => cols.map(c => `"${String(row[c] ?? '').replace(/"/g, '""')}"`).join(','))];
      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `resqai_query_${Date.now()}.csv`;
      a.click(); URL.revokeObjectURL(url);
      toast('CSV exported', 'success');
    }

    async function checkAIStatus() {
      try {
        const resp = await fetch(`${BASE_URL}/api/ai/health`);
        if (resp.ok) {
          const data = await resp.json();
          if (data.primaryProvider !== 'None') {
            document.getElementById('ai-status-badge').classList.remove('hidden');
            document.getElementById('ai-status-badge').classList.add('flex');
          }
        }
      } catch { }
    }

    function escHtml(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // Enter to run
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') runQuery();
    });
  