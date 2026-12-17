let petsData = [];
let favorites = [];
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;

async function loadPets() {
  const res = await fetch('/api/pets');
  petsData = await res.json();
  renderCatalog();
  if (!document.getElementById('mySection').classList.contains('hidden')) renderMyPets();
}

async function loadFavorites() {
  if (!currentUser) {
    favorites = JSON.parse(localStorage.getItem('guestFavorites')) || [];
  } else {
    const res = await fetch('/api/favorites/' + currentUser.id);
    favorites = await res.json();
  }
  document.getElementById('favCount').innerText = favorites.length;
  renderCatalog();
  renderFavorites();
}

function updateAuthUI() {
  const box = document.getElementById('userControls');
  const adminBtn = document.getElementById('nav-admin');
  if (currentUser) {
    box.innerHTML = '<span style="margin-right:10px; font-weight:600;">👤 ' + currentUser.full_name + '</span><button class="btn" onclick="logout()">Выйти</button>';
    if (currentUser.role === 'admin') adminBtn.classList.remove('hidden');
    else adminBtn.classList.add('hidden');
  } else {
    box.innerHTML = '<button class="btn" onclick="showSection(\'auth\')">Войти / Регистрация</button>';
    adminBtn.classList.add('hidden');
  }
}

function switchAuthTab(tab) {
  document.getElementById('tabLogin').classList.toggle('active', tab === 'login');
  document.getElementById('tabReg').classList.toggle('active', tab === 'reg');
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('regForm').classList.toggle('hidden', tab !== 'reg');
}

async function loginUser(e) {
  e.preventDefault();
  const res = await fetch('/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: document.getElementById('logEmail').value, password: document.getElementById('logPass').value })
  });
  const data = await res.json();
  if (!res.ok) { alert(data.error); return; }
  currentUser = data;
  localStorage.setItem('currentUser', JSON.stringify(currentUser));
  updateAuthUI();
  await loadFavorites();
  showSection('catalog', document.getElementById('nav-catalog'));
}
async function registerUser(e) {
  e.preventDefault();
  const res = await fetch('/api/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: document.getElementById('regName').value, email: document.getElementById('regEmail').value, password: document.getElementById('regPass').value })
  });
  const data = await res.json();
  if (!res.ok) { alert(data.error); return; }
  currentUser = data;
  localStorage.setItem('currentUser', JSON.stringify(currentUser));
  updateAuthUI();
  await loadFavorites();
  alert('Регистрация успешна!');
  showSection('catalog', document.getElementById('nav-catalog'));
}

function logout() {
  currentUser = null;
  localStorage.removeItem('currentUser');
  updateAuthUI();
  loadFavorites();
  showSection('catalog', document.getElementById('nav-catalog'));
}

function toggleAddForm() {
  if (!currentUser) { alert('Чтобы разместить анкету, сначала войдите или зарегистрируйтесь!'); showSection('auth'); return; }
  document.getElementById('addFormBox').classList.toggle('hidden');
}

function formatSocialLink(raw) {
  let s = raw.trim().replace(/\s+/g, '');
  if (s.startsWith('@')) return 'https://t.me' + s.slice(1);
  if (!s.startsWith('http://') && !s.startsWith('https://')) return 'https://' + s;
  return s;
}

async function addNewPet(e) {
  e.preventDefault();
  if (!currentUser) { alert('Сначала войдите в систему!'); showSection('auth'); return; }
  const fd = new FormData();
  fd.append('user_id', currentUser.id); fd.append('name', document.getElementById('pName').value);
  fd.append('type', document.getElementById('pType').value); fd.append('gender', document.getElementById('pGender').value);
  fd.append('ageGroup', document.getElementById('pAgeGroup').value); fd.append('ageText', document.getElementById('pAgeText').value);
  fd.append('breed', document.getElementById('pBreed').value); fd.append('city', document.getElementById('pCity').value);
  fd.append('health', document.getElementById('pHealth').value); fd.append('desc', document.getElementById('pDesc').value);
  fd.append('phone', document.getElementById('pPhone').value); fd.append('social', formatSocialLink(document.getElementById('pSocial').value));
  const file = document.getElementById('pPhoto').files[0];
  if (file) fd.append('photo', file);
  await fetch('/api/pets', { method: 'POST', body: fd });
  e.target.reset();
  document.getElementById('addFormBox').classList.add('hidden');
  alert('Анкета сохранена в базу данных MySQL!');
  await loadPets();
  renderMyPets();
}
async function toggleFav(e, id) {
  e.stopPropagation();
  if (!currentUser) {
    favorites = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
    localStorage.setItem('guestFavorites', JSON.stringify(favorites));
  } else {
    const res = await fetch('/api/favorites/toggle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: currentUser.id, petId: id }) });
    favorites = await res.json();
  }
  document.getElementById('favCount').innerText = favorites.length;
  renderCatalog();
  renderFavorites();
}

function createCard(pet, isOwnerView) {
  const isFav = favorites.includes(pet.id);
  const ownerActions = isOwnerView ? '<div style="display:flex; gap:8px; margin-top:8px;"><button class="btn" style="flex:1;" onclick="toggleStatus(' + pet.id + ')">Сменить статус</button><button class="btn" style="color:#e63946;" onclick="deletePet(' + pet.id + ')">Удалить</button></div>' : '';
  return '<div class="card"><div class="card-img"><span class="status-badge ' + (pet.status === 'Пристроен' ? 'adopted' : '') + '">' + pet.status + '</span><button class="fav-btn ' + (isFav ? 'active' : '') + '" onclick="toggleFav(event, ' + pet.id + ')">♥</button><img src="' + pet.photoUrl + '" alt="' + pet.name + '"></div><div class="card-body"><div class="tags"><span class="tag">' + pet.species + '</span><span class="tag">' + pet.healthStatus + '</span><span class="tag">' + pet.breed + '</span></div><div class="card-title">' + pet.name + '</div><div class="card-city">📍 ' + pet.city + ' • ' + pet.ageText + '</div><button class="btn btn-full" onclick="openDetail(' + pet.id + ')">Подробнее</button>' + ownerActions + '</div></div>';
}

function renderCatalog() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const city = document.getElementById('fCity').value, type = document.getElementById('fType').value;
  const gender = document.getElementById('fGender').value, age = document.getElementById('fAge').value, health = document.getElementById('fHealth').value;
  const filtered = petsData.filter(p => (!city || p.city === city) && (!type || p.species === type) && (!gender || p.gender === gender) && (!age || p.ageGroup === age) && (!health || p.healthStatus === health) && (p.name.toLowerCase().includes(q) || p.breed.toLowerCase().includes(q)));
  document.getElementById('petsGrid').innerHTML = filtered.length ? filtered.map(p => createCard(p, false)).join('') : '<p>По выбранным фильтрам питомцев не найдено.</p>';
}

