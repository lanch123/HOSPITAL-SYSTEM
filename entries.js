// entries.js - SAKTO NGA VERSION PARA SA IMO HSO.HTML
async function getTotals(){
  const res = await fetch('/api/totals');
  return await res.json();
}
async function getAllEntries(){
  const res = await fetch('/api/entries');
  return await res.json();
}
async function addEntry(data){
  const res = await fetch('/api/entries', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(data)
  });
  if(!res.ok) throw new Error('Server error');
  return await res.json();
}
async function updateEntry(id, data){
  const res = await fetch('/api/entries/' + id, {
    method: 'PUT',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(data)
  });
  if(!res.ok) throw new Error('Server error');
  return await res.json();
}
async function deleteEntry(id){
  const res = await fetch('/api/entries/' + id, { method: 'DELETE' });
  return await res.json();
}