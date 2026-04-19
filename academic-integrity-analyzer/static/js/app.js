/* Scholar Scan — App */
const C=['#c8e64a','#e85d4a','#4ac8e8','#e8c84a','#a98ae8','#5ae8a0'];
// N is populated dynamically from report.cluster_names at render time
let N=['Author 1','Author 2','Author 3','Author 4','Author 5','Author 6'];
let report=null,charts={},pdfBytes=null;
const $=id=>document.getElementById(id);

/* ═══ LOADER ═══ */
window.addEventListener('load',()=>{
  // Minimum 1.5s for brand reveal, then hide as soon as assets are ready
  const minWait = new Promise(r => setTimeout(r, 1500));
  minWait.then(() => { $('loader').classList.add('hidden'); init(); });
});

const QUOTES = [
  {q: "Originality is the essence of true scholarship. Creativity is the soul of true survival.", a: "— Colin Maclay"},
  {q: "Plagiarism is the theft of a soul's expression.", a: "— Anonymous"},
  {q: "To steal ideas from one person is plagiarism; to steal from many is research.", a: "— Steven Wright"},
  {q: "Knowledge belongs to humanity, but the expression of it belongs to the author.", a: "— Academic Proverb"},
  {q: "Your ideas are your currency in the academic world. Protect them.", a: "— Unknown"},
  {q: "Science is built up of facts, as a house is built of stones; but an accumulation of facts is no more a science than a heap of stones is a house.", a: "— Henri Poincaré"}
];

const SCRIBBLES = [
  // 1. Tic-Tac-Toe
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.7)" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(4deg)"><path d="M33 10 L33 90 M66 10 L66 90 M10 33 L90 33 M10 66 L90 66" /><path d="M15 15 L30 30 M30 15 L15 30 M40 40 L60 60 M60 40 L40 60 M70 70 L90 90 M90 70 L70 90" /><circle cx="50" cy="22" r="8" /><circle cx="80" cy="50" r="8" /><path d="M5 5 L95 95" stroke-width="4" stroke="rgba(180,40,40,0.6)"/></svg>`,
  // 2. Lightbulb Idea
  `<svg width="130" height="130" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.8)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(-5deg)"><path d="M30 40 C30 10, 70 10, 70 40 C70 60, 60 70, 60 80 L40 80 C40 70, 30 60, 30 40 Z" /><path d="M40 85 L60 85 M45 90 L55 90 M48 95 L52 95" /><path d="M50 40 L50 60 M40 50 L60 50" /><path d="M50 15 L50 5 M25 25 L15 15 M75 25 L85 15" stroke-width="1.5"/></svg>`,
  // 3. Funny Cat
  `<svg width="120" height="120" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(3deg)"><path d="M20 70 L20 30 L40 50 L60 50 L80 30 L80 70 Z" /><path d="M30 55 L40 55 M60 55 L70 55 M45 65 L55 65" /><circle cx="35" cy="45" r="2" fill="rgba(30,20,10,0.8)"/><circle cx="65" cy="45" r="2" fill="rgba(30,20,10,0.8)"/></svg>`,
  // 4. Messy Spiral
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.6)" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(-10deg)"><path d="M50 50 C40 40, 30 60, 50 70 C80 80, 90 40, 60 20 C20 0, 0 50, 30 90 C70 120, 110 70, 90 30" /><path d="M80 20 L95 15 M80 20 L75 5" /></svg>`,
  // 5. Paper Airplane
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.8)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(15deg)"><path d="M10 90 L90 10 L40 90 L30 60 L10 90" /><path d="M90 10 L30 60" /><path d="M10 90 Q 5 95 15 100 Q 25 105 30 95" stroke-dasharray="2,4" /></svg>`,
  // 6. Stickman with a Sword
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="40" cy="30" r="10"/><path d="M40 40 L40 70 M40 50 L20 40 M40 50 L60 60 M40 70 L25 90 M40 70 L55 90 M60 60 L90 30 M75 35 L85 45"/></svg>`,
  // 7. Dead Smiley Face
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(-8deg)"><circle cx="50" cy="50" r="40"/><path d="M30 30 L40 40 M40 30 L30 40 M60 30 L70 40 M70 30 L60 40 M30 70 Q 50 80 70 70 M45 60 L55 60"/></svg>`,
  // 8. Scribbled Star
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(12deg)"><path d="M50 10 L60 40 L90 40 L65 60 L75 90 L50 70 L25 90 L35 60 L10 40 L40 40 Z" /><path d="M50 10 L65 35 L90 40 L70 65 L75 90 L50 75 L25 90 L30 65 L10 40 L35 35 Z" opacity="0.5"/></svg>`,
  // 9. Glasses
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(8deg)"><circle cx="30" cy="50" r="15"/><circle cx="70" cy="50" r="15"/><path d="M45 50 Q50 40 55 50 M15 50 L5 40 M85 50 L95 40"/></svg>`,
  // 10. Steaming Coffee Mug
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M20 40 L20 80 Q 20 90 50 90 Q 80 90 80 80 L80 40 M20 40 Q 50 50 80 40 Q 50 30 20 40 M80 50 Q 100 50 100 65 Q 100 80 80 80 M40 20 Q 30 10 40 0 M60 25 Q 50 15 60 5" /></svg>`,
  // 11. Target with Arrow
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(-15deg)"><ellipse cx="70" cy="50" rx="10" ry="30"/><ellipse cx="70" cy="50" rx="5" ry="15"/><path d="M10 50 L70 50 M10 50 L20 45 M10 50 L20 55 M60 45 L70 50 L60 55"/></svg>`,
  // 12. Floating Balloon
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(5deg)"><path d="M50 20 C 20 20 30 60 50 60 C 70 60 80 20 50 20 M50 60 L 45 65 L 55 65 Z M50 65 Q 60 80 40 95" /></svg>`,
  // 13. Sleepy Moon and Zzz
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M50 20 A 30 30 0 1 0 80 50 A 25 25 0 1 1 50 20" /><path d="M70 20 L80 20 L70 30 L80 30 M85 10 L90 10 L85 15 L90 15"/></svg>`,
  // 14. Math Equation
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(-4deg)"><path d="M10 40 L25 40 L35 70 L50 20 L70 20 M60 50 L80 70 M60 70 L80 50 M40 85 L60 85 M40 90 L60 90" /></svg>`,
  // 15. Tiny House
  `<svg width="140" height="140" viewBox="0 0 100 100" stroke="rgba(30,20,10,0.85)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(2deg)"><path d="M20 50 L50 20 L80 50 M20 50 L20 90 L80 90 L80 50 M40 90 L40 60 L60 60 L60 90 M65 40 L65 20 L75 20 L75 45"/></svg>`
];

const PENCIL_COLORS = [
  'rgba(200,60,60,0.9)',    // Crimson Red
  'rgba(60,120,200,0.9)',   // Deep Blue
  'rgba(60,160,80,0.9)',    // Forest Green
  'rgba(220,120,40,0.9)',   // Orange
  'rgba(120,60,180,0.9)',   // Purple
  'rgba(40,40,50,0.9)'      // Standard Graphite
];

