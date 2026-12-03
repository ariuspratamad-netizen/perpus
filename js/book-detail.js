document.addEventListener("DOMContentLoaded",async()=>{
 const root=document.getElementById("detail-content");if(!isSupabaseConfigured()){root.innerHTML='<div class="empty-state">Konfigurasikan Supabase terlebih dahulu.</div>';return;}
 const id=new URLSearchParams(location.search).get("id");if(!id){root.innerHTML='<div class="empty-state">ID buku tidak ditemukan.</div>';return;}
 const {data:b,error}=await supabaseClient.from("books").select("*").eq("id",id).single();
 if(error||!b){root.innerHTML='<div class="empty-state">Buku tidak ditemukan.</div>';return;}
 const cover=b.cover_url?`<img src="${escapeAttr(b.cover_url)}" alt="Sampul buku">`:`<div class="cover-placeholder">${escapeHtml(b.title)}</div>`;
 root.innerHTML=`<div class="detail-cover">${cover}</div><article class="detail-copy"><span class="eyebrow">${escapeHtml(b.category||"KOLEKSI BUKU")}</span><h1>${escapeHtml(b.title)}</h1><p class="detail-author">Oleh ${escapeHtml(b.author||"Penulis tidak diketahui")}</p><div class="detail-meta"><span>Penerbit: ${escapeHtml(b.publisher||"—")}</span><span>Tahun: ${escapeHtml(b.publication_year||"—")}</span><span>Stok: ${Number(b.stock)}</span></div><p>${escapeHtml(b.description||"Belum ada deskripsi untuk buku ini.")}</p><button id="borrow-btn" class="btn btn-primary" ${Number(b.stock)<1?"disabled":""}>Ajukan peminjaman</button><p class="muted small">Permintaan akan menunggu persetujuan admin.</p></article>`;
 document.getElementById("borrow-btn").onclick=async()=>{
  const {data:{user}}=await supabaseClient.auth.getUser();if(!user){location.href="login.html";return;}
  const btn=document.getElementById("borrow-btn");btn.disabled=true;btn.textContent="Mengirim...";
  const {error}=await supabaseClient.rpc("request_book_loan",{p_book_id:id});
  btn.disabled=false;btn.textContent="Ajukan peminjaman";
  if(error)showToast(error.message,"error");else showToast("Permintaan peminjaman berhasil dikirim.","success");
 };
});
