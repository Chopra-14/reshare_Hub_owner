// 🔥 Detect page automatically
let isLostPage = window.location.pathname.includes("lost");
let dbPath = isLostPage ? "lostItems" : "foundItems";

// ================= FORM =================
function openForm(){
  document.getElementById("popupForm").style.display = "flex";
}

function closeForm(){
  document.getElementById("popupForm").style.display = "none";
}

// ================= SUBMIT =================
function submitForm(){

  let name = document.getElementById("itemName").value.trim();
  let category = document.getElementById("itemCategory").value;
  let location = document.getElementById("itemLocation").value.trim();
  let contactName = document.getElementById("contactName").value.trim();
  let contactPhone = document.getElementById("contactPhone").value.trim();
  let file = document.getElementById("itemImage").files[0];

  if(!name || !category || !location){
    alert("⚠️ Please fill all fields");
    return;
  }

  let reader = new FileReader();

  reader.onload = function(e){

    let data = {
      name,
      category,
      location,
      contactName,
      contactPhone,
      image: e.target.result,
      date: new Date().toLocaleDateString()
    };

    firebase.database().ref(dbPath).push(data)
    .then(()=>{
      alert("✅ Item Added!");
      closeForm();
    });
  };

  if(file){
    reader.readAsDataURL(file);
  } else {
    reader.onload({ target:{ result:"https://placehold.co/300x180?text=No+Image"} });
  }
}

// ================= LOAD ITEMS =================
function loadItems(){

  const container = document.getElementById("itemsGrid");

  firebase.database().ref(dbPath).on("value", snapshot => {

    container.innerHTML = "";

    if(!snapshot.exists()){
      container.innerHTML = "<p>😔 No items found</p>";
      return;
    }

    snapshot.forEach(child => {

      let item = child.val();
      let id = child.key;

      let img = item.image && item.image.length > 20
        ? item.image
        : "https://placehold.co/300x180?text=No+Image";

      // Build flagged badge if item is flagged by admin
      var flagBadge = item.flagged
        ? `<div style="
              background:rgba(245,158,11,0.15);
              border:1px solid rgba(245,158,11,0.4);
              border-radius:8px;
              padding:8px 12px;
              margin-top:10px;
              font-size:12px;
              color:#f59e0b;
              display:flex;
              align-items:flex-start;
              gap:6px;
           ">
             <span style="flex-shrink:0">🚩</span>
             <div>
               <strong>This item has been flagged by Admin.</strong><br>
               <span style="opacity:0.8">Reason: ${item.flagReason || 'Under review'}</span>
             </div>
           </div>`
        : '';

      var safeImg   = img.replace(/'/g,"\'");
      var safeName  = (item.name||'').replace(/'/g,"\'");
      var safePhone = (item.contactPhone||'').replace(/'/g,"\'");

      container.innerHTML += `
      <div class="item-card" data-category="${item.category||''}"
           style="${item.flagged ? 'border:1.5px solid rgba(245,158,11,0.4);' : ''}">

        <div style="position:relative;">
          <img src="${img}" class="item-img" onclick="openImage('${safeImg}')" alt="${item.name||'Item'}">
          ${item.flagged ? `<div style="position:absolute;top:10px;left:10px;background:#f59e0b;color:#000;font-size:10px;font-weight:800;padding:3px 9px;border-radius:20px;letter-spacing:0.05em;">🚩 FLAGGED</div>` : ''}
        </div>

        <div class="card-body">

          <h3 class="item-title">📦 ${item.name||'Untitled'}</h3>

          <p>📂 ${item.category||'—'}</p>
          <p>📍 ${item.location||'—'}</p>
          <p>📅 ${item.date||'—'}</p>
          <p>👤 ${item.contactName||'N/A'}</p>
          <p>📞 ${item.contactPhone||'N/A'}</p>

          ${flagBadge}

          <div class="contact-buttons">
            <a href="tel:${item.contactPhone||''}" class="call-btn">📞 Call</a>
            <a href="https://wa.me/91${item.contactPhone||''}" target="_blank" class="whatsapp-btn">💬 WhatsApp</a>
            <button onclick="openChat('${safePhone}','${safeName}')" class="chat-btn">💬 Chat</button>
          </div>

          ${item.flagged
            ? `<button disabled style="width:100%;margin-top:10px;padding:8px;border-radius:8px;background:rgba(245,158,11,0.1);color:#f59e0b;border:1px solid rgba(245,158,11,0.3);font-size:12px;font-weight:600;cursor:not-allowed;">⚠️ Claiming disabled — item under review</button>`
            : `<button onclick="claimItem('${id}')" class="claim-btn">🏷 Claim</button>`
          }

        </div>
      </div>
      `;
    });

  });
}

// ================= FILTER =================
function setupFilter(){

  let search = document.getElementById("searchInput");
  let filter = document.getElementById("categoryFilter");

  function run(){

    let text = search.value.toLowerCase();
    let cat = filter.value;

    document.querySelectorAll(".item-card").forEach(card => {

      let title = card.querySelector(".item-title").innerText.toLowerCase();
      let category = card.getAttribute("data-category");

      let show = title.includes(text) &&
                 (cat === "all" || category === cat);

      card.style.display = show ? "block" : "none";
    });
  }

  search.addEventListener("input", run);
  filter.addEventListener("change", run);
}

// ================= CLAIM =================
function claimItem(itemId){

  let user = JSON.parse(localStorage.getItem("user"));

  if(!user){
    alert("⚠️ Login required");
    return;
  }

  let claimData = {
    claimantName: user.name || "User",
    claimantEmail: user.email,
    claimantPhone: user.phone || "",
    status: "pending",
    time: new Date().toLocaleString()
  };

  firebase.database().ref("claims/" + itemId).push(claimData)
  .then(()=>{
    alert("✅ Claim request sent!");
  });
}

// ================= IMAGE ZOOM =================
function openImage(src){
  var modal = document.getElementById("imageModal");
  var img   = document.getElementById("modalImg");
  img.src = src;
  modal.style.display = "flex";
  document.body.style.overflow = "hidden";
}

function closeImage(){
  document.getElementById("imageModal").style.display = "none";
  document.body.style.overflow = "";
}

// ================= CHAT =================
let currentChatId="";

function openChat(phone,item){
  currentChatId = phone+"_"+item;
  document.getElementById("chatBox").style.display="flex";
}

function sendMessage(){
  let input=document.getElementById("chatInput");

  if(!input.value.trim()) return;

  firebase.database().ref("chats/"+currentChatId).push({
    text: input.value
  });

  input.value="";
}

function closeChat(){
  document.getElementById("chatBox").style.display="none";
}

// ================= INIT =================
window.onload = function(){
  loadItems();
  setupFilter();
};

// ================= LOGOUT =================
function logout(){
  localStorage.removeItem("user");
  window.location.href="login.html";
}
// ================= IMAGE MODAL EXTRAS =================
// Close on backdrop click + ESC key
(function(){
  var modal = document.getElementById("imageModal");
  if(modal){
    modal.addEventListener("click", function(e){
      if(e.target === modal) closeImage();
    });
  }
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape") closeImage();
  });
})();

// 🔥 POWER AUTOMATE EMAIL FUNCTION
const flowURL = "PASTE_YOUR_FLOW_URL_HERE";

function sendEmail(data) {
  fetch(flowURL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      to_email: data.to_email,
      to_name: data.to_name,
      item_name: data.item_name,
      item_type: data.item_type,
      claimant_name: data.claimant_name,
      claimant_phone: data.claimant_phone,
      claimant_email: data.claimant_email,
      status: data.status,
      admin_note: data.admin_note,
      claim_time: new Date().toLocaleString()
    })
  })
  .then(() => {
    alert("✅ Email sent successfully");
  })
  .catch((err) => {
    console.error(err);
    alert("❌ Failed to send email");
  });
}