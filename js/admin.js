document.addEventListener("DOMContentLoaded",async()=>{
 if(!isSupabaseConfigured()){showToast("Isi konfigurasi Supabase terlebih dahulu.","error");return;}
 const {data:{user}}=await supabaseClient.auth.getUser();if(!user){location.href="login.html";return;}
 const {data:profile}=await supabaseClient.from("profiles").select("*").eq("id",user.id).single();
 if(profile?.role!=="admin"){location.href="dashboard-user.html";return;}
 document.getElementById("admin-name").textContent=profile.full_name||user.email;
 document.getElementById("logout-btn").onclick=async()=>{await supabaseClient.auth.signOut();location.href="index.html";};
 const form=document.getElementById("book-form");
 document.getElementById("show-book-form").onclick=()=>{form.classList.remove("hidden");document.getElementById("book-id").value="";form.reset();};
 document.getElementById("cancel-book-form").onclick=()=>form.classList.add("hidden");
 form.addEventListener("submit",async e=>{
  e.preventDefault();const id=document.getElementById("book-id").value;
  const payload={title:val("book-title"),author:val("book-author"),publisher:val("book-publisher")||null,publication_year:num("book-year"),category:val("book-category")||null,stock:num("book-stock")??0,cover_url:val("book-cover")||null,description:val("book-description")||null};
  const {error}=id?await supabaseClient.from("books").update(payload).eq("id",id):await supabaseClient.from("books").insert(payload);
  if(error)showToast(error.message,"error");else{showToast("Data buku berhasil disimpan.","success");form.classList.add("hidden");loadBooks();}
 });
 await Promise.all([loadBooks(),loadLoans(),loadUsers()]);
 async function loadBooks(){
  const {data,error}=await supabaseClient.from("books").select("*").order("title");const body=document.getElementById("admin-books");
  if(error){body.innerHTML=`<tr><td colspan="5">${esc(error.message)}</td></tr>`;return;}
  document.getElementById("stat-books").textContent=data.length;
  body.innerHTML=data.length?data.map(b=>`<tr><td><strong>${esc(b.title)}</strong><small>${esc(b.publisher||"")}</small></td><td>${esc(b.author)}</td><td>${esc(b.category||"—")}</td><td>${b.stock}</td><td><button class="table-action" data-edit="${b.id}">Edit</button><button class="table-action danger" data-delete="${b.id}">Hapus</button></td></tr>`).join(""):'<tr><td colspan="5">Belum ada buku.</td></tr>';
  body.querySelectorAll("[data-edit]").forEach(btn=>btn.onclick=()=>{const b=data.find(x=>x.id===btn.dataset.edit);document.getElementById("book-id").value=b.id;document.getElementById("book-title").value=b.title;document.getElementById("book-author").value=b.author;document.getElementById("book-publisher").value=b.publisher||"";document.getElementById("book-year").value=b.publication_year||"";document.getElementById("book-category").value=b.category||"";document.getElementById("book-stock").value=b.stock;document.getElementById("book-cover").value=b.cover_url||"";document.getElementById("book-description").value=b.description||"";form.classList.remove("hidden");form.scrollIntoView({behavior:"smooth"});});
  body.querySelectorAll("[data-delete]").forEach(btn=>btn.onclick=async()=>{if(!confirm("Hapus buku ini? Peminjaman lama dapat mencegah penghapusan."))return;const {error}=await supabaseClient.from("books").delete().eq("id",btn.dataset.delete);if(error)showToast(error.message,"error");else{showToast("Buku dihapus.","success");loadBooks();}});
 }
 async function loadLoans(){
  const {data,error}=await supabaseClient.from("loans").select("*, books(title), profiles(full_name,email)").order("created_at",{ascending:false});const body=document.getElementById("admin-loans");
  if(error){body.innerHTML=`<tr><td colspan="5">${esc(error.message)}</td></tr>`;return;}
  document.getElementById("stat-loans").textContent=data.length;document.getElementById("stat-pending").textContent=data.filter(x=>x.status==="pending").length;
  body.innerHTML=data.length?data.map(x=>`<tr><td><strong>${esc(x.profiles?.full_name||"Pengguna")}</strong><small>${esc(x.profiles?.email||"")}</small></td><td>${esc(x.books?.title||"Buku")}</td><td>${date(x.created_at)}</td><td>${pill(x.status)}</td><td>${x.status==="pending"?`<button class="table-action" data-approve="${x.id}">Setujui</button><button class="table-action danger" data-reject="${x.id}">Tolak</button>`:x.status==="approved"?`<button class="table-action" data-return="${x.id}">Konfirmasi kembali</button>`:"—"}</td></tr>`).join(""):'<tr><td colspan="5">Belum ada permintaan.</td></tr>';
  body.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>act("approve_book_loan",{p_loan_id:b.dataset.approve},"Peminjaman disetujui."));
  body.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>act("reject_book_loan",{p_loan_id:b.dataset.reject},"Permintaan ditolak."));
  body.querySelectorAll("[data-return]").forEach(b=>b.onclick=()=>act("return_book_loan",{p_loan_id:b.dataset.return},"Pengembalian dikonfirmasi."));
 }
 async function act(fn,args,msg){const {error}=await supabaseClient.rpc(fn,args);if(error)showToast(error.message,"error");else{showToast(msg,"success");loadLoans();loadBooks();}}
 async function loadUsers(){const {data,error}=await supabaseClient.from("profiles").select("*").order("created_at",{ascending:false});const body=document.getElementById("admin-users");if(error){body.innerHTML=`<tr><td colspan="4">${esc(error.message)}</td></tr>`;return;}document.getElementById("stat-users").textContent=data.length;body.innerHTML=data.length?data.map(u=>`<tr><td><strong>${esc(u.full_name||"—")}</strong></td><td>${esc(u.email||"—")}</td><td><span class="status">${esc(u.role)}</span></td><td>${date(u.created_at)}</td></tr>`).join(""):'<tr><td colspan="4">Belum ada pengguna.</td></tr>';}
 function val(id){return document.getElementById(id).value.trim();}function num(id){const v=document.getElementById(id).value;return v?Number(v):null;}
});
function date(d){return d?new Date(d).toLocaleDateString("id-ID"):"—";}
function pill(s){const n={pending:"Menunggu",approved:"Dipinjam",rejected:"Ditolak",returned:"Dikembalikan"};return `<span class="status status-${s}">${n[s]||s}</span>`;}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showToast(m,t="info"){const e=document.getElementById("toast");e.textContent=m;e.className=`toast show ${t}`;setTimeout(()=>e.classList.remove("show"),4000);}
