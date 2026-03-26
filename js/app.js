const API = "http://localhost:5000/api";

// LOGIN removed — no authentication required
function login() {
    // login intentionally disabled; app bypasses authentication
    window.location.href = "dashboard.html";
}

// BMI calculation utilities
function calcBMI(weightKg, heightCm){
    if(!weightKg || !heightCm) return 0;
    const h = heightCm/100;
    const bmi = weightKg / (h*h);
    return Math.round(bmi*10)/10;
}

function bmiCategory(bmi){
    if(bmi <= 0) return '—';
    if(bmi < 18.5) return 'Underweight';
    if(bmi < 25) return 'Normal';
    if(bmi < 30) return 'Overweight';
    return 'Obese';
}

// wire up weight/height inputs on pages that have them
function initBMIsync(){
    const w = document.getElementById('weight');
    const h = document.getElementById('height');
    const wR = document.getElementById('weightRange');
    const hR = document.getElementById('heightRange');
    const bmiV = document.getElementById('bmiValue');
    const bmiC = document.getElementById('bmiCat');
    if(!w || !h || !wR || !hR || !bmiV) return;

    function update(){
        // sync ranges and numbers
        if(wR) w.value = wR.value;
        if(hR) h.value = hR.value;
        if(w) wR.value = w.value;
        if(h) hR.value = h.value;
        const bmi = calcBMI(Number(w.value), Number(h.value));
        bmiV.innerText = bmi || 0;
        bmiC.innerText = bmiCategory(bmi);
    }

    // initial
    update();

    [w, h].forEach(el => el && el.addEventListener('input', update));
    [wR, hR].forEach(el => el && el.addEventListener('input', update));
}

// run init on load
document.addEventListener('DOMContentLoaded', () => {
    initBMIsync();
    // If dashboard is present on the page, load its data and render charts
    if(document.getElementById('summary') || document.getElementById('bmiChart')){
        loadDashboard();
    }
});

// REGISTER
function register() {
    fetch(API + "/register", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            name: document.getElementById("name").value,
            email: document.getElementById("email").value,
            password: document.getElementById("password").value
        })
    })
    .then(res => res.json())
    .then(() => {
        alert("Registered!");
        window.location.href = "index.html";
    });
}

// ADD DATA
function addData() {
    fetch(API + "/add", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            steps: document.getElementById("steps").value,
            heart_rate: document.getElementById("heart").value,
            sleep: document.getElementById("sleep").value,
            calories: document.getElementById("calories").value,
            weight: document.getElementById("weight") ? document.getElementById("weight").value : null,
            height: document.getElementById("height") ? document.getElementById("height").value : null,
            bmi: (document.getElementById("bmiValue") && document.getElementById("bmiValue").innerText) ? document.getElementById("bmiValue").innerText : null
        })
    })
    .then(res => res.json())
    .then(() => {
        alert("Data added");
        window.location.href = "dashboard.html";
    });
}

// LOAD DATA
function loadDashboard() {
    // fetch both summary and records to render KPIs and trend
    Promise.all([
        fetch(API + "/summary").then(r => r.json()),
        fetch(API + "/records").then(r => r.json())
    ])
    .then(([summary, records]) => {
        const avgBmi = summary.avg_bmi !== undefined && summary.avg_bmi !== null ? (Math.round(summary.avg_bmi*10)/10) : '—';
        document.getElementById("summary").innerText =
            "Records: " + summary.total_records + " | Avg Steps: " + Math.round(summary.avg_steps) + ' | Avg BMI: ' + avgBmi;

        // latest record
        const latest = records && records.length ? records[records.length-1] : null;
        if(latest){
            document.getElementById('latestBmi').innerText = latest.bmi ? (Math.round(latest.bmi*10)/10) : '—';
            document.getElementById('latestBmiCat').innerText = latest.bmi ? ('(' + bmiCategory(latest.bmi) + ')') : '(—)';
            document.getElementById('latestDetails').innerText = `Weight: ${latest.weight || '—'}kg • Height: ${latest.height || '—'}cm • Steps: ${latest.steps}`;
        } else {
            document.getElementById('latestBmi').innerText = '—';
            document.getElementById('latestBmiCat').innerText = '(—)';
            document.getElementById('latestDetails').innerText = '';
        }

        // prepare BMI trend data
        const labels = records.map((r,i) => (i+1).toString());
        const dataPoints = records.map(r => r.bmi || 0);
        renderBmiChart(labels, dataPoints);
        // initialize reminders UI and CSV link
        renderReminders();
        const exportBtn = document.querySelector('button[onclick="exportCsv()"]');
        if(exportBtn) exportBtn.addEventListener('click', exportCsv);
    })
    .catch(err => {
        console.error(err);
    });
}

