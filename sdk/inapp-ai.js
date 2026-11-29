/* inApp AI SDK — framework-agnostic. inAppAI.init({appId, apiKey, apiUrl, contextProvider, actions, appearance, onEvent}) */
(function (g) {
  const S = { cfg: null, hist: [] };
  const $ = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.textContent = h; return e; };
  const hdr = () => ({ "Content-Type": "application/json", "X-App-Id": S.cfg.appId, "X-API-Key": S.cfg.apiKey });
  const api = async (p, body) => {
    const r = await fetch(S.cfg.apiUrl + p, { method: body ? "POST" : "GET", headers: hdr(), body: body && JSON.stringify(body) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || r.statusText); return r.json();
  };
  function highlight(id) { // controlled + local: only elements the host tagged with data-inapp-id
    const el = id && document.querySelector(`[data-inapp-id="${CSS.escape(id)}"]`); if (!el) return false;
    el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("inapp-hl"); setTimeout(() => el.classList.remove("inapp-hl"), 6000); return true;
  }
  function validate(schema, args) {
    for (const k of (schema.required || [])) if (args[k] == null) return `Missing ${k}`;
    for (const [k, d] of Object.entries(schema.properties || {})) if (args[k] != null) {
      if (d.type && typeof args[k] !== d.type) return `${k} must be ${d.type}`; if (d.enum && !d.enum.includes(args[k])) return `${k} not allowed`; }
    return null;
  }
  async function run(act) {
    const def = S.cfg.actions[act.id]; let ok = false, result;
    try {
      if (!def) throw new Error("Action not registered");
      const bad = validate(def.schema || {}, act.args || {}); if (bad) throw new Error(bad);
      if (def.permission && def.permission !== S.cfg.contextProvider().user_role) throw new Error("Permission denied");
      result = await def.handler(act.args || {}); ok = true;
    } catch (e) { result = e.message; }
    api("/v1/events", { action_id: act.id, ok, result: String(result).slice(0, 200) }).catch(() => {});
    return { ok, result };
  }
  function bubble(role, text, extra) {
    const b = $("div", "ia-m ia-" + role, text); S.log.appendChild(b);
    if (extra) extra(b); S.log.scrollTop = S.log.scrollHeight; return b;
  }
  async function send(text) {
    if (!text.trim()) return; bubble("user", text);
    const wait = bubble("bot", "Thinking…"); wait.classList.add("ia-load");
    try {
      const ctx = Object.assign({ url: location.pathname + location.hash, page_title: document.title }, S.cfg.contextProvider());
      ctx.available_ui = [...document.querySelectorAll("[data-inapp-id]")].map(e => e.dataset.inappId);
      const actions = Object.entries(S.cfg.actions).map(([id, a]) => ({ id, description: a.description, schema: a.schema || {}, confirm: !!a.confirm }));
      const r = await api("/v1/chat", { message: text, context: ctx, history: S.hist.slice(-8), actions });
      S.hist.push({ role: "user", content: text }, { role: "assistant", content: r.answer });
      wait.remove();
      bubble("bot", r.answer, b => {
        if (r.steps.length) { const ol = $("ol", "ia-steps"); r.steps.forEach(s => ol.appendChild($("li", "", s))); b.appendChild(ol); }
        if (r.sources.length) b.appendChild($("div", "ia-src", "Sources: " + r.sources.map(x => x.title).join(" · ")));
      });
      if (r.highlight) highlight(r.highlight);
      if (r.action) {
        const def = S.cfg.actions[r.action.id];
        if (def && def.confirm) bubble("bot", `Allow "${r.action.id}" with ${JSON.stringify(r.action.args)}?`, b => {
          const y = $("button", "ia-btn", "Confirm"), n = $("button", "ia-btn ia-ghost", "Cancel");
          y.onclick = async () => { b.querySelectorAll("button").forEach(x => x.remove()); const o = await run(r.action); bubble("bot", o.ok ? "Done." : "Could not run: " + o.result); };
          n.onclick = () => b.querySelectorAll("button").forEach(x => x.remove()); b.append(y, n); });
        else { const o = await run(r.action); if (!o.ok) bubble("bot", "Could not run action: " + o.result); }
      }
      S.cfg.onEvent && S.cfg.onEvent({ type: "response", response: r });
    } catch (e) { wait.remove(); bubble("bot", "Sorry, something went wrong: " + e.message); }
  }
  function mount(conf) {
    const st = $("style", "", `.ia-fab{position:fixed;right:20px;bottom:20px;width:56px;height:56px;border-radius:50%;border:0;background:${conf.color};color:#fff;font-size:24px;cursor:pointer;box-shadow:0 6px 20px #0004;z-index:99998}
.ia-p{position:fixed;right:20px;bottom:90px;width:380px;max-width:calc(100vw - 24px);height:560px;max-height:calc(100vh - 110px);background:#fff;border:1px solid #e5e7eb;border-radius:16px;box-shadow:0 12px 40px #0003;display:none;flex-direction:column;z-index:99999;font:14px system-ui,sans-serif;color:#111}
.ia-p.open{display:flex}.ia-h{padding:14px 16px;background:${conf.color};color:#fff;border-radius:16px 16px 0 0;font-weight:600}
.ia-l{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f9fafb}
.ia-m{padding:9px 12px;border-radius:12px;max-width:88%;line-height:1.4;white-space:pre-wrap}.ia-user{align-self:flex-end;background:${conf.color};color:#fff}.ia-bot{align-self:flex-start;background:#fff;border:1px solid #e5e7eb}
.ia-load{opacity:.6;animation:ia 1s infinite}@keyframes ia{50%{opacity:.25}}.ia-steps{margin:6px 0 0 18px;padding:0}.ia-src{margin-top:6px;font-size:11px;color:#6b7280}
.ia-sug{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px}.ia-sug button{border:1px solid #d1d5db;background:#fff;border-radius:999px;padding:5px 10px;cursor:pointer;font-size:12px}
.ia-f{display:flex;gap:8px;padding:10px;border-top:1px solid #e5e7eb}.ia-f input{flex:1;padding:9px 12px;border:1px solid #d1d5db;border-radius:10px;font-size:14px}
.ia-btn{margin:6px 6px 0 0;padding:5px 12px;border:0;border-radius:8px;background:${conf.color};color:#fff;cursor:pointer}.ia-ghost{background:#e5e7eb;color:#111}
.inapp-hl{outline:3px solid ${conf.color}!important;outline-offset:4px;border-radius:6px;animation:ia 1s 4}`);
    const fab = $("button", "ia-fab", "✦"), p = $("div", "ia-p"), f = $("form", "ia-f"), i = $("input"), sug = $("div", "ia-sug");
    fab.setAttribute("aria-label", "Open assistant"); S.log = $("div", "ia-l"); i.placeholder = "Ask anything…"; f.append(i, $("button", "ia-btn", "Send"));
    p.append($("div", "ia-h", conf.name), S.log, sug, f); document.head.appendChild(st); document.body.append(fab, p);
    fab.onclick = () => p.classList.toggle("open"); bubble("bot", conf.welcome);
    (conf.suggested || []).forEach(q => { const b = $("button", "", q); b.onclick = () => { sug.remove(); send(q); }; sug.appendChild(b); });
    f.onsubmit = e => { e.preventDefault(); const v = i.value; i.value = ""; send(v); };
  }
  g.inAppAI = {
    async init(cfg) {
      S.cfg = Object.assign({ apiUrl: "http://localhost:8000", contextProvider: () => ({}), actions: {} }, cfg);
      const remote = await api("/v1/config").catch(() => ({ name: "Assistant", welcome: "Hi!", suggested: [], color: "#4f46e5" }));
      mount(Object.assign(remote, cfg.appearance || {})); return this;
    }, highlight, send
  };
})(window);
