let data = [];
let editId = null;
let searchTerm = "";

function peso(n){ return '₱' + Number(n||0).toLocaleString('en-PH'); }
function getDate(d){ return d.date || d.entry_date || ''; }
function el(id){ return document.getElementById(id); }

// AYOS NA - AUTO LOCK SA G.L
function syncPay(){
  let type = el('fType') ? el('fType').value : '';
  let pay = el('fPay');
  if(!pay) return;
  if(type === 'Hospital Bill'){
    pay.value = 'G.L Hospital Bill';
    pay.options[0].disabled = false;
    pay.options[1].disabled = true;
  } else if(type === 'OPD'){
    pay.value = 'G.L Opd';
    pay.options[0].disabled = true;
    pay.options[1].disabled = false;
  }
}

// SEARCH BAR - AYOS NA - DASHBOARD LANG, DILI NA APIL MONTHLY
function searchTable(){
  let inp = document.getElementById("searchInput");
  if(!inp) return;
  searchTerm = inp.value.toLowerCase().trim();
  render();
  // AYOS NA - Gitanggal ang renderMonthly() diri, kay mao ni hinungdan ngano mawala ang Monthly
}
function printPage(){ window.print(); }
function matchesSearch(d){
  if(!searchTerm) return true;
  let all = ((d.name||'') + ' ' + (d.address||'') + ' ' + (d.type||'') + ' ' + (d.remarks||'') + ' ' + (d.pay||'') + ' ' + getDate(d)).toLowerCase();
  return all.includes(searchTerm);
}

// 1. LOAD
async function loadData(){
  try {
    let res = await fetch('/api/entries');
    if(!res.ok) throw new Error('no api');
    data = await res.json();
  } catch(e) {
    try {
      let res2 = await fetch('data.json');
      data = await res2.json();
    } catch(e2) {
      data = JSON.parse(localStorage.getItem('hso_data') || '[]');
    }
  }
  render();
}

// 2. SAVE - AYOS NA
async function saveEntry(){
  let date = el('fDate').value;
  let name = el('fName').value.trim();
  let amount = Number(el('fAmount').value);
  if(!name || !amount){ alert('Palihog butangi ug Name ug Amount!'); return; }
  if(!date){ alert('Palihog butangi ug Date!'); return; }
  syncPay();
  let obj = {
    id: editId || Date.now(),
    date: date,
    entry_date: date,
    type: el('fType').value,
    name: name,
    address: el('fAddress').value.trim(),
    amount: amount,
    remarks: el('fRemarks').value,
    pay: el('fPay').value
  };
  try {
    if(editId){
      await fetch('/api/entries/' + editId, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(obj) });
    } else {
      await fetch('/api/entries', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(obj) });
    }
  } catch(e) {
    if(editId){
      let i = data.findIndex(x=>x.id==editId);
      if(i!==-1) data[i]=obj;
    } else {
      data.push(obj);
    }
    localStorage.setItem('hso_data', JSON.stringify(data));
  }
  editId = null;
  ['fDate','fName','fAddress','fAmount','fRemarks'].forEach(i=>{ if(el(i)) el(i).value=''; });
  if(el('fType')) el('fType').value = 'Hospital Bill';
  syncPay();
  if(el('msg')) el('msg').textContent = '✅ Na-save na sa data.json!';
  await loadData();
  showPage('dashboard', document.querySelectorAll('.menu-btn')[0]);
}

async function delEntry(id){
  if(!confirm('DELETE?')) return;
  try { await fetch('/api/entries/' + id, { method:'DELETE' }); } catch(e){}
  data = data.filter(x => x.id != id);
  localStorage.setItem('hso_data', JSON.stringify(data));
  loadData();
}

function editEntry(id){
  let d = data.find(x => x.id == id);
  if(!d) return;
  editId = id;
  el('fDate').value = getDate(d);
  el('fType').value = d.type||'Hospital Bill';
  el('fName').value = d.name||'';
  el('fAddress').value = d.address||'';
  el('fAmount').value = d.amount||'';
  el('fRemarks').value = d.remarks||'';
  syncPay();
  el('fPay').value = d.pay||'G.L Hospital Bill';
  showPage('add', document.querySelectorAll('.menu-btn')[1]);
}

function showPage(id, btn){
  // AYOS NA - Inig balhin ug page gawas sa Dashboard, clear ang search para dili mawala ang Monthly / G.L / OPD
  if(id !== 'dashboard'){
    searchTerm = "";
    let inp = document.getElementById("searchInput");
    if(inp) inp.value = "";
  }
  ['dashboard','add','gl','cash','monthly'].forEach(x => { if(el(x)) el(x).classList.add('hidden'); });
  if(el(id)) el(id).classList.remove('hidden');
  document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  if(id === 'add') syncPay();
  if(id === 'monthly') renderMonthly(); else render();
}