function renderMyPets() {
  const grid = document.getElementById('myPetsGrid');
  if (!currentUser) { grid.innerHTML = '<p>Войдите в аккаунт, чтобы просматривать и размещать свои анкеты.</p>'; return; }
  const myList = petsData.filter(p => p.userId === currentUser.id);
  grid.innerHTML = myList.length ? myList.map(p => createCard(p, true)).join('') : '<p>У вас пока нет размещённых анкет. Нажмите кнопку «+ Создать новую анкету» сверху.</p>';
}

function openDetail(id) {
  const pet = petsData.find(p => p.id === id);
  const canEdit = currentUser && (currentUser.role === 'admin' || currentUser.id === pet.userId);
  const editBtn = canEdit ? '<button class="btn" style="margin-top:16px;" onclick="toggleStatus(' + pet.id + ')">Сменить статус (Ищет дом / Пристроен)</button>' : '';
  document.getElementById('detailContent').innerHTML = '<div class="detail-top"><img src="' + pet.photoUrl + '" alt="' + pet.name + '"><div><span class="status-badge ' + (pet.status === 'Пристроен' ? 'adopted' : '') + '" style="position:static;">' + pet.status + '</span><h1 style="margin: 12px 0 4px;">' + pet.name + '</h1><p style="color: var(--muted);">' + pet.species + ' • ' + pet.ageText + ' • ' + pet.gender + '</p><p style="margin-top: 12px;"><strong>Порода:</strong> ' + pet.breed + '</p><p style="margin-top: 16px;">' + pet.description + '</p>' + editBtn + '</div></div><div class="specs"><div><strong>Вид:</strong><br>' + pet.species + '</div><div><strong>Состояние здоровья:</strong><br>' + pet.healthStatus + '</div><div><strong>Город:</strong><br>' + pet.city + '</div></div><div class="contacts-box"><div><strong>Контакты отдающего:</strong><br>👤 ' + (pet.owner || 'Пользователь') + ' | 📞 ' + pet.ownerPhone + '</div><a href="' + pet.socialLink + '" target="_blank" rel="noopener" class="btn btn-primary" style="text-decoration:none;">Написать в соцсеть</a></div>';
  showSection('detail');
}

async function toggleStatus(id) {
  await fetch('/api/pets/' + id + '/status', { method: 'POST' });
  await loadPets();
  if (!document.getElementById('detailSection').classList.contains('hidden')) openDetail(id);
  if (!document.getElementById('adminSection').classList.contains('hidden')) renderAdmin();
  if (!document.getElementById('mySection').classList.contains('hidden')) renderMyPets();
}

async function deletePet(id) {
  await fetch('/api/pets/' + id, { method: 'DELETE' });
  await loadPets();
  renderAdmin();
  renderMyPets();
}

function renderAdmin() {
  const total = petsData.length, adopted = petsData.filter(p => p.status === 'Пристроен').length;
  document.getElementById('adminStats').innerHTML = '<div><strong>Всего анкет:</strong><br><span style="font-size:24px;">' + total + '</span></div><div><strong>Ищут дом:</strong><br><span style="font-size:24px; color:var(--primary);">' + (total - adopted) + '</span></div><div><strong>Пристроено:</strong><br><span style="font-size:24px; color:green;">' + adopted + '</span></div>';
  document.getElementById('adminPetsList').innerHTML = petsData.map(p => '<div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid var(--border);"><div><strong>' + p.name + '</strong> (' + p.species + ', ' + p.city + ') — <em>' + p.status + '</em></div><div><button class="btn" onclick="toggleStatus(' + p.id + ')">Статус</button> <button class="btn" style="color:red;" onclick="deletePet(' + p.id + ')">Удалить</button></div></div>').join('');
}

function renderFavorites() {
  const list = petsData.filter(p => favorites.includes(p.id));
  document.getElementById('favGrid').innerHTML = list.length ? list.map(p => createCard(p, false)).join('') : '<p>Вы пока не добавили ни одного питомца в избранное.</p>';
}

function showSection(name, btn) {
  ['catalogSection', 'detailSection', 'favoritesSection', 'mySection', 'authSection', 'adminSection', 'aboutSection'].forEach(id => document.getElementById(id).classList.add('hidden'));
  document.getElementById(name + 'Section').classList.remove('hidden');
  if (btn) { document.querySelectorAll('nav button').forEach(b => b.classList.remove('active')); btn.classList.add('active'); }
  if (name === 'favorites') renderFavorites();
  if (name === 'admin') renderAdmin();
  if (name === 'my') renderMyPets();
  if (name === 'catalog') renderCatalog();
}

updateAuthUI();
loadPets();
loadFavorites();
