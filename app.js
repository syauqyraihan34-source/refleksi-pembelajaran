// --- NETWORK LAYER ---
async function api(action, payload = {}) {
    document.getElementById('loader').classList.remove('hidden');
    payload.action = action;
    payload.token = localStorage.getItem('token');
    
    try {
        const res = await fetch(CONFIG.GAS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        document.getElementById('loader').classList.add('hidden');
        return data;
    } catch(e) {
        document.getElementById('loader').classList.add('hidden');
        alert("Terjadi kesalahan jaringan.");
        return {status: 'error'};
    }
}

// --- STATE MANAGEMENT ---
window.onload = () => {
    if(localStorage.getItem('token')) {
        const p = localStorage.getItem('peran');
        document.getElementById('login-view').classList.add('hidden');
        if(p === 'Siswa') initSiswa();
        if(p === 'Guru') initGuru();
    }
}

async function doLogin() {
    const role = document.getElementById('login-role').value;
    const id = document.getElementById('login-id').value;
    const pass = document.getElementById('login-pass').value;
    
    const res = await api('login', { peran: role, id: id, password: pass });
    if(res.status === 'success') {
        localStorage.setItem('token', res.token);
        localStorage.setItem('peran', res.peran);
        localStorage.setItem('nama', res.nama);
        location.reload();
    } else alert(res.message);
}

function logout() { localStorage.clear(); location.reload(); }

function showTab(id) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.tabs button').forEach(el => el.classList.remove('active'));
    document.getElementById(id).classList.remove('hidden');
    event.target.classList.add('active');
}

// --- SISWA LOGIC ---
async function initSiswa() {
    document.getElementById('siswa-view').classList.remove('hidden');
    document.getElementById('s-nama').innerText = localStorage.getItem('nama');
    
    // Load Mapel
    const mRes = await api('getMapelSiswa');
    if(mRes.status === 'success') {
        const sel = document.getElementById('r-mapel');
        sel.innerHTML = '<option value="">Pilih Mata Pelajaran...</option>';
        mRes.data.forEach(d => {
            sel.innerHTML += `<option value="${d.id_mapel}">${d.nama_mapel}</option>`;
        });
    }

    // Load History & Stats
    const hRes = await api('getRiwayatSiswa');
    if(hRes.status === 'success') {
        document.getElementById('stat-total').innerText = hRes.ringkasan.jumlah;
        document.getElementById('stat-rata').innerText = hRes.ringkasan.rata;
        document.getElementById('list-riwayat').innerHTML = hRes.data.map(r => 
            `<li><b>${r.tanggal} - ${r.mapel}</b><br>Paham: ${"⭐".repeat(r.paham)}</li>`
        ).join('');
    }

    // Load Guru List for Kritik
    const gRes = await api('getGuruList');
    if(gRes.status === 'success') {
        document.getElementById('k-guru').innerHTML = '<option value="">Pilih Guru...</option>' + gRes.guru.map(g => `<option value="${g.id}">${g.nama}</option>`).join('');
        document.getElementById('k-mapel').innerHTML = '<option value="">Pilih Mata Pelajaran...</option>' + gRes.mapel.map(m => `<option value="${m.id}">${m.nama}</option>`).join('');
    }
}

async function submitRefleksi() {
    const payload = {
        id_mapel: document.getElementById('r-mapel').value,
        paham: document.getElementById('r-paham').value,
        suasana: document.getElementById('r-suasana').value,
        hal_dipelajari: document.getElementById('r-hal').value,
        kendala: document.getElementById('r-kendala').value,
        saran: document.getElementById('r-saran').value
    };
    if(!payload.id_mapel) return alert('Pilih mapel!');
    const res = await api('submitRefleksi', payload);
    alert(res.message || "Berhasil");
    if(res.status === 'success') location.reload();
}

async function submitKritik() {
    const payload = {
        id_guru: document.getElementById('k-guru').value,
        id_mapel: document.getElementById('k-mapel').value,
        kategori: document.getElementById('k-kategori').value,
        isi: document.getElementById('k-isi').value
    };
    if(!payload.id_guru || !payload.id_mapel || !payload.isi) return alert('Lengkapi form!');
    const res = await api('submitKritik', payload);
    alert(res.message || "Berhasil");
    if(res.status === 'success') document.getElementById('k-isi').value = '';
}

// --- GURU LOGIC ---
async function initGuru() {
    document.getElementById('guru-view').classList.remove('hidden');
    document.getElementById('g-nama').innerText = localStorage.getItem('nama');
    
    const res = await api('getDashboardGuru');
    if(res.status === 'success') {
        // Render Bar Statistics (Zero Dependencies)
        document.getElementById('g-stats').innerHTML = res.statistik.map(s => `
            <div style="margin-bottom: 10px;">
                <b>${s.mapel}</b> (${s.count} Respon)<br>
                <small>Pemahaman (${s.paham}/5)</small>
                <div class="bar-wrap"><div class="bar-fill" style="width: ${(s.paham/5)*100}%"></div></div>
            </div>
        `).join('');

        // Render Kritik Anonim
        document.getElementById('g-kritik').innerHTML = res.kritik.length ? res.kritik.map(k => `
            <li>
                <small>${k.tanggal} • ${k.mapel}</small><br>
                <b style="color: #d32f2f;">Kategori: ${k.kategori}</b>
                <p><i>"${k.isi}"</i></p>
            </li>
        `).join('') : '<li>Belum ada masukan.</li>';

        // Render Refleksi Terbaru
        document.getElementById('g-refleksi').innerHTML = res.refleksi.length ? res.refleksi.map(r => `
            <li>
                <small>${r.tanggal} • ${r.mapel}</small><br>
                <b>${r.siswa}</b><br>
                <p>Kendala: ${r.kendala || '-'}</p>
                <p>Saran: ${r.saran || '-'}</p>
            </li>
        `).join('') : '<li>Belum ada refleksi.</li>';
    }
}
