"use client";

import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";

type Tag = { id: string; name: string; slug: string };
type PromptTag = { tag: Tag };
type Category = { id: string; name: string; slug: string };
type Prompt = {
  id: string;
  title: string;
  description: string;
  systemPrompt?: string;
  userPrompt: string;
  targetModel: string;
  createdAt: string;
  category: Category;
  tags: PromptTag[];
};

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    search: <><circle cx="11" cy="11" r="6"/><path d="m20 20-5-5"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    list: <><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></>,
    copy: <><rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    archive: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M8 14h8"/></>,
    folder: <><path d="M3 7h7l2 2h9v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M3 7V5a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v2"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function Home() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [model, setModel] = useState("All");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<Prompt | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function load(showLoading = true) {
    if (showLoading) setLoading(true);
    const [promptRes, categoryRes, tagRes] = await Promise.all([
      fetch("/api/prompts"),
      fetch("/api/categories"),
      fetch("/api/tags"),
    ]);
    const [promptJson, categoryJson, tagJson] = await Promise.all([promptRes.json(), categoryRes.json(), tagRes.json()]);
    setPrompts(promptJson.data ?? []);
    setCategories(categoryJson.data ?? []);
    setTags(tagJson.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    void (async () => {
      const [promptRes, categoryRes, tagRes] = await Promise.all([
        fetch("/api/prompts"),
        fetch("/api/categories"),
        fetch("/api/tags"),
      ]);
      const [promptJson, categoryJson, tagJson] = await Promise.all([promptRes.json(), categoryRes.json(), tagRes.json()]);
      if (!active) return;
      setPrompts(promptJson.data ?? []);
      setCategories(categoryJson.data ?? []);
      setTags(tagJson.data ?? []);
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  const models = useMemo(() => ["All", ...Array.from(new Set(prompts.map((prompt) => prompt.targetModel))).sort()], [prompts]);
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return prompts.filter((prompt) => {
      const matchesSearch = !needle || [prompt.title, prompt.description, prompt.userPrompt, prompt.category?.name, ...prompt.tags.map((item) => item.tag?.name)].join(" ").toLowerCase().includes(needle);
      const matchesCategory = category === "All" || prompt.category?.name === category;
      const matchesModel = model === "All" || prompt.targetModel === model;
      return matchesSearch && matchesCategory && matchesModel;
    });
  }, [prompts, search, category, model]);

  async function copyPrompt(prompt: Prompt) {
    await navigator.clipboard.writeText(prompt.userPrompt);
    setCopied(prompt.id);
    window.setTimeout(() => setCopied(null), 1600);
  }

  function openCreate() {
    setShowCreate(true);
  }

  async function createPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const tagIds = form.getAll("tagIds").map(String);
    const response = await fetch("/api/prompts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        description: form.get("description"),
        systemPrompt: form.get("systemPrompt") || null,
        userPrompt: form.get("userPrompt"),
        targetModel: form.get("targetModel"),
        categoryId: form.get("categoryId"),
        tagIds,
      }),
    });
    if (response.ok) {
      setShowCreate(false);
      await load();
    }
  }

  const categoryOptions = categories.length ? categories : Array.from(new Map(prompts.map((prompt) => [prompt.category?.id, prompt.category]).filter((entry): entry is [string, Category] => Boolean(entry[0]))).values());

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">P</div>
          <span>Prompt Vault</span>
        </div>

        <nav className="nav">
          <button className="nav-item active"><Icon name="grid" /><span>All prompts</span><b>{prompts.length}</b></button>
          <button className="nav-item" onClick={() => setCategory("All")}><Icon name="archive" /><span>Recently used</span></button>
        </nav>

        <div className="nav-section">
          <div className="nav-heading"><span>Categories</span></div>
          <button className={`category-item ${category === "All" ? "selected" : ""}`} onClick={() => setCategory("All")}><span className="category-dot neutral" />All categories</button>
          {categoryOptions.map((item) => (
            <button key={item.id} className={`category-item ${category === item.name ? "selected" : ""}`} onClick={() => setCategory(item.name)}>
              <span className={`category-dot dot-${item.slug}`} />{item.name}
            </button>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="avatar">JD</div>
          <div><strong>John Doe</strong><span>Personal workspace</span></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="search-wrap">
            <Icon name="search" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search prompts..." aria-label="Search prompts" />
            <kbd>⌘ K</kbd>
          </div>
          <button className="primary-button" onClick={openCreate}><Icon name="plus" />New prompt</button>
        </header>

        <section className="content">
          <div className="title-row">
            <div>
              <p className="eyebrow">LIBRARY</p>
              <h1>All prompts</h1>
            </div>
            <div className="toolbar">
              <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
                <option value="All">All categories</option>
                {categoryOptions.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </select>
              <select value={model} onChange={(event) => setModel(event.target.value)} aria-label="Filter by model">
                {models.map((item) => <option key={item} value={item}>{item === "All" ? "All models" : item}</option>)}
              </select>
              <div className="view-toggle">
                <button className={view === "grid" ? "active" : ""} onClick={() => setView("grid")} aria-label="Grid view"><Icon name="grid" /></button>
                <button className={view === "list" ? "active" : ""} onClick={() => setView("list")} aria-label="List view"><Icon name="list" /></button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">Loading prompts...</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Icon name="folder" size={26} /></div>
              <h2>No prompts found</h2>
              <p>Try a different search or create a new prompt.</p>
              <button className="primary-button" onClick={openCreate}><Icon name="plus" />New prompt</button>
            </div>
          ) : (
            <div className={`prompt-grid ${view === "list" ? "list-view" : ""}`}>
              {filtered.map((prompt) => (
                <article className="prompt-card" key={prompt.id}>
                  <button className="card-main" onClick={() => setSelected(prompt)}>
                    <div className="card-meta">
                      <span className={`category-pill ${prompt.category?.slug ?? ""}`}>{prompt.category?.name ?? "Uncategorized"}</span>
                      <span className="model">{prompt.targetModel}</span>
                    </div>
                    <h2>{prompt.title}</h2>
                    <p>{prompt.description}</p>
                    <div className="card-tags">
                      {prompt.tags.slice(0, 3).map((item) => item.tag && <span key={item.tag.id}>#{item.tag.name}</span>)}
                    </div>
                  </button>
                  <button className="copy-button" onClick={() => copyPrompt(prompt)}>
                    <Icon name="copy" size={15} />
                    {copied === prompt.id ? "Copied" : "Copy"}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {selected && (
        <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <aside className="detail-panel">
            <div className="panel-header">
              <button className="icon-button" onClick={() => setSelected(null)} aria-label="Close"><Icon name="close" /></button>
            </div>
            <div className="panel-body">
              <span className={`category-pill ${selected.category?.slug ?? ""}`}>{selected.category?.name}</span>
              <h2>{selected.title}</h2>
              <p className="detail-description">{selected.description}</p>
              {selected.systemPrompt && (
                <>
                  <div className="prompt-label">System prompt</div>
                  <pre className="prompt-box">{selected.systemPrompt}</pre>
                </>
              )}
              <div className="prompt-label">User prompt</div>
              <pre className="prompt-box">{selected.userPrompt}</pre>
              <div className="panel-tags">{selected.tags.map((item) => item.tag && <span key={item.tag.id}>#{item.tag.name}</span>)}</div>
              <button className="primary-button panel-copy" onClick={() => copyPrompt(selected)}><Icon name="copy" />{copied === selected.id ? "Copied!" : "Copy prompt"}</button>
            </div>
          </aside>
        </div>
      )}

      {showCreate && (
        <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCreate(false); }}>
          <div className="create-modal">
            <div className="modal-header">
              <div><p className="eyebrow">CREATE</p><h2>New prompt</h2></div>
              <button className="icon-button" onClick={() => setShowCreate(false)} aria-label="Close"><Icon name="close" /></button>
            </div>
            <form onSubmit={createPrompt}>
              <label>Title<input name="title" required placeholder="Prompt title" /></label>
              <label>Description<textarea name="description" required rows={2} placeholder="Short description" /></label>
              <div className="form-row">
                <label>Category<select name="categoryId" required defaultValue=""><option value="" disabled>Select category</option>{categoryOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label>Target model<select name="targetModel" required defaultValue=""><option value="" disabled>Select model</option><option>GPT-4</option><option>GPT-4o</option><option>Claude 3.5</option><option>Gemini</option></select></label>
              </div>
              <label>System prompt<textarea name="systemPrompt" rows={3} placeholder="Optional system instructions" /></label>
              <label>User prompt<textarea name="userPrompt" required rows={5} placeholder="Write or paste your prompt..." /></label>
              {tags.length > 0 && <fieldset><legend>Tags</legend><div className="tag-options">{tags.map((tag) => <label key={tag.id}><input type="checkbox" name="tagIds" value={tag.id} />{tag.name}</label>)}</div></fieldset>}
              <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" className="primary-button">Create prompt</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