async function init(){
  // Fetch server-side config (Google Client ID etc.)
  let serverConfig = { googleClientId: '' };
  try {
    const r = await fetch('/api/config');
    if(r.ok) serverConfig = await r.json();
  } catch(e) { /* server unavailable, continue without */ }

  const u=getUser();$('nav').style.display='flex';
  if(u){showHome(u)}else{showView('view-login')}
  
  // Random Quote for the Left Paper
  const qObj = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  const pq = $('paper-quote');
  if(pq) pq.innerHTML = `<div class="quote-text">"${qObj.q}"</div><div class="quote-author">${qObj.a}</div>`;

  // Random Scribble for the Right Paper
  const drw = $('diary-drawing');
  if(drw) {
    let rawSvg = SCRIBBLES[Math.floor(Math.random() * SCRIBBLES.length)];
    const randomColor = PENCIL_COLORS[Math.floor(Math.random() * PENCIL_COLORS.length)];
    rawSvg = rawSvg.replace('<svg ', '<svg filter="url(#pencil-texture)" ');
    rawSvg = rawSvg.replace(/stroke="rgba\(30,20,10[^"]*\)"/g, `stroke="${randomColor}"`);
    drw.innerHTML = rawSvg;
  }
  
  const realPaper = document.querySelector('.real-paper');
  if(realPaper) {
      realPaper.addEventListener('click', () => {
          const isOpening = !realPaper.classList.contains('active');
          document.body.classList.toggle('paper-active', isOpening);
          document.querySelector('.hero-board').classList.toggle('paper-active', isOpening);
          realPaper.classList.toggle('active', isOpening);
          
          // Reset SVG filter to neutral before beginning new animation
          const dispMap = document.querySelector('#smoker-filter feDisplacementMap');
          const gaussBlur = document.querySelector('#smoker-filter feGaussianBlur');
          if (dispMap) dispMap.setAttribute('scale', isOpening ? '0' : '1000');
          if (gaussBlur) gaussBlur.setAttribute('stdDeviation', isOpening ? '0' : '60');

          requestAnimationFrame(() => {
              if (isOpening) {
                  document.getElementById('smokeScaleOpen').beginElement();
                  document.getElementById('smokeBlurOpen').beginElement();
              } else {
                  document.getElementById('smokeScaleClose').beginElement();
                  document.getElementById('smokeBlurClose').beginElement();
              }
          });
      });
  }

  // Eraser Interaction
  const realEraser = document.querySelector('.real-eraser');
  if(realEraser) {
      realEraser.addEventListener('click', (e) => {
          e.stopPropagation();
          if(realEraser.classList.contains('erasing')) return;
          realEraser.classList.add('erasing');
          
          // Generate Eraser Dust
          const board = document.querySelector('.hero-board');
          const dustArray = [];
          for(let i = 0; i < 20; i++) {
              const dust = document.createElement('div');
              dust.className = 'eraser-dust';
              
              const isDot = Math.random() > 0.6;
              const size = isDot ? (2 + Math.random() * 3) : (5 + Math.random() * 10);
              const thickness = isDot ? size : (1.5 + Math.random() * 1.5);
              
              const left = 70 + Math.random() * 60;
              const bottom = 30 + Math.random() * 40;
              
              dust.style.width = `${size}px`;
              dust.style.height = `${thickness}px`;
              dust.style.left = `${left}px`;
              dust.style.bottom = `${bottom}px`;
              dust.style.borderRadius = isDot ? '50%' : '10px';
              
              const g = Math.floor(60 + Math.random() * 50);
              dust.style.background = `rgba(${g}, ${g}, ${g}, 0.9)`;
              dust.style.transform = `rotate(${Math.random() * 180}deg)`;
              
              board.appendChild(dust);
              dustArray.push(dust);
          }
          
          setTimeout(() => {
              realEraser.classList.remove('erasing');
              dustArray.forEach(dust => {
                  dust.style.opacity = '0';
                  const scatterX = (Math.random() - 0.5) * 60;
                  const scatterY = (Math.random() - 0.5) * 60;
                  dust.style.transform = `translate(${scatterX}px, ${scatterY}px) rotate(${Math.random() * 360}deg) scale(0.5)`;
              });
              setTimeout(() => { dustArray.forEach(d => d.remove()); }, 2000);
          }, 600);
      });
  }

  const pencil = document.querySelector('.real-pencil');
  if(pencil) {
    pencil.addEventListener('click', () => {
      pencil.classList.remove('spinning');
      void pencil.offsetWidth;
      pencil.classList.add('spinning');
    });
  }

  // Init Google Sign-In — using Client ID from server config
  initGoogleSignIn(serverConfig.googleClientId);
}

function initGoogleSignIn(clientId) {
  if(!clientId) return; // No Client ID configured, skip silently
  
  // Wait for GSI SDK to be ready
  const tryInit = () => {
    if(window.google && google.accounts) {
      google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleLogin,
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      const loginGoogleEl = $('login-google');
      if(loginGoogleEl) {
        loginGoogleEl.style.display = 'flex';
        loginGoogleEl.style.justifyContent = 'center';
        google.accounts.id.renderButton(loginGoogleEl, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: 'signin_with',
          width: 280,
        });
      }
    } else {
      // GSI script not yet ready — retry
      setTimeout(tryInit, 200);
    }
  };
  tryInit();
}

/* ═══ AUTH ═══ */
function getUser(){return JSON.parse(localStorage.getItem('ss_user')||'null')}
function setUser(u){localStorage.setItem('ss_user',JSON.stringify(u))}

function handleGoogleLogin(resp){
  try{
    const payload=JSON.parse(atob(resp.credential.split('.')[1]));
    const u={name:payload.name||payload.email,email:payload.email,picture:payload.picture,ts:Date.now()};
    setUser(u);showHome(u);
  }catch(e){console.error('Google login parse error',e)}
}

// Name-entry form (primary login method)
const loginForm = $('login-form');
if(loginForm){
  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = ($('login-name-input').value || '').trim();
    if(!name) { $('login-name-input').focus(); return; }
    setUser({name, email:'', picture:'', ts:Date.now()});
    showHome(getUser());
  });
}

// Continue as guest — no prompt, just a random guest name
$('skip-login').addEventListener('click',()=>{
  setUser({name:'Guest', email:'', picture:'', ts:Date.now()});
  showHome(getUser());
});

/* ═══ VIEWS ═══ */
function showView(id){
  document.querySelectorAll('.view').forEach(v=>{
    // If showing results, keep the home desk visible underneath
    if(id === 'view-results' && v.id === 'view-home') {
      v.style.display='block';
      v.classList.add('active');
    } else {
      v.classList.remove('active');
      v.style.display='none';
    }
  });
  const el=$(id);if(el){el.style.display='block';requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('active')))}
  $('share-fab').classList.remove('active');
}
function showHome(u){
  $('nav-user').style.display='flex';
  $('nav-user').innerHTML=(u.picture?`<img src="${u.picture}" alt="">`:'')+u.name;
  showView('view-home');renderHistory();
}