let bmiChartInstance = null;
function renderBmiChart(labels, dataPoints){
    const canvas = document.getElementById('bmiChart');
    const ctx = canvas.getContext('2d');
    // Use Chart.js if available, otherwise draw a simple fallback line chart
    if (typeof Chart !== 'undefined') {
        if(bmiChartInstance) bmiChartInstance.destroy();
        bmiChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'BMI',
                    data: dataPoints,
                    fill: true,
                    backgroundColor: 'rgba(169,139,118,0.12)',
                    borderColor: 'rgba(169,139,118,0.95)',
                    tension: 0.25,
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true }
                },
                plugins: { legend: { display: false } }
            }
        });
    } else {
        // simple fallback drawing
        renderBmiChartFallback(canvas, labels, dataPoints);
    }
}

function renderBmiChartFallback(canvas, labels, data){
    const ctx = canvas.getContext('2d');
    // clear
    ctx.clearRect(0,0,canvas.width,canvas.height);
    // responsive sizing
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * devicePixelRatio;
    canvas.height = h * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    // padding
    const pad = 24;
    const usableW = w - pad*2;
    const usableH = h - pad*2;
    // find max
    const max = Math.max(3, ...data);
    const min = Math.min(...data, 0);
    // draw grid
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1;
    for(let i=0;i<=3;i++){
        const y = pad + i*(usableH/3);
        ctx.beginPath(); ctx.moveTo(pad,y); ctx.lineTo(pad+usableW,y); ctx.stroke();
    }
    // draw line
    ctx.strokeStyle = 'rgba(169,139,118,0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    data.forEach((v,i)=>{
        const x = pad + (i/(Math.max(1,data.length-1)))*usableW;
        const pct = data.length>1 ? ((v - min) / (max - min || 1)) : 0.5;
        const y = pad + (1 - pct)*usableH;
        if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        // point
        ctx.fillStyle = 'rgba(169,139,118,0.95)';
        ctx.beginPath(); ctx.arc(x,y,3,0,Math.PI*2); ctx.fill();
    });
    ctx.stroke();
    // labels (simple)
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.font = '12px sans-serif';
    ctx.fillText(labels.length ? labels[0] : '', pad, h - 6);
    if(labels.length>1) ctx.fillText(labels[labels.length-1], w - pad - 20, h - 6);
}

// Reminders (stored in localStorage)
function remindersKey(){ return 'ht_reminders_v1'; }
function loadReminders(){
    try{ return JSON.parse(localStorage.getItem(remindersKey())||'[]'); }catch(e){return[]}
}
function saveReminders(list){ localStorage.setItem(remindersKey(), JSON.stringify(list)); }
function addReminder(){
    const text = document.getElementById('reminderText').value.trim();
    const time = document.getElementById('reminderTime').value;
    if(!text) return alert('Enter reminder text');
    const list = loadReminders();
    list.push({id:Date.now(),text,time});
    saveReminders(list);
    document.getElementById('reminderText').value='';
    document.getElementById('reminderTime').value='';
    renderReminders();
}
function removeReminder(id){
    const list = loadReminders().filter(r=>r.id!==id);
    saveReminders(list); renderReminders();
}
function renderReminders(){
    const ul = document.getElementById('reminderList');
    if(!ul) return;
    const list = loadReminders();
    ul.innerHTML = '';
    if(list.length===0){ ul.innerHTML='<li class="muted">No reminders yet.</li>'; return; }
    list.forEach(r=>{
        const li = document.createElement('li');
        li.style.display='flex'; li.style.justifyContent='space-between'; li.style.alignItems='center';
        const txt = document.createElement('span'); txt.innerText = (r.time?('['+r.time+'] '):'') + r.text;
        const del = document.createElement('button'); del.innerText='Delete'; del.style.marginLeft='8px'; del.onclick = ()=> removeReminder(r.id);
        li.appendChild(txt); li.appendChild(del); ul.appendChild(li);
    });
}

// CSV export
function exportCsv(){
    fetch(API + '/records').then(r=>r.json()).then(records=>{
        if(!records || !records.length) return alert('No records to export');
        const headers = Object.keys(records[0]);
        const rows = records.map(rec => headers.map(h=>('"'+(rec[h]===null||rec[h]===undefined?'':String(rec[h])).replace(/"/g,'""')+'"').join(',')));
        const csv = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csv], {type:'text/csv'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'health_records.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    }).catch(e=>{alert('Export failed');console.error(e)});
}