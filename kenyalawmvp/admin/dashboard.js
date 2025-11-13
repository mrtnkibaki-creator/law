const token = localStorage.getItem('token');
if (!token) window.location.href = '/admin/login.html';

function logout() {
  localStorage.removeItem('token');
  window.location.href = '/admin/login.html';
}

function loadCourts() {
  fetch('/api/counties/1/courts') // Nairobi default
    .then((res) => res.json())
    .then((courts) => {
      const select = document.getElementById('courtSelect');
      select.innerHTML = courts
        .map((c) => `<option value="${c.id}">${c.name}</option>`)
        .join('');
    });
}

function uploadCase() {
  const case_number = document.getElementById('case_number').value;
  const title = document.getElementById('title').value;
  const summary = document.getElementById('summary').value;
  const court_id = document.getElementById('courtSelect').value;

  fetch('/api/cases', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ case_number, title, summary, court_id }),
  })
    .then((res) => res.json())
    .then((data) => {
      document.getElementById('uploadResult').innerText = data.message;
    });
}

loadCourts();