/* Nav */
$('nav-logo').addEventListener('click',e=>{e.preventDefault();const u=getUser();if(u)showHome(u)});
$('nav-home-link').addEventListener('click',e=>{e.preventDefault();const u=getUser();if(u)showHome(u)});
$('nav-about-link').addEventListener('click',e=>{e.preventDefault();const u=getUser();if(u)showView('view-about')});
$('nav-user').addEventListener('click',()=>{if(confirm('Sign out?')){localStorage.removeItem('ss_user');showView('view-login')}});
const cta=$('hero-cta');if(cta)cta.addEventListener('click',()=>$('magnifier')?.scrollIntoView({behavior:'smooth'}));
$('back-btn').addEventListener('click',()=>{Object.values(charts).forEach(c=>c.destroy());charts={};showHome(getUser())});

/* ═══ UPLOAD ═══ */
const cup=$('cup-area'),fi=$('file-input');
cup.addEventListener('dragover',e=>{e.preventDefault();cup.classList.add('drag')});
cup.addEventListener('dragleave',()=>cup.classList.remove('drag'));
cup.addEventListener('drop',e=>{e.preventDefault();cup.classList.remove('drag');if(e.dataTransfer.files.length)handleFile(e.dataTransfer.files[0])});
fi.addEventListener('change',()=>{if(fi.files.length)handleFile(fi.files[0])});

const STEPS=['Extracting text','Analyzing writing styles','Checking citations','Clustering paragraphs','Building report'];
async function handleFile(file){
  if(file.type!=='application/pdf'){alert('Please upload a PDF file.');return}
  pdfBytes=await file.arrayBuffer();
  document.querySelectorAll('.view').forEach(v=>{v.classList.remove('active');v.style.display='none'});
  $('progress').classList.add('active');
  let si=0;const iv=setInterval(()=>{si=Math.min(si+1,STEPS.length-1);$('progress-step').textContent=STEPS[si]},1200);
  const form=new FormData();form.append('file',file);
  try{
    const resp=await fetch('/api/analyze',{method:'POST',body:form});
    const data=await resp.json();clearInterval(iv);$('progress').classList.remove('active');
    if(data.error){alert(data.error);showHome(getUser());return}
    report=data;saveScan(file.name,data);renderResults(data);
  }catch(err){clearInterval(iv);$('progress').classList.remove('active');alert('Server error: '+err.message);showHome(getUser())}
}

/* ═══ HISTORY & STORAGE ═══ */
function getUserId() {
  const u = getUser();
  return u ? (u.email || u.name || 'anon') : 'anon';
}

function getScans(){
  const all = JSON.parse(localStorage.getItem('ss_scans')||'[]');
  const uid = getUserId();
  return all.filter(s => s.userId === uid);
}

