document.addEventListener("DOMContentLoaded",async()=>{
 if(!isSupabaseConfigured()){showToast("Konfigurasikan Supabase terlebih dahulu.","error");return;}
 const {data:{user}}=await supabaseClient.auth.getUser();if(!user){location.href="login.html";return;}
 const {data:profile}=await supabaseClient.from("profiles").select("*").eq("id",user.id).single();
 if(profile?.role==="admin"){location.href="dashboard-admin.html";return;}
 document.getElementById("user-name").textContent=profile?.full_name||user.email;
 document.getElementById("year").textContent=new Date().getFullYear();
 document.getElementById("logout-btn").onclick=async()=>{await supabaseClient.auth.signOut();location.href="index.html";};
 const {data:loans,error}=await supabaseClient.from("loans").select("*, books(title,author)").eq("user_id",user.id).order("created_at",{ascending:false});
 const tbody=document.getElementById("user-loans");
 if(error){tbody.innerHTML=`<tr><td colspan="4">${escapeHtml(error.message)}</td></tr>`;return;}
 const list=loans||[];
 document.getElementById("user-pending").textContent=list.filter(x=>x.status==="pending").length;
 document.getElementById("user-active").textContent=list.filter(x=>x.status==="approved").length;
 document.getElementById("user-done").textContent=list.filter(x=>x.status==="returned").length;
 tbody.innerHTML=list.length?list.map(x=>`<tr><td><strong>${escapeHtml(x.books?.title||"Buku dihapus")}</strong><small>${escapeHtml(x.books?.author||"")}</small></td><td>${formatDate(x.loan_date||x.created_at)}</td><td>${formatDate(x.due_date)}</td><td>${statusPill(x.status)}</td></tr>`).join(""):'<tr><td colspan="4" class="empty-cell">Belum ada riwayat peminjaman. <a href="index.html#katalog">Cari buku</a>.</td></tr>';
});
function formatDate(d){return d?new Date(d).toLocaleDateString("id-ID"):"—";}
function statusPill(s){const names={pending:"Menunggu",approved:"Dipinjam",rejected:"Ditolak",returned:"Dikembalikan"};return `<span class="status status-${s}">${names[s]||s}</span>`;}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showToast(m,t="info"){const e=document.getElementById("toast");e.textContent=m;e.className=`toast show ${t}`;setTimeout(()=>e.classList.remove("show"),3500);}
