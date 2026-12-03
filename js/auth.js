document.addEventListener("DOMContentLoaded",()=>{
  const loginForm=document.getElementById("login-form"), regForm=document.getElementById("register-form");
  if(!isSupabaseConfigured()){showToast("Isi konfigurasi Supabase terlebih dahulu di js/supabase-config.js","error");[loginForm,regForm].forEach(f=>{if(f)f.querySelector("button").disabled=true;});return;}
  loginForm?.addEventListener("submit",async e=>{
    e.preventDefault();const btn=e.submitter;setBusy(btn,true);
    const email=document.getElementById("email").value.trim(),password=document.getElementById("password").value;
    const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
    setBusy(btn,false);
    if(error){showToast(error.message,"error");return;}
    const {data:profile}=await supabaseClient.from("profiles").select("role").eq("id",data.user.id).single();
    location.href=profile?.role==="admin"?"dashboard-admin.html":"dashboard-user.html";
  });
  regForm?.addEventListener("submit",async e=>{
    e.preventDefault();const btn=e.submitter;setBusy(btn,true);
    const full_name=document.getElementById("full-name").value.trim(),email=document.getElementById("email").value.trim(),password=document.getElementById("password").value;
    const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{full_name}}});
    setBusy(btn,false);
    if(error){showToast(error.message,"error");return;}
    if(data.session){showToast("Pendaftaran berhasil. Silakan masuk.","success");setTimeout(()=>location.href="dashboard-user.html",1000);}
    else showToast("Pendaftaran berhasil. Periksa email untuk konfirmasi, lalu masuk.","success");
  });
});
function setBusy(btn,busy){if(!btn)return;btn.disabled=busy;btn.dataset.original??=btn.textContent;btn.textContent=busy?"Memproses...":btn.dataset.original;}
