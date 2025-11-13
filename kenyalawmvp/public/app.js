const countiesDiv = document.getElementById('counties');
const courtsDiv = document.getElementById('courts');
const casesDiv = document.getElementById('cases');

let selectedCounty = null;

function fetchCounties() {
  fetch('/api/counties')
    .then((res) => res.json())
    .then((counties) => {
      countiesDiv.innerHTML =
        '<h3>Counties</h3><ul>' +
        counties
          .map((c) => `<li onclick="loadCourts(${c.id})">${c.name}</li>`)
          .join('') +
        '</ul>';
      courtsDiv.innerHTML = '';
      casesDiv.innerHTML = '';
    });
}

function loadCourts(countyId) {
  selectedCounty = countyId;
  fetch(`/api/counties/${countyId}/courts`)
    .then((res) => res.json())
    .then((courts) => {
      courtsDiv.innerHTML =
        '<h3>Courts</h3><ul>' +
        courts
          .map((c) => `<li onclick="loadCases(${c.id})">${c.name}</li>`)
          .join('') +
        '</ul>';
      casesDiv.innerHTML = '';
    });
}

function loadCases(courtId) {
  fetch(`/api/courts/${courtId}/cases`)
    .then((res) => res.json())
    .then((cases) => {
      casesDiv.innerHTML =
        '<h3>Cases</h3>' +
        (cases.length
          ? '<ul>' +
            cases
              .map(
                (cs) =>
                  `<li><b>${cs.case_number}</b>: ${
                    cs.title || ''
                  }<br><small>${new Date(
                    cs.date_filed
                  ).toLocaleDateString()}</small></li>`
              )
              .join('') +
            '</ul>'
          : '<p>No cases yet.</p>');
    });
}

fetchCounties();