function render(){
  let filtered = data.filter(matchesSearch);

  if(el('cTotal')) el('cTotal').textContent = data.length;
  if(el('cAmount')) el('cAmount').textContent = peso(data.reduce((s,d)=>s+Number(d.amount||0),0));
  if(el('cHosp')) el('cHosp').textContent = peso(data.filter(d=>d.type==='Hospital Bill').reduce((s,d)=>s+Number(d.amount||0),0));
  if(el('cOpd')) el('cOpd').textContent = peso(data.filter(d=>d.type==='OPD').reduce((s,d)=>s+Number(d.amount||0),0));

  let now = new Date();
  let todayStr = now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  let todayList = data.filter(d=>getDate(d)===todayStr);

  if(el('cDate')) el('cDate').textContent = new Date().toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'});
  if(el('cTodayAmount')) el('cTodayAmount').textContent = peso(todayList.reduce((s,d)=>s+Number(d.amount||0),0))+' ('+todayList.length+' entries)';

  // DASHBOARD - 9 COLUMNS
  if(el('tbody')) el('tbody').innerHTML = filtered.map((d,i)=>`<tr><td>${i+1}</td><td>${getDate(d)}</td><td><b>${d.name}</b></td><td>${d.address||''}</td><td>${d.type}</td><td>${peso(d.amount)}</td><td>${d.remarks||''}</td><td>${d.pay||''}</td><td><button onclick="editEntry(${d.id})">✏️</button> <button onclick="delEntry(${d.id})">🗑️</button></td></tr>`).join('') || '<tr><td colspan="9" style="text-align:center">Wala pay entry</td></tr>';

  let gl = filtered.filter(d=>{ let p = (d.pay||'').toLowerCase(); return p.includes('hospital') || d.type === 'Hospital Bill'; });
  let cash = filtered.filter(d=>{ let p = (d.pay||'').toLowerCase(); return p.includes('opd') || d.type === 'OPD'; });

  if(el('totalGL')) el('totalGL').textContent = peso(gl.reduce((s,d)=>s+Number(d.amount||0),0));
  if(el('totalCash')) el('totalCash').textContent = peso(cash.reduce((s,d)=>s+Number(d.amount||0),0));

  // G.L HOSPITAL BILL LIST - 8 COLUMNS
  if(el('tbodyGL')) el('tbodyGL').innerHTML = gl.map((d,i)=>`<tr><td>${i+1}</td><td>${getDate(d)}</td><td>${d.name}</td><td>${d.address||''}</td><td>${d.type}</td><td>${peso(d.amount)}</td><td>${d.remarks||''}</td><td>${peso(d.amount)}</td></tr>`).join('') || '<tr><td colspan="8" style="text-align:center">Wala pay G.L</td></tr>';

  // OPD LIST - AYOS NA - 8 COLUMNS, NAA NA ANG NAME
  // 1.NO 2.DATE 3.NAME 4.ADDRESS 5.TYPE 6.AMOUNT 7.REMARKS 8.G.L
  if(el('tbodyCash')) el('tbodyCash').innerHTML = cash.map((d,i)=>`<tr><td>${i+1}</td><td>${getDate(d)}</td><td>${d.name}</td><td>${d.address||''}</td><td>${d.type}</td><td>${peso(d.amount)}</td><td>${d.remarks||''}</td><td>${peso(d.amount)}</td></tr>`).join('') || '<tr><td colspan="8" style="text-align:center">Wala pay Cash</td></tr>';
}

function renderMonthly(){
  let monthInput = el('monthlyDate') ? el('monthlyDate').value : '';
  if(!monthInput){
    let now = new Date();
    monthInput = now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
    if(el('monthlyDate')) el('monthlyDate').value = monthInput;
  }
  let monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  let parts = monthInput.split('-');
  let label = monthNames[Number(parts[1])-1] + ' ' + parts[0];
  if(el('monthlyTitle')) el('monthlyTitle').textContent = label + ' - ';
  // AYOS NA - WALA NAY matchesSearch DIRI, BULAN RA GYUD ANG FILTER
  let glList = data.filter(d => getDate(d).startsWith(monthInput) && d.type === 'Hospital Bill');
  let cashList = data.filter(d => getDate(d).startsWith(monthInput) && d.type === 'OPD');
  glList.sort((a,b)=> getDate(a).localeCompare(getDate(b)));
  cashList.sort((a,b)=> getDate(a).localeCompare(getDate(b)));
  if(el('glCount')) el('glCount').textContent = glList.length;
  if(el('glTotal')) el('glTotal').textContent = peso(glList.reduce((s,d)=>s+Number(d.amount||0),0));
  if(el('cashCount')) el('cashCount').textContent = cashList.length;
  if(el('cashTotal')) el('cashTotal').textContent = peso(cashList.reduce((s,d)=>s+Number(d.amount||0),0));
  if(el('tbodyMonthlyGL')) el('tbodyMonthlyGL').innerHTML = glList.map((d,i)=>`<tr><td>${i+1}</td><td>${getDate(d)}</td><td><b>${d.name}</b></td><td>${d.address||''}</td><td>${d.type}</td><td>${peso(d.amount)}</td><td>${peso(d.amount)}</td></tr>`).join('') || '<tr><td colspan="7" style="text-align:center; padding:15px;">Wala pay G.L ani nga bulan</td></tr>';
  if(el('tbodyMonthlyCash')) el('tbodyMonthlyCash').innerHTML = cashList.map((d,i)=>`<tr><td>${i+1}</td><td>${getDate(d)}</td><td><b>${d.name}</b></td><td>${d.address||''}</td><td>${d.type}</td><td>${peso(d.amount)}</td><td>${peso(d.amount)}</td></tr>`).join('') || '<tr><td colspan="7" style="text-align:center; padding:15px;">Wala pay Cash ani nga bulan</td></tr>';
}
loadData();