document.addEventListener("DOMContentLoaded", async () => {
  const year = document.getElementById("year"); if (year) year.textContent = new Date().getFullYear();
  const toast = (msg, type="info") => showToast(msg, type);
  if (!isSupabaseConfigured()) {
    const grid = document.getElementById("catalog-grid");
    if (grid) grid.innerHTML = '<div class="empty-state">Katalog akan tampil setelah konfigurasi Supabase di <code>js/supabase-config.js</code> diisi dan database dibuat.</div>';
    return;
  }
  const { data: { session } } = await supabaseClient.auth.getSession();
  const login = document.getElementById("nav-login"), register = document.getElementById("nav-register");
  const dash = document.getElementById("nav-dashboard"), logout = document.getElementById("nav-logout");
  if (session) {
    if(login) login.classList.add("hidden"); if(register) register.classList.add("hidden");
    if(dash) { dash.classList.remove("hidden"); dash.href = await getDashboardPath(); }
    if(logout) { logout.classList.remove("hidden"); logout.onclick = async()=>{await supabaseClient.auth.signOut();location.reload();}; }
  }
  const grid = document.getElementById("catalog-grid"), search = document.getElementById("book-search"), filter = document.getElementById("category-filter");
  let books = [];
  const {data, error} = await supabaseClient.from("books").select("*").order("title");
  if(error) { if(grid) grid.innerHTML = `<div class="empty-state">Gagal memuat katalog: ${escapeHtml(error.message)}</div>`; return; }
  books = data || [];
  const categories = [...new Set(books.map(b=>b.category).filter(Boolean))].sort();
  if(filter) categories.forEach(c=>filter.add(new Option(c,c)));
  function render() {
    if(!grid) return;
    const q=(search?.value||"").toLowerCase(), cat=filter?.value||"";
    const list=books.filter(b=>(!cat||b.category===cat)&&(`${b.title} ${b.author}`.toLowerCase().includes(q)));
    grid.innerHTML = list.length ? list.map(b=>`<article class="book-card"><a href="book-detail.html?id=${encodeURIComponent(b.id)}" class="cover-wrap">${coverHtml(b)}<span class="stock-tag">${Number(b.stock)>0?`Tersedia ${b.stock}`:"Stok habis"}</span></a><div class="book-info"><span class="book-category">${escapeHtml(b.category||"Umum")}</span><h3><a href="book-detail.html?id=${encodeURIComponent(b.id)}">${escapeHtml(b.title)}</a></h3><p>${escapeHtml(b.author||"Penulis tidak diketahui")}</p></div></article>`).join("") : '<div class="empty-state">Buku tidak ditemukan. Coba kata kunci lain.</div>';
  }
  search?.addEventListener("input",render); filter?.addEventListener("change",render); render();
});
async function getDashboardPath() {
  const {data:{user}}=await supabaseClient.auth.getUser(); if(!user) return "login.html";
  const {data}=await supabaseClient.from("profiles").select("role").eq("id",user.id).single();
  return data?.role==="admin"?"dashboard-admin.html":"dashboard-user.html";
}
function coverHtml(b) {
  const url=b.cover_url;
  return url ? `<img src="${escapeAttr(url)}" alt="Sampul ${escapeAttr(b.title)}" onerror="this.outerHTML='<div class=&quot;cover-placeholder&quot;>Baca<br>Ruang</div>'">` : `<div class="cover-placeholder">${escapeHtml((b.title||"B").slice(0,22))}</div>`;
}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function escapeAttr(s=""){return escapeHtml(s);}
function showToast(message,type="info"){const el=document.getElementById("toast");if(!el)return;el.textContent=message;el.className=`toast show ${type}`;clearTimeout(window.__toastTimer);window.__toastTimer=setTimeout(()=>el.classList.remove("show"),3800);}