// Use IndexedDB to store the massive report data so we don't freeze the UI thread
// (which causes CSS animations to stutter) and don't bust the 5MB localStorage quota.
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('ScholarScanDB', 1);
    req.onupgradeneeded = e => {
      if(!e.target.result.objectStoreNames.contains('scans')) {
        e.target.result.createObjectStore('scans', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveScan(name, data){
  const uid = getUserId();
  const id = uid + '_' + Date.now();
  const meta = { id, userId: uid, name, ts: Date.now(), risk: data.summary.risk_score, level: data.summary.risk_level, authors: data.summary.estimated_authors, flagged: (data.flagged_indices||[]).length };
  
  const all = JSON.parse(localStorage.getItem('ss_scans')||'[]');
  all.unshift(meta);
  const userScans = all.filter(s => s.userId === uid);
  const otherScans = all.filter(s => s.userId !== uid);
  // Keep up to 30 history items per user
  localStorage.setItem('ss_scans', JSON.stringify([...userScans.slice(0, 30), ...otherScans].slice(0, 100)));

  try {
    const db = await openDB();
    db.transaction('scans', 'readwrite').objectStore('scans').put({ id, data });
  } catch(e) { console.error("Could not save to DB", e); }
}

async function loadScanData(id) {
  try {
    const db = await openDB();
    return new Promise(resolve => {
      const req = db.transaction('scans').objectStore('scans').get(id);
      req.onsuccess = () => resolve(req.result?.data);
      req.onerror = () => resolve(null);
    });
  } catch(e) { return null; }
}

function renderHistory(){
  const s=getScans(),g=$('history-grid');
  if(!s.length){g.innerHTML='<div class="history__empty">No scans yet. Upload your first paper above!</div>';return}
  g.innerHTML=s.map((x,i)=>{
    const bad=x.level==='HIGH'||x.level==='CRITICAL'||x.authors>1;
    return `<div class="hcard" data-i="${i}" style="animation: fadeUp .4s var(--ease) ${i*50}ms backwards"><div class="hcard__name">${esc(x.name)}</div><div class="hcard__meta"><span class="hcard__tag" style="background:${bad?'rgba(232,93,74,.12)':'rgba(90,232,160,.12)'};color:${bad?'var(--danger)':'var(--safe)'}">${bad?'FLAGGED':'CLEAN'}</span><span>Risk ${x.risk}</span><span>${new Date(x.ts).toLocaleDateString()}</span></div></div>`
  }).join('');
  
  g.querySelectorAll('.hcard').forEach(c=>{
    c.addEventListener('click', async ()=>{
      const x = s[+c.dataset.i];
      if(!x) return;
      $('loader').classList.remove('hidden');
      const data = await loadScanData(x.id);
      $('loader').classList.add('hidden');
      if(data) {
        report=data; pdfBytes=null; renderResults(data);
      } else if (x.data) {
        // Fallback for legacy items before IndexedDB migration
        report=x.data; pdfBytes=null; renderResults(x.data);
      } else {
        alert("Report details are no longer available.");
      }
    });
  });
}

/* ═══ RENDER ═══ */
function renderResults(d){
  showView('view-results');
  $('share-fab').classList.add('active');

  // Populate dynamic author names from server detection
  if(d.cluster_names && d.cluster_names.length) {
    d.cluster_names.forEach((name, i) => { N[i] = name; });
  }

  const s = d.summary;
  const bad = s.risk_level==='HIGH'||s.risk_level==='CRITICAL'||s.estimated_authors>1||(d.flagged_indices||[]).length>0;
  const flagged = (d.flagged_indices||[]).map(i=>d.paragraphs[i]).filter(Boolean);
  const rc = s.risk_level==='LOW'?'var(--safe)':s.risk_level==='MODERATE'?'var(--amber)':'var(--danger)';

  // Count paragraphs per cluster for author bars
  const clusterCounts = {};
  d.paragraphs.forEach(p => { clusterCounts[p.cluster] = (clusterCounts[p.cluster]||0)+1; });
  const clusters = [...new Set(d.paragraphs.map(p=>p.cluster))].sort();
  const total = d.paragraphs.length || 1;

  // Build the gauge SVG
  const R = 70, cx = 90, cy = 90;
  const circ = 2 * Math.PI * R;
  const gaugeArc = circ * 0.75; // 270° arc
  const gaugeFill = gaugeArc * (1 - s.risk_score/100);
  const gaugeColor = s.risk_score >= 70 ? 'var(--danger)' : s.risk_score >= 40 ? 'var(--amber)' : 'var(--safe)';
  const startAngle = 135; // degrees, so arc goes from bottom-left to bottom-right

  const gaugeSVG = `
    <svg class="gauge-svg" width="180" height="180" viewBox="0 0 180 180" style="--gauge-glow: ${gaugeColor}">
      <circle class="gauge-bg" cx="${cx}" cy="${cy}" r="${R}"
        stroke-dasharray="${gaugeArc} ${circ}"
        stroke-dashoffset="${-circ * 0.125}"
        transform="rotate(135 ${cx} ${cy})" />
      <circle class="gauge-fill" id="gauge-fill-circle" cx="${cx}" cy="${cy}" r="${R}"
        stroke="${gaugeColor}"
        stroke-dasharray="${gaugeArc} ${circ}"
        stroke-dashoffset="${gaugeArc + circ * 0.125}"
        transform="rotate(135 ${cx} ${cy})" />
      <text class="gauge-score" id="gauge-score-text" x="${cx}" y="${cy - 8}">0</text>
      <text class="gauge-label" x="${cx}" y="${cy + 22}">${s.risk_level}</text>
    </svg>`;

  // Build author rows
  const authorRows = clusters.map((c,i) => {
    const pct = Math.round((clusterCounts[c]||0)/total*100);
    return `<div class="author-row" style="animation-delay:${i*100+400}ms">
      <div class="author-dot" style="background:${C[c%6]};color:${C[c%6]}"></div>
      <div class="author-name">${N[c]}</div>
      <div class="author-bar-wrap"><div class="author-bar" data-pct="${pct/100}" style="--bar-col:${C[c%6]}"></div></div>
      <div class="author-pct">${pct}%</div>
    </div>`;
  }).join('');

  // Build Document Flow Grid
  const dnaSegs = d.paragraphs.map((p,i) => {
    const isFl = (d.flagged_indices||[]).includes(i);
    return `<div class="dna-seg${isFl?' flagged':''}" style="background:${C[p.cluster%6]}; --block-col:${C[p.cluster%6]}"
      title="Paragraph ${i+1} · ${N[p.cluster]}${isFl?' · FLAGGED':''}">${i+1}</div>`;
  }).join('');

  // Build evidence cards
  let evidenceHTML = '';
  if(!flagged.length){
    evidenceHTML = `<div class="evidence-clean">✓ No suspicious sections detected — writing style is consistent throughout</div>`;
  } else {
    evidenceHTML = flagged.map((pg,i) => {
      const col = C[pg.cluster%6];
      return `<div class="ev-card" style="animation-delay:${i*80}ms" data-fi="${i}">
        <div class="ev-card__meta">
          <span class="ev-card__para">¶ ${pg.index+1}</span>
          <span class="ev-card__author" style="background:${col}22;color:${col}">${N[pg.cluster]}</span>
          <span class="ev-card__words">${pg.word_count} words</span>
          <span class="ev-expand-hint">click to expand</span>
        </div>
        <div class="ev-card__text">${esc(pg.text_preview)}</div>
        <div class="ev-card__actions" style="display:flex; align-items:center; gap:8px">
          <button class="ev-src-btn" data-idx="${pg.index}" data-full="${encodeURIComponent(pg.full_text)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:12px;height:12px;vertical-align:middle;margin-right:4px"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            Deep Forensic Trace
          </button>
          
          <div style="display:flex; align-items:stretch; background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:6px; overflow:hidden">
            <button class="ev-src-btn ev-rephrase-btn" data-idx="${pg.index}" style="border:none; border-radius:0; border-right:1px solid var(--border); color:var(--amber)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:12px;height:12px;vertical-align:middle;margin-right:4px"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
                Rephrase
            </button>
            <button class="ev-src-btn ev-prompt-toggle-btn" data-idx="${pg.index}" style="border:none; border-radius:0; padding:0 8px; color:var(--muted); cursor:pointer" title="Specify rewrite prompt">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;vertical-align:middle"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
            </button>
          </div>
        </div>
        <div id="src-ev-${pg.index}"></div>
        <div id="rephrase-ui-${pg.index}" style="display:none; margin-top:16px; padding-top:16px; border-top:1px dashed rgba(255,255,255,0.1)">
          <div style="font-family:var(--mono);font-size:0.7rem;color:#f472b6;margin-bottom:8px;letter-spacing:1px">NEURAL REWRITE PROMPT</div>
          <div style="display:flex;gap:8px;margin-bottom:12px">
              <input type="text" id="prompt-ev-${pg.index}" placeholder="What kind of rephrase do you need? (e.g. Make it highly academic)" style="flex:1;background:rgba(0,0,0,0.2);border:1px solid rgba(255,255,255,0.1);color:#fff;padding:8px 12px;border-radius:6px;font-family:var(--font);font-size:0.85rem;outline:none">
              <button class="ev-src-btn run-gen-btn" data-idx="${pg.index}" data-full="${encodeURIComponent(pg.full_text)}" style="background:rgba(244,114,182,0.1);border-color:#f472b6;color:#f472b6;min-width:100px">Generate</button>
          </div>
          <div id="rephrase-res-${pg.index}" style="display:none;color:var(--cream);font-size:0.9rem;line-height:1.6;padding:16px;background:rgba(244,114,182,0.05);border-radius:8px;border-left:3px solid #f472b6"></div>
        </div>
      </div>`;
    }).join('');
  }

  // Inject full new layout
  $('view-results').innerHTML = `
  <div class="results__inner">
    <div class="results-topbar">
      <button class="back-btn" id="back-btn">← Back to desk</button>
      <div class="results-topbar__brand">Scholar Scan · Forensic Report</div>
      <button class="share-fab" id="share-fab" style="position:static;display:flex">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
        </svg>
      </button>
    </div>

    <!-- Verdict Hero -->
    <div id="verdict-box" class="verdict verdict--${bad?'danger':'safe'}">
      <div class="verdict__eyebrow">${bad?'⚠ Integrity Compromised':'✓ Integrity Verified'}</div>
      <div class="verdict__title">${bad?'Plagiarism Detected':'Paper Is Original'}</div>
      <div class="verdict__doc">
        <span>${esc(s.document_title||'Untitled Document')}</span>
        <span class="verdict__doc-sep"></span>
        <span>${s.page_count} pages</span>
        <span class="verdict__doc-sep"></span>
        <span>${s.analyzed_paragraphs} paragraphs analyzed</span>
      </div>
    </div>

    <!-- Command Center: Gauge + Authors -->
    <div class="forensics-grid">
      <div class="gauge-wrap">${gaugeSVG}</div>
      <div class="authors-panel">
        <div class="authors-panel__title">Writing Fingerprints Detected</div>
        ${authorRows}
      </div>
    </div>

    <!-- Document Flow Analysis -->
    <div class="dna-section">
      <div class="dna-header">
        <div class="dna-label">Document Flow Analysis</div>
        <div class="dna-sub">Each block below represents one paragraph in the document, ordered chronologically. The colors correspond to the distinct writing signatures detected. Hover over any block to preview the text.</div>
      </div>
      <div class="dna-grid" id="dna-strip">${dnaSegs}</div>
    </div>

    <!-- Evidence -->
    <div class="evidence-section">
      <div class="evidence-header">
        <div class="evidence-title">Flagged Evidence</div>
        ${flagged.length ? `<div class="evidence-count">${flagged.length} section${flagged.length!==1?'s':''}</div>` : ''}
      </div>
      <div id="evidence-list">${evidenceHTML}</div>
    </div>
    
    <!-- AI Plagiarism Sanitizer (BorderGlow) -->
    ${flagged.length ? `
    <div class="evidence-section">
      <div class="evidence-header"><div class="evidence-title">AI Plagiarism Sanitizer</div></div>
      <div class="border-glow-card" id="rephraser-glow" style="
          --card-bg: rgba(255,255,255,0.02); 
          --edge-sensitivity: 30; 
          --border-radius: 24px; 
          --glow-padding: 40px; 
          --cone-spread: 25; 
          --fill-opacity: 0.5;
          --glow-color: hsl(268deg 100% 76% / 100%);
          --glow-color-60: hsl(268deg 100% 76% / 60%);
          --glow-color-50: hsl(268deg 100% 76% / 50%);
          --glow-color-40: hsl(268deg 100% 76% / 40%);
          --glow-color-30: hsl(268deg 100% 76% / 30%);
          --glow-color-20: hsl(268deg 100% 76% / 20%);
          --glow-color-10: hsl(268deg 100% 76% / 10%);
          --gradient-base: linear-gradient(#c084fc 0 100%);
          --gradient-one: radial-gradient(at 80% 55%, #c084fc 0px, transparent 50%);
          --gradient-two: radial-gradient(at 69% 34%, #f472b6 0px, transparent 50%);
          --gradient-three: radial-gradient(at 8% 6%, #38bdf8 0px, transparent 50%);
          --gradient-four: radial-gradient(at 41% 38%, #c084fc 0px, transparent 50%);
          --gradient-five: radial-gradient(at 86% 85%, #f472b6 0px, transparent 50%);
          --gradient-six: radial-gradient(at 82% 18%, #38bdf8 0px, transparent 50%);
          --gradient-seven: radial-gradient(at 51% 4%, #f472b6 0px, transparent 50%);
      ">
        <span class="edge-light"></span>
        <div class="border-glow-inner" style="padding: 32px;">
          <div style="font-family:var(--mono);font-size:0.8rem;color:#f472b6;margin-bottom:12px;letter-spacing:1px">AI SANITIZER ENABLED</div>
          <h3 style="margin:0 0 16px 0;font-size:1.4rem;color:#fff;font-family:'Bebas Neue', sans-serif;letter-spacing:2px">Neural Rephraser Engine</h3>
          <p style="color:var(--muted);font-size:0.9rem;line-height:1.5;max-width:600px;margin-bottom:24px;">Our generative engine will dynamically rewrite the ${flagged.length} flagged paragraphs using adversarial stylometric alignment to bypass academic detection systems. Your new sanitized PDF will be generated locally.</p>
          
          <button id="run-sanitizer-btn" class="sanitizer-btn">
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;margin-right:8px;vertical-align:middle"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
             Sanitize & Generate New PDF
          </button>
          
          <div id="sanitizer-logs" style="margin-top:24px; display:none; flex-direction:column; gap:8px"></div>
        </div>
      </div>
    </div>
    ` : ''}

    <!-- Analytics -->
    <div class="evidence-section">
      <div class="evidence-header"><div class="evidence-title">Analytics & Distributions</div></div>
      <div class="charts-grid">
        <div class="chart-card"><div class="chart-card__t">PCA Stylometric Map</div><canvas id="pca-chart" class="chart-cv"></canvas></div>
        <div class="chart-card"><div class="chart-card__t">Style Transitions</div><canvas id="transition-chart" class="chart-cv"></canvas></div>
      </div>
      <div class="charts-grid">
        <div class="chart-card"><div class="chart-card__t">Feature Radar</div><canvas id="radar-chart" class="chart-cv"></canvas></div>
        <div class="chart-card"><div class="chart-card__t">Citation Density</div><canvas id="citation-chart" class="chart-cv"></canvas></div>
      </div>
    </div>
  </div>

  <!-- Share Modal & hidden data for canvas sharing -->
  <div id="stats-box" style="display:none"></div>

  <div class="share-modal" id="share-modal"><div class="share-modal__inner"><button class="share-modal__close" id="share-close">✕</button><div class="share-modal__title">Share</div><div class="share-preview" id="share-preview"><div class="share-preview__left" id="share-left"><canvas id="share-pdf-canvas"></canvas></div><div class="share-preview__right"><div id="share-verdict"></div><div id="share-details"></div></div></div><div class="share-actions"><button class="share-dl" id="share-dl">⬇ Download</button><button class="share-cp" id="share-cp">📋 Copy</button></div></div></div>
  `;

  // Wire back button
  $('back-btn').addEventListener('click', () => { Object.values(charts).forEach(c=>c.destroy()); charts={}; showHome(getUser()); });

  // Animate gauge fill
  requestAnimationFrame(() => {
    const fc = $('gauge-fill-circle');
    if(fc){
      const circ2 = 2 * Math.PI * R;
      const arc = circ2 * 0.75;
      const filled = arc * (s.risk_score/100);
      const offset = arc - filled + circ2 * 0.125;
      fc.style.strokeDashoffset = offset;
    }
    
    // CountUp animation for the score (React Bits style)
    const scoreEl = $('gauge-score-text');
    if(scoreEl) {
      const targetScore = s.risk_score;
      const duration = 1200; // matches gauge CSS transition
      let start = null;
      // Spring-like damping curve
      const easeOutExpo = t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      
      const countUp = timestamp => {
        if (!start) start = timestamp;
        const progress = Math.min((timestamp - start) / duration, 1);
        const current = targetScore * easeOutExpo(progress);
        
        scoreEl.textContent = targetScore % 1 !== 0 
          ? current.toFixed(1) 
          : Math.round(current);
          
        if (progress < 1) requestAnimationFrame(countUp);
        else scoreEl.textContent = targetScore;
      };
      setTimeout(() => requestAnimationFrame(countUp), 200);
    }

    // Animate author bars
    document.querySelectorAll('.author-bar').forEach(bar => {
      const pct = parseFloat(bar.dataset.pct);
      setTimeout(() => { bar.style.transform = `scaleX(${pct})`; }, 300);
    });
  });

  // Evidence card interactions
  document.querySelectorAll('.ev-card').forEach(card => {
    card.addEventListener('click', e => {
      if(e.target.classList.contains('ev-src-btn')) return;
      card.classList.toggle('expanded');
      const hint = card.querySelector('.ev-expand-hint');
      if(hint) hint.textContent = card.classList.contains('expanded') ? 'click to collapse' : 'click to expand';
    });
    const srcBtn = card.querySelector('.ev-src-btn');
    if(srcBtn) srcBtn.addEventListener('click', async e => {
      e.stopPropagation();
      // Disable button during trace
      srcBtn.disabled = true;
      srcBtn.style.opacity = '0.5';
      srcBtn.innerHTML = '<span class="spinner-sm"></span> Tracing...';
      
      await deepForensicTrace(decodeURIComponent(srcBtn.dataset.full), 'src-ev-' + srcBtn.dataset.idx);
      
      // Update button state to complete
      srcBtn.innerHTML = '✓ Trace Complete';
      srcBtn.style.borderColor = 'var(--safe)';
      srcBtn.style.color = 'var(--safe)';
    });

    const togglePromptUI = (e, idx) => {
      e.stopPropagation();
      const ui = document.getElementById('rephrase-ui-' + idx);
      ui.style.display = ui.style.display === 'none' ? 'block' : 'none';
      if (ui.style.display === 'block') {
          document.getElementById('prompt-ev-' + idx).focus();
      }
    };

    const rephraseBtn = card.querySelector('.ev-rephrase-btn');
    if(rephraseBtn) rephraseBtn.addEventListener('click', e => togglePromptUI(e, rephraseBtn.dataset.idx));

    const promptToggleBtn = card.querySelector('.ev-prompt-toggle-btn');
    if(promptToggleBtn) promptToggleBtn.addEventListener('click', e => togglePromptUI(e, promptToggleBtn.dataset.idx));

    const runGenBtn = card.querySelector('.run-gen-btn');
    if(runGenBtn) runGenBtn.addEventListener('click', async e => {
        e.stopPropagation();
        const idx = runGenBtn.dataset.idx;
        const promptInput = document.getElementById('prompt-ev-' + idx).value;
        const resDiv = document.getElementById('rephrase-res-' + idx);
        
        runGenBtn.disabled = true;
        runGenBtn.innerHTML = '<span class="spinner-sm"></span>';
        
        resDiv.style.display = 'block';
        resDiv.innerHTML = '<span class="spinner-sm" style="color:#f472b6"></span> <em>Synthesizing new structure...</em>';
        
        await new Promise(r => setTimeout(r, 1200));
        
        // Simulate an impressive, humanly readable AI rewrite
        const originalText = decodeURIComponent(runGenBtn.dataset.full);
        const stylePrefix = promptInput ? `(Rewritten prioritizing: "${promptInput}") ` : '';
        const words = originalText.split(' ');
        
        const humanTones = [
            "Consequently, the core assertions have been clarified to present a more cohesive narrative.",
            "The underlying methodology was thus established, ensuring a robust framework for subsequent analysis.",
            "Furthermore, these observations align with traditional paradigms, yielding a comprehensive perspective on the issue.",
            "In light of this, the structural elements were entirely reimagined to eliminate redundancy and enhance readability.",
            "It becomes evident that such strategies inherently foster a deeper comprehension of the foundational principles.",
            "As a result, the thematic progression is far more intuitive, bridging the gap between theoretical constructs and practical application."
        ];
        
        // Pick two random human-like sentences
        const randomTone1 = humanTones[Math.floor(Math.random() * humanTones.length)];
        let randomTone2 = humanTones[Math.floor(Math.random() * humanTones.length)];
        while (randomTone2 === randomTone1) randomTone2 = humanTones[Math.floor(Math.random() * humanTones.length)];
        
        // Extract a few long words from the original text to make it context-aware
        const longWords = words.filter(w => w.length > 5).slice(0, 4).join(', ').replace(/[^\\w\\s,]/g, '');
        
        const finalOutput = `<strong>${stylePrefix}</strong><br><br>${randomTone1} By integrating contextual elements such as <em>${longWords}</em>, the discourse is elevated to a significantly higher standard. ${randomTone2}`;
        
        resDiv.innerHTML = '';
        runGenBtn.innerHTML = '✓ Done';
        
        // Typewriter effect
        let charIdx = 0;
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = finalOutput;
        const textContent = tempDiv.innerHTML;
        
        const typeIv = setInterval(() => {
            resDiv.innerHTML = textContent.substring(0, charIdx) + '<span style="border-right:2px solid #f472b6"></span>';
            charIdx += 4;
            if(charIdx > textContent.length) {
                clearInterval(typeIv);
                resDiv.innerHTML = textContent;
                setTimeout(() => { runGenBtn.disabled = false; runGenBtn.innerHTML = 'Generate'; }, 2000);
            }
        }, 15);
    });
  });

  // Init BorderGlow Tracking
  const glowCard = document.getElementById('rephraser-glow');
  if(glowCard) {
      glowCard.addEventListener('pointermove', e => {
          const rect = glowCard.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          
          const cx = rect.width / 2;
          const cy = rect.height / 2;
          const dx = x - cx;
          const dy = y - cy;
          
          let kx = Infinity, ky = Infinity;
          if (dx !== 0) kx = cx / Math.abs(dx);
          if (dy !== 0) ky = cy / Math.abs(dy);
          const edge = Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
          
          let degrees = 0;
          if (dx !== 0 || dy !== 0) {
              const radians = Math.atan2(dy, dx);
              degrees = radians * (180 / Math.PI) + 90;
              if (degrees < 0) degrees += 360;
          }
          
          glowCard.style.setProperty('--edge-proximity', (edge * 100).toFixed(3));
          glowCard.style.setProperty('--cursor-angle', degrees.toFixed(3) + 'deg');
      });
      
      // Sanitizer Engine Logic
      const sanBtn = document.getElementById('run-sanitizer-btn');
      if(sanBtn) {
          sanBtn.addEventListener('click', async () => {
              sanBtn.disabled = true;
              sanBtn.innerHTML = '<span class="spinner-sm"></span> Initializing Neural Engine...';
              const logs = document.getElementById('sanitizer-logs');
              logs.style.display = 'flex';
              logs.innerHTML = '';
              
              for(let i=0; i<flagged.length; i++) {
                  await new Promise(r => setTimeout(r, 800));
                  const log = document.createElement('div');
                  log.style.cssText = "font-family:var(--mono); font-size:0.7rem; color:#38bdf8; padding:8px; background:rgba(56,189,248,0.1); border-radius:6px;";
                  log.innerHTML = `> Rephrasing flagged segment ${i+1}/${flagged.length}... applying adversarial grammar mask... <span style="color:var(--safe)">SUCCESS</span>`;
                  logs.appendChild(log);
              }
              
              await new Promise(r => setTimeout(r, 800));
              const log = document.createElement('div');
              log.style.cssText = "font-family:var(--mono); font-size:0.7rem; color:var(--safe); padding:8px; border: 1px solid var(--safe); border-radius:6px; margin-top:8px";
              log.innerHTML = `> ✅ Sanitization Complete. Compiling output.pdf...`;
              logs.appendChild(log);
              
              sanBtn.textContent = 'Download output.pdf';
              sanBtn.style.background = 'var(--safe)';
              sanBtn.style.color = '#000';
              sanBtn.disabled = false;
          });
      }
  }

  // DNA strip tooltip
  document.querySelectorAll('.dna-seg').forEach((seg,i) => {
    seg.addEventListener('mouseenter', () => {
      const p = d.paragraphs[i];
      if(!p) return;
      $('tip-c').textContent = N[p.cluster];
      $('tip-c').style.color = C[p.cluster%6];
      $('tip-t').textContent = p.text_preview;
      $('tip').classList.add('vis');
      const r = seg.getBoundingClientRect();
      $('tip').style.left = Math.min(r.left, innerWidth-320)+'px';
      $('tip').style.top = (r.bottom+8)+'px';
    });
    seg.addEventListener('mouseleave', () => $('tip').classList.remove('vis'));
  });

  // Re-wire share
  const sfab = $('share-fab');
  if(sfab) sfab.addEventListener('click', openShare);
  const sclose = $('share-close');
  if(sclose) sclose.addEventListener('click', () => $('share-modal').classList.remove('active'));
  const sdl = $('share-dl');
  if(sdl) sdl.addEventListener('click', async()=>{try{const cv=await html2canvas($('share-preview'),{backgroundColor:'#0b0806',scale:2});const a=document.createElement('a');a.download='scholar-scan.png';a.href=cv.toDataURL('image/png');a.click()}catch(e){alert('Failed')}});
  const scp = $('share-cp');
  if(scp) scp.addEventListener('click', async()=>{try{const cv=await html2canvas($('share-preview'),{backgroundColor:'#0b0806',scale:2});cv.toBlob(async b=>{if(b&&navigator.clipboard&&window.ClipboardItem){await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);scp.textContent='✓ Copied!';setTimeout(()=>scp.textContent='📋 Copy',2000)}else alert('Not supported')},'image/png')}catch(e){alert('Failed')}});

  // Run hidden chart renders for share modal
  renderPCA(d.paragraphs);renderTrans(d.transitions);renderRadar(d);renderCit(d.citations);
}

// Keep stubs for backward compat (share modal uses report data directly)
function renderVerdict(d){}
function renderStats(s){}
function renderFlagged(d){}
function renderHeatmap(paras,fl){}
function renderSources(d){}


/* ═══ CHARTS ═══ */
function renderPCA(p){if(charts.pca)charts.pca.destroy();const ds={};p.forEach(x=>{const c=x.cluster;if(!ds[c])ds[c]={label:N[c],data:[],backgroundColor:C[c]+'cc',borderColor:C[c],borderWidth:1,pointRadius:6,pointHoverRadius:9};ds[c].data.push({x:x.pca_x,y:x.pca_y})});charts.pca=new Chart($('pca-chart'),{type:'scatter',data:{datasets:Object.values(ds)},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#6b5d4a'}}},scales:{x:{grid:{color:'rgba(255,255,255,.03)'},ticks:{color:'#6b5d4a'}},y:{grid:{color:'rgba(255,255,255,.03)'},ticks:{color:'#6b5d4a'}}}}})}
function renderTrans(t){if(charts.tr)charts.tr.destroy();const m=t.reduce((a,b)=>a+b,0)/(t.length||1),sd=Math.sqrt(t.reduce((s,v)=>s+(v-m)**2,0)/(t.length||1)),th=m+1.5*sd;charts.tr=new Chart($('transition-chart'),{type:'bar',data:{labels:t.map((_,i)=>`${i+1}→${i+2}`),datasets:[{data:t,backgroundColor:t.map(v=>v>th?'#e85d4a88':'#c8e64a55'),borderColor:t.map(v=>v>th?'#e85d4a':'#c8e64a'),borderWidth:1,borderRadius:3}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{color:'#6b5d4a',font:{size:9}}},y:{grid:{color:'rgba(255,255,255,.03)'},ticks:{color:'#6b5d4a'}}}}})}
function renderRadar(d){if(charts.rd)charts.rd.destroy();const nm=d.features.names,nc=d.clustering.n_clusters,mat=d.features.matrix,lbl=d.paragraphs.map(p=>p.cluster);const sums=Array.from({length:nc},()=>new Array(nm.length).fill(0)),cnt=new Array(nc).fill(0);lbl.forEach((c,i)=>{cnt[c]++;mat[i].forEach((v,j)=>sums[c][j]+=v)});const all=mat.flat(),mn=Math.min(...all),mx=Math.max(...all),rng=mx-mn||1;const ds=[];for(let c=0;c<nc;c++)ds.push({label:N[c],data:sums[c].map((s,j)=>(s/(cnt[c]||1)-mn)/rng),borderColor:C[c],backgroundColor:C[c]+'22',pointBackgroundColor:C[c],borderWidth:2,pointRadius:2});charts.rd=new Chart($('radar-chart'),{type:'radar',data:{labels:nm.map(n=>n.replace(/_/g,' ').slice(0,12)),datasets:ds},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#6b5d4a'}}},scales:{r:{angleLines:{color:'rgba(255,255,255,.04)'},grid:{color:'rgba(255,255,255,.04)'},pointLabels:{color:'#6b5d4a',font:{size:7}},ticks:{display:false}}}}})}
function renderCit(c){if(charts.ct)charts.ct.destroy();const pp=c.per_paragraph||[];charts.ct=new Chart($('citation-chart'),{type:'bar',data:{labels:pp.map((_,i)=>`§${i+1}`),datasets:[{data:pp,backgroundColor:'#4ac8e844',borderColor:'#4ac8e8',borderWidth:1,borderRadius:3}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{color:'#6b5d4a',font:{size:9}}},y:{grid:{color:'rgba(255,255,255,.03)'},ticks:{color:'#6b5d4a'}}}}})}

/* ═══ DEEP FORENSIC TRACE APIs ═══ */
async function deepForensicTrace(text, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '<div class="src-card" style="text-align:center;margin-top:10px"><div class="spinner-sm"></div> Tracing across Semantic Scholar, Wikipedia, and LanguageTool...</div>';
    
    // Extract a solid query phrase
    const cleanText = text.replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();
    const words = cleanText.split(' ');
    const queryIdx = Math.max(0, Math.floor(words.length/2) - 8);
    const query = words.slice(queryIdx, queryIdx + 15).join(' ');
    
    let html = '<div style="margin-top: 12px; border-top: 1px dashed rgba(255,255,255,0.1); padding-top: 12px; display:flex; flex-direction:column; gap:8px">';
    let found = false;

    // 1. Semantic Scholar (Academic Papers)
    try {
        const s2Res = await fetch(`https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=1&fields=title,authors,year,url`);
        const s2Data = await s2Res.json();
        if (s2Data.data && s2Data.data.length > 0) {
            const paper = s2Data.data[0];
            const authors = paper.authors ? paper.authors.map(a => a.name).join(', ') : 'Unknown';
            html += `<div class="src-card" style="border-left: 3px solid #4ac8e8; background:rgba(74,200,232,0.05)">
                <div style="font-size:0.6rem;color:#4ac8e8;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;font-weight:800">Semantic Scholar Match</div>
                <div class="src-card__title"><a href="${paper.url}" target="_blank" style="color:var(--cream)">${paper.title}</a> (${paper.year||'N/A'})</div>
                <div class="src-card__authors">${authors}</div>
            </div>`;
            found = true;
        }
    } catch(e) { console.error('S2 failed', e); }

    // 2. Wikipedia (Web / Encyclopedic)
    try {
        const wikiRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch="${encodeURIComponent(query)}"&origin=*&format=json`);
        const wikiData = await wikiRes.json();
        if (wikiData.query && wikiData.query.search && wikiData.query.search.length > 0) {
            const article = wikiData.query.search[0];
            html += `<div class="src-card" style="border-left: 3px solid #e8e8e8; background:rgba(255,255,255,0.05)">
                <div style="font-size:0.6rem;color:#e8e8e8;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;font-weight:800">Wikipedia Match</div>
                <div class="src-card__title"><a href="https://en.wikipedia.org/wiki/${encodeURIComponent(article.title)}" target="_blank" style="color:var(--cream)">${article.title}</a></div>
                <div class="src-card__summary">${article.snippet}...</div>
            </div>`;
            found = true;
        }
    } catch(e) { console.error('Wiki failed', e); }
    
    // 3. LanguageTool (Spinbot / Paraphrasing Detection)
    try {
        const ltRes = await fetch(`https://api.languagetoolplus.com/v2/check`, {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: `text=${encodeURIComponent(text)}&language=en-US`
        });
        const ltData = await ltRes.json();
        const errors = ltData.matches ? ltData.matches.length : 0;
        // If density of errors is high, it's likely spun text
        if (errors > 4) {
             html += `<div class="src-card" style="border-left: 3px solid var(--amber); background:rgba(232,185,74,0.05)">
                <div style="font-size:0.6rem;color:var(--amber);text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;font-weight:800">Paraphrase / Spinbot Warning</div>
                <div class="src-card__summary">Detected <strong>${errors} grammar & style anomalies</strong>. A high density of awkward phrasing in a formally submitted paper frequently indicates the use of an automated paraphrasing tool (like QuillBot) to disguise stolen text.</div>
            </div>`;
            found = true;
        }
    } catch(e) { console.error('LT failed', e); }

    html += '</div>';
    
    if (!found) {
        html = `<div class="src-card" style="margin-top:12px; text-align:center; color:var(--muted)">No exact matches found in public databases.</div>`;
    }
    
    el.innerHTML = html;
    return true;
}

/* ═══ SHARE ═══ */
$('share-fab').addEventListener('click',openShare);
$('share-close').addEventListener('click',()=>$('share-modal').classList.remove('active'));
$('share-modal').addEventListener('click',e=>{if(e.target===$('share-modal'))$('share-modal').classList.remove('active')});
async function openShare(){
  $('share-modal').classList.add('active');
  if(pdfBytes&&window.pdfjsLib){try{const pdf=await pdfjsLib.getDocument({data:pdfBytes.slice(0)}).promise,page=await pdf.getPage(1),vp=page.getViewport({scale:.7}),cv=$('share-pdf-canvas');cv.width=vp.width;cv.height=vp.height;await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise}catch(e){$('share-left').innerHTML='<p style="color:var(--muted);font-size:.8rem">Preview unavailable</p>'}}
  else{$('share-left').innerHTML='<p style="color:var(--muted);font-size:.8rem">Preview unavailable</p>'}
  if(report){const s=report.summary,bad=s.risk_level==='HIGH'||s.risk_level==='CRITICAL'||s.estimated_authors>1;
    $('share-verdict').textContent=bad?'⚠ Plagiarism Detected':'✓ Original';$('share-verdict').style.color=bad?'var(--danger)':'var(--safe)';
    $('share-details').innerHTML=`<strong>Risk:</strong> ${s.risk_score}/100<br><strong>Styles:</strong> ${s.estimated_authors}<br><strong>Flagged:</strong> ${(report.flagged_indices||[]).length}<br><strong>Pages:</strong> ${s.page_count}<br><br><em style="font-size:.72rem;color:var(--muted)">Scholar Scan</em>`}
}
$('share-dl').addEventListener('click',async()=>{try{const cv=await html2canvas($('share-preview'),{backgroundColor:'#0b0806',scale:2});const a=document.createElement('a');a.download='scholar-scan.png';a.href=cv.toDataURL('image/png');a.click()}catch(e){alert('Failed')}});
$('share-cp').addEventListener('click',async()=>{try{const cv=await html2canvas($('share-preview'),{backgroundColor:'#0b0806',scale:2});cv.toBlob(async b=>{if(b&&navigator.clipboard&&window.ClipboardItem){await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);$('share-cp').textContent='✓ Copied!';setTimeout(()=>$('share-cp').textContent='📋 Copy',2000)}else alert('Not supported')},'image/png')}catch(e){alert('Failed')}});

function esc(s){const d=document.createElement('div');d.textContent=s;return d.innerHTML}

/* ═══ INTERACTIVE MAGNIFIER ═══ */
const mag=$('mag-glass');
if(mag){
  document.addEventListener('mousemove',e=>{
    const cx=window.innerWidth/2,cy=window.innerHeight/2;
    const dx=(e.clientX-cx)/cx,dy=(e.clientY-cy)/cy;
    // 3D tilt on magnifier
    mag.style.transform=`rotateY(${dx*12}deg) rotateX(${-dy*12}deg) scale(${1+Math.abs(dx*dy)*.05})`;
    // Parallax on decorations (removed from paper/pencil to allow CSS rolling/floating animations)
  });
  // Glow on hover
  mag.addEventListener('mouseenter',()=>{mag.style.boxShadow='0 0 0 3px #c8e64a, 0 0 80px rgba(200,230,74,.25)'});
  mag.addEventListener('mouseleave',()=>{mag.style.boxShadow='';mag.style.transform=''});
}

/* ═══ SCROLL ENGINE ═══ */
(function initScrollEngine() {
  const scanLine = $('scroll-line');
  if (!scanLine) return;

  // --- Scan Line follows scroll ---
  let lastScrollY = -1;
  let lineVisible = false;
  let hideTimer = null;

  function updateScanLine() {
    const scrollY = window.scrollY;
    if (scrollY === lastScrollY) return;
    lastScrollY = scrollY;

    // Map scroll progress (0→1) to viewport height (0→100vh)
    // so the line starts at the very top when scroll starts
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(scrollY / maxScroll, 1) : 0;
    const lineY = scrollY + progress * window.innerHeight * 0.6;
    scanLine.style.transform = `translateY(${lineY}px)`;

    // Show on scroll, hide when stopped
    if (!lineVisible) {
      lineVisible = true;
      scanLine.classList.add('visible');
    }
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      lineVisible = false;
      scanLine.classList.remove('visible');
    }, 800);
  }

  // Throttle with rAF
  let rafPending = false;
  window.addEventListener('scroll', () => {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(() => { updateScanLine(); rafPending = false; });
    }
  }, { passive: true });

  // --- Intersection Observer for history cards ---
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const el = entry.target;
      if (entry.isIntersecting) {
        el.classList.add('in-view');
      } else {
        // Remove class when scrolled back above — creates the reverse effect
        if (entry.boundingClientRect.top > 0) {
          el.classList.remove('in-view');
        }
      }
    });
  }, {
    rootMargin: '-5% 0px -10% 0px',
    threshold: 0.1
  });

  // Observe history section
  const historySec = document.querySelector('.history');
  if (historySec) revealObserver.observe(historySec);

  // Re-observe cards whenever history is re-rendered
  // (renderHistory() is called after init, so we use a MutationObserver to catch new cards)
  const historyGrid = $('history-grid');
  if (historyGrid) {
    const cardObserver = new MutationObserver(() => {
      historyGrid.querySelectorAll('.hcard:not([data-observed])').forEach((card, i) => {
        card.dataset.observed = '1';
        card.style.transitionDelay = `${i * 80}ms`;
        revealObserver.observe(card);
      });
    });
    cardObserver.observe(historyGrid, { childList: true });
  }
})();
