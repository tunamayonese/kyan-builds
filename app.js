const $ = (selector, root = document) => root.querySelector(selector);
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const formatDate = value => new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

const menuButton = $('.menu-toggle');
if (menuButton) menuButton.addEventListener('click', () => {
  const nav = $('.nav-links');
  const open = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.querySelector('span').textContent = open ? '−' : '＋';
});
const year = $('#year');
if (year) year.textContent = new Date().getFullYear();

// Small, dependency-free Markdown renderer for journal entries. HTML is escaped first.
function renderMarkdown(markdown = '') {
  const escaped = escapeHtml(markdown).replace(/\r\n/g, '\n');
  const codeBlocks = [];
  let source = escaped.replace(/```([\s\S]*?)```/g, (_, code) => `@@CODE${codeBlocks.push(code) - 1}@@`);
  source = source.replace(/^### (.+)$/gm, '<h3>$1</h3>').replace(/^## (.+)$/gm, '<h2>$1</h2>').replace(/^# (.+)$/gm, '<h1>$1</h1>');
  source = source.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');
  source = source.replace(/^[-*] (.+)$/gm, '<li>$1</li>');
  source = source.replace(/(<li>[\s\S]*?<\/li>)(?:\n<li>[\s\S]*?<\/li>)*/g, '<ul>$&</ul>');
  source = source.split(/\n\n+/).map(part => {
    if (!part.trim() || /^<(h[1-3]|ul|blockquote|pre)/.test(part) || /^@@CODE\d+@@$/.test(part)) return part;
    return `<p>${part.replace(/\n/g, '<br>')}</p>`;
  }).join('\n');
  source = source.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`([^`]+)`/g, '<code>$1</code>');
  source = source.replace(/@@CODE(\d+)@@/g, (_, index) => `<pre><code>${codeBlocks[Number(index)]}</code></pre>`);
  return source;
}

async function loadRecentPosts() {
  const target = $('#recent-posts');
  if (!target) return;
  try {
    const response = await fetch('/api/posts');
    if (!response.ok) return;
    const posts = await response.json();
    if (!posts.length) return;
    target.innerHTML = posts.slice(0, 3).map((post, index) => `
      <a class="journal-post-preview" href="/journal/${encodeURIComponent(post.slug)}">
        <span class="empty-number">0${index + 1}</span><div><span class="post-date">${escapeHtml(formatDate(post.publishedAt || post.updatedAt))} · ${escapeHtml(post.category || 'NOTES')}</span><h3>${escapeHtml(post.title)}</h3><p>${escapeHtml(post.excerpt || '')}</p></div><span class="project-arrow">↗</span>
      </a>`).join('');
  } catch (error) { console.info('Journal preview is not connected yet. Deploy the Cloudflare Functions to enable it.'); }
}

async function loadJournalPage() {
  const list = $('#journal-list');
  if (!list) return;
  try {
    const response = await fetch('/api/posts');
    if (!response.ok) throw new Error('Could not load posts');
    const posts = await response.json();
    if (!posts.length) { list.innerHTML = '<div class="empty-state">No entries just yet. Check back after the next experiment.</div>'; return; }
    list.innerHTML = posts.map(post => `<a class="journal-row" href="/journal/${encodeURIComponent(post.slug)}"><time>${escapeHtml(formatDate(post.publishedAt || post.updatedAt))}</time><div><span class="category">${escapeHtml(post.category || 'NOTES')}</span><h2>${escapeHtml(post.title)}</h2><p>${escapeHtml(post.excerpt || '')}</p></div><span class="row-arrow">↗</span></a>`).join('');
  } catch (error) { list.innerHTML = '<div class="empty-state">The journal is ready for its first entry. Once the site is deployed with its database, published posts will appear here.</div>'; }
}

async function loadArticlePage() {
  const article = $('#article-content');
  if (!article) return;
  const slug = decodeURIComponent(location.pathname.split('/').filter(Boolean).pop() || '');
  try {
    const response = await fetch(`/api/posts/${encodeURIComponent(slug)}`);
    if (!response.ok) throw new Error('Not found');
    const post = await response.json();
    document.title = `${post.title} — Kyan Builds`;
    article.innerHTML = `<a class="article-back" href="/journal">← BACK TO JOURNAL</a><header class="article-header"><span class="category">${escapeHtml(post.category || 'NOTES')}</span><h1>${escapeHtml(post.title)}</h1><p>${escapeHtml(post.excerpt || '')}</p><span class="article-meta">${escapeHtml(formatDate(post.publishedAt || post.updatedAt))} · BY KYAN HARTADI</span></header>${post.coverImage ? `<img class="article-cover" src="${escapeHtml(post.coverImage)}" alt="${escapeHtml(post.title)}">` : '<div class="article-cover">IMAGE PLACEHOLDER</div>'}<div class="article-body">${renderMarkdown(post.body || '')}</div>`;
  } catch (error) { article.innerHTML = '<a class="article-back" href="/journal">← BACK TO JOURNAL</a><div class="empty-state">This journal entry could not be found.</div>'; }
}

loadRecentPosts();
loadJournalPage();
loadArticlePage();
