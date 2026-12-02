const USER = "admin";
const PASS = "hso123";

function doLogin(){
  let u = document.getElementById('username').value.trim();
  let p = document.getElementById('password').value.trim();
  let err = document.getElementById('error');
  if(u === USER && p === PASS){
    sessionStorage.setItem('hso_login','yes');
    window.location.href = 'hso.html';
  } else {
    err.textContent = 'Sayop nga Username o Password boss! Sulayi usab.';
  }
}

document.addEventListener('keydown', e => { if(e.key === 'Enter') doLogin(); });