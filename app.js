// app.js — merged version with live poll & single vote

/* --------- Language system (multi) --------- */
const switcher = document.getElementById("language-switcher");
function applyLang(lang){
  document.querySelectorAll(".multi").forEach(el=>{
    if(el.dataset[lang]) el.innerHTML = el.dataset[lang];
  });
  document.querySelectorAll(".m-placeholder").forEach(el=>{
    if(el.dataset[lang]) el.placeholder = el.dataset[lang];
  });
}
applyLang("ar");
switcher.addEventListener("change", e=> applyLang(e.target.value));

/* --------- 3D tilt panels (mouse move) --------- */
const tiltEls = document.querySelectorAll("[data-tilt]");
tiltEls.forEach(el=>{
  el.addEventListener("mousemove", (ev)=>{
    const rect = el.getBoundingClientRect();
    const x = (ev.clientX - rect.left) / rect.width;
    const y = (ev.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 1;
    const rotateX = (0.5 - y) * 1;
    el.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(6px)`;
  });
  el.addEventListener("mouseleave", ()=> el.style.transform = 'perspective(900px) rotateX(0) rotateY(0) translateZ(0)');
});

/* --------- Local poll storage & UI glue --------- */
const addOptionBtn = document.getElementById("add-option");
const newOptionInput = document.getElementById("new-option");
const optionsList = document.getElementById("options-list");
let options = [];

function renderOptions(){
  optionsList.innerHTML = "";
  options.forEach((o, i)=>{
    const div = document.createElement("div");
    div.className = "opt-item";
    div.innerHTML = `<strong>${i+1}.</strong> ${o} <button data-i="${i}" class="remove small ghost">حذف</button>`;
    optionsList.appendChild(div);
  });
}
addOptionBtn.addEventListener("click", ()=>{
  const v = newOptionInput.value.trim();
  if(!v) return;
  options.push(v);
  newOptionInput.value = "";
  renderOptions();
});
optionsList.addEventListener("click", e=>{
  if(e.target.classList.contains("remove")){
    const i = +e.target.dataset.i;
    options.splice(i,1);
    renderOptions();
  }
});

/* Create poll -> save to localStorage and show share area */
const createBtn = document.getElementById("create");
const shareArea = document.getElementById("share-area");
const shareLink = document.getElementById("share-link");
const qrImg = document.getElementById("qr-img");

createBtn.addEventListener("click", ()=>{
  const title = document.getElementById("poll-title").value.trim();
  if(!title){ alert("أدخل نص السؤال"); return; }
  const desc = document.getElementById("poll-desc").value.trim();
  const endTime = document.getElementById("end-time").value || null;

  const poll = { id: 'poll-'+Date.now(), title, desc, options, votes: options.map(_=>0), votedUsers: [], endTime };
  localStorage.setItem("lastPoll", JSON.stringify(poll));

  // show share area
  shareArea.classList.remove("hidden");
  const url = location.href.split('#')[0] + '#poll=' + encodeURIComponent(poll.id);
  shareLink.textContent = url;

  // generate QR
  qrImg.src = ""; // reset
  const qr = new QRCode(document.createElement('div'), { text: url, width: 200, height: 200 });
  setTimeout(()=>{
    const qrEl = qr._el || qr._oDrawing._el;
    const img = qrEl.querySelector('img') || qrEl.querySelector('canvas');
    if(img){
      if(img.tagName === 'IMG') qrImg.src = img.src;
      else qrImg.src = img.toDataURL();
    }
  },150);

  // small pulse animation on share
  shareArea.animate([{opacity:.7, transform:'translateY(6px)'},{opacity:1, transform:'translateY(0)'}], {duration:450, easing:'cubic-bezier(.2,.9,.2,1)'});
});

/* --------- Voting & live results --------- */
const voteBtn = document.getElementById('vote-btn');
const vOptions = document.getElementById('v-options');
const vStatus = document.getElementById('v-status');
const resultsDiv = document.getElementById('results');
const resultsList = document.getElementById('results-list');

let voterId = localStorage.getItem('voterId');
if(!voterId){ voterId='v-'+Date.now()+'-'+Math.floor(Math.random()*10000); localStorage.setItem('voterId', voterId); }

function getPoll(){
  return JSON.parse(localStorage.getItem("lastPoll") || "null");
}

function showResults(){
  const poll = getPoll();
  if(!poll) return;
  resultsDiv.style.display='block';
  resultsList.innerHTML="";
  poll.options.forEach((opt,i)=>{
    const count = poll.votes[i];
    const total = poll.votes.reduce((a,b)=>a+b,0);
    const percent = total ? Math.round(count/total*100) : 0;
    const bar=document.createElement("div");
    bar.className="bar";
    bar.innerHTML=`<div class="bar-fill" style="width:${percent}%">${opt} - ${percent}%</div>`;
    resultsList.appendChild(bar);
  });
}

function renderVoteOptions(){
  const poll = getPoll();
  if(!poll) return;
  vOptions.innerHTML="";
  poll.options.forEach((opt,i)=>{
    const label=document.createElement("label");
    label.innerHTML=`<input type="radio" name="vote" value="${i}"> ${opt}`;
    vOptions.appendChild(label);
  });
}
renderVoteOptions();

voteBtn.addEventListener("click", ()=>{
  const poll = getPoll();
  if(!poll){ alert("لا يوجد تصويت محفوظ."); return; }

  if(poll.votedUsers.includes(voterId)){
    vStatus.innerText="لقد قمت بالتصويت مسبقاً.";
    showResults();
    return;
  }

  const checked = document.querySelector('input[name="vote"]:checked');
  if(!checked) return alert("اختر خياراً");

  const idx = +checked.value;
  poll.votes[idx] = (poll.votes[idx]||0)+1;
  poll.votedUsers.push(voterId);
  localStorage.setItem("lastPoll", JSON.stringify(poll));

  vStatus.innerText="تم التصويت بنجاح!";
  showResults();
});

/* --------- Background particles (canvas) --------- */
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');
let w = canvas.width = innerWidth;
let h = canvas.height = innerHeight;
const particles = [];
const P = 5000;

function rand(a,b){ return a + Math.random()*(b-a) }
function initParticles(){
  particles.length = 0;
  for(let i=0;i<P;i++){
    particles.push({
      x: Math.random()*w,
      y: Math.random()*h,
      r: rand(0.6,2.5),
      vx: rand(-0.3,0.3),
      vy: rand(-0.15,0.15),
      hue: rand(170,200),
      life: rand(60,200)
    });
  }
}
function resize(){ w = canvas.width = innerWidth; h = canvas.height = innerHeight; initParticles(); }
addEventListener('resize', resize);
initParticles();

function loop(){
  ctx.clearRect(0,0,w,h);
  const g = ctx.createRadialGradient(w*0.2,h*0.2,0,w*0.6,h*0.6, Math.max(w,h));
  g.addColorStop(0, 'rgba(0,255,255,0.03)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0,0,w,h);

  particles.forEach(p=>{
    p.x += p.vx; 
    p.y += p.vy;
    p.life--;
    if(p.life <= 0){ p.x=Math.random()*w; p.y=Math.random()*h; p.life=rand(60,200); }
    if(p.x < -10) p.x = w + 10;
    if(p.x > w + 10) p.x = -10;
    if(p.y < -10) p.y = h + 10;
    if(p.y > h + 10) p.y = -10;

    const alpha = Math.max(0.06, Math.min(0.7, p.life/200));
    ctx.beginPath();
    ctx.fillStyle = `hsla(${p.hue}, 90%, 60%, ${alpha})`;
    ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill();
  });

  requestAnimationFrame(loop);
}
loop();

/* small click ripple on action button */
document.querySelectorAll('.action-btn').forEach(btn=>{
  btn.addEventListener('click', (e)=>{
    const r = document.createElement('span');
    r.className = 'ripple';
    const rect = btn.getBoundingClientRect();
    r.style.left = (e.clientX - rect.left) + 'px';
    r.style.top = (e.clientY - rect.top) + 'px';
    btn.appendChild(r);
    setTimeout(()=> r.remove(),800);
  });
});

const style = document.createElement('style');
style.innerHTML = `.ripple{position:absolute;width:12px;height:12px;background:rgba(255,255,255,0.25);border-radius:50%;transform:translate(-50%,-50%) scale(0);animation:rip .7s ease-out;pointer-events:none}.action-btn{position:relative;overflow:hidden}@keyframes rip{to{transform:translate(-50%,-50%) scale(18);opacity:0}}`;
document.head.appendChild(style);
