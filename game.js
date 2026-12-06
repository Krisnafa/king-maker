const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let w = 0;
let h = 0;
let dpr = 1;

// Pilihan Kustomisasi Partai
const PARTY_COLORS = [
  { name: "Merah Marhaen", hex: "#E11D48" },
  { name: "Biru Demokrat", hex: "#2563EB" },
  { name: "Kuning Karya", hex: "#EAB308" },
  { name: "Hijau Nusantara", hex: "#16A34A" },
  { name: "Oranye Garuda", hex: "#EA580C" },
  { name: "Ungu Reformasi", hex: "#7C3AED" }
];

const PARTY_LOGOS = [
  { id: "bintang", label: "Bintang" },
  { id: "padi", label: "Padi" },
  { id: "garuda", label: "Sayap" },
  { id: "perisai", label: "Perisai" },
  { id: "obor", label: "Obor" },
  { id: "pohon", label: "Beringin" }
];

const PARTY_IDEOLOGIES = [
  {
    id: "populis",
    name: "Populis Kerakyatan",
    bonusText: "Awal 1.8% & Rp 3.2M • Perk: +25% Efek Kampanye & Swing Dapil",
    kas: 3.2,
    elektabilitas: 1.8,
    lobi: 5,
    campMult: 1.25,
    fundMult: 1.0,
    lobiPerQ: 0,
    coalitionDiscount: 0,
    capresMinLobiDiscount: 0
  },
  {
    id: "teknokrat",
    name: "Teknokrat & Bisnis",
    bonusText: "Awal Rp 6.0M & 0.9% • Perk: +25% Galang Dana & Syarat Koalisi -3 Lobi",
    kas: 6.0,
    elektabilitas: 0.9,
    lobi: 8,
    campMult: 1.0,
    fundMult: 1.25,
    lobiPerQ: 0,
    coalitionDiscount: 3,
    capresMinLobiDiscount: 4
  },
  {
    id: "nasionalis",
    name: "Nasionalis-Religius",
    bonusText: "Awal Rp 4.2M, 1.3%, 10 Lobi • Perk: +1 Lobi/Q & Syarat Capres -5 Lobi",
    kas: 4.2,
    elektabilitas: 1.3,
    lobi: 10,
    campMult: 1.05,
    fundMult: 1.0,
    lobiPerQ: 1,
    coalitionDiscount: 2,
    capresMinLobiDiscount: 5
  }
];

const SAMPLE_PARTY_NAMES = [
  "Partai Nusantara Baru",
  "Partai Rakyat Bersatu",
  "Partai Harapan Bangsa",
  "Partai Merdeka Jaya",
  "Partai Keadilan Raya",
  "Partai Persatuan Muda"
];

const SAMPLE_KETUM_MALE = [
  "Budi Santoso",
  "Prabowo Kusuma",
  "Ahmad Fauzi",
  "Hendrawan Saputra",
  "Rizky Pratama",
  "Dedi Kurniawan"
];

const SAMPLE_KETUM_FEMALE = [
  "Siti Nurhaliza",
  "Megawati Putri",
  "Sri Indrawati",
  "Anisa Maharani",
  "Dewi Sartika",
  "Rina Permatasari"
];

// Fraksi Rival untuk Koalisi Parlemen (DPR RI - 7 Partai Oposisi)
const COALITION_FACTIONS = [
  { abbr: "PDI-R", name: "Fraksi Demokrasi", seats: 118, minLobi: 18, kasCost: 1.2, bonusLobi: 6, color: "#B91C1C" },
  { abbr: "PGK", name: "Fraksi Karya", seats: 96, minLobi: 15, kasCost: 1.0, bonusLobi: 5, color: "#CA8A04" },
  { abbr: "PGR", name: "Fraksi Gerindra-R", seats: 92, minLobi: 16, kasCost: 1.1, bonusLobi: 5, color: "#D97706" },
  { abbr: "PKB-N", name: "Fraksi Kebangkitan", seats: 70, minLobi: 12, kasCost: 0.9, bonusLobi: 4, color: "#15803D" },
  { abbr: "PDM", name: "Fraksi Demokratik", seats: 64, minLobi: 13, kasCost: 0.9, bonusLobi: 4, color: "#1D4ED8" },
  { abbr: "PKS-U", name: "Fraksi Sejahtera", seats: 56, minLobi: 14, kasCost: 1.0, bonusLobi: 4, color: "#EA580C" },
  { abbr: "PAN-B", name: "Fraksi Amanat", seats: 48, minLobi: 11, kasCost: 0.8, bonusLobi: 3, color: "#0284C7" }
];

// Kebijakan Strategis Presiden (Keppres) & Opsi Reshuffle Kabinet saat kader menjadi Presiden RI
const PRESIDENTIAL_DECREES = [
  {
    id: "keppres_pangan",
    title: "Keppres Swasembada & Subsidi Pangan",
    costKas: 2.0,
    reqLobi: 10,
    desc: "+2.2% Suara Nasional, +8 Opini Publik & -5% Risiko",
    apply: (g) => {
      g.kas = +(g.kas - 2.0).toFixed(1);
      g.lobi -= 10;
      g.elektabilitas = +Math.min(48.0, g.elektabilitas + 2.2).toFixed(1);
      g.opiniPublik = Math.min(100, (g.opiniPublik || 60) + 8);
      g.risikoSkandal = Math.max(0, (g.risikoSkandal || 15) - 5);
      setPartyNews(g, `Presiden ${g.presidentName} tekan Keppres Swasembada Pangan!`, `Kebijakan subsidi pangan nasional langsung disambut positif masyarakat (+2.2% suara & +8 opini publik).`, "blusukan");
    }
  },
  {
    id: "keppres_hilirsasi",
    title: "Keppres Hilirisasi & Investasi Nasional",
    costKas: 1.5,
    reqLobi: 12,
    desc: "+Rp 4.5M Kas Negara/Partai & +Lobi (Risiko +4%)",
    apply: (g) => {
      const gainLobi = scaleLobiGain(g, 10);
      g.kas = +(g.kas - 1.5 + 4.5).toFixed(1);
      g.lobi = g.lobi - 12 + gainLobi;
      g.risikoSkandal = Math.min(100, (g.risikoSkandal || 15) + 4);
      setPartyNews(g, `Presiden ${g.presidentName} resmikan Proyek Hilirisasi Nasional!`, `Arus investasi strategis memperkuat kas pemerintahan (+Rp 3.0M bersih) dan memperluas jejaring konsorsium (+${gainLobi} Lobi).`, "dana");
    }
  },
  {
    id: "keppres_antikorupsi",
    title: "Keppres Satgas Bersih & Reformasi Birokrasi",
    costKas: 1.2,
    reqLobi: 8,
    desc: "-18% Risiko Skandal & +10 Opini Publik",
    apply: (g) => {
      g.kas = +(g.kas - 1.2).toFixed(1);
      g.lobi -= 8;
      g.risikoSkandal = Math.max(0, (g.risikoSkandal || 15) - 18);
      g.opiniPublik = Math.min(100, (g.opiniPublik || 60) + 10);
      setPartyNews(g, `Satgas Bersih bentukan Presiden ${g.presidentName} dipuji publik!`, `Langkah pembersihan birokrasi menekan risiko skandal sebesar -18% dan menaikkan kepercayaan publik +10%.`, "audit");
    }
  }
];

const CABINET_FOCUS_STYLES = [
  { id: "pro_rakyat", label: "Fokus Kesejahteraan", kasPerQ: 0.45, lobiPerQ: 3, opiniPerQ: 4, elekPerQ: 0.45 },
  { id: "pro_ekonomi", label: "Fokus Fiskal & Proyek", kasPerQ: 1.15, lobiPerQ: 4, opiniPerQ: 1, elekPerQ: 0.25 },
  { id: "pro_konsolidasi", label: "Fokus Stabilitas & Lobi", kasPerQ: 0.65, lobiPerQ: 7, opiniPerQ: 2, elekPerQ: 0.30 }
];

// Bank RUU Strategis yang Bisa Disahkan di Parlemen
const PARLIAMENT_BILLS = [
  {
    id: "ruu_transparansi",
    title: "RUU Keterbukaan Dana Publik",
    reqSeats: 140,
    reqLobi: 18,
    desc: "Menekan risiko skandal (-12%) & menaikkan opini publik (+8%).",
    apply: (g) => {
      g.risikoSkandal = Math.max(0, g.risikoSkandal - 12);
      g.opiniPublik = Math.min(100, g.opiniPublik + 8);
      g.berita = "RUU Keterbukaan Dana Publik disahkan! Opini publik menguat.";
    }
  },
  {
    id: "ruu_ekonomi",
    title: "RUU Ekonomi Kerakyatan",
    reqSeats: 165,
    reqLobi: 24,
    desc: "Memperkuat basis suara (+2.0%) & kas negara/partai (+Rp 2.0M).",
    apply: (g) => {
      g.elektabilitas = +Math.min(48.0, g.elektabilitas + 2.0).toFixed(1);
      g.kas = +(g.kas + 2.0).toFixed(1);
      g.berita = "RUU Ekonomi Kerakyatan lolos DPR! Suara +2.0% & Kas +Rp 2.0M.";
    }
  },
  {
    id: "ruu_pemilu",
    title: "RUU Penataan Ambang Batas",
    reqSeats: 190,
    reqLobi: 30,
    desc: "Memperbesar pengaruh lobi koalisi (+Lobi) & opini (+5%).",
    apply: (g) => {
      const gainLobi = scaleLobiGain(g, 18);
      g.lobi += gainLobi;
      g.opiniPublik = Math.min(100, g.opiniPublik + 5);
      g.berita = `RUU Penataan Ambang Batas disahkan! Pengaruh Lobi +${gainLobi} poin.`;
    }
  }
];

// Partai Rival untuk Simulasi Kursi Parlemen
const RIVAL_PARTIES = [
  { abbr: "PDI-R", color: "#B91C1C", base: 18.5 },
  { abbr: "PGK", color: "#CA8A04", base: 15.0 },
  { abbr: "PGR", color: "#D97706", base: 14.5 },
  { abbr: "PKB-N", color: "#15803D", base: 11.0 },
  { abbr: "PDM", color: "#1D4ED8", base: 9.5 },
  { abbr: "PKS-U", color: "#EA580C", base: 8.5 },
  { abbr: "PAN-B", color: "#0284C7", base: 7.0 }
];

// Klaster Dapil / Wilayah Pemilih (Total 580 Kursi DPR RI)
const DAPIL_REGIONS = [
  { id: "jabar", name: "Jawa Barat & Banten", seats: 115, swing: 1.25 },
  { id: "jateng", name: "Jawa Tengah & DIY", seats: 105, swing: 1.15 },
  { id: "jatim", name: "Jawa Timur", seats: 87, swing: 1.18 },
  { id: "sumatra", name: "Sumatra & Kepri", seats: 128, swing: 1.05 },
  { id: "kalsul", name: "Kalimantan & Sulawesi", seats: 102, swing: 0.95 },
  { id: "timur", name: "Bali, Nusra, Maluku & Papua", seats: 73, swing: 0.90 }
];

// Kandidat Capres pada Babak Pilpres & Kingmaker
const PRES_CANDIDATES = [
  {
    id: "capres_a",
    name: "Dr. Hendra Kusuma",
    tag: "Jalur Teknokrat & Stabilitas",
    baseElek: 34,
    minLobi: 25,
    ministerOffer: "Menko Ekonomi (+Rp 4.5M Kas & Lobi)",
    kasBonus: 4.5,
    lobiBonus: 15,
    color: "#2563EB"
  },
  {
    id: "capres_b",
    name: "Bu Ratna Wulandari",
    tag: "Jalur Populis & Kesejahteraan",
    baseElek: 36,
    minLobi: 20,
    ministerOffer: "Mensos & Desa (+2.5% Suara Basis & +Rp 3.0M)",
    kasBonus: 3.0,
    lobiBonus: 10,
    elekBonus: 2.5,
    color: "#E11D48"
  },
  {
    id: "capres_c",
    name: "Jenderal (Purn) Arya Pratama",
    tag: "Jalur Nasionalis & Keamanan",
    baseElek: 32,
    minLobi: 35,
    ministerOffer: "Menhan & Dalam Negeri (+Lobi & +Rp 3.5M)",
    kasBonus: 3.5,
    lobiBonus: 25,
    color: "#D97706"
  }
];

// Bursa Kandidat / Kader Partai
const CANDIDATE_POOL = [
  { id: "c1", name: "Raden Wijaya", role: "Eks Aktivis & Orator", skillName: "Orator Massa", skillDesc: "Lv2+: +0.35% Suara/Q saat Kampanye", power: 4, fund: 0.2, cost: 2.5, loyalty: 76, skin: "#FDBA74", suit: "#1E293B" },
  { id: "c2", name: "Siti Rahmawati", role: "Pengusaha Logistik", skillName: "Jaringan Donatur", skillDesc: "Lv2+: +Rp 0.35M Kas/Q saat Dana", power: 2, fund: 0.7, cost: 3.2, loyalty: 62, skin: "#FED7AA", suit: "#991B1B" },
  { id: "c3", name: "Bambang Hartono", role: "Mantan Birokrat", skillName: "Lobi Birokrasi", skillDesc: "Lv2+: +Lobi tiap Kuartal", power: 3, fund: 0.5, cost: 3.0, loyalty: 65, skin: "#E2E8F0", suit: "#1E3A8A" },
  { id: "c4", name: "Dr. Aditya Pratama", role: "Ekonom Muda", skillName: "Riset Opini", skillDesc: "Lv2+: +2 Opini Publik/Q saat Kampanye", power: 4, fund: 0.4, cost: 3.4, loyalty: 82, skin: "#FDE68A", suit: "#065F46" },
  { id: "c5", name: "Nadia Kusuma", role: "Influencer Politik", skillName: "Tim Krisis Media", skillDesc: "Lv2+: -4% Risiko Skandal tiap Kuartal", power: 5, fund: 0.3, cost: 3.8, loyalty: 68, skin: "#FED7AA", suit: "#6D28D9" },
  { id: "c6", name: "H. Lukman Hakim", role: "Tokoh Daerah", skillName: "Mesin Dapil", skillDesc: "Lv2+: +0.30% Suara/Q saat Kampanye", power: 4, fund: 0.4, cost: 3.1, loyalty: 74, skin: "#FDBA74", suit: "#334155" }
];

// Bank Skandal Politik & Krisis Opini Publik
const SCANDAL_EVENTS = [
  {
    title: "SKANDAL: Rekaman Bocor Lobi Proyek",
    desc: "Beredar rekaman suara mirip elite partai membahas fee proyek infrastruktur.",
    severity: 18,
    optA: { label: "Pecat Oknum & Klarifikasi (-0.8M, -14 Risiko)", kas: -0.8, elek: -0.6, lobi: -4, risk: -14, opin: 6 },
    optB: { label: "Redam Media & Buzzer (-2.2M, -22 Risiko)", kas: -2.2, elek: -0.2, lobi: 2, risk: -22, opin: -4 },
    optC: { label: "Bantah Keras Tanpa Bukti (+8 Risiko, -2.5% Suara)", kas: 0, elek: -2.5, lobi: -2, risk: 8, opin: -14 }
  },
  {
    title: "KRISIS: Kunjungan Mewah Saat Krisis",
    desc: "Foto kader partai berlibur mewah di luar negeri viral saat harga pangan naik.",
    severity: 14,
    optA: { label: "Potong Gaji Kader & Donasi (-1.0M, +8 Opini)", kas: -1.0, elek: 0.4, lobi: 0, risk: -12, opin: 8 },
    optB: { label: "Minta Maaf Terbuka (-1.2% Suara, -8 Risiko)", kas: 0, elek: -1.2, lobi: 0, risk: -8, opin: -3 },
    optC: { label: "Salahkan Warganet (+10 Risiko, -3.0% Suara)", kas: 0, elek: -3.0, lobi: -3, risk: 10, opin: -16 }
  },
  {
    title: "ISU: Dugaan Dana Kampanye Gelap",
    desc: "Lembaga pemantau menyoroti lonjakan dana logistik partai yang tidak wajar.",
    severity: 20,
    optA: { label: "Buka Audit Independen (-1.2M, -16 Risiko, +10 Opini)", kas: -1.2, elek: 0.5, lobi: -6, risk: -16, opin: 10 },
    optB: { label: "Lobi Diam-Diam Pengawas (-15 Lobi, -18 Risiko)", kas: -0.5, elek: -0.4, lobi: -15, risk: -18, opin: -2 },
    optC: { label: "Abaikan Laporan (+12 Risiko, -2.8% Suara)", kas: 0, elek: -2.8, lobi: 0, risk: 12, opin: -15 }
  },
  {
    title: "KONFLIK: Perpecahan Faksi Internal",
    desc: "Dua tokoh senior partai saling sindir secara terbuka di media nasional.",
    severity: 15,
    optA: { label: "Gelar Rekonsiliasi Nasional (-0.9M, -12 Risiko)", kas: -0.9, elek: 0.3, lobi: 4, risk: -12, opin: 5 },
    optB: { label: "Dukung Faksi Populis (+1.0% Suara, -8 Lobi)", kas: 0, elek: 1.0, lobi: -8, risk: -5, opin: 2 },
    optC: { label: "Biarkan Memanas (+9 Risiko, -2.2% Suara)", kas: 0, elek: -2.2, lobi: -5, risk: 9, opin: -12 }
  }
];

// Event Jebakan Kabinet Tengah Periode (Khusus Partai Baru Sebelum Pemilu Pertama)
const MIDTERM_CABINET_EVENTS = [
  {
    title: "TAWARAN ISTANA: Kursi Wamen Tengah Periode",
    desc: "Petahana menawari partai baru Anda pos Wakil Menteri. Kas mengalir, namun partai rawan dijadikan tameng kebijakan tidak populer!",
    isScandal: false,
    isCabinet: true,
    optA: {
      label: "Terima Pos Wamen (+0.4M/Q, Risiko +14%, Opini -6/Q)",
      kas: 0.5,
      elek: -0.8,
      lobi: 4,
      risk: 14,
      opin: -8,
      acceptMidtermTrap: true
    },
    optB: {
      label: "Tolak & Jaga Independensi (+1.5% Suara, +6 Opini)",
      kas: 0,
      elek: 1.5,
      lobi: -4,
      risk: -4,
      opin: 6
    }
  }
];

// Event Dinamika Pemerintahan & Kabinet Pasca-Pilpres
const CABINET_EVENTS = [
  {
    title: "EVALUASI KABINET: Rapor 100 Hari Kinerja",
    desc: "Publik & media menilai performa pos kementerian yang dipegang kader partai Anda.",
    optA: { label: "Luncurkan Program Cepat (-1.2M Kas, +1.8% Suara, +8 Opini)", kas: -1.2, elek: 1.8, lobi: 2, risk: -4, opin: 8 },
    optB: { label: "Konsolidasi Anggaran & Lobi (+1.0M Kas, +Lobi, -3 Opini)", kas: 1.0, elek: -0.3, lobi: 10, risk: 4, opin: -3 }
  },
  {
    title: "KOALISI: Tuntutan Reshuffle Mitra Pemerintah",
    desc: "Mitra koalisi menekan Presiden agar jatah kursi kabinet partai Anda dikurangi.",
    optA: { label: "Lobi Balik Ketua Koalisi (-14 Lobi, Pertahankan Posisi)", kas: -0.5, elek: 0.4, lobi: -14, risk: 0, opin: 2 },
    optB: { label: "Ancam Tarik Dukungan (+1.5% Suara, -10 Lobi, +6 Risiko)", kas: 0, elek: 1.5, lobi: -10, risk: 6, opin: 4 }
  },
  {
    title: "KEBIJAKAN PUBLIK: Polemik Subsidi & Pajak",
    desc: "Kebijakan kementerian menuai pro-kontra tajam di kalangan pemilih akar rumput.",
    optA: { label: "Revisi Aturan Pro-Rakyat (-1.0M Kas, +10 Opini, +1.2% Suara)", kas: -1.0, elek: 1.2, lobi: -4, risk: -5, opin: 10 },
    optB: { label: "Pertahankan Demi Fiskal (+1.5M Kas, -8 Opini)", kas: 1.5, elek: -0.8, lobi: 6, risk: 3, opin: -8 }
  },
  {
    title: "OPOSISI: Hak Angket & Interpelasi DPR",
    desc: "Fraksi parlemen menggulirkan hak interpelasi atas proyek strategis nasional.",
    optA: { label: "Buka Data Transparan (-6 Risiko, +7 Opini)", kas: -0.4, elek: 0.9, lobi: -3, risk: -6, opin: 7 },
    optB: { label: "Galang Koalisi Blokir Angket (-0.9M Kas, +Lobi, +7 Risiko)", kas: -0.9, elek: -0.5, lobi: 8, risk: 7, opin: -5 }
  }
];

// Event Politik Acak Antar Kuartal
const POLITICAL_EVENTS = [
  {
    title: "Debat Panas di TV Nasional",
    desc: "Juru bicara partai Anda diundang tampil di acara debat utama malam ini.",
    optA: { label: "Serang Kebijakan Elit (+2.2% Suara, -0.5M)", kas: -0.5, elek: 2.2, lobi: -4 },
    optB: { label: "Main Aman & Diplomatis (+0.8% Suara, +Lobi)", kas: 0, elek: 0.8, lobi: 6 }
  },
  {
    title: "Tawaran Sponsor Pengusaha",
    desc: "Konsorsium bisnis menawarkan suntikan dana kampanye dengan syarat lobi proyek.",
    optA: { label: "Terima Dana (+2.5M Kas, -1.2% Suara)", kas: 2.5, elek: -1.2, lobi: 5 },
    optB: { label: "Tolak Demi Integritas (+1.5% Suara)", kas: 0, elek: 1.5, lobi: -3 }
  },
  {
    title: "Banjir di Wilayah Dapil Utama",
    desc: "Masyarakat membutuhkan bantuan cepat dari kader partai di lapangan.",
    optA: { label: "Turunkan Posko Bantuan (-1.0M Kas, +2.8% Suara)", kas: -1.0, elek: 2.8, lobi: 2 },
    optB: { label: "Kirim Pernyataan Simpati (+0.4% Suara)", kas: 0, elek: 0.4, lobi: 0 }
  },
  {
    title: "Pertemuan Tertutup Ketua Fraksi",
    desc: "Pimpinan partai besar mengajak diskusi koalisi dini menjelang pemilu.",
    optA: { label: "Bangun Komitmen Koalisi (-0.6M, +Lobi)", kas: -0.6, elek: 0.5, lobi: 12 },
    optB: { label: "Tetap Independen (+1.4% Suara)", kas: 0, elek: 1.4, lobi: -4 }
  }
];

// State aplikasi & permainan
const app = {
  screen: "menu", // "menu" | "setup" | "saveload" | "settings" | "gameplay"
  gameTab: "markas", // "markas" | "dapil" | "kader" | "manuver"
  saveMode: "load",
  toast: "",
  toastTimer: 0,
  settings: {
    sfx: true,
    bgm: true,
    animasi: true,
    kecepatan: "Normal",
    kesulitan: "Kingmaker Hard"
  },
  setupForm: {
    nama: "Partai Nusantara Baru",
    singkatan: "PNB",
    ketumNama: "Budi Santoso",
    ketumGender: "male", // "male" | "female"
    colorIdx: 0,
    logoIdx: 0,
    ideologyIdx: 0
  },
  slots: [
    { id: 1, empty: true },
    { id: 2, empty: true },
    { id: 3, empty: true }
  ],
  hallOfFame: [],
  showHallOfFame: false,
  activeGame: null
};

const buttons = [];
let animTick = 0;

// ==================== PENYIMPANAN LOKAL ====================

function loadStorage() {
  try {
    const rawSlots = localStorage.getItem("km_tycoon_slots_v3");
    if (rawSlots) {
      const parsed = JSON.parse(rawSlots);
      if (Array.isArray(parsed) && parsed.length === 3) {
        app.slots = parsed;
      }
    }
    const rawSet = localStorage.getItem("km_tycoon_settings_v3");
    if (rawSet) {
      app.settings = { ...app.settings, ...JSON.parse(rawSet), kesulitan: "Kingmaker Hard" };
    }
    const rawHof = localStorage.getItem("km_tycoon_hof_v1");
    if (rawHof) {
      const parsedHof = JSON.parse(rawHof);
      if (Array.isArray(parsedHof)) app.hallOfFame = parsedHof;
    }
  } catch (e) {}
}

function saveStorage() {
  try {
    localStorage.setItem("km_tycoon_slots_v3", JSON.stringify(app.slots));
    localStorage.setItem("km_tycoon_settings_v3", JSON.stringify(app.settings));
    localStorage.setItem("km_tycoon_hof_v1", JSON.stringify(app.hallOfFame));
  } catch (e) {}
}

function showToast(msg) {
  app.toast = msg;
  app.toastTimer = 150;
}

function makeAbbr(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "PNB";
  if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
  return words.map(w => w[0]).join("").slice(0, 5).toUpperCase();
}

function getDifficultyConfig() {
  return {
    id: "Kingmaker Hard",
    kasMult: 0.55,
    elekMult: 0.52,
    lobiGainMult: 0.55,
    reqLobiAdd: 11,
    reqSeatsAdd: 48,
    riskAdd: 14,
    opiniDecay: 6,
    pilpresBonus: -21.0,
    scandalChanceAdd: 0.28
  };
}

function getGameDifficulty(g) {
  if (g && g.kesulitan !== "Kingmaker Hard") {
    g.kesulitan = "Kingmaker Hard";
  }
  return getDifficultyConfig();
}

function scaleLobiGain(g, rawGain) {
  if (rawGain <= 0) return rawGain;
  const diffCfg = getGameDifficulty(g);
  return Math.max(1, Math.round(rawGain * diffCfg.lobiGainMult));
}

function createNewGameState(nama, singkatan, color, logo, ideologiObj, ketumNama = "Ketua Umum (Anda)", ketumGender = "male") {
  const cleanKetum = (ketumNama && ketumNama.trim()) ? ketumNama.trim() : "Ketua Umum (Anda)";
  const diffCfg = getDifficultyConfig();
  return {
    partai: nama,
    singkatan: singkatan,
    ketumNama: cleanKetum,
    ketumGender: ketumGender || "male",
    kesulitan: diffCfg.id,
    color: color,
    logo: logo,
    ideologi: ideologiObj.name,
    tahun: 2026,
    kuartal: 1,       // Total 12 kuartal (2026 Q1 - 2028 Q4) menuju Pemilu 2029
    aksiSisa: 2,
    kas: ideologiObj.kas,
    elektabilitas: ideologiObj.elektabilitas,
    lobi: ideologiObj.lobi,
    opiniPublik: ideologiObj.id === "populis" ? 66 : ideologiObj.id === "nasionalis" ? 58 : 52,
    risikoSkandal: ideologiObj.id === "teknokrat" ? 24 : 15,
    roster: [
      { id: "founder", name: cleanKetum, role: "Ketua Umum & Pendiri", gender: ketumGender || "male", skillName: "Komando Pusat", skillDesc: "Lv2+: +Lobi & +0.2% Suara/Q", level: 1, xp: 0, loyalty: 96, power: 3, fund: 0.4, task: "kampanye", skin: ketumGender === "female" ? "#FED7AA" : "#FDBA74", suit: color }
    ],
    selectedCadreProfile: null,
    dapilFocus: "jabar",
    presidencyTitle: null,
    presidentCadreId: null,
    presidentName: null,
    vpName: null,
    cabinetPortfolio: null,
    termCount: 1,
    peakSeats: 0,
    peakElek: ideologiObj.elektabilitas,
    termHistory: [],
    kingmakerSession: null,
    coalitionAllies: [],
    enactedBills: [],
    parlemenMode: "peta",
    berita: "Partai baru dideklarasikan! Bangun basis dari 0 kursi menuju Pemilu 2029.",
    beritaDetail: "Deklarasi resmi partai baru dimulai dari luar parlemen (0 kursi DPR). Konsolidasikan kader, opini publik, dan elektabilitas minimal 4% agar lolos ke Senayan pada Pemilu 2029.",
    beritaVisual: "deklarasi",
    newsHistory: [
      {
        periode: "Q1 2026",
        headline: "Partai baru dideklarasikan! Bangun basis dari 0 kursi menuju Pemilu 2029.",
        detail: "Deklarasi resmi partai baru dimulai dari luar parlemen (0 kursi DPR). Konsolidasikan kader, opini publik, dan elektabilitas minimal 4% agar lolos ke Senayan pada Pemilu 2029.",
        visual: "deklarasi"
      }
    ],
    showNewsModal: false,
    activeEvent: null,
    electionResult: null
  };
}

// ==================== WEB AUDIO SFX & BGM ====================

let audioCtx = null;
let bgmTimerId = null;
let bgmStep = 0;

function ensureAudioContext() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  } catch (e) {
    return null;
  }
}

function playTone(freq, duration, type = "triangle", volume = 0.1, delay = 0, slideTo = null) {
  const ctxAudio = ensureAudioContext();
  if (!ctxAudio) return;
  try {
    const now = ctxAudio.currentTime + delay;
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctxAudio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch (e) {}
}

function playClickSound() {
  if (!app.settings.sfx) return;
  playTone(540, 0.065, "triangle", 0.11, 0, 210);
}

function playQuarterSound() {
  if (!app.settings.sfx) return;
  playTone(392.0, 0.12, "triangle", 0.10, 0);
  playTone(493.88, 0.12, "triangle", 0.10, 0.08);
  playTone(587.33, 0.18, "sine", 0.11, 0.16);
}

function playAlertSound() {
  if (!app.settings.sfx) return;
  playTone(311.13, 0.16, "sawtooth", 0.08, 0, 233.08);
  playTone(233.08, 0.22, "sawtooth", 0.08, 0.15, 174.61);
}

function playSuccessSound() {
  if (!app.settings.sfx) return;
  playTone(523.25, 0.12, "triangle", 0.11, 0);
  playTone(659.25, 0.12, "triangle", 0.11, 0.09);
  playTone(783.99, 0.14, "triangle", 0.11, 0.18);
  playTone(1046.5, 0.26, "sine", 0.12, 0.27);
}

// Pola nada BGM (skala pentatonik & akor suasana ruang sidang / strategi)
const BGM_MENU_NOTES = [261.63, 329.63, 392.00, 440.00, 392.00, 329.63, 293.66, 392.00];
const BGM_GAME_NOTES = [220.00, 261.63, 329.63, 293.66, 246.94, 293.66, 329.63, 392.00];
const BGM_BASS_NOTES = [130.81, 130.81, 146.83, 146.83, 164.81, 164.81, 196.00, 174.61];

function getBgmIntervalMs() {
  if (app.settings.kecepatan === "Cepat") return 340;
  if (app.settings.kecepatan === "Lambat") return 620;
  return 460;
}

function tickBgm() {
  if (!app.settings.bgm) return;
  if (!audioCtx || audioCtx.state !== "running") return;

  const isMenuLike = app.screen === "menu" || app.screen === "setup" || app.screen === "settings" || app.screen === "saveload";
  const melody = isMenuLike ? BGM_MENU_NOTES : BGM_GAME_NOTES;
  const note = melody[bgmStep % melody.length];
  const bass = BGM_BASS_NOTES[bgmStep % BGM_BASS_NOTES.length];

  // Lead lembut
  playTone(note, 0.34, isMenuLike ? "sine" : "triangle", 0.028, 0);

  // Bass ringan setiap 2 langkah
  if (bgmStep % 2 === 0) {
    playTone(bass, 0.55, "sine", 0.032, 0);
  }

  bgmStep = (bgmStep + 1) % 64;
}

function scheduleBgmLoop() {
  if (bgmTimerId) {
    clearInterval(bgmTimerId);
    bgmTimerId = null;
  }
  if (!app.settings.bgm) return;
  bgmTimerId = setInterval(tickBgm, getBgmIntervalMs());
}

function syncAudioSettings() {
  if (app.settings.bgm) {
    ensureAudioContext();
    scheduleBgmLoop();
  } else if (bgmTimerId) {
    clearInterval(bgmTimerId);
    bgmTimerId = null;
  }
}

// ==================== RESIZE & HELPER VEKTOR FLAT 2D ====================

let safeTop = 0;
let safeBottom = 0;

function isDesktopWide() {
  return w >= 780 && w > h * 1.15;
}

function getLayoutMetrics() {
  const desktop = isDesktopWide();
  const pad = desktop ? 16 : Math.min(10, w * 0.028);
  const contentW = desktop
    ? Math.min(960, w - pad * 2)
    : Math.min(540, w - pad * 2);
  const left = (w - contentW) / 2;
  return { desktop, pad, contentW, left };
}

function getModalWidth(baseMax = 436) {
  if (isDesktopWide()) {
    return Math.min(Math.max(baseMax, 520), w - 40);
  }
  return Math.min(baseMax, w - 20);
}


function updateSafeInsets() {
  const vv = window.visualViewport;
  if (vv) {
    safeTop = Math.max(0, Math.round(vv.offsetTop));
    safeBottom = Math.max(0, Math.round(window.innerHeight - (vv.offsetTop + vv.height)));
  } else {
    safeTop = 0;
    safeBottom = 0;
  }
}

function isFullscreenActive() {
  return Boolean(
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement
  );
}

function exitAppFullscreen() {
  try {
    if (document.exitFullscreen) {
      return document.exitFullscreen();
    }
    if (document.webkitExitFullscreen) {
      return document.webkitExitFullscreen();
    }
    if (document.mozCancelFullScreen) {
      return document.mozCancelFullScreen();
    }
    if (document.msExitFullscreen) {
      return document.msExitFullscreen();
    }
  } catch (e) {}
  return Promise.resolve();
}

function requestFullAppFullscreen(force = false) {
  try {
    if (!force && isFullscreenActive()) {
      return Promise.resolve(true);
    }

    const targets = [document.documentElement, canvas].filter(Boolean);
    for (const el of targets) {
      const req =
        el.requestFullscreen ||
        el.webkitRequestFullscreen ||
        el.mozRequestFullScreen ||
        el.msRequestFullscreen;

      if (typeof req === "function") {
        let res;
        try {
          res = req.call(el, { navigationUI: "hide" });
        } catch (_) {
          res = req.call(el);
        }

        const lockPromise =
          !isDesktopWide() && screen.orientation && screen.orientation.lock
            ? screen.orientation.lock("portrait").catch(() => {})
            : Promise.resolve();

        if (res && typeof res.then === "function") {
          return res
            .then(() => lockPromise.then(() => true))
            .catch(() => false);
        }
        return lockPromise.then(() => true);
      }
    }
  } catch (e) {}
  return Promise.resolve(false);
}

function fitText(text, maxWidth) {
  const str = String(text || "");
  if (ctx.measureText(str).width <= maxWidth) return str;
  let clipped = str;
  while (clipped.length > 0 && ctx.measureText(clipped + "…").width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return clipped + "…";
}

function drawFittedText(text, x, y, maxWidth) {
  ctx.fillText(fitText(text, maxWidth), x, y);
}

function resize() {
  updateSafeInsets();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  w = window.innerWidth;
  h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function addButton(x, y, bw, bh, onClick) {
  buttons.push({ x, y, w: bw, h: bh, onClick });
}

function drawWrappedText(text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || "").split(/\s+/);
  let line = "";
  let linesDrawn = 0;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      if (linesDrawn + 1 >= maxLines) {
        let clipped = line;
        while (ctx.measureText(clipped + "...").width > maxWidth && clipped.length > 0) {
          clipped = clipped.slice(0, -1);
        }
        ctx.fillText(clipped + "...", x, y + linesDrawn * lineHeight);
        return linesDrawn + 1;
      }
      ctx.fillText(line, x, y + linesDrawn * lineHeight);
      linesDrawn++;
      line = words[i];
    } else {
      line = testLine;
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, y + linesDrawn * lineHeight);
    linesDrawn++;
  }
  return linesDrawn;
}

function drawFlatPanel(x, y, bw, bh, fill, radius = 12, shadowOffset = 3) {
  if (shadowOffset > 0) {
    ctx.fillStyle = "#0F172A";
    ctx.beginPath();
    ctx.roundRect(x + shadowOffset, y + shadowOffset, bw, bh, radius);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(x, y, bw, bh, radius);
  ctx.fill();
  ctx.stroke();
}

function drawPartyEmblem(cx, cy, size, bgColor, logoId) {
  const half = size / 2;
  drawFlatPanel(cx - half, cy - half, size, size, bgColor, Math.round(size * 0.24), 2);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 1.8;

  const r = size * 0.28;

  if (logoId === "bintang") {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const a2 = a1 + Math.PI / 5;
      const x1 = Math.cos(a1) * r;
      const y1 = Math.sin(a1) * r;
      const x2 = Math.cos(a2) * (r * 0.45);
      const y2 = Math.sin(a2) * (r * 0.45);
      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (logoId === "padi") {
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.quadraticCurveTo(-r * 0.8, 0, -r * 0.3, -r);
    ctx.quadraticCurveTo(r * 0.3, -r * 0.2, 0, r);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.quadraticCurveTo(r * 0.8, 0, r * 0.3, -r);
    ctx.quadraticCurveTo(-r * 0.3, -r * 0.2, 0, r);
    ctx.fill();
    ctx.stroke();
  } else if (logoId === "garuda") {
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.6);
    ctx.lineTo(0, r * 0.85);
    ctx.lineTo(r, -r * 0.6);
    ctx.lineTo(r * 0.45, -r * 0.6);
    ctx.lineTo(0, r * 0.15);
    ctx.lineTo(-r * 0.45, -r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (logoId === "perisai") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, -r * 0.85);
    ctx.lineTo(r * 0.8, -r * 0.85);
    ctx.lineTo(r * 0.8, 0);
    ctx.quadraticCurveTo(0, r, 0, r);
    ctx.quadraticCurveTo(0, r, -r * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (logoId === "obor") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, 0);
    ctx.lineTo(r * 0.3, 0);
    ctx.lineTo(r * 0.15, r * 0.9);
    ctx.lineTo(-r * 0.15, r * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FEF08A";
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.6, -r * 0.3, 0, 0);
    ctx.quadraticCurveTo(-r * 0.6, -r * 0.3, 0, -r);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(-r * 0.18, 0, r * 0.36, r * 0.85);
    ctx.strokeRect(-r * 0.18, 0, r * 0.36, r * 0.85);
    ctx.beginPath();
    ctx.arc(0, -r * 0.25, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawCandidateAvatar(cx, cy, size, skinColor, suitColor, gender = "male") {
  const half = size / 2;
  drawFlatPanel(cx - half, cy - half, size, size, gender === "female" ? "#FCE7F3" : "#E0F2FE", 10, 0);

  if (gender === "female") {
    ctx.fillStyle = "#1E293B";
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - size * 0.27, cy - size * 0.28, size * 0.54, size * 0.44, 9);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = suitColor;
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(cx - size * 0.34, cy + size * 0.08, size * 0.68, size * 0.36, [8, 8, 2, 2]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  if (gender === "female") {
    ctx.moveTo(cx - size * 0.12, cy + size * 0.08);
    ctx.lineTo(cx + size * 0.12, cy + size * 0.08);
    ctx.lineTo(cx, cy + size * 0.26);
  } else {
    ctx.moveTo(cx - 3, cy + size * 0.10);
    ctx.lineTo(cx + 3, cy + size * 0.10);
    ctx.lineTo(cx, cy + size * 0.34);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.10, size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.beginPath();
  if (gender === "female") {
    ctx.arc(cx, cy - size * 0.13, size * 0.23, Math.PI * 0.92, Math.PI * 0.08);
  } else {
    ctx.arc(cx, cy - size * 0.15, size * 0.22, Math.PI, 0);
  }
  ctx.fill();
}

function drawFlatButton(x, y, bw, bh, label, sublabel, fill, iconType, onClick) {
  drawFlatPanel(x, y, bw, bh, fill, 12, 4);

  const iconBoxSize = Math.min(34, bh - 14);
  const ix = x + 12;
  const iy = y + (bh - iconBoxSize) / 2;

  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(ix, iy, iconBoxSize, iconBoxSize, 8);
  ctx.fill();
  ctx.stroke();

  const cx = ix + iconBoxSize / 2;
  const cy = iy + iconBoxSize / 2;
  ctx.fillStyle = "#0F172A";

  if (iconType === "play") {
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 7);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx - 4, cy + 7);
    ctx.closePath();
    ctx.fill();
  } else if (iconType === "save") {
    ctx.fillRect(cx - 7, cy - 7, 14, 14);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(cx - 4, cy - 7, 8, 5);
    ctx.fillRect(cx - 4, cy + 1, 8, 5);
  } else if (iconType === "settings") {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy - 4);
    ctx.lineTo(cx + 7, cy - 4);
    ctx.moveTo(cx - 7, cy + 4);
    ctx.lineTo(cx + 7, cy + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 4, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + 3, cy + 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (iconType === "back") {
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + 5, cy - 6);
    ctx.lineTo(cx - 4, cy);
    ctx.lineTo(cx + 5, cy + 6);
    ctx.stroke();
  }

  const textX = ix + iconBoxSize + 12;
  const maxTextW = bw - (textX - x) - 12;
  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  if (sublabel) {
    ctx.font = "800 14.5px system-ui, sans-serif";
    drawFittedText(label, textX, y + bh / 2 - 2, maxTextW);
    ctx.font = "700 10.5px system-ui, sans-serif";
    ctx.fillStyle = "#1E293B";
    drawFittedText(sublabel, textX, y + bh / 2 + 14, maxTextW);
  } else {
    ctx.font = "800 13.5px system-ui, sans-serif";
    drawFittedText(label, textX, y + bh / 2 + 5, maxTextW);
  }

  addButton(x, y, bw, bh, onClick);
}

// ==================== ILUSTRASI LATAR VEKTOR FLAT 2D ====================

function drawFlatBackground() {
  ctx.fillStyle = "#BAE6FD";
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#FEF08A";
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.16, Math.min(54, w * 0.12), 0, Math.PI * 2);
  ctx.fill();

  const drift = app.settings.animasi ? (animTick * 0.25) % (w + 200) : 40;
  drawVectorCloud(drift - 100, h * 0.14, 1.0);
  drawVectorCloud(((drift + w * 0.55) % (w + 200)) - 100, h * 0.24, 0.78);

  const groundY = h - 56;
  ctx.fillStyle = "#7DD3FC";
  const blds = [
    { rx: 0.04, rw: 0.14, bh: 110 },
    { rx: 0.20, rw: 0.11, bh: 145 },
    { rx: 0.68, rw: 0.12, bh: 135 },
    { rx: 0.82, rw: 0.15, bh: 95 }
  ];
  blds.forEach(b => {
    ctx.fillRect(w * b.rx, groundY - b.bh, w * b.rw, b.bh);
  });

  const cx = w / 2;
  const domeR = Math.min(115, w * 0.28);

  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, groundY - 26, domeR, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  const baseW = domeR * 2.25;
  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(cx - baseW / 2, groundY - 28, baseW, 28);
  ctx.strokeRect(cx - baseW / 2, groundY - 28, baseW, 28);

  const poleX = cx;
  const poleTopY = groundY - 26 - domeR - 26;
  ctx.beginPath();
  ctx.moveTo(poleX, groundY - 26 - domeR);
  ctx.lineTo(poleX, poleTopY);
  ctx.stroke();

  const wave = app.settings.animasi ? Math.sin(animTick * 0.08) * 2 : 0;
  ctx.fillStyle = "#E11D48";
  ctx.fillRect(poleX, poleTopY, 24, 8 + wave * 0.3);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(poleX, poleTopY + 8, 24, 8);
  ctx.strokeRect(poleX, poleTopY, 24, 16);

  ctx.fillStyle = "#334155";
  ctx.fillRect(0, groundY, w, 56);
  ctx.fillStyle = "#0F172A";
  ctx.fillRect(0, groundY, w, 3);

  const showCredit = app.screen === "menu" || app.screen === "setup";
  if (showCredit) {
    const creditW = Math.min(168, w - 24);
    const creditH = 22;
    const creditX = cx - creditW / 2;
    const creditY = groundY + 14;
    drawFlatPanel(creditX, creditY, creditW, creditH, "#0F172A", 99, 0);
    ctx.fillStyle = "#FBBF24";
    ctx.font = "800 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    drawFittedText("By Gamer ID 62", cx, creditY + 14.5, creditW - 14);
  }
}

function drawVectorCloud(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.arc(20, -6, 25, 0, Math.PI * 2);
  ctx.arc(42, 0, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ==================== LAYAR 1: MENU UTAMA ====================

function drawMainMenu() {
  drawFlatBackground();

  const pad = Math.min(20, w * 0.05);
  const panelW = isDesktopWide() ? Math.min(520, w - pad * 2) : Math.min(420, w - pad * 2);
  const left = (w - panelW) / 2;
  const titleY = Math.max(36, h * 0.09);

  const badgeW = 196;
  drawFlatPanel(w / 2 - badgeW / 2, titleY, badgeW, 28, "#FBBF24", 99, 2);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SIMULASI POLITIK INDONESIA", w / 2, titleY + 18);

  ctx.font = "900 34px system-ui, sans-serif";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#0F172A";
  ctx.strokeText("KINGMAKER", w / 2, titleY + 68);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("KINGMAKER", w / 2, titleY + 68);

  ctx.font = "800 16px system-ui, sans-serif";
  ctx.fillStyle = "#0F172A";
  ctx.fillText("POLITIK TYCOON", w / 2, titleY + 92);

  const menuTop = titleY + 118;
  const btnH = 58;
  const gap = 14;

  drawFlatButton(
    left,
    menuTop,
    panelW,
    btnH,
    "PLAY",
    "Dirikan partai baru & atur arah politik",
    "#34D399",
    "play",
    () => {
      app.screen = "setup";
    }
  );

  const filledCount = app.slots.filter(s => !s.empty).length;
  drawFlatButton(
    left,
    menuTop + (btnH + gap),
    panelW,
    btnH,
    "SAVE / LOAD",
    `Kelola data permainan (${filledCount}/3 Slot Terisi)`,
    "#FBBF24",
    "save",
    () => {
      app.saveMode = app.activeGame ? "save" : "load";
      app.screen = "saveload";
    }
  );

  drawFlatButton(
    left,
    menuTop + (btnH + gap) * 2,
    panelW,
    btnH,
    "PENGATURAN",
    "Suara, animasi latar & kecepatan simulasi",
    "#7DD3FC",
    "settings",
    () => {
      app.screen = "settings";
    }
  );

  const hofY = menuTop + (btnH + gap) * 3;
  drawFlatPanel(left, hofY, panelW, 42, "#EDE9FE", 10, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`🏆 REKAP & HALL OF FAME (${app.hallOfFame.length})`, w / 2, hofY + 26);
  addButton(left, hofY, panelW, 42, () => {
    app.showHallOfFame = true;
  });

  if (app.showHallOfFame) {
    drawHallOfFameOverlay(null);
  }
}

function evaluateMilestones(g) {
  const curSeats = calculateSeats(g);
  const maxSeats = Math.max(g.peakSeats || 0, curSeats);
  const billsCount = Array.isArray(g.enactedBills) ? g.enactedBills.length : 0;
  const alliesCount = Array.isArray(g.coalitionAllies) ? g.coalitionAllies.length : 0;

  return [
    {
      label: "Lolos Senayan (4%+ Suara / ≥23 Kursi)",
      done: maxSeats >= 23
    },
    {
      label: "Poros Capres Mandiri (≥116 Kursi DPR)",
      done: maxSeats >= 116
    },
    {
      label: "Legislator & Koalisi (≥1 RUU Sah & ≥1 Mitra)",
      done: billsCount >= 1 && alliesCount >= 1
    },
    {
      label: "Kader Jadi Presiden RI (Menang Pilpres)",
      done: Boolean(g.presidentName) || (Array.isArray(g.termHistory) && g.termHistory.some(t => String(t.cabinet || "").includes("Presiden")))
    }
  ];
}

function drawHallOfFameOverlay(g) {
  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.fillRect(0, 0, w, h);

  const mw = getModalWidth(430);
  const maxAvailH = h - safeTop - safeBottom - 20;
  const mh = Math.min(360, Math.max(280, maxAvailH));
  const mx = (w - mw) / 2;
  const my = safeTop + Math.max(8, (maxAvailH - mh) / 2);

  drawFlatPanel(mx, my, mw, mh, "#FFFFFF", 14, 5);

  drawFlatPanel(mx + mw / 2 - 96, my + 14, 192, 24, "#FBBF24", 99, 0);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 10.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(g ? "REKAP PERJALANAN PARTAI" : "HALL OF FAME PARTAI", mx + mw / 2, my + 30);

  if (g) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 13px system-ui, sans-serif";
    ctx.fillText(`${g.partai} (${g.singkatan}) • Periode #${g.termCount || 1}`, mx + 16, my + 56);

    ctx.fillStyle = "#334155";
    ctx.font = "700 10.5px system-ui, sans-serif";
    const statusKab = g.cabinetPortfolio ? g.cabinetPortfolio.title : (g.presidencyTitle || "Belum Masuk Kabinet");
    drawFittedText(`Status: ${statusKab}`, mx + 16, my + 74, mw - 32);
    drawFittedText(`Rekor: ${g.peakSeats || calculateSeats(g)} Kursi • Puncak ${(g.peakElek || g.elektabilitas).toFixed(1)}% • ${(g.enactedBills || []).length} RUU`, mx + 16, my + 90, mw - 32);

    const msList = evaluateMilestones(g);
    const doneCount = msList.filter(m => m.done).length;
    drawFlatPanel(mx + 16, my + 98, mw - 32, 82, "#F8FAFC", 9, 0);
    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 10px system-ui, sans-serif";
    drawFittedText(`TARGET & PENCAPAIAN PARTAI (${doneCount}/${msList.length})`, mx + 22, my + 112, mw - 44);
    msList.forEach((ms, mIdx) => {
      const mRowY = my + 125 + mIdx * 13;
      ctx.fillStyle = ms.done ? "#047857" : "#64748B";
      ctx.font = "700 9.2px system-ui, sans-serif";
      drawFittedText(`${ms.done ? "✔" : "•"} ${ms.label}`, mx + 22, mRowY, mw - 44);
    });

    const hist = Array.isArray(g.termHistory) ? g.termHistory.slice(-2) : [];
    const listY = my + 186;
    if (hist.length === 0) {
      drawFlatPanel(mx + 16, listY, mw - 32, 92, "#F8FAFC", 9, 0);
      ctx.fillStyle = "#64748B";
      ctx.font = "700 10.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Belum menyelesaikan Pemilu pertama (Q12).", mx + mw / 2, listY + 42);
      ctx.font = "600 9.5px system-ui, sans-serif";
      ctx.fillText("Capai 4%+ suara untuk masuk DPR & negosiasi Capres.", mx + mw / 2, listY + 60);
    } else {
      hist.forEach((item, idx) => {
        const ry = listY + idx * 48;
        drawFlatPanel(mx + 16, ry, mw - 32, 43, "#F8FAFC", 9, 0);
        ctx.textAlign = "left";
        ctx.fillStyle = "#0F172A";
        ctx.font = "800 10.5px system-ui, sans-serif";
        drawFittedText(`Pemilu ${item.year} (P${item.term}): ${item.seats} Kursi (${item.elek.toFixed(1)}%)`, mx + 22, ry + 17, mw - 44);
        ctx.fillStyle = "#475569";
        ctx.font = "700 9px system-ui, sans-serif";
        drawFittedText(`Kabinet: ${item.cabinet} • RUU Sah: ${item.bills}`, mx + 22, ry + 32, mw - 44);
      });
    }
  } else {
    const listY = my + 48;
    if (app.hallOfFame.length === 0) {
      drawFlatPanel(mx + 16, listY + 20, mw - 32, 70, "#F8FAFC", 10, 0);
      ctx.fillStyle = "#64748B";
      ctx.font = "700 11.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Belum ada catatan Pemilu selesai.", mx + mw / 2, listY + 50);
      ctx.font = "600 10px system-ui, sans-serif";
      ctx.fillText("Selesaikan 12 kuartal untuk masuk Hall of Fame!", mx + mw / 2, listY + 68);
    } else {
      app.hallOfFame.slice(0, 4).forEach((entry, idx) => {
        const ry = listY + idx * 58;
        drawFlatPanel(mx + 16, ry, mw - 32, 50, "#F8FAFC", 9, 0);
        drawPartyEmblem(mx + 40, ry + 25, 32, entry.color || "#2563EB", entry.logo || "bintang");
        ctx.textAlign = "left";
        ctx.fillStyle = "#0F172A";
        ctx.font = "800 11.5px system-ui, sans-serif";
        drawFittedText(`#${idx + 1} ${entry.partai} (${entry.singkatan})`, mx + 62, ry + 20, mw - 84);
        ctx.fillStyle = "#475569";
        ctx.font = "700 9.5px system-ui, sans-serif";
        drawFittedText(`Puncak ${entry.peakSeats} Kursi (${entry.peakElek.toFixed(1)}%) • ${entry.terms}P • ${entry.bills} RUU`, mx + 62, ry + 37, mw - 84);
      });
    }
  }

  drawFlatPanel(mx + 20, my + mh - 56, mw - 40, 42, "#34D399", 10, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 12.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TUTUP", mx + mw / 2, my + mh - 30);
  addButton(mx + 20, my + mh - 56, mw - 40, 42, () => {
    app.showHallOfFame = false;
  });
}

// ==================== LAYAR 1B: SETUP PARTAI BARU ====================

function drawPartySetupScreen() {
  drawFlatBackground();

  const pad = Math.min(14, w * 0.035);
  const panelW = isDesktopWide() ? Math.min(560, w - pad * 2) : Math.min(460, w - pad * 2);
  const left = (w - panelW) / 2;

  const safeTopEdge = Math.max(6, safeTop + 6);
  const safeBottomEdge = h - Math.max(12, safeBottom + 10);
  const maxContentH = safeBottomEdge - safeTopEdge;

  const compact = maxContentH < 640;
  const vGap = compact ? 5 : 8;

  const selColor = PARTY_COLORS[app.setupForm.colorIdx];
  const selLogo = PARTY_LOGOS[app.setupForm.logoIdx];
  const selIdeo = PARTY_IDEOLOGIES[app.setupForm.ideologyIdx];
  const isFemale = app.setupForm.ketumGender === "female";

  const headerH = compact ? 62 : 72;
  const h1 = compact ? 50 : 56;
  const hKetum = compact ? 82 : 90;
  const h2 = compact ? 50 : 54;
  const h3 = compact ? 54 : 60;
  const h4 = compact ? 64 : 70;
  const btnH5 = compact ? 42 : 48;

  const totalFormH = headerH + h1 + hKetum + h2 + h3 + h4 + btnH5 + vGap * 6;

  // Digeser sedikit ke atas dari tengah penuh (0.5 -> 0.22) agar posisi lebih naik
  const top = totalFormH < maxContentH
    ? safeTopEdge + Math.round((maxContentH - totalFormH) * 0.22)
    : safeTopEdge;

  // Kartu Preview Atas (Emblem Partai + Identitas + Avatar Ketum)
  drawFlatPanel(left, top, panelW, headerH, "#FFFFFF", 14, 4);
  drawPartyEmblem(left + 35, top + headerH / 2, compact ? 42 : 46, selColor.hex, selLogo.id);
  drawCandidateAvatar(left + panelW - 35, top + headerH / 2, compact ? 42 : 46, isFemale ? "#FED7AA" : "#FDBA74", selColor.hex, app.setupForm.ketumGender);

  const prevTextX = left + 66;
  const prevTextW = panelW - 132;
  ctx.textAlign = "left";
  ctx.fillStyle = "#64748B";
  ctx.font = "800 9px system-ui, sans-serif";
  drawFittedText(`KETUM: ${app.setupForm.ketumNama.toUpperCase()}`, prevTextX, top + (compact ? 18 : 20), prevTextW);

  ctx.fillStyle = "#0F172A";
  ctx.font = "800 14.5px system-ui, sans-serif";
  drawFittedText(app.setupForm.nama, prevTextX, top + (compact ? 36 : 40), prevTextW);

  ctx.fillStyle = selColor.hex;
  ctx.font = "800 10.5px system-ui, sans-serif";
  drawFittedText(`${app.setupForm.singkatan} • ${selIdeo.name}`, prevTextX, top + (compact ? 53 : 58), prevTextW);

  // 1. Kotak Nama Partai
  const y1 = top + headerH + vGap;
  drawFlatPanel(left, y1, panelW, h1, "#FFFFFF", 12, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("NAMA PARTAI", left + 12, y1 + 16);

  const inputW = panelW - 96;
  const inpY = y1 + (compact ? 21 : 23);
  drawFlatPanel(left + 12, inpY, inputW, 26, "#F8FAFC", 7, 0);
  ctx.fillStyle = "#0F172A";
  ctx.font = "700 11px system-ui, sans-serif";
  drawFittedText(app.setupForm.nama, left + 18, inpY + 17, inputW - 12);
  addButton(left + 12, inpY, inputW, 26, () => {
    const hasil = window.prompt("Masukkan nama partai Anda:", app.setupForm.nama);
    if (hasil && hasil.trim().length > 0) {
      app.setupForm.nama = hasil.trim().slice(0, 28);
      app.setupForm.singkatan = makeAbbr(app.setupForm.nama);
    }
  });

  const rndX = left + 12 + inputW + 6;
  drawFlatPanel(rndX, inpY, 66, 26, "#FEF08A", 7, 2);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ACAK", rndX + 33, inpY + 17);
  addButton(rndX, inpY, 66, 26, () => {
    const nextIdx = (SAMPLE_PARTY_NAMES.indexOf(app.setupForm.nama) + 1) % SAMPLE_PARTY_NAMES.length;
    app.setupForm.nama = SAMPLE_PARTY_NAMES[nextIdx];
    app.setupForm.singkatan = makeAbbr(app.setupForm.nama);
  });

  // 2. Nama Ketua Umum & Pilihan Avatar Laki-Laki / Perempuan
  const yKetum = y1 + h1 + vGap;
  drawFlatPanel(left, yKetum, panelW, hKetum, "#FFFFFF", 12, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("NAMA KETUA UMUM & AVATAR", left + 12, yKetum + 16);

  const kInpY = yKetum + 21;
  drawFlatPanel(left + 12, kInpY, inputW, 26, "#F8FAFC", 7, 0);
  ctx.fillStyle = "#0F172A";
  ctx.font = "700 11px system-ui, sans-serif";
  drawFittedText(app.setupForm.ketumNama, left + 18, kInpY + 17, inputW - 12);
  addButton(left + 12, kInpY, inputW, 26, () => {
    const hasil = window.prompt("Masukkan nama Ketua Umum partai:", app.setupForm.ketumNama);
    if (hasil && hasil.trim().length > 0) {
      app.setupForm.ketumNama = hasil.trim().slice(0, 26);
    }
  });

  drawFlatPanel(rndX, kInpY, 66, 26, "#FEF08A", 7, 2);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ACAK", rndX + 33, kInpY + 17);
  addButton(rndX, kInpY, 66, 26, () => {
    const pool = isFemale ? SAMPLE_KETUM_FEMALE : SAMPLE_KETUM_MALE;
    const nextIdx = (pool.indexOf(app.setupForm.ketumNama) + 1) % pool.length;
    app.setupForm.ketumNama = pool[nextIdx];
  });

  const avY = kInpY + 31;
  const avH = compact ? 26 : 30;
  const avGap = 8;
  const avW = (panelW - 24 - avGap) / 2;

  const avatarChoices = [
    { id: "male", label: "LAKI-LAKI", skin: "#FDBA74" },
    { id: "female", label: "PEREMPUAN", skin: "#FED7AA" }
  ];

  avatarChoices.forEach((av, idx) => {
    const ax = left + 12 + idx * (avW + avGap);
    const active = app.setupForm.ketumGender === av.id;
    drawFlatPanel(ax, avY, avW, avH, active ? "#BAE6FD" : "#F1F5F9", 8, active ? 2 : 0);
    drawCandidateAvatar(ax + 18, avY + avH / 2, avH - 6, av.skin, selColor.hex, av.id);

    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 10px system-ui, sans-serif";
    drawFittedText(av.label, ax + 36, avY + avH / 2 + 4, avW - 42);

    addButton(ax, avY, avW, avH, () => {
      if (app.setupForm.ketumGender !== av.id) {
        app.setupForm.ketumGender = av.id;
        if (av.id === "female" && SAMPLE_KETUM_MALE.includes(app.setupForm.ketumNama)) {
          app.setupForm.ketumNama = SAMPLE_KETUM_FEMALE[0];
        } else if (av.id === "male" && SAMPLE_KETUM_FEMALE.includes(app.setupForm.ketumNama)) {
          app.setupForm.ketumNama = SAMPLE_KETUM_MALE[0];
        }
      }
    });
  });

  // 3. Warna Partai
  const y2 = yKetum + hKetum + vGap;
  drawFlatPanel(left, y2, panelW, h2, "#FFFFFF", 12, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`WARNA PARTAI: ${selColor.name.toUpperCase()}`, left + 12, y2 + 16);

  const swatchGap = 8;
  const swatchW = (panelW - 24 - swatchGap * (PARTY_COLORS.length - 1)) / PARTY_COLORS.length;
  PARTY_COLORS.forEach((c, idx) => {
    const sx = left + 12 + idx * (swatchW + swatchGap);
    const sy = y2 + 21;
    const isSelected = idx === app.setupForm.colorIdx;
    drawFlatPanel(sx, sy, swatchW, 25, c.hex, 7, isSelected ? 2.5 : 0);
    if (isSelected) {
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(sx + swatchW / 2, sy + 12.5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    addButton(sx, sy, swatchW, 25, () => {
      app.setupForm.colorIdx = idx;
    });
  });

  // 4. Lambang Partai
  const y3 = y2 + h2 + vGap;
  drawFlatPanel(left, y3, panelW, h3, "#FFFFFF", 12, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`LAMBANG PARTAI: ${selLogo.label.toUpperCase()}`, left + 12, y3 + 16);

  const logoGap = 8;
  const logoBtnW = (panelW - 24 - logoGap * (PARTY_LOGOS.length - 1)) / PARTY_LOGOS.length;
  PARTY_LOGOS.forEach((lg, idx) => {
    const lx = left + 12 + idx * (logoBtnW + logoGap);
    const ly = y3 + 21;
    const isSel = idx === app.setupForm.logoIdx;
    drawPartyEmblem(lx + logoBtnW / 2, ly + 15, Math.min(30, logoBtnW), isSel ? selColor.hex : "#CBD5E1", lg.id);
    addButton(lx, ly, logoBtnW, 30, () => {
      app.setupForm.logoIdx = idx;
    });
  });

  // 5. Haluan Partai
  const y4 = y3 + h3 + vGap;
  drawFlatPanel(left, y4, panelW, h4, "#FFFFFF", 12, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("ARAH CONDONG / HALUAN PARTAI", left + 12, y4 + 16);

  const ideoGap = 8;
  const ideoW = (panelW - 24 - ideoGap * 2) / 3;
  PARTY_IDEOLOGIES.forEach((idg, idx) => {
    const ix = left + 12 + idx * (ideoW + ideoGap);
    const iy = y4 + 21;
    const isSel = idx === app.setupForm.ideologyIdx;
    drawFlatPanel(ix, iy, ideoW, 26, isSel ? "#FBBF24" : "#F1F5F9", 7, isSel ? 2 : 0);

    ctx.fillStyle = "#0F172A";
    ctx.font = "800 9.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    const shortTitle = idg.id === "populis" ? "POPULIS" : idg.id === "teknokrat" ? "TEKNOKRAT" : "NASIONALIS";
    ctx.fillText(shortTitle, ix + ideoW / 2, iy + 17);

    addButton(ix, iy, ideoW, 26, () => {
      app.setupForm.ideologyIdx = idx;
    });
  });

  ctx.fillStyle = "#047857";
  ctx.font = "700 10px system-ui, sans-serif";
  ctx.textAlign = "left";
  drawFittedText(selIdeo.bonusText, left + 12, y4 + (compact ? 60 : 65), panelW - 24);

  // 6. Tombol Batal & Deklarasikan!
  const y5 = y4 + h4 + vGap;
  const backW = 128;
  drawFlatButton(left, y5, backW, btnH5, "BATAL", null, "#FFFFFF", "back", () => {
    app.screen = "menu";
  });

  const startX = left + backW + 8;
  const startW = panelW - backW - 8;
  drawFlatButton(startX, y5, startW, btnH5, "DEKLARASIKAN!", null, "#34D399", "play", () => {
    app.activeGame = createNewGameState(
      app.setupForm.nama,
      app.setupForm.singkatan,
      selColor.hex,
      selLogo.id,
      selIdeo,
      app.setupForm.ketumNama,
      app.setupForm.ketumGender
    );
    app.gameTab = "markas";
    app.screen = "gameplay";
  });
}

// ==================== LAYAR UTAMA GAMEPLAY ====================

function setPartyNews(g, headline, detail, visual = "warta") {
  g.berita = headline;
  g.beritaDetail = detail || headline;
  g.beritaVisual = visual;
  if (!Array.isArray(g.newsHistory)) g.newsHistory = [];
  const yearOffset = Math.floor((g.kuartal - 1) / 4);
  const qInYear = ((g.kuartal - 1) % 4) + 1;
  const baseYear = 2026 + ((g.termCount || 1) - 1) * 3;
  g.newsHistory.unshift({
    periode: `Q${qInYear} ${baseYear + yearOffset}`,
    headline,
    detail: g.beritaDetail,
    visual
  });
  g.newsHistory = g.newsHistory.slice(0, 6);
}

function getIdeologyPerk(g) {
  const found = PARTY_IDEOLOGIES.find(item => item.name === g.ideologi);
  return found || PARTY_IDEOLOGIES[0];
}

function getEffectiveFactionRequirement(g, fac) {
  const perk = getIdeologyPerk(g);
  const diffCfg = getGameDifficulty(g);
  const riskPenalty = (g.risikoSkandal || 0) >= 65 ? 5 : (g.risikoSkandal || 0) >= 45 ? 2 : 0;
  return Math.max(5, fac.minLobi - (perk.coalitionDiscount || 0) + riskPenalty + diffCfg.reqLobiAdd);
}

function getEffectiveCapresRequirement(g, cand) {
  const perk = getIdeologyPerk(g);
  const diffCfg = getGameDifficulty(g);
  const opiniPenalty = (g.opiniPublik || 60) < 40 ? 4 : 0;
  return Math.max(8, cand.minLobi - (perk.capresMinLobiDiscount || 0) + opiniPenalty + diffCfg.reqLobiAdd);
}

function getAllSeatShares(g) {
  // Partai baru tidak punya kursi DPR sebelum lolos Pemilu pertama (termCount > 1)
  const playerPassed = (g.termCount || 1) > 1 && g.elektabilitas >= 4.0;
  const rawPlayerSeats = playerPassed
    ? Math.min(340, Math.max(23, Math.round((g.elektabilitas / (RIVAL_PARTIES.reduce((acc, p) => acc + p.base, 0) + g.elektabilitas)) * 580)))
    : 0;

  const list = [];
  if (playerPassed) {
    list.push({
      abbr: g.singkatan,
      color: g.color,
      seats: rawPlayerSeats,
      isPlayer: true
    });
  }

  const remainingSeats = Math.max(0, 580 - rawPlayerSeats);
  const rawRivalSum = COALITION_FACTIONS.reduce((s, r) => s + r.seats, 0) || 1;
  COALITION_FACTIONS.forEach(f => {
    list.push({
      abbr: f.abbr,
      color: f.color,
      seats: Math.round((f.seats / rawRivalSum) * remainingSeats),
      isPlayer: false
    });
  });

  const sum = list.reduce((a, b) => a + b.seats, 0);
  if (list.length > 0 && sum !== 580) {
    list[list.length - 1].seats = Math.max(0, list[list.length - 1].seats + (580 - sum));
  }
  return list;
}

function calculateSeats(g) {
  if ((g.termCount || 1) <= 1 || g.elektabilitas < 4.0) return 0;
  const shares = getAllSeatShares(g);
  const p = shares.find(s => s.isPlayer);
  return p ? p.seats : 0;
}

function advanceQuarter() {
  const g = app.activeGame;
  if (!g) return;

  const diffCfg = getGameDifficulty(g);
  let bonusElek = 0;
  let bonusKas = 0.25 * diffCfg.kasMult;

  if (typeof g.opiniPublik !== "number") g.opiniPublik = 60;
  if (typeof g.risikoSkandal !== "number") g.risikoSkandal = 15;

  const focusRegion = DAPIL_REGIONS.find(r => r.id === g.dapilFocus) || DAPIL_REGIONS[0];
  let riskDelta = diffCfg.riskAdd;

  if (g.cabinetPortfolio) {
    if (g.cabinetPortfolio.kasPerQ) bonusKas += g.cabinetPortfolio.kasPerQ;
    if (g.cabinetPortfolio.lobiPerQ) g.lobi += scaleLobiGain(g, g.cabinetPortfolio.lobiPerQ);
    if (g.cabinetPortfolio.opiniPerQ) {
      g.opiniPublik = Math.min(100, Math.max(0, (g.opiniPublik || 60) + g.cabinetPortfolio.opiniPerQ));
    }
    if (g.cabinetPortfolio.elekPerQ) bonusElek += g.cabinetPortfolio.elekPerQ;
    if (g.cabinetPortfolio.riskPerQ) riskDelta += g.cabinetPortfolio.riskPerQ;
  }

  let korupsiKasDrain = 0;
  let korupsiNames = [];

  g.roster.forEach(c => {
    if (typeof c.level !== "number") c.level = 1;
    if (typeof c.xp !== "number") c.xp = 0;
    if (typeof c.loyalty !== "number") c.loyalty = c.id === "founder" ? 96 : 70;
    if (!c.skillName) c.skillName = "Komando Pusat";

    if (c.id !== "founder") {
      const loyaltyDrift = (c.task === "dana" ? -4 : -1) - ((g.risikoSkandal || 15) >= 60 ? 3 : 0) + ((g.opiniPublik || 60) >= 65 ? 2 : 0);
      c.loyalty = Math.min(100, Math.max(5, c.loyalty + loyaltyDrift));
      if (c.loyalty < 45) {
        const leakAmt = c.loyalty < 25 ? 0.65 : 0.35;
        korupsiKasDrain = +(korupsiKasDrain + leakAmt).toFixed(2);
        korupsiNames.push(`${c.name} (${c.loyalty}%)`);
        riskDelta += c.loyalty < 25 ? 5 : 3;
      }
    }

    const lvlBonusMult = 1 + (c.level - 1) * 0.18;
    c.xp += 35;
    if (c.xp >= 100 && c.level < 3) {
      c.xp -= 100;
      c.level += 1;
      c.power += 1;
      c.fund = +(c.fund + 0.15).toFixed(2);
      g.berita = `⬆️ ${c.name} naik ke Lv.${c.level} (${c.skillName} aktif)!`;
    } else if (c.xp >= 100) {
      c.xp = 100;
    }

    const ideoPerk = getIdeologyPerk(g);
    if (c.task === "kampanye") {
      const swingBoost = 1 + (focusRegion.swing - 1) * (ideoPerk.campMult > 1.1 ? 0.35 : 0.15);
      bonusElek += c.power * 0.24 * focusRegion.swing * swingBoost * lvlBonusMult * ideoPerk.campMult;
      if (c.level >= 2) {
        if (c.id === "c1" || c.id === "c6") bonusElek += 0.35 * ideoPerk.campMult;
        if (c.id === "c4") g.opiniPublik = Math.min(100, (g.opiniPublik || 60) + 2);
        if (c.id === "founder") bonusElek += 0.20 * ideoPerk.campMult;
      }
    } else {
      bonusKas += c.fund * lvlBonusMult * ideoPerk.fundMult;
      riskDelta += 4;
      if (c.level >= 2 && c.id === "c2") {
        bonusKas += 0.35 * ideoPerk.fundMult;
      }
    }

    if (c.level >= 2) {
      if (c.id === "c3") g.lobi += scaleLobiGain(g, 3);
      if (c.id === "c5") riskDelta -= 4;
      if (c.id === "founder") g.lobi += scaleLobiGain(g, 2);
    }
  });

  if (korupsiKasDrain > 0) {
    bonusKas -= korupsiKasDrain;
  }

  const ideoPerkEnd = getIdeologyPerk(g);
  if (ideoPerkEnd.lobiPerQ) {
    g.lobi += scaleLobiGain(g, ideoPerkEnd.lobiPerQ);
  }

  // Biaya perawatan koalisi & risiko retak koalisi jika skandal tinggi / opini anjlok / kas defisit
  let coalitionRetakMsg = "";
  if (Array.isArray(g.coalitionAllies) && g.coalitionAllies.length > 0) {
    const upkeep = +(g.coalitionAllies.length * 0.4).toFixed(1);
    bonusKas -= upkeep;
    const unstable = g.risikoSkandal >= 60 || g.opiniPublik < 35 || (g.kas + bonusKas) < 0;
    if (unstable) {
      g.lobi = Math.max(0, g.lobi - 3);
      const dropChance = (g.kas + bonusKas) < 0 || g.risikoSkandal >= 72 ? 0.55 : 0.35;
      if (Math.random() < dropChance) {
        const droppedAbbr = g.coalitionAllies.pop();
        coalitionRetakMsg = ` Fraksi ${droppedAbbr} menarik diri dari koalisi akibat gejolak politik!`;
      }
    }
  }

  const opiniMod = (g.opiniPublik - 55) * 0.024;
  const scandalDrag = g.risikoSkandal >= 70 ? -1.8 : g.risikoSkandal >= 50 ? -1.0 : 0;
  const incumbentFatigue = (g.presidentName ? -0.85 : 0) + (g.elektabilitas >= 35 ? -0.75 : g.elektabilitas >= 24 ? -0.35 : 0);
  bonusElek = (bonusElek + opiniMod) * diffCfg.elekMult + scandalDrag + incumbentFatigue;

  if (g.presidentName) {
    riskDelta += 4;
  }

  const prevLobiBeforeTick = Math.max(0, g.lobi || 0);
  if (g.risikoSkandal >= 70) {
    g.lobi = Math.max(0, g.lobi - 3);
  } else if (g.risikoSkandal >= 50) {
    g.lobi = Math.max(0, g.lobi - 1);
  }
  if (prevLobiBeforeTick > 0 && g.lobi <= 0 && (g.risikoSkandal || 0) < 85) {
    g.lobi = 1;
  }

  const debtInterest = g.kas < 0 ? +(Math.abs(g.kas) * 0.12 + 0.2).toFixed(1) : 0;
  if (debtInterest > 0) {
    riskDelta += 5;
  }
  g.risikoSkandal = Math.min(100, Math.max(0, (g.risikoSkandal || 15) + riskDelta));
  g.opiniPublik = Math.min(100, Math.max(0, Math.round((g.opiniPublik || 60) - diffCfg.opiniDecay - (g.risikoSkandal >= 55 ? 5 : 0) - (g.presidentName ? 2 : 0) - (debtInterest > 0 ? 3 : 0))));
  g.kas = +(g.kas + bonusKas - debtInterest).toFixed(1);
  g.elektabilitas = +Math.min(48.0, Math.max(0.5, g.elektabilitas + bonusElek)).toFixed(1);
  g.kuartal += 1;
  g.aksiSisa = 2;

  const yearOffset = Math.floor((g.kuartal - 1) / 4);
  const qInYear = ((g.kuartal - 1) % 4) + 1;
  const displayYear = 2026 + ((g.termCount || 1) - 1) * 3 + yearOffset;

  const curSeatsNow = calculateSeats(g);
  g.peakSeats = Math.max(g.peakSeats || 0, curSeatsNow);
  g.peakElek = +Math.max(g.peakElek || 0, g.elektabilitas).toFixed(1);

  if (g.kuartal > 12) {
    // Hitung perolehan kursi berdasarkan hasil Pemilu sekarang (status pasca-Pemilu)
    const passedElection = g.elektabilitas >= 4.0;
    const rawSeats = passedElection
      ? Math.min(340, Math.max(23, Math.round((g.elektabilitas / (RIVAL_PARTIES.reduce((acc, p) => acc + p.base, 0) + g.elektabilitas)) * 580)))
      : 0;
    const seats = rawSeats;
    g.peakSeats = Math.max(g.peakSeats || 0, seats);

    const electionYear = 2029 + ((g.termCount || 1) - 1) * 3;
    let status = "GAGAL LOLOS PARLEMEN (<4%)";
    let desc = "Suara partai belum menembus ambang batas 4% DPR RI sehingga tetap berada di luar parlemen.";
    if (seats >= 116) {
      status = "TIKET CAPRES MANDIRI (20%+ KURSI)";
      desc = `Luar biasa! ${g.partai} meraih ${seats} kursi dan berhak mengusung Capres sendiri!`;
    } else if (seats > 0) {
      status = "LOLOS SENAYAN & KINGMAKER PILPRES";
      desc = `${g.partai} mengamankan ${seats} kursi DPR! Pintu koalisi parlemen & lobi Pilpres resmi terbuka.`;
    }
    const coalitionSeatsForPres = getCoalitionSeats(g, seats);
    const kingmakerSession = seats > 0 ? {
      seats,
      coalitionSeats: coalitionSeatsForPres,
      canRunSolo: coalitionSeatsForPres >= 116,
      mode: "menu",
      chosenCapresIdx: 0,
      chosenVpMode: "internal",
      chosenVpIdx: 0,
      selectedCapresId: null,
      negotiated: false,
      pilpresWon: false,
      pilpresShare: 0,
      outcomeText: ""
    } : null;

    if (!Array.isArray(g.termHistory)) g.termHistory = [];
    g.termHistory.push({
      term: g.termCount || 1,
      year: electionYear,
      seats,
      elek: g.elektabilitas,
      bills: Array.isArray(g.enactedBills) ? g.enactedBills.length : 0,
      cabinet: g.cabinetPortfolio ? g.cabinetPortfolio.title : "Non-Kabinet"
    });

    const existingIdx = app.hallOfFame.findIndex(h => h.partai === g.partai);
    const hofEntry = {
      partai: g.partai,
      singkatan: g.singkatan,
      color: g.color,
      logo: g.logo,
      peakSeats: Math.max(g.peakSeats || 0, seats),
      peakElek: Math.max(g.peakElek || 0, g.elektabilitas),
      terms: g.termCount || 1,
      bills: Array.isArray(g.enactedBills) ? g.enactedBills.length : 0,
      cabinet: g.cabinetPortfolio ? g.cabinetPortfolio.title : "-"
    };
    if (existingIdx >= 0) {
      const prev = app.hallOfFame[existingIdx];
      hofEntry.peakSeats = Math.max(prev.peakSeats, hofEntry.peakSeats);
      hofEntry.peakElek = Math.max(prev.peakElek, hofEntry.peakElek);
      hofEntry.terms = Math.max(prev.terms, hofEntry.terms);
      hofEntry.bills = Math.max(prev.bills, hofEntry.bills);
      app.hallOfFame[existingIdx] = hofEntry;
    } else {
      app.hallOfFame.unshift(hofEntry);
      app.hallOfFame = app.hallOfFame.slice(0, 6);
    }
    saveStorage();

    g.electionResult = {
      seats,
      elek: g.elektabilitas,
      status,
      desc,
      kingmakerSession
    };
    playSuccessSound();
    g.kuartal = 1;
    g.berita = `Hasil Pemilu ${electionYear}: Raih ${seats} kursi DPR (${g.elektabilitas}%).`;
    return;
  }

  const netKasChange = +(bonusKas - debtInterest).toFixed(1);
  const kasSign = netKasChange >= 0 ? "+" : "";
  const elekSign = bonusElek >= 0 ? "+" : "";
  const debtNote = debtInterest > 0 ? ` (Bunga utang -Rp ${debtInterest.toFixed(1)}M, +5% Risiko)` : "";
  const korupsiNote = korupsiKasDrain > 0 ? ` ⚠️ Kebocoran anggaran (-Rp ${korupsiKasDrain.toFixed(2)}M) akibat loyalitas rendah: ${korupsiNames.join(", ")}.` : "";
  setPartyNews(
    g,
    `Q${qInYear} ${displayYear}: Kas ${kasSign}Rp ${netKasChange.toFixed(1)}M, Suara ${elekSign}${bonusElek.toFixed(1)}%.${coalitionRetakMsg}${korupsiKasDrain > 0 ? " (Korupsi Kader!)" : ""}`,
    `Laporan konsolidasi kuartalan menunjukkan perubahan kas partai ${kasSign}Rp ${netKasChange.toFixed(1)}M${debtNote} dan pergeseran elektabilitas ${elekSign}${bonusElek.toFixed(1)}% dengan opini publik di level ${g.opiniPublik}%.${coalitionRetakMsg}${korupsiNote}`,
    (coalitionRetakMsg || debtInterest > 0 || korupsiKasDrain > 0) ? "krisis" : (bonusElek >= 0 ? "survei" : "krisis")
  );
  playQuarterSound();

  const scandalChance = Math.min(0.92, Math.max(0.05, (g.risikoSkandal >= 65 ? 0.72 : g.risikoSkandal >= 40 ? 0.38 : 0.16) + diffCfg.scandalChanceAdd));
  const eligibleMidtermTrap = (g.termCount || 1) === 1 && !g.cabinetPortfolio && g.elektabilitas >= 8.0 && g.lobi >= 45;

  if (eligibleMidtermTrap && Math.random() < 0.42) {
    const mEv = MIDTERM_CABINET_EVENTS[0];
    g.activeEvent = { ...mEv };
    g.berita = `TAWARAN ISTANA: ${mEv.title}`;
  } else if (Math.random() < scandalChance) {
    const sc = SCANDAL_EVENTS[Math.floor(Math.random() * SCANDAL_EVENTS.length)];
    g.activeEvent = { ...sc, isScandal: true };
    g.berita = `DARURAT OPINI: ${sc.title}!`;
    playAlertSound();
  } else if (g.cabinetPortfolio && Math.random() < 0.38) {
    const cev = CABINET_EVENTS[Math.floor(Math.random() * CABINET_EVENTS.length)];
    g.activeEvent = { ...cev, isScandal: false, isCabinet: true };
    g.berita = `DINAMIKA KABINET: ${cev.title}`;
  } else if (Math.random() < 0.45) {
    const ev = POLITICAL_EVENTS[Math.floor(Math.random() * POLITICAL_EVENTS.length)];
    g.activeEvent = { ...ev, isScandal: false };
  }
}

function drawParliamentArc(cx, cy, outerR, innerR, shares) {
  let startAngle = Math.PI;
  const totalSeats = 580;

  shares.forEach(s => {
    const sweep = (s.seats / totalSeats) * Math.PI;
    if (sweep <= 0) return;

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, startAngle, startAngle + sweep);
    ctx.arc(cx, cy, innerR, startAngle + sweep, startAngle, true);
    ctx.closePath();

    ctx.fillStyle = s.color;
    ctx.fill();
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = s.isPlayer ? 2.5 : 1.2;
    ctx.stroke();

    startAngle += sweep;
  });

  const threshAngle = Math.PI + (116 / 580) * Math.PI;
  ctx.save();
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(threshAngle) * (innerR - 6), cy + Math.sin(threshAngle) * (innerR - 6));
  ctx.lineTo(cx + Math.cos(threshAngle) * (outerR + 8), cy + Math.sin(threshAngle) * (outerR + 8));
  ctx.stroke();
  ctx.restore();
}

function projectNextQuarter(g) {
  const diffCfg = getGameDifficulty(g);
  const focusRegion = DAPIL_REGIONS.find(r => r.id === g.dapilFocus) || DAPIL_REGIONS[0];
  const ideoPerk = getIdeologyPerk(g);
  const curOpini = typeof g.opiniPublik === "number" ? g.opiniPublik : 60;
  const curRisk = typeof g.risikoSkandal === "number" ? g.risikoSkandal : 15;

  let bonusElek = 0;
  let bonusKas = 0.25 * diffCfg.kasMult;
  let riskDelta = diffCfg.riskAdd;
  let opiniGainFromCadres = 0;

  if (g.cabinetPortfolio) {
    if (g.cabinetPortfolio.kasPerQ) bonusKas += g.cabinetPortfolio.kasPerQ;
    if (g.cabinetPortfolio.opiniPerQ) opiniGainFromCadres += g.cabinetPortfolio.opiniPerQ;
    if (g.cabinetPortfolio.elekPerQ) bonusElek += g.cabinetPortfolio.elekPerQ;
    if (g.cabinetPortfolio.riskPerQ) riskDelta += g.cabinetPortfolio.riskPerQ;
  }

  let korupsiKasDrain = 0;
  (g.roster || []).forEach(c => {
    const lvl = typeof c.level === "number" ? c.level : 1;
    const loy = typeof c.loyalty === "number" ? c.loyalty : (c.id === "founder" ? 96 : 70);
    const lvlBonusMult = 1 + (lvl - 1) * 0.18;

    if (c.id !== "founder" && loy < 45) {
      const leakAmt = loy < 25 ? 0.65 : 0.35;
      korupsiKasDrain = +(korupsiKasDrain + leakAmt).toFixed(2);
      riskDelta += loy < 25 ? 5 : 3;
    }

    if (c.task === "kampanye") {
      const swingBoost = 1 + (focusRegion.swing - 1) * (ideoPerk.campMult > 1.1 ? 0.35 : 0.15);
      bonusElek += (c.power || 3) * 0.24 * focusRegion.swing * swingBoost * lvlBonusMult * ideoPerk.campMult;
      if (lvl >= 2) {
        if (c.id === "c1" || c.id === "c6") bonusElek += 0.35 * ideoPerk.campMult;
        if (c.id === "c4") opiniGainFromCadres += 2;
        if (c.id === "founder") bonusElek += 0.20 * ideoPerk.campMult;
      }
    } else {
      bonusKas += (c.fund || 0.4) * lvlBonusMult * ideoPerk.fundMult;
      riskDelta += 4;
      if (lvl >= 2 && c.id === "c2") {
        bonusKas += 0.35 * ideoPerk.fundMult;
      }
    }

    if (lvl >= 2 && c.id === "c5") {
      riskDelta -= 4;
    }
  });

  if (korupsiKasDrain > 0) {
    bonusKas -= korupsiKasDrain;
  }

  const alliesCount = Array.isArray(g.coalitionAllies) ? g.coalitionAllies.length : 0;
  if (alliesCount > 0) {
    bonusKas -= +(alliesCount * 0.4).toFixed(1);
  }

  const opiniMod = (curOpini - 55) * 0.024;
  const scandalDrag = curRisk >= 70 ? -1.8 : curRisk >= 50 ? -1.0 : 0;
  const incumbentFatigue = (g.presidentName ? -0.85 : 0) + (g.elektabilitas >= 35 ? -0.75 : g.elektabilitas >= 24 ? -0.35 : 0);
  bonusElek = (bonusElek + opiniMod) * diffCfg.elekMult + scandalDrag + incumbentFatigue;

  if (g.presidentName) {
    riskDelta += 4;
  }

  const debtInterest = g.kas < 0 ? +(Math.abs(g.kas) * 0.12 + 0.2).toFixed(1) : 0;
  if (debtInterest > 0) {
    riskDelta += 5;
  }

  const nextRisk = Math.min(100, Math.max(0, Math.round(curRisk + riskDelta)));
  const nextOpini = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        curOpini +
          opiniGainFromCadres -
          diffCfg.opiniDecay -
          (nextRisk >= 55 ? 5 : 0) -
          (g.presidentName ? 2 : 0) -
          (debtInterest > 0 ? 3 : 0)
      )
    )
  );
  const netKas = +(bonusKas - debtInterest).toFixed(1);
  const netElek = +bonusElek.toFixed(1);

  return {
    netKas,
    netElek,
    opiniDelta: nextOpini - curOpini,
    riskDelta: nextRisk - curRisk,
    hasKorupsi: korupsiKasDrain > 0,
    hasCoalitionUpkeep: alliesCount > 0,
    hasDebtInterest: debtInterest > 0
  };
}

function drawGameplayScreen() {
  const g = app.activeGame;
  if (!g) {
    app.screen = "menu";
    return;
  }

  ctx.fillStyle = "#E2E8F0";
  ctx.fillRect(0, 0, w, h);

  const { desktop, pad, contentW, left } = getLayoutMetrics();

  const bannerY = pad + safeTop;
  const bannerH = 56;
  const hdrGap = 8;
  const bannerX = left;
  const bannerW = desktop ? Math.floor((contentW - hdrGap) * 0.44) : contentW;
  const topX = desktop ? left + bannerW + hdrGap : left;
  const topW = desktop ? contentW - bannerW - hdrGap : contentW;
  const topY = desktop ? bannerY : bannerY + bannerH + 6;
  const topBarH = 56;

  drawFlatPanel(bannerX, bannerY, bannerW, bannerH, "#FFFFFF", 12, 3);

  const founderCadre = Array.isArray(g.roster) ? g.roster.find(r => r.id === "founder") : null;
  const ketumName = (founderCadre && founderCadre.name) || g.ketumNama || "Ketua Umum";
  const ketumGender = (founderCadre && founderCadre.gender) || g.ketumGender || "male";
  const ketumSkin = (founderCadre && founderCadre.skin) || (ketumGender === "female" ? "#FED7AA" : "#FDBA74");
  const ketumSuit = (founderCadre && founderCadre.suit) || g.color;

  drawCandidateAvatar(bannerX + 26, bannerY + bannerH / 2, 36, ketumSkin, ketumSuit, ketumGender);

  const curSeatsBanner = calculateSeats(g);
  let ketumRankText = `Ketua Umum ${g.singkatan} • Partai Non-Parlemen`;
  if (g.presidentCadreId === "founder" && g.presidentName) {
    ketumRankText = `Presiden RI • Ketum ${g.singkatan}`;
  } else if (g.cabinetPortfolio && g.cabinetPortfolio.title) {
    ketumRankText = `Ketum ${g.singkatan} • ${g.cabinetPortfolio.title}`;
  } else if (curSeatsBanner >= 23) {
    ketumRankText = `Ketua Umum ${g.singkatan} • Anggota DPR RI`;
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "900 14.5px system-ui, sans-serif";
  drawFittedText(ketumName, bannerX + 53, bannerY + 25, bannerW - 70);

  ctx.fillStyle = "#475569";
  ctx.font = "700 10px system-ui, sans-serif";
  drawFittedText(ketumRankText, bannerX + 53, bannerY + 42, bannerW - 70);

  drawFlatPanel(topX, topY, topW, topBarH, "#FFFFFF", 12, 3);
  drawPartyEmblem(topX + 26, topY + topBarH / 2, 36, g.color, g.logo);

  const yearOffset = Math.floor((g.kuartal - 1) / 4);
  const qInYear = ((g.kuartal - 1) % 4) + 1;
  const sisaPemilu = 13 - g.kuartal;
  const baseYear = 2026 + ((g.termCount || 1) - 1) * 3;

  const btnMiniW = desktop ? 46 : 38;
  const btnMiniGap = 4;
  const btnMiniH = 30;
  const menuBtnX = topX + topW - btnMiniW - 8;
  const saveBtnX = menuBtnX - btnMiniW - btnMiniGap;
  const hofBtnX = saveBtnX - btnMiniW - btnMiniGap;
  const miniY = topY + (topBarH - btnMiniH) / 2;
  const titleX = topX + 53;
  const titleMaxW = Math.max(80, hofBtnX - titleX - 6);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 12px system-ui, sans-serif";
  drawFittedText(`${g.partai} • P${g.termCount || 1}`, titleX, topY + 19, titleMaxW);

  ctx.fillStyle = "#475569";
  ctx.font = "700 9.5px system-ui, sans-serif";
  drawFittedText(`Q${qInYear} ${baseYear + yearOffset} • Sisa ${sisaPemilu} Kuartal`, titleX, topY + 32.5, titleMaxW);

  ctx.fillStyle = g.presidentName ? "#B45309" : g.cabinetPortfolio ? "#0F766E" : "#64748B";
  ctx.font = "800 9.5px system-ui, sans-serif";
  const statusBaris3 = g.presidentName
    ? `👑 Pres. ${g.presidentName}`
    : g.cabinetPortfolio
      ? `🎖️ ${g.cabinetPortfolio.title}`
      : (curSeatsBanner > 0 ? "Status: Fraksi Parlemen Non-Kabinet" : "Status: Ekstra-Parlemen (Belum Pemilu)");
  drawFittedText(statusBaris3, titleX, topY + 46, titleMaxW);

  drawFlatPanel(hofBtnX, miniY, btnMiniW, btnMiniH, "#EDE9FE", 8, 2);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 9.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("REKAP", hofBtnX + btnMiniW / 2, miniY + 20);
  if (!g.activeEvent && !g.electionResult && !app.showHallOfFame && !g.actionLoader) {
    addButton(hofBtnX, miniY, btnMiniW, btnMiniH, () => {
      app.showHallOfFame = true;
    });
  }

  drawFlatPanel(saveBtnX, miniY, btnMiniW, btnMiniH, "#FEF08A", 8, 2);
  ctx.fillStyle = "#0F172A";
  ctx.fillText("SAVE", saveBtnX + btnMiniW / 2, miniY + 20);
  if (!g.activeEvent && !g.electionResult && !app.showHallOfFame && !g.actionLoader) {
    addButton(saveBtnX, miniY, btnMiniW, btnMiniH, () => {
      app.saveMode = "save";
      app.screen = "saveload";
    });
  }

  drawFlatPanel(menuBtnX, miniY, btnMiniW, btnMiniH, "#F1F5F9", 8, 2);
  ctx.fillStyle = "#0F172A";
  ctx.fillText("MENU", menuBtnX + btnMiniW / 2, miniY + 20);
  if (!g.activeEvent && !g.electionResult && !app.showHallOfFame && !g.actionLoader) {
    addButton(menuBtnX, miniY, btnMiniW, btnMiniH, () => {
      app.screen = "menu";
    });
  }

  if (typeof g.opiniPublik !== "number") g.opiniPublik = 60;
  if (typeof g.risikoSkandal !== "number") g.risikoSkandal = 15;
  const hudY = topY + topBarH + 7;
  const hudGap = desktop ? 8 : 5;
  const hudW = (contentW - hudGap * 4) / 5;
  const hudH = 48;
  const seats = calculateSeats(g);

  const opiniBg = g.opiniPublik >= 65 ? "#D1FAE5" : g.opiniPublik >= 40 ? "#E0F2FE" : "#FECDD3";
  const riskBg = g.risikoSkandal >= 60 ? "#FCA5A5" : g.risikoSkandal >= 35 ? "#FEF3C7" : "#F1F5F9";

  const hudStats = [
    { label: g.kas < 0 ? "UTANG" : "KAS", val: `${g.kas.toFixed(1)}M`, bg: g.kas < 0 ? "#FCA5A5" : "#D1FAE5" },
    { label: "SUARA", val: `${g.elektabilitas.toFixed(1)}%`, bg: "#E0F2FE" },
    { label: "OPINI", val: `${g.opiniPublik}%`, bg: opiniBg },
    { label: "RISIKO", val: `${g.risikoSkandal}%`, bg: riskBg },
    { label: "KURSI", val: `${seats}`, bg: seats >= 116 ? "#FDE047" : "#EDE9FE" }
  ];

  const proj = projectNextQuarter(g);
  const fmtSigned = (num, suffix = "") => `${num >= 0 ? "+" : ""}${num}${suffix}`;

  hudStats.forEach((st, idx) => {
    const sx = left + idx * (hudW + hudGap);
    drawFlatPanel(sx, hudY, hudW, hudH, st.bg, 9, 2);
    ctx.textAlign = "center";
    ctx.fillStyle = "#334155";
    ctx.font = "800 8.5px system-ui, sans-serif";
    ctx.fillText(st.label, sx + hudW / 2, hudY + 14.5);

    ctx.fillStyle = "#0F172A";
    ctx.font = "900 12.5px system-ui, sans-serif";
    ctx.fillText(st.val, sx + hudW / 2, hudY + 29.5);

    let deltaText = "";
    let deltaColor = "#475569";
    if (idx === 0) {
      deltaText = `${fmtSigned(proj.netKas.toFixed(1), "M")}/Q`;
      deltaColor = proj.netKas >= 0 ? "#047857" : "#B91C1C";
    } else if (idx === 1) {
      deltaText = `${fmtSigned(proj.netElek.toFixed(1), "%")}/Q`;
      deltaColor = proj.netElek >= 0 ? "#0369A1" : "#B91C1C";
    } else if (idx === 2) {
      deltaText = `${fmtSigned(proj.opiniDelta)}/Q`;
      deltaColor = proj.opiniDelta >= 0 ? "#047857" : "#B91C1C";
    } else if (idx === 3) {
      deltaText = `${fmtSigned(proj.riskDelta)}%`;
      deltaColor = proj.riskDelta <= 0 ? "#047857" : "#B91C1C";
    } else if (idx === 4) {
      deltaText = g.aksiSisa > 0 ? `${g.aksiSisa} Aksi` : "Aksi Habis";
      deltaColor = g.aksiSisa > 0 ? "#334155" : "#B45309";
    }

    ctx.fillStyle = deltaColor;
    ctx.font = "800 8px system-ui, sans-serif";
    drawFittedText(deltaText, sx + hudW / 2, hudY + 42.5, hudW - 6);
  });

  const projStripY = hudY + hudH + 5;
  const projStripH = 22;
  drawFlatPanel(left, projStripY, contentW, projStripH, "#F8FAFC", 7, 0);
  ctx.textAlign = "left";
  ctx.fillStyle = "#334155";
  ctx.font = "800 9px system-ui, sans-serif";
  const warnTags = [];
  if (proj.hasKorupsi) warnTags.push("Korupsi Kader");
  if (proj.hasDebtInterest) warnTags.push("Bunga Utang");
  if (proj.hasCoalitionUpkeep) warnTags.push(`Koalisi -${(g.coalitionAllies.length * 0.4).toFixed(1)}M`);
  const warnSuffix = warnTags.length > 0 ? ` • ⚠️ ${warnTags.join(", ")}` : "";
  const projSummary = `EST. KUARTAL DEPAN: Kas ${fmtSigned(proj.netKas.toFixed(1), "M")} • Suara ${fmtSigned(proj.netElek.toFixed(1), "%")} • Opini ${fmtSigned(proj.opiniDelta)} • Risiko ${fmtSigned(proj.riskDelta, "%")}${warnSuffix}`;
  drawFittedText(projSummary, left + 10, projStripY + 14.5, contentW - 20);

  const tabGap = desktop ? 8 : 5;
  const tabW = (contentW - tabGap * 3) / 4;
  const tabH = 38;
  const nextBtnH = 46;
  const nextBtnGap = 8;
  const nextY = h - pad - safeBottom - nextBtnH;
  const botTop = nextY - nextBtnGap - tabH;

  const bodyTop = projStripY + projStripH + 6;
  const bodyGap = 8;
  const bodyH = Math.max(120, botTop - bodyTop - bodyGap);

  if (desktop) {
    const colGap = 10;
    const leftColW = Math.floor((contentW - colGap) * 0.52);
    const rightColX = left + leftColW + colGap;
    const rightColW = contentW - leftColW - colGap;

    // Kolom Kiri PC: Parlemen / Dapil
    if (app.gameTab === "dapil") {
      drawTabDapil(left, bodyTop, leftColW, bodyH, g);
    } else {
      drawTabMarkas(left, bodyTop, leftColW, bodyH, g, seats);
    }

    // Kolom Kanan PC: Kader / Operasi Politik
    if (app.gameTab === "manuver") {
      drawTabManuver(rightColX, bodyTop, rightColW, bodyH, g);
    } else {
      drawTabKader(rightColX, bodyTop, rightColW, bodyH, g);
    }
  } else {
    if (app.gameTab === "markas") {
      drawTabMarkas(left, bodyTop, contentW, bodyH, g, seats);
    } else if (app.gameTab === "dapil") {
      drawTabDapil(left, bodyTop, contentW, bodyH, g);
    } else if (app.gameTab === "kader") {
      drawTabKader(left, bodyTop, contentW, bodyH, g);
    } else if (app.gameTab === "manuver") {
      drawTabManuver(left, bodyTop, contentW, bodyH, g);
    }
  }

  const coalitionSeatsNow = getCoalitionSeats(g, seats);
  const hasReadyBill = PARLIAMENT_BILLS.some(
    b => !(g.enactedBills || []).includes(b.id) && coalitionSeatsNow >= b.reqSeats && g.lobi >= b.reqLobi
  );
  const hasTrainableCadre = g.roster.some(c => (c.level || 1) < 3) && g.kas >= 0.7;

  const tabs = [
    { id: "markas", label: "PARLEMEN", badge: hasReadyBill },
    { id: "dapil", label: "DAPIL", badge: false },
    { id: "kader", label: `KADER (${g.roster.length}/4)`, badge: hasTrainableCadre },
    { id: "manuver", label: `AKSI (${g.aksiSisa}/2)`, badge: g.aksiSisa > 0 }
  ];

  tabs.forEach((t, idx) => {
    const tx = left + idx * (tabW + tabGap);
    const active = app.gameTab === t.id;
    drawFlatPanel(tx, botTop, tabW, tabH, active ? "#0F172A" : "#FFFFFF", 9, active ? 0 : 2);
    ctx.fillStyle = active ? "#FFFFFF" : "#0F172A";
    ctx.font = "800 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(t.label, tx + tabW / 2, botTop + 23);

    if (t.badge && !active) {
      ctx.fillStyle = t.id === "markas" ? "#10B981" : "#F59E0B";
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tx + tabW - 8, botTop + 8, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (!g.activeEvent && !g.electionResult && !g.showNewsModal && !g.actionLoader) {
      addButton(tx, botTop, tabW, tabH, () => {
        app.gameTab = t.id;
      });
    }
  });

  const isFinalQ = g.kuartal === 12;
  const upcomingElectionYear = 2029 + ((g.termCount || 1) - 1) * 3;
  drawFlatPanel(left, nextY, contentW, nextBtnH, isFinalQ ? "#FB7185" : "#FBBF24", 11, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "900 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    isFinalQ ? `GELAR PEMILU NASIONAL ${upcomingElectionYear} ➔` : `LANJUT KE KUARTAL BERIKUTNYA ➔`,
    left + contentW / 2,
    nextY + 28
  );

  if (!g.activeEvent && !g.electionResult && !g.showNewsModal && !g.actionLoader) {
    addButton(left, nextY, contentW, 46, advanceQuarter);
  }

  if (g.actionLoader) {
    drawActionLoaderOverlay(g);
  } else if (g.activeEvent) {
    drawEventOverlay(g);
  } else if (g.electionResult) {
    drawElectionOverlay(g);
  } else if (g.selectedCadreProfile) {
    drawCadreProfileOverlay(g);
  } else if (g.showNewsModal) {
    drawNewsDetailOverlay(g);
  } else if (app.showHallOfFame) {
    drawHallOfFameOverlay(g);
  }
}

function getCoalitionSeats(g, baseSeats) {
  const shares = getAllSeatShares(g);
  const playerShare = shares.find(s => s.isPlayer);
  const ownSeats = playerShare ? playerShare.seats : baseSeats;
  if (ownSeats < 23 || !Array.isArray(g.coalitionAllies)) return ownSeats;
  const allySeats = g.coalitionAllies.reduce((sum, abbr) => {
    const sItem = shares.find(item => !item.isPlayer && item.abbr === abbr);
    return sum + (sItem ? sItem.seats : 0);
  }, 0);
  return Math.min(580, ownSeats + allySeats);
}

function drawTabMarkas(left, top, width, height, g, seats) {
  if (!Array.isArray(g.coalitionAllies)) g.coalitionAllies = [];
  if (!Array.isArray(g.enactedBills)) g.enactedBills = [];
  if (!g.parlemenMode) g.parlemenMode = "peta";

  drawFlatPanel(left, top, width, height, "#FFFFFF", 12, 3);

  const coalitionSeats = getCoalitionSeats(g, seats);

  const modes = g.presidentName
    ? [
        { id: "peta", label: "KURSI" },
        { id: "koalisi", label: "KOALISI" },
        { id: "ruu", label: `RUU (${g.enactedBills.length})` },
        { id: "istana", label: "ISTANA" }
      ]
    : [
        { id: "peta", label: "KURSI" },
        { id: "koalisi", label: "KOALISI" },
        { id: "ruu", label: `RUU (${g.enactedBills.length})` }
      ];

  const isFourModes = modes.length === 4;
  const subW = 56;
  const subH = 22;
  const subGap = 3;
  const totalSubW = subW * modes.length + subGap * (modes.length - 1);
  const subStartX = left + width - totalSubW - 10;
  const subY = isFourModes ? top + 30 : top + 10;
  const pHdrMaxW = isFourModes ? width - 24 : Math.max(80, subStartX - (left + 12) - 6);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 11.5px system-ui, sans-serif";
  drawFittedText(`BLOK DPR: ${coalitionSeats} KURSI`, left + 12, top + 21, pHdrMaxW);

  modes.forEach((m, idx) => {
    const mx = subStartX + idx * (subW + subGap);
    const active = g.parlemenMode === m.id;
    drawFlatPanel(mx, subY, subW, subH, active ? "#FBBF24" : "#F1F5F9", 6, active ? 1.5 : 0);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 8.8px system-ui, sans-serif";
    ctx.textAlign = "center";
    drawFittedText(m.label, mx + subW / 2, subY + 14, subW - 6);
    if (!g.activeEvent && !g.electionResult) {
      addButton(mx, subY, subW, subH, () => {
        g.parlemenMode = m.id;
      });
    }
  });

  const hasTwoRowHeader = Boolean(g.presidentName);
  const subBodyTop = hasTwoRowHeader ? top + 56 : top + 38;
  const subBodyH = hasTwoRowHeader ? height - 98 : height - 80;

  if (g.parlemenMode === "peta") {
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748B";
    ctx.font = "700 10px system-ui, sans-serif";
    const subInfoPeta = (g.termCount || 1) <= 1
      ? "Partai baru (0 kursi) • Lolos 4% di Pemilu 2029 untuk masuk DPR"
      : "Ambang batas: 4% • Garis putus: 20% Capres (116 kursi)";
    drawFittedText(subInfoPeta, left + 12, subBodyTop + 10, width - 24);

    const shares = getAllSeatShares(g);
    const colsPerRow = 4;
    const legRows = Math.max(1, Math.ceil(shares.length / colsPerRow));
    const legRowH = 25;
    const legRowGap = 4;
    const totalLegH = legRows * legRowH + (legRows - 1) * legRowGap;

    const arcCx = left + width / 2;
    const maxArcRFromH = Math.max(64, (subBodyH - 28 - totalLegH - 66) * 0.92);
    const outerR = Math.min(width * 0.34, subBodyH * 0.40, maxArcRFromH, 112);
    const innerR = outerR * 0.54;
    const arcCy = subBodyTop + 17 + outerR;

    drawParliamentArc(arcCx, arcCy, outerR, innerR, shares);

    ctx.textAlign = "center";
    ctx.fillStyle = "#0F172A";
    ctx.font = "900 19px system-ui, sans-serif";
    ctx.fillText(`${seats}`, arcCx, arcCy - 13);
    ctx.font = "700 9.5px system-ui, sans-serif";
    ctx.fillStyle = "#475569";
    ctx.fillText((g.termCount || 1) <= 1 ? "Belum Pemilu" : `Blok ${coalitionSeats} Kursi`, arcCx, arcCy + 1);

    const legY = arcCy + 8;
    const colW = Math.min(78, (width - 24) / colsPerRow);
    const boxSize = 10;

    shares.forEach((it, idx) => {
      const rowIdx = Math.floor(idx / colsPerRow);
      const colIdx = idx % colsPerRow;
      const itemsInThisRow = Math.min(colsPerRow, shares.length - rowIdx * colsPerRow);
      const rowTotalW = colW * itemsInThisRow;
      const rowStartX = arcCx - rowTotalW / 2;

      const itemCx = rowStartX + colIdx * colW + colW / 2;
      const itemTopY = legY + rowIdx * (legRowH + legRowGap);
      const boxX = itemCx - boxSize / 2;

      ctx.fillStyle = it.color;
      ctx.fillRect(boxX, itemTopY, boxSize, boxSize);
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(boxX, itemTopY, boxSize, boxSize);

      ctx.textAlign = "center";
      ctx.fillStyle = it.isPlayer ? "#0369A1" : "#0F172A";
      ctx.font = "800 9.2px system-ui, sans-serif";
      drawFittedText(`${it.abbr}: ${it.seats}`, itemCx, itemTopY + boxSize + 10.5, colW - 4);
    });

    const infoCardY = legY + totalLegH + 6;
    const infoCardH = Math.max(56, (top + height - 48) - infoCardY);
    if (infoCardH >= 52) {
      drawFlatPanel(left + 12, infoCardY, width - 24, infoCardH, "#F8FAFC", 9, 0);
      const alliesText = g.coalitionAllies.length > 0 ? g.coalitionAllies.join(", ") : (seats < 23 ? "Terkunci (Non-Parlemen)" : "Belum ada mitra");
      const kabText = g.cabinetPortfolio ? g.cabinetPortfolio.title : (g.presidencyTitle || "Belum masuk kabinet");
      const fokusReg = DAPIL_REGIONS.find(r => r.id === g.dapilFocus) || DAPIL_REGIONS[0];
      const kampanyeCount = g.roster.filter(c => c.task === "kampanye").length;
      const danaCount = g.roster.length - kampanyeCount;
      const statusCapres = (g.termCount || 1) <= 1
        ? `Target Pemilu 2029: ≥4.0% (Kini ${g.elektabilitas.toFixed(1)}%)`
        : (coalitionSeats >= 116 ? "SIAP USUNG CAPRES (≥116)" : `Kurang ${116 - coalitionSeats} Kursi ke 20%`);

      const lineStep = infoCardH >= 68 ? 15.5 : 13.2;
      ctx.textAlign = "left";
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 9.8px system-ui, sans-serif";
      drawFittedText(`🏛️ Koalisi (${g.coalitionAllies.length}): ${alliesText}`, left + 18, infoCardY + 13.5, width - 36);

      ctx.fillStyle = "#0F766E";
      ctx.font = "700 9.2px system-ui, sans-serif";
      drawFittedText(`🎖️ Kabinet: ${kabText} • RUU Sah: ${g.enactedBills.length}/3`, left + 18, infoCardY + 13.5 + lineStep, width - 36);

      ctx.fillStyle = "#334155";
      ctx.font = "700 9.2px system-ui, sans-serif";
      drawFittedText(`📍 Dapil: ${fokusReg.name} • Kader: ${kampanyeCount} Kampanye, ${danaCount} Dana`, left + 18, infoCardY + 13.5 + lineStep * 2, width - 36);

      if (infoCardH >= 62) {
        ctx.fillStyle = coalitionSeats >= 116 ? "#047857" : "#B45309";
        ctx.font = "800 9.2px system-ui, sans-serif";
        drawFittedText(`🎯 Status: ${statusCapres} • Lobi: ${g.lobi} Poin`, left + 18, infoCardY + 13.5 + lineStep * 3, width - 36);
      }
    }
  } else if (g.parlemenMode === "koalisi") {
    const hasParliamentSeats = seats >= 23;
    ctx.textAlign = "left";
    ctx.fillStyle = hasParliamentSeats ? "#475569" : "#B91C1C";
    ctx.font = "700 10px system-ui, sans-serif";
    const hdrKoalisi = hasParliamentSeats
      ? `Lobi: ${g.lobi} • Aksi: ${g.aksiSisa}/2 • Biaya -0.4M/mitra/Q`
      : `Terkunci: Partai wajib lolos Pemilu dulu (≥23 Kursi DPR)`;
    drawFittedText(hdrKoalisi, left + 12, subBodyTop + 8, width - 24);

    const rowGap = 4;
    const rowH = Math.min(36, Math.floor((subBodyH - 16 - rowGap * (COALITION_FACTIONS.length - 1)) / COALITION_FACTIONS.length));

    COALITION_FACTIONS.forEach((fac, idx) => {
      const ry = subBodyTop + 16 + idx * (rowH + rowGap);
      const joined = g.coalitionAllies.includes(fac.abbr);
      const reqLobiEff = getEffectiveFactionRequirement(g, fac);
      const effBonusLobi = scaleLobiGain(g, fac.bonusLobi);
      drawFlatPanel(left + 10, ry, width - 20, rowH, joined ? "#DCFCE7" : hasParliamentSeats ? "#F8FAFC" : "#F1F5F9", 8, 0);

      ctx.textAlign = "left";
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 11px system-ui, sans-serif";
      const curShareObj = getAllSeatShares(g).find(s => !s.isPlayer && s.abbr === fac.abbr);
      const dynSeats = curShareObj ? curShareObj.seats : fac.seats;
      drawFittedText(`${fac.name} (+${dynSeats} Kursi)`, left + 16, ry + rowH * 0.44, width - 118);

      ctx.fillStyle = "#475569";
      ctx.font = "700 9.5px system-ui, sans-serif";
      drawFittedText(`Syarat ${reqLobiEff} Lobi • Rp ${fac.kasCost.toFixed(1)}M (+${effBonusLobi} Lobi, 1 Aksi)`, left + 16, ry + rowH * 0.78, width - 118);

      const bW = 84;
      const bH = Math.min(24, rowH - 4);
      const bx = left + width - bW - 16;
      const by = ry + (rowH - bH) / 2;

      const canNegotiate = hasParliamentSeats && !joined && g.aksiSisa > 0 && g.lobi >= reqLobiEff && g.kas >= fac.kasCost;
      const btnBg = joined ? "#86EFAC" : !hasParliamentSeats ? "#E2E8F0" : canNegotiate ? "#FDE047" : "#FEF3C7";
      drawFlatPanel(bx, by, bW, bH, btnBg, 6, canNegotiate ? 2 : 0);
      ctx.fillStyle = hasParliamentSeats ? "#0F172A" : "#64748B";
      ctx.font = "800 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(joined ? "TERGABUNG" : !hasParliamentSeats ? "NON-DPR" : "AJAK KOALISI", bx + bW / 2, by + bH / 2 + 3.5);

      if (!g.activeEvent && !g.electionResult && !joined) {
        addButton(bx, by, bW, bH, () => {
          if (!hasParliamentSeats) {
            return showToast("Partai non-parlemen belum dianggap fraksi DPR (butuh ≥23 kursi)!");
          }
          if (g.aksiSisa <= 0) {
            return showToast("Aksi kuartal ini sudah habis untuk negosiasi koalisi!");
          }
          if (g.lobi < reqLobiEff) {
            return showToast(`Butuh minimal ${reqLobiEff} poin Lobi!`);
          }
          if (g.kas < fac.kasCost) {
            return showToast(`Kas tidak cukup (butuh Rp ${fac.kasCost.toFixed(1)}M)!`);
          }
          g.lobi = Math.max(0, g.lobi - reqLobiEff + effBonusLobi);
          g.kas = +(g.kas - fac.kasCost).toFixed(1);
          g.aksiSisa -= 1;
          g.coalitionAllies.push(fac.abbr);
          const joinedShare = getAllSeatShares(g).find(s => !s.isPlayer && s.abbr === fac.abbr);
          g.berita = `Koalisi terbentuk dengan ${fac.name} (+${joinedShare ? joinedShare.seats : fac.seats} kursi blok)!`;
          playSuccessSound();
          showToast(`Koalisi ${fac.abbr} resmi! (-1 Aksi)`);
        });
      }
    });
  } else if (g.parlemenMode === "ruu") {
    ctx.textAlign = "left";
    ctx.fillStyle = "#475569";
    ctx.font = "700 10px system-ui, sans-serif";
    drawFittedText(`Blok: ${coalitionSeats} Kursi • Lobi: ${g.lobi} • Sahkan RUU strategis`, left + 12, subBodyTop + 8, width - 24);

    const rowGap = 7;
    const rowH = Math.min(54, Math.floor((subBodyH - 18 - rowGap * (PARLIAMENT_BILLS.length - 1)) / PARLIAMENT_BILLS.length));

    PARLIAMENT_BILLS.forEach((bill, idx) => {
      const ry = subBodyTop + 16 + idx * (rowH + rowGap);
      const diffCfg = getGameDifficulty(g);
      const reqSeatsEff = Math.max(80, bill.reqSeats + diffCfg.reqSeatsAdd);
      const reqLobiEff = Math.max(8, bill.reqLobi + diffCfg.reqLobiAdd);
      const enacted = g.enactedBills.includes(bill.id);
      const eligible = !enacted && coalitionSeats >= reqSeatsEff && g.lobi >= reqLobiEff;

      drawFlatPanel(left + 10, ry, width - 20, rowH, enacted ? "#DBEAFE" : eligible ? "#FEFCE8" : "#F8FAFC", 8, 0);

      ctx.textAlign = "left";
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 11px system-ui, sans-serif";
      drawFittedText(bill.title, left + 16, ry + rowH * 0.36, width - 112);

      ctx.fillStyle = "#475569";
      ctx.font = "700 9.5px system-ui, sans-serif";
      drawFittedText(`Butuh ${reqSeatsEff} Kursi Blok & ${reqLobiEff} Lobi`, left + 16, ry + rowH * 0.62, width - 112);

      ctx.fillStyle = "#0F766E";
      ctx.font = "700 9px system-ui, sans-serif";
      drawFittedText(bill.desc, left + 16, ry + rowH * 0.87, width - 112);

      const bW = 76;
      const bH = 28;
      const bx = left + width - bW - 16;
      const by = ry + (rowH - bH) / 2;

      drawFlatPanel(bx, by, bW, bH, enacted ? "#93C5FD" : eligible ? "#34D399" : "#E2E8F0", 6, eligible ? 2 : 0);
      ctx.fillStyle = enacted ? "#1E3A8A" : eligible ? "#0F172A" : "#64748B";
      ctx.font = "800 9.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(enacted ? "SAH" : "SAHKAN", bx + bW / 2, by + 17);

      if (!g.activeEvent && !g.electionResult && !enacted) {
        addButton(bx, by, bW, bH, () => {
          if (coalitionSeats < reqSeatsEff) {
            return showToast(`Butuh minimal ${reqSeatsEff} kursi blok koalisi!`);
          }
          if (g.lobi < reqLobiEff) {
            return showToast(`Butuh minimal ${reqLobiEff} poin Lobi!`);
          }
          g.lobi -= reqLobiEff;
          g.enactedBills.push(bill.id);
          bill.apply(g);
          playSuccessSound();
          showToast(`${bill.title} disahkan!`);
        });
      }
    });
  } else if (g.parlemenMode === "istana" && g.presidentName) {
    if (!Array.isArray(g.enactedDecrees)) g.enactedDecrees = [];
    if (!g.cabinetFocusId) g.cabinetFocusId = "pro_rakyat";

    ctx.textAlign = "left";
    ctx.fillStyle = "#B45309";
    ctx.font = "800 10px system-ui, sans-serif";
    drawFittedText(`👑 Istana Kepresidenan • Pres. ${g.presidentName}`, left + 12, subBodyTop + 8, width - 24);

    const reshuffleY = subBodyTop + 15;
    const reshuffleH = 48;
    drawFlatPanel(left + 10, reshuffleY, width - 20, reshuffleH, "#FEFCE8", 8, 0);

    const curFocus = CABINET_FOCUS_STYLES.find(f => f.id === g.cabinetFocusId) || CABINET_FOCUS_STYLES[0];
    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 10.5px system-ui, sans-serif";
    drawFittedText(`RESHUFFLE KABINET: ${curFocus.label}`, left + 16, reshuffleY + 18, width - 114);

    ctx.fillStyle = "#475569";
    ctx.font = "700 9px system-ui, sans-serif";
    drawFittedText(`Bonus/Q: +${curFocus.kasPerQ.toFixed(2)}M • +${scaleLobiGain(g, curFocus.lobiPerQ)} Lobi • +${curFocus.opiniPerQ} Opini`, left + 16, reshuffleY + 34, width - 114);

    const rBtnW = 84;
    const rBtnH = 28;
    const rbx = left + width - rBtnW - 16;
    const rby = reshuffleY + (reshuffleH - rBtnH) / 2;
    drawFlatPanel(rbx, rby, rBtnW, rBtnH, "#FBBF24", 6, 2);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("RESHUFFLE", rbx + rBtnW / 2, rby + 17);

    if (!g.activeEvent && !g.electionResult) {
      addButton(rbx, rby, rBtnW, rBtnH, () => {
        if (g.lobi < 12) return showToast("Butuh 12 poin Lobi untuk Reshuffle Kabinet!");
        g.lobi -= 12;
        const curIdx = CABINET_FOCUS_STYLES.findIndex(f => f.id === g.cabinetFocusId);
        const nextFocus = CABINET_FOCUS_STYLES[(curIdx + 1) % CABINET_FOCUS_STYLES.length];
        g.cabinetFocusId = nextFocus.id;
        if (g.cabinetPortfolio) {
          g.cabinetPortfolio.kasPerQ = nextFocus.kasPerQ;
          g.cabinetPortfolio.lobiPerQ = nextFocus.lobiPerQ;
          g.cabinetPortfolio.opiniPerQ = nextFocus.opiniPerQ;
          g.cabinetPortfolio.elekPerQ = nextFocus.elekPerQ;
        }
        g.opiniPublik = Math.min(100, (g.opiniPublik || 60) + 3);
        setPartyNews(g, `Presiden ${g.presidentName} lakukan Reshuffle: ${nextFocus.label}!`, `Perombakan jajaran menteri diselaraskan ke arah ${nextFocus.label} untuk mengakselerasi kinerja pemerintahan.`, "koalisi");
        playSuccessSound();
        showToast(`Reshuffle: ${nextFocus.label}`);
      });
    }

    const decTop = reshuffleY + reshuffleH + 6;
    const decGap = 5;
    const decAvailH = subBodyH - (reshuffleH + 22);
    const decRowH = Math.min(46, Math.floor((decAvailH - decGap * (PRESIDENTIAL_DECREES.length - 1)) / PRESIDENTIAL_DECREES.length));

    PRESIDENTIAL_DECREES.forEach((dec, idx) => {
      const dy = decTop + idx * (decRowH + decGap);
      const issued = g.enactedDecrees.includes(dec.id);
      const canIssue = !issued && g.kas >= dec.costKas && g.lobi >= dec.reqLobi;

      drawFlatPanel(left + 10, dy, width - 20, decRowH, issued ? "#DCFCE7" : canIssue ? "#EFF6FF" : "#F8FAFC", 8, 0);

      ctx.textAlign = "left";
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 10.5px system-ui, sans-serif";
      drawFittedText(dec.title, left + 16, dy + decRowH * 0.40, width - 108);

      ctx.fillStyle = "#0F766E";
      ctx.font = "700 8.3px system-ui, sans-serif";
      drawFittedText(`${dec.desc} [${dec.costKas.toFixed(1)}M / ${dec.reqLobi}L]`, left + 16, dy + decRowH * 0.78, width - 104);

      const bW = 74;
      const bH = 26;
      const bx = left + width - bW - 16;
      const by = dy + (decRowH - bH) / 2;

      drawFlatPanel(bx, by, bW, bH, issued ? "#86EFAC" : canIssue ? "#34D399" : "#E2E8F0", 6, canIssue ? 2 : 0);
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(issued ? "TERBIT" : "KEPPRES", bx + bW / 2, by + 16);

      if (!g.activeEvent && !g.electionResult && !issued) {
        addButton(bx, by, bW, bH, () => {
          if (g.kas < dec.costKas) return showToast(`Kas butuh Rp ${dec.costKas.toFixed(1)}M!`);
          if (g.lobi < dec.reqLobi) return showToast(`Butuh minimal ${dec.reqLobi} poin Lobi!`);
          g.enactedDecrees.push(dec.id);
          dec.apply(g);
          playSuccessSound();
          showToast(`${dec.title} diterbitkan!`);
        });
      }
    });
  }

  const newsY = top + height - 42;
  drawFlatPanel(left + 10, newsY, width - 20, 32, "#FEFCE8", 8, 2);
  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "700 10.5px system-ui, sans-serif";
  drawFittedText("📰 " + g.berita, left + 16, newsY + 20, width - 84);

  const readBadgeW = 54;
  const readBadgeX = left + width - readBadgeW - 15;
  drawFlatPanel(readBadgeX, newsY + 5, readBadgeW, 22, "#FBBF24", 6, 0);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 9px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("BACA ▸", readBadgeX + readBadgeW / 2, newsY + 19);

  if (!g.activeEvent && !g.electionResult && !app.showHallOfFame && !g.showNewsModal) {
    addButton(left + 10, newsY, width - 20, 32, () => {
      g.showNewsModal = true;
    });
  }
}

function drawTabKader(left, top, width, height, g) {
  drawFlatPanel(left, top, width, height, "#FFFFFF", 12, 3);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText("KADER AKTIF & BURSA TOKOH", left + 14, top + 22);

  ctx.fillStyle = "#475569";
  ctx.font = "700 10px system-ui, sans-serif";
  ctx.fillText("Ketuk tugas kader untuk ubah fokus (Kampanye / Galang Dana)", left + 14, top + 36);

  const listTop = top + 43;
  const available = CANDIDATE_POOL.filter(p => !g.roster.some(r => r.id === p.id));
  const hasPoolSection = g.roster.length < 4 && available.length > 0;
  const maxPoolSlots = hasPoolSection ? Math.max(1, Math.min(available.length, 6 - g.roster.length)) : 0;
  const totalRows = g.roster.length + maxPoolSlots;
  const sectionHdrH = hasPoolSection ? 18 : 0;
  const gap = 5;
  const availListH = height - 49 - sectionHdrH;
  const rowH = Math.max(42, Math.min(48, Math.floor((availListH - gap * Math.max(0, totalRows - 1)) / Math.max(1, totalRows))));

  g.roster.forEach((c, idx) => {
    if (typeof c.level !== "number") c.level = 1;
    if (typeof c.xp !== "number") c.xp = 0;
    if (typeof c.loyalty !== "number") c.loyalty = c.id === "founder" ? 96 : 70;
    const ry = listTop + idx * (rowH + gap);
    if (ry + rowH > top + height - 6) return;

    const lowLoyalty = c.id !== "founder" && c.loyalty < 45;
    drawFlatPanel(left + 10, ry, width - 20, rowH, lowLoyalty ? "#FEF2F2" : "#F8FAFC", 9, 0);
    const avCx = left + 31;
    const avCy = ry + rowH / 2;
    drawCandidateAvatar(avCx, avCy, 30, c.skin, c.suit, c.gender || (["c2", "c5"].includes(c.id) ? "female" : "male"));
    if (!g.activeEvent && !g.electionResult) {
      addButton(avCx - 16, avCy - 16, 32, 32, () => {
        g.selectedCadreProfile = { cadre: c, isPool: false };
      });
    }

    const isPres = g.presidentCadreId === c.id;
    ctx.textAlign = "left";
    ctx.fillStyle = lowLoyalty ? "#B91C1C" : isPres ? "#B45309" : "#0F172A";
    ctx.font = "800 11.2px system-ui, sans-serif";
    const presBadge = isPres ? " 👑" : "";
    const rightControlsW = c.level < 3 ? 214 : 144;
    drawFittedText(`${c.name} • Lv.${c.level}${presBadge}`, left + 50, ry + rowH * 0.40, width - rightControlsW);

    const loyColor = c.loyalty >= 65 ? "#047857" : c.loyalty >= 45 ? "#B45309" : "#B91C1C";
    ctx.fillStyle = loyColor;
    ctx.font = "800 9.2px system-ui, sans-serif";
    drawFittedText(`Loyalitas ${c.loyalty}% • XP ${c.xp}/100 • ${c.skillName}`, left + 50, ry + rowH * 0.74, width - rightControlsW);

    const isKampanye = c.task === "kampanye";
    const taskW = 76;
    const trainW = 66;
    const taskX = left + width - taskW - 14;
    const trainX = taskX - trainW - 5;
    const bh = 28;
    const by = ry + (rowH - bh) / 2;

    if (c.level < 3) {
      drawFlatPanel(trainX, by, trainW, bh, "#E0E7FF", 6, 2);
      ctx.fillStyle = "#1E1B4B";
      ctx.font = "800 8.8px system-ui, sans-serif";
      ctx.textAlign = "center";
      drawFittedText("LATIH -0.7M", trainX + trainW / 2, by + 17, trainW - 8);

      if (!g.activeEvent && !g.electionResult) {
        addButton(trainX, by, trainW, bh, () => {
          if (g.kas < 0.7) return showToast("Kas butuh Rp 0.7M untuk melatih kader!");
          g.kas = +(g.kas - 0.7).toFixed(1);
          c.xp += 50;
          if (c.xp >= 100 && c.level < 3) {
            c.xp -= 100;
            c.level += 1;
            c.power += 1;
            c.fund = +(c.fund + 0.15).toFixed(2);
            playSuccessSound();
            showToast(`${c.name} naik ke Lv.${c.level}!`);
          } else {
            showToast(`${c.name} XP +50 (${c.xp}/100)`);
          }
        });
      }
    }

    drawFlatPanel(taskX, by, taskW, bh, isKampanye ? "#34D399" : "#FDE047", 6, 2);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(isKampanye ? "KAMPANYE" : "GALANG DANA", taskX + taskW / 2, by + 17);

    if (!g.activeEvent && !g.electionResult) {
      addButton(taskX, by, taskW, bh, () => {
        c.task = isKampanye ? "dana" : "kampanye";
        showToast(`${c.name} dialihkan ke ${c.task === "kampanye" ? "Kampanye" : "Galang Dana"}`);
      });
    }
  });

  if (hasPoolSection) {
    const hdrY = listTop + g.roster.length * (rowH + gap) + 11;
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748B";
    ctx.font = "800 9.5px system-ui, sans-serif";
    ctx.fillText(`BURSA TOKOH SIAP DIREKRUT (SLOT ${g.roster.length}/4)`, left + 14, hdrY);

    const poolStartY = hdrY + 7;
    const shownPool = available.slice(0, maxPoolSlots);

    shownPool.forEach((cand, idx) => {
      const cy = poolStartY + idx * (rowH + gap);
      if (cy + rowH > top + height - 6) return;

      drawFlatPanel(left + 10, cy, width - 20, rowH, "#FEFCE8", 9, 0);
      const pAvCx = left + 31;
      const pAvCy = cy + rowH / 2;
      drawCandidateAvatar(pAvCx, pAvCy, 30, cand.skin, cand.suit, cand.gender || (["c2", "c5"].includes(cand.id) ? "female" : "male"));
      if (!g.activeEvent && !g.electionResult) {
        addButton(pAvCx - 16, pAvCy - 16, 32, 32, () => {
          g.selectedCadreProfile = { cadre: cand, isPool: true };
        });
      }

      ctx.textAlign = "left";
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 11.5px system-ui, sans-serif";
      drawFittedText(cand.name, left + 50, cy + rowH * 0.40, width - 144);

      ctx.fillStyle = "#713F12";
      ctx.font = "700 9.5px system-ui, sans-serif";
      drawFittedText(`${cand.role} • Biaya Rp ${cand.cost.toFixed(1)}M`, left + 50, cy + rowH * 0.74, width - 144);

      const rBtnW = 76;
      const rBtnH = 28;
      const rbx = left + width - rBtnW - 14;
      const rby = cy + (rowH - rBtnH) / 2;
      drawFlatPanel(rbx, rby, rBtnW, rBtnH, "#7DD3FC", 6, 2);
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 9.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`-${cand.cost.toFixed(1)}M`, rbx + rBtnW / 2, rby + 17);

      if (!g.activeEvent && !g.electionResult) {
        addButton(rbx, rby, rBtnW, rBtnH, () => {
          if (g.kas < cand.cost) {
            showToast("Kas partai tidak cukup untuk merekrut!");
            return;
          }
          g.kas = +(g.kas - cand.cost).toFixed(1);
          g.roster.push({ ...cand, level: 1, xp: 0, loyalty: typeof cand.loyalty === "number" ? cand.loyalty : 70, task: "kampanye" });
          g.berita = `${cand.name} resmi bergabung memperkuat ${g.singkatan}!`;
          showToast(`${cand.name} direkrut!`);
        });
      }
    });
  }
}

function startActionExecution(g, actionConfig) {
  if (g.aksiSisa <= 0) return showToast("Aksi kuartal ini sudah habis!");
  if (actionConfig.check && !actionConfig.check()) return;
  g.actionLoader = {
    ...actionConfig,
    progress: 0,
    applied: false
  };
}

function drawActionLoaderOverlay(g) {
  const loader = g.actionLoader;
  if (!loader) return;

  const stepRate = app.settings.kecepatan === "Cepat" ? 3.2 : app.settings.kecepatan === "Lambat" ? 1.35 : 2.1;
  if (loader.progress < 100) {
    loader.progress = Math.min(100, loader.progress + stepRate);
    if (loader.progress >= 100 && !loader.applied) {
      loader.applied = true;
      loader.applyEffect();
      playSuccessSound();
    }
  }

  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.fillRect(0, 0, w, h);

  const mw = getModalWidth(430);
  const maxAvailH = h - safeTop - safeBottom - 20;
  const mh = Math.min(390, Math.max(310, maxAvailH));
  const mx = (w - mw) / 2;
  const my = safeTop + Math.max(8, (maxAvailH - mh) / 2);

  drawFlatPanel(mx, my, mw, mh, "#FFFFFF", 14, 5);

  const done = loader.progress >= 100;
  drawFlatPanel(mx + 14, my + 14, 174, 24, done ? "#86EFAC" : "#FDE047", 99, 0);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 9.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(done ? "OPERASI SELESAI" : "MENJALANKAN OPERASI...", mx + 101, my + 30);

  ctx.textAlign = "right";
  ctx.fillStyle = "#475569";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.fillText(`${Math.round(loader.progress)}%`, mx + mw - 16, my + 30);

  const stageY = my + 46;
  const stageH = 92;
  drawFlatPanel(mx + 14, stageY, mw - 28, stageH, loader.bg || "#E0F2FE", 10, 0);

  const cx = mx + mw / 2;
  const cy = stageY + stageH / 2;
  const t = animTick * 0.14;
  const pulse = Math.sin(t) * 5;

  ctx.save();
  ctx.strokeStyle = "rgba(15, 23, 42, 0.16)";
  ctx.lineWidth = 2;
  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const waveR = 18 + ((animTick * 1.4 + rIdx * 22) % 62);
    ctx.beginPath();
    ctx.arc(cx, cy, waveR, 0, Math.PI * 2);
    ctx.stroke();
  }

  const leftNodeX = mx + 58;
  const rightNodeX = mx + mw - 58;
  ctx.setLineDash([5, 5]);
  ctx.lineDashOffset = -animTick * 1.5;
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(leftNodeX, cy);
  ctx.lineTo(rightNodeX, cy);
  ctx.stroke();
  ctx.setLineDash([]);

  drawPartyEmblem(leftNodeX, cy, 36, g.color, g.logo);

  drawFlatPanel(rightNodeX - 18, cy - 18 + pulse * 0.35, 36, 36, "#FFFFFF", 9, 2);
  ctx.fillStyle = "#0F172A";
  ctx.font = "900 16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(loader.icon || "⚡", rightNodeX, cy + 6 + pulse * 0.35);

  const phaseIdx = Math.min(2, Math.floor((loader.progress / 100) * 3));
  const phaseText = done
    ? "LAPORAN TERVERIFIKASI"
    : (loader.phases && loader.phases[phaseIdx]) || "MENGIRIM TIM LAPANGAN...";
  drawFlatPanel(cx - 88, stageY + stageH - 22, 176, 18, "#0F172A", 99, 0);
  ctx.fillStyle = "#FEF08A";
  ctx.font = "800 8.5px system-ui, sans-serif";
  ctx.fillText(phaseText, cx, stageY + stageH - 10);
  ctx.restore();

  const barY = stageY + stageH + 10;
  const barW = mw - 28;
  const barH = 14;
  drawFlatPanel(mx + 14, barY, barW, barH, "#E2E8F0", 7, 0);
  const fillW = Math.max(0, Math.round((barW - 4) * (loader.progress / 100)));
  if (fillW > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mx + 16, barY + 2, fillW, barH - 4, 5);
    ctx.fillStyle = done ? "#10B981" : "#F59E0B";
    ctx.fill();
    ctx.clip();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 4;
    const stripeShift = (animTick * 2) % 16;
    for (let sx = mx - 16 + stripeShift; sx < mx + 16 + fillW + 16; sx += 16) {
      ctx.beginPath();
      ctx.moveTo(sx, barY + barH);
      ctx.lineTo(sx + 10, barY);
      ctx.stroke();
    }
    ctx.restore();
  }

  const infoTop = barY + barH + 18;
  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 13.5px system-ui, sans-serif";
  drawFittedText(loader.title, mx + 14, infoTop, mw - 28);

  ctx.fillStyle = "#334155";
  ctx.font = "600 11px system-ui, sans-serif";
  const linesUsed = drawWrappedText(loader.infoText, mx + 14, infoTop + 18, mw - 28, 15, 3);

  const impactY = infoTop + 18 + linesUsed * 15 + 6;
  drawFlatPanel(mx + 14, impactY, mw - 28, 34, "#F8FAFC", 8, 0);
  ctx.fillStyle = "#0F766E";
  ctx.font = "800 10px system-ui, sans-serif";
  drawFittedText(`DAMPAK: ${loader.impactText}`, mx + 20, impactY + 21, mw - 40);

  const btnY = my + mh - 52;
  drawFlatPanel(mx + 14, btnY, mw - 28, 38, done ? "#34D399" : "#E0F2FE", 10, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(done ? "LANJUTKAN" : "PERCEPAT PROSES ⏩", mx + mw / 2, btnY + 23);

  addButton(mx + 14, btnY, mw - 28, 38, () => {
    if (!done) {
      loader.progress = 100;
      if (!loader.applied) {
        loader.applied = true;
        loader.applyEffect();
        playSuccessSound();
      }
    } else {
      g.actionLoader = null;
    }
  });
}

function triggerDebtConfirmForAction(g, actionConfig, costKas) {
  const projectedKas = +(g.kas - costKas).toFixed(1);
  const debtAmount = Math.abs(projectedKas).toFixed(1);
  g.activeEvent = {
    title: "DANA KAS KURANG — AMBIL PINJAMAN OPERASI?",
    desc: `Operasi "${actionConfig.title}" butuh Rp ${costKas.toFixed(1)}M, sedangkan kas saat ini Rp ${g.kas.toFixed(1)}M. Jika berhutang, kas menjadi -Rp ${debtAmount}M (+5% Risiko & bunga tiap kuartal).`,
    isScandal: false,
    isDebtModal: true,
    optA: {
      label: `Hutang Kas & Jalankan (Kas jadi -Rp ${debtAmount}M, +5% Risiko)`,
      kas: 0,
      elek: 0,
      lobi: 0,
      risk: 5,
      opin: -2,
      onConfirmCustom: () => {
        startActionExecution(g, {
          ...actionConfig,
          check: () => true
        });
      }
    },
    optB: {
      label: "Batalkan Operasi",
      kas: 0,
      elek: 0,
      lobi: 0,
      onConfirmCustom: () => {
        showToast("Operasi dibatalkan.");
      }
    }
  };
}

function runManuverWithDebtOption(g, costKas, actionConfig) {
  if (g.aksiSisa <= 0) return showToast("Aksi kuartal ini sudah habis!");
  if (costKas > 0 && g.kas < costKas) {
    return triggerDebtConfirmForAction(g, actionConfig, costKas);
  }
  startActionExecution(g, actionConfig);
}

function drawTabManuver(left, top, width, height, g) {
  drawFlatPanel(left, top, width, height, "#FFFFFF", 12, 3);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 12.5px system-ui, sans-serif";
  ctx.fillText(`OPERASI POLITIK • AKSI ${g.aksiSisa}/2 • LOBI: ${g.lobi}`, left + 14, top + 23);

  const safariLobi = scaleLobiGain(g, 12);
  const mediaLobi = scaleLobiGain(g, 8);

  const actions = [
    {
      title: "Blusukan & Bakti Sosial",
      costKas: 1.0,
      desc: "Rp 1.0M • +1.4% Suara & +7 Opini Publik",
      bg: "#D1FAE5",
      run: () => runManuverWithDebtOption(g, 1.0, {
        title: "Blusukan & Bakti Sosial",
        bg: "#D1FAE5",
        icon: "🤝",
        phases: ["MENYIAPKAN LOGISTIK...", "MENYAPA WARGA DAPIL...", "MENGHITUNG SENTIMEN..."],
        infoText: "Kader dan relawan turun langsung menyalurkan paket sembako serta layanan kesehatan gratis di kantong pemilih strategis untuk memperkuat simpati publik.",
        impactText: "-Rp 1.0M Kas • +1.4% Suara • +7% Opini Publik",
        applyEffect: () => {
          g.kas = +(g.kas - 1.0).toFixed(1);
          g.elektabilitas = +(g.elektabilitas + 1.4).toFixed(1);
          g.opiniPublik = Math.min(100, g.opiniPublik + 7);
          g.aksiSisa -= 1;
          setPartyNews(g, "Bakti sosial diapresiasi warga! Opini publik +7%.", "Kader partai turun langsung menyalurkan bantuan logistik dan layanan kesehatan gratis di kantong pemilih. Sentimen publik melonjak +7% dan elektabilitas terdongkrak +1.4%.", "blusukan");
        }
      })
    },
    {
      title: "Gala Dinner Donatur Bisnis",
      costKas: 0,
      desc: "Tukar 10 Lobi • +Rp 2.2M Kas (Risiko +6%)",
      bg: "#FEF08A",
      run: () => startActionExecution(g, {
        title: "Gala Dinner Donatur Bisnis",
        bg: "#FEF08A",
        icon: "💼",
        phases: ["MENGUNDANG PENGUSAHA...", "NEGOSIASI DUKUNGAN...", "MENCATAT DANA MASUK..."],
        infoText: "Jamuan makan malam tertutup bersama asosiasi pengusaha dan donatur nasional guna menghimpun modal logistik partai secara cepat.",
        impactText: "-10 Lobi • +Rp 2.2M Kas • +6% Risiko Skandal",
        check: () => {
          if (g.lobi < 10) { showToast("Pengaruh Lobi minimal 10 poin!"); return false; }
          return true;
        },
        applyEffect: () => {
          g.lobi -= 10;
          g.kas = +(g.kas + 2.2).toFixed(1);
          g.risikoSkandal = Math.min(100, (g.risikoSkandal || 15) + 6);
          g.aksiSisa -= 1;
          setPartyNews(g, "Gala dinner menambah Kas +Rp 2.2M, sorotan donatur +6%.", "Pertemuan tertutup bersama jaringan pengusaha sukses menghimpun dana segar +Rp 2.2M. Namun pengamat politik mulai menyoroti potensi konflik kepentingan (+6% risiko skandal).", "dana");
        }
      })
    },
    {
      title: "Safari Lobi Elit & Parpol",
      costKas: 1.0,
      desc: `Rp 1.0M • +${safariLobi} Lobi (Risiko Skandal +5%)`,
      bg: "#FEF3C7",
      run: () => runManuverWithDebtOption(g, 1.0, {
        title: "Safari Lobi Elit & Parpol",
        bg: "#FEF3C7",
        icon: "🏛️",
        phases: ["MENGHUBUNGI KETUA FRAKSI...", "PERTEMUAN TERTUTUP...", "MENYUSUN KESEPAKATAN..."],
        infoText: "Kunjungan politik ke markas fraksi parlemen dan tokoh kunci guna memperluas daya tawar koalisi serta mempermudah pengesahan RUU.",
        impactText: `-Rp 1.0M Kas • +${safariLobi} Poin Lobi • +5% Risiko Skandal`,
        applyEffect: () => {
          g.kas = +(g.kas - 1.0).toFixed(1);
          g.lobi += safariLobi;
          g.risikoSkandal = Math.min(100, (g.risikoSkandal || 15) + 5);
          g.aksiSisa -= 1;
          setPartyNews(g, `Pertemuan elit mulus (+${safariLobi} Lobi), namun mulai disorot media.`, `Safari politik ke markas fraksi parlemen membuahkan kesepakatan strategis (+${safariLobi} Poin Lobi). Media nasional memberitakan intensitas manuver elit partai (+5% risiko sorotan).`, "koalisi");
        }
      })
    },
    {
      title: "Audit Transparansi & Konferensi Pers",
      costKas: 0.8,
      desc: "Rp 0.8M • -18% Risiko Skandal & +6 Opini",
      bg: "#E0F2FE",
      run: () => runManuverWithDebtOption(g, 0.8, {
        title: "Audit Transparansi & Konferensi Pers",
        bg: "#E0F2FE",
        icon: "📋",
        phases: ["MENGAUDIT PEMBUKUAN...", "MEMBUKA DATA KE PUBLIK...", "KONFERENSI PERS RESMI..."],
        infoText: "Publikasi laporan keuangan partai secara terbuka oleh auditor independen untuk meredam isu miring dan memulihkan kepercayaan pemilih.",
        impactText: "-Rp 0.8M Kas • -18% Risiko Skandal • +6% Opini Publik",
        applyEffect: () => {
          g.kas = +(g.kas - 0.8).toFixed(1);
          g.risikoSkandal = Math.max(0, (g.risikoSkandal || 15) - 18);
          g.opiniPublik = Math.min(100, (g.opiniPublik || 60) + 6);
          g.aksiSisa -= 1;
          setPartyNews(g, "Laporan keuangan dibuka ke publik! Risiko skandal turun drastis.", "Partai menggelar konferensi pers terbuka dan mempublikasikan hasil audit dana kampanye independen. Risiko skandal turun -18% dan kepercayaan publik naik +6%.", "audit");
        }
      })
    },
    {
      title: "Serangan Opini & Kampanye Viral",
      costKas: 1.4,
      desc: "Rp 1.4M • +2.3% Suara (Risiko Skandal +7%)",
      bg: "#EDE9FE",
      run: () => runManuverWithDebtOption(g, 1.4, {
        title: "Serangan Opini & Kampanye Viral",
        bg: "#EDE9FE",
        icon: "📢",
        phases: ["MEMPRODUKSI KONTEN VIRAL...", "MENGUASAI TRENDING TOPIK...", "MENGUKUR LONJAKAN SUARA..."],
        infoText: "Manuver komunikasi digital agresif untuk mendominasi percakapan nasional dan menarik pemilih mengambang dalam waktu singkat.",
        impactText: "-Rp 1.4M Kas • +2.3% Suara • +7% Risiko Skandal",
        applyEffect: () => {
          g.kas = +(g.kas - 1.4).toFixed(1);
          g.elektabilitas = +(g.elektabilitas + 2.3).toFixed(1);
          g.risikoSkandal = Math.min(100, (g.risikoSkandal || 15) + 7);
          g.aksiSisa -= 1;
          setPartyNews(g, "Kampanye viral mendongkrak suara +2.3%, memicu polemik.", "Narasi kampanye agresif di media sosial mendominasi percakapan publik nasional dan menaikkan suara +2.3%, meski memicu perdebatan tajam di kalangan pengamat (+7% risiko).", "viral");
        }
      })
    },
    {
      title: "Konsolidasi Relawan & Kader Akar Rumput",
      costKas: 0.9,
      desc: "Rp 0.9M • +1.1% Suara, +5 Opini & -4% Risiko",
      bg: "#CCFBF1",
      run: () => runManuverWithDebtOption(g, 0.9, {
        title: "Konsolidasi Relawan & Kader Akar Rumput",
        bg: "#CCFBF1",
        icon: "🚩",
        phases: ["MENGUMPULKAN KOORDINATOR...", "MEMPERKUAT BASIS DESA...", "MENGUNCI SUARA ORGANIK..."],
        infoText: "Penguatan jaringan pengurus ranting dan relawan tingkat desa untuk menjaga loyalitas pemilih sekaligus meredam isu negatif dari bawah.",
        impactText: "-Rp 0.9M Kas • +1.1% Suara • +5% Opini • -4% Risiko",
        applyEffect: () => {
          g.kas = +(g.kas - 0.9).toFixed(1);
          g.elektabilitas = +Math.min(48.0, g.elektabilitas + 1.1).toFixed(1);
          g.opiniPublik = Math.min(100, (g.opiniPublik || 60) + 5);
          g.risikoSkandal = Math.max(0, (g.risikoSkandal || 15) - 4);
          g.aksiSisa -= 1;
          setPartyNews(g, "Relawan akar rumput solid! Suara +1.1% & Opini +5%.", "Konsolidasi struktur relawan hingga tingkat desa memperkuat basis pemilih organik (+1.1% suara), memperbaiki citra (+5% opini), dan meredam isu liar (-4% risiko).", "blusukan");
        }
      })
    },
    {
      title: "Jual Saham Proyek & Obligasi Partai",
      costKas: 0,
      desc: "Tukar 15 Lobi • +Rp 3.5M Kas (Risiko +9%)",
      bg: "#FDE68A",
      run: () => startActionExecution(g, {
        title: "Jual Saham Proyek & Obligasi Partai",
        bg: "#FDE68A",
        icon: "💰",
        phases: ["MENYUSUN PROSPEKTUS...", "TRANSAKSI KONSORSIUM...", "PENCAIRAN DANA BESAR..."],
        infoText: "Penerbitan instrumen pendanaan strategis berbasis pengaruh politik untuk suntikan kas berskala besar, disertai sorotan ketat pengawas.",
        impactText: "-15 Lobi • +Rp 3.5M Kas • +9% Risiko Skandal",
        check: () => {
          if (g.lobi < 15) { showToast("Pengaruh Lobi minimal 15 poin!"); return false; }
          return true;
        },
        applyEffect: () => {
          g.lobi -= 15;
          g.kas = +(g.kas + 3.5).toFixed(1);
          g.risikoSkandal = Math.min(100, (g.risikoSkandal || 15) + 9);
          g.aksiSisa -= 1;
          setPartyNews(g, "Pendanaan strategis cair +Rp 3.5M, sorotan publik naik +9%.", "Skema pendanaan strategis berbasis jaringan koalisi menghasilkan kas besar +Rp 3.5M, namun memicu sorotan tajam transparansi (+9% risiko skandal).", "dana");
        }
      })
    },
    {
      title: "Lobi Media Besar & Redaksi Nasional",
      costKas: 1.2,
      desc: `Rp 1.2M • +${mediaLobi} Lobi, +6 Opini & -6% Risiko`,
      bg: "#DBEAFE",
      run: () => runManuverWithDebtOption(g, 1.2, {
        title: "Lobi Media Besar & Redaksi Nasional",
        bg: "#DBEAFE",
        icon: "📺",
        phases: ["MENJADWALKAN FORUM REDAKSI...", "DIALOG KEBIJAKAN NASIONAL...", "MENSTABILKAN PEMBERITAAN..."],
        infoText: "Diskusi strategis bersama pimpinan media arus utama guna memastikan pemberitaan berimbang, memperluas jaringan, dan menekan risiko krisis.",
        impactText: `-Rp 1.2M Kas • +${mediaLobi} Lobi • +6% Opini • -6% Risiko`,
        applyEffect: () => {
          g.kas = +(g.kas - 1.2).toFixed(1);
          g.lobi += mediaLobi;
          g.opiniPublik = Math.min(100, (g.opiniPublik || 60) + 6);
          g.risikoSkandal = Math.max(0, (g.risikoSkandal || 15) - 6);
          g.aksiSisa -= 1;
          setPartyNews(g, `Pemberitaan media nasional berimbang, Lobi +${mediaLobi} & Opini +6%.`, `Pendekatan strategis ke ruang redaksi dan forum diskusi publik memperluas akses komunikasi (+${mediaLobi} Lobi), menaikkan opini (+6%), dan menekan risiko isu (-6%).`, "koalisi");
        }
      })
    }
  ];

  const listTop = top + 32;
  const gap = 4;
  const btnH = Math.min(38, Math.floor((height - 38 - gap * (actions.length - 1)) / actions.length));

  actions.forEach((act, idx) => {
    const ay = listTop + idx * (btnH + gap);
    const needsDebt = act.costKas > 0 && g.kas < act.costKas;
    const panelFill = g.aksiSisa <= 0 ? "#F1F5F9" : needsDebt ? "#FFEDD5" : act.bg;
    drawFlatPanel(left + 12, ay, width - 24, btnH, panelFill, 10, 2);

    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 12px system-ui, sans-serif";
    drawFittedText(act.title, left + 20, ay + btnH / 2 - 2, width - 40);

    ctx.fillStyle = needsDebt ? "#9A3412" : "#334155";
    ctx.font = "700 10px system-ui, sans-serif";
    const descLine = needsDebt ? `${act.desc} • Opsi Hutang Kas` : act.desc;
    drawFittedText(descLine, left + 20, ay + btnH / 2 + 13, width - 40);

    if (!g.activeEvent && !g.electionResult && !g.actionLoader) {
      addButton(left + 12, ay, width - 24, btnH, act.run);
    }
  });
}

// ==================== OVERLAY EVENT & HASIL PEMILU ====================

function getEventOptionAffordability(g, opt) {
  const needKas = opt && opt.kas < 0 ? Math.abs(opt.kas) : 0;
  const needLobi = opt && opt.lobi < 0 ? Math.abs(opt.lobi) : 0;
  const kasOk = (g.kas || 0) >= needKas;
  const lobiOk = (g.lobi || 0) >= needLobi;
  const canDebt = !kasOk && lobiOk && needKas > 0;

  let reason = "";
  if (!lobiOk) {
    reason = `Poin Lobi tidak cukup (butuh ${needLobi} Lobi)!`;
  } else if (!kasOk) {
    reason = `Kas kurang (butuh Rp ${needKas.toFixed(1)}M) — tersedia opsi hutang kas!`;
  }

  return {
    ok: kasOk && lobiOk,
    kasOk,
    lobiOk,
    canDebt,
    needKas,
    needLobi,
    reason
  };
}

function executeResolvedEventOption(g, opt, title, extraRisk = 0, extraOpin = 0) {
  g.kas = +(g.kas + (opt.kas || 0)).toFixed(1);
  g.elektabilitas = +Math.max(0.5, g.elektabilitas + (opt.elek || 0)).toFixed(1);
  const rawLobi = opt.lobi || 0;
  const effLobi = rawLobi > 0 ? scaleLobiGain(g, rawLobi) : rawLobi;
  g.lobi = Math.max(0, g.lobi + effLobi);
  const totalRiskDelta = (typeof opt.risk === "number" ? opt.risk : 0) + extraRisk;
  const totalOpinDelta = (typeof opt.opin === "number" ? opt.opin : 0) + extraOpin;
  if (totalRiskDelta !== 0) {
    g.risikoSkandal = Math.min(100, Math.max(0, (g.risikoSkandal || 15) + totalRiskDelta));
  }
  if (totalOpinDelta !== 0) {
    g.opiniPublik = Math.min(100, Math.max(0, (g.opiniPublik || 60) + totalOpinDelta));
  }
  if (opt.acceptMidtermTrap) {
    g.presidencyTitle = "Wamen Koalisi Petahana";
    g.cabinetPortfolio = {
      title: "Wakil Menteri (Tameng Kebijakan)",
      kasPerQ: 0.4,
      lobiPerQ: 1,
      opiniPerQ: -6,
      elekPerQ: -0.25,
      riskPerQ: 5
    };
    setPartyNews(
      g,
      `${g.singkatan} terima kursi Wamen di tengah periode!`,
      "Masuk kabinet sebelum Pemilu memberi tambahan kas (+Rp 0.4M/Q), namun partai kini menanggung beban kebijakan tidak populer (-6 Opini/Q & +5% Risiko/Q).",
      "krisis"
    );
  } else if (g.kas < 0) {
    setPartyNews(
      g,
      `Berhutang kas (-Rp ${Math.abs(g.kas).toFixed(1)}M) demi tangani: ${title}.`,
      `Partai mengambil pinjaman darurat untuk mengeksekusi langkah "${opt.label}". Saldo kas kini minus Rp ${Math.abs(g.kas).toFixed(1)}M dan terkena bunga tiap kuartal.`,
      "krisis"
    );
  } else {
    g.berita = `Respon diambil: ${title}.`;
  }
  g.activeEvent = null;
}

function applyEventChoice(g, opt, title) {
  if (opt && typeof opt.onConfirmCustom === "function") {
    g.activeEvent = null;
    opt.onConfirmCustom();
    return;
  }

  const check = getEventOptionAffordability(g, opt);
  if (!check.lobiOk) {
    return showToast(check.reason);
  }

  if (check.canDebt) {
    const prevEvent = g.activeEvent;
    const projectedKas = +(g.kas + (opt.kas || 0)).toFixed(1);
    const debtVal = Math.abs(projectedKas).toFixed(1);
    g.activeEvent = {
      title: "KAS PARTAI KURANG — BERHUTANG KAS?",
      desc: `Kas saat ini Rp ${g.kas.toFixed(1)}M (butuh Rp ${check.needKas.toFixed(1)}M). Anda bisa tetap ambil opsi ini dengan berhutang sehingga kas menjadi -Rp ${debtVal}M.`,
      isScandal: false,
      isDebtModal: true,
      optA: {
        label: `Hutang Kas & Lanjutkan (Kas jadi -Rp ${debtVal}M, +5% Risiko)`,
        kas: 0,
        elek: 0,
        lobi: 0,
        onConfirmCustom: () => {
          executeResolvedEventOption(g, opt, title, 5, -2);
          showToast(`Hutang kas diambil! Saldo: -Rp ${debtVal}M`);
        }
      },
      optB: {
        label: "Kembali ke Opsi Sebelumnya",
        kas: 0,
        elek: 0,
        lobi: 0,
        onConfirmCustom: () => {
          g.activeEvent = prevEvent;
        }
      }
    };
    return;
  }

  executeResolvedEventOption(g, opt, title, 0, 0);
}

function drawNewsIllustration(x, y, bw, bh, visualType, g) {
  const skyBg = visualType === "krisis" ? "#FECDD3" : visualType === "audit" ? "#DBEAFE" : visualType === "dana" ? "#FEF3C7" : "#E0F2FE";
  drawFlatPanel(x, y, bw, bh, skyBg, 10, 0);

  const cx = x + bw / 2;
  const groundY = y + bh - 14;

  ctx.fillStyle = "#334155";
  ctx.fillRect(x + 2, groundY, bw - 4, 12);

  if (visualType === "survei" || visualType === "audit") {
    const bars = [
      { h: 24, color: "#94A3B8", label: "Q-2" },
      { h: 36, color: "#38BDF8", label: "Q-1" },
      { h: Math.min(54, Math.max(22, Math.round(g.elektabilitas * 1.1))), color: g.color, label: g.singkatan },
      { h: Math.min(58, Math.max(24, Math.round((g.opiniPublik || 60) * 0.56))), color: "#10B981", label: "OPINI" }
    ];
    const barW = 28;
    const gap = 14;
    const startX = cx - ((bars.length * barW + (bars.length - 1) * gap) / 2);
    bars.forEach((b, i) => {
      const bx = startX + i * (barW + gap);
      const by = groundY - b.h;
      ctx.fillStyle = b.color;
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 1.8;
      ctx.fillRect(bx, by, barW, b.h);
      ctx.strokeRect(bx, by, barW, b.h);

      ctx.fillStyle = "#0F172A";
      ctx.font = "800 8.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(b.label, bx + barW / 2, by - 4);
    });
  } else if (visualType === "blusukan" || visualType === "deklarasi" || visualType === "viral") {
    drawPartyEmblem(cx - 56, groundY - 34, 34, g.color, g.logo);
    ctx.fillStyle = "#B45309";
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 1.8;
    ctx.fillRect(cx - 14, groundY - 26, 28, 26);
    ctx.strokeRect(cx - 14, groundY - 26, 28, 26);
    ctx.fillStyle = "#FDBA74";
    ctx.beginPath();
    ctx.arc(cx, groundY - 35, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    [32, 52, 72].forEach((dx, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? g.color : "#FBBF24";
      ctx.beginPath();
      ctx.arc(cx + dx, groundY - 12, 8, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FED7AA";
      ctx.beginPath();
      ctx.arc(cx + dx, groundY - 24, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else {
    drawPartyEmblem(cx - 44, groundY - 32, 34, g.color, g.logo);
    ctx.fillStyle = "#FBBF24";
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 8, groundY - 28, 36, 26, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0F172A";
    ctx.font = "900 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("DPR", cx + 10, groundY - 11);

    drawPartyEmblem(cx + 56, groundY - 32, 34, "#1E293B", "perisai");
  }
}


function drawCadreProfileOverlay(g) {
  const info = g.selectedCadreProfile;
  if (!info || !info.cadre) {
    g.selectedCadreProfile = null;
    return;
  }
  const c = info.cadre;
  const isPool = Boolean(info.isPool);
  const isFounder = c.id === "founder";
  const loyalty = typeof c.loyalty === "number" ? c.loyalty : (isFounder ? 96 : 70);
  const gender = c.gender || (["c2", "c5"].includes(c.id) ? "female" : "male");
  const canGift = !isPool && !isFounder;

  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.fillRect(0, 0, w, h);

  const mw = getModalWidth(420);
  const maxAvailH = h - safeTop - safeBottom - 20;
  const mh = Math.min(canGift ? 425 : 365, Math.max(300, maxAvailH));
  const mx = (w - mw) / 2;
  const my = safeTop + Math.max(8, (maxAvailH - mh) / 2);

  drawFlatPanel(mx, my, mw, mh, "#FFFFFF", 14, 5);

  drawFlatPanel(mx + 14, my + 14, 152, 24, isPool ? "#E0F2FE" : "#FBBF24", 99, 0);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 9.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(isPool ? "PROFIL KANDIDAT BURSA" : "PROFIL KADER PARTAI", mx + 90, my + 30);

  const topCardY = my + 46;
  drawFlatPanel(mx + 14, topCardY, mw - 28, 72, "#F8FAFC", 10, 0);
  drawCandidateAvatar(mx + 46, topCardY + 36, 48, c.skin, c.suit, gender);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "900 14px system-ui, sans-serif";
  drawFittedText(c.name, mx + 82, topCardY + 24, mw - 110);

  ctx.fillStyle = "#475569";
  ctx.font = "700 10.5px system-ui, sans-serif";
  drawFittedText(`${c.role} • Lv.${c.level || 1}`, mx + 82, topCardY + 42, mw - 110);

  ctx.fillStyle = "#0F766E";
  ctx.font = "800 9.5px system-ui, sans-serif";
  drawFittedText(`Keahlian: ${c.skillName || "Komando Pusat"} (${c.skillDesc || "-"})`, mx + 82, topCardY + 59, mw - 110);

  const loyBg = loyalty >= 65 ? "#D1FAE5" : loyalty >= 45 ? "#FEF3C7" : "#FECDD3";
  const loyStatus = loyalty >= 70 ? "Sangat Loyal" : loyalty >= 45 ? "Cukup / Perlu Dipantau" : loyalty >= 25 ? "Buruk (Rawan Korupsi Kas)" : "Sangat Buruk (Korupsi Aktif!)";
  const loyBoxY = topCardY + 80;
  drawFlatPanel(mx + 14, loyBoxY, mw - 28, 46, loyBg, 9, 0);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 11px system-ui, sans-serif";
  drawFittedText(`Loyalitas: ${loyalty}% — ${loyStatus}`, mx + 22, loyBoxY + 18, mw - 44);

  ctx.fillStyle = "#334155";
  ctx.font = "700 9.5px system-ui, sans-serif";
  const korupsiHint = !isFounder && loyalty < 45
    ? "Peringatan: Loyalitas rendah mengurangi kas tiap kuartal akibat korupsi & penyimpangan!"
    : `Kampanye: +${c.power} Daya • Galang Dana: +Rp ${Number(c.fund || 0.4).toFixed(1)}M/Q`;
  drawFittedText(korupsiHint, mx + 22, loyBoxY + 35, mw - 44);

  const notesY = loyBoxY + 62;
  ctx.fillStyle = "#475569";
  ctx.font = "600 10.5px system-ui, sans-serif";
  drawWrappedText(
    isFounder
      ? "Pendiri sekaligus komando utama partai. Tidak dapat dipecat dan menjadi tumpuan stabilitas organisasi."
      : isPool
        ? "Rekrut kader ini dari tab Kader untuk memperkuat kampanye, lobi, atau penggalangan dana partai."
        : "Pantau loyalitas kader tiap kuartal atau beri hadiah opsional (10 JT – 1.000 JT) untuk menaikkan loyalitas.",
    mx + 14,
    notesY,
    mw - 28,
    14.5,
    3
  );

  const btnY = my + mh - 52;
  const canFire = !isPool && !isFounder;

  if (canGift) {
    const giftSectionY = btnY - 62;
    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 9.5px system-ui, sans-serif";
    drawFittedText("HADIAH OPSIONAL (10 JT – 1.000 JT / 1M → LOYALITAS)", mx + 14, giftSectionY, mw - 28);

    const giftOptions = [
      { label: "10 JT (+2%)", jtLabel: "10 JT", kasCost: 0.01, loyGain: 2, bg: "#F1F5F9" },
      { label: "250 JT (+6%)", jtLabel: "250 JT", kasCost: 0.25, loyGain: 6, bg: "#FEF9C3" },
      { label: "500 JT (+12%)", jtLabel: "500 JT", kasCost: 0.5, loyGain: 12, bg: "#FEF08A" },
      { label: "1.000 JT (+22%)", jtLabel: "1.000 JT", kasCost: 1.0, loyGain: 22, bg: "#FDE047" }
    ];

    const gGap = 6;
    const gBtnW = (mw - 28 - gGap * (giftOptions.length - 1)) / giftOptions.length;
    const gBtnH = 34;
    const gRowY = giftSectionY + 8;

    giftOptions.forEach((opt, idx) => {
      const gx = mx + 14 + idx * (gBtnW + gGap);
      const affordable = g.kas >= opt.kasCost;
      drawFlatPanel(gx, gRowY, gBtnW, gBtnH, affordable ? opt.bg : "#E2E8F0", 8, affordable ? 2 : 0);
      ctx.fillStyle = affordable ? "#0F172A" : "#64748B";
      ctx.font = "800 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      drawFittedText(opt.label, gx + gBtnW / 2, gRowY + 21, gBtnW - 6);

      addButton(gx, gRowY, gBtnW, gBtnH, () => {
        if (g.kas < opt.kasCost) {
          return showToast(`Kas kurang (butuh ${opt.jtLabel} / Rp ${opt.kasCost.toFixed(2)}M)!`);
        }
        g.kas = +(g.kas - opt.kasCost).toFixed(2);
        const prevLoy = typeof c.loyalty === "number" ? c.loyalty : 70;
        c.loyalty = Math.min(100, prevLoy + opt.loyGain);
        const actualGain = c.loyalty - prevLoy;
        const hadiahLabel = opt.jtLabel;
        setPartyNews(
          g,
          `Hadiah ${hadiahLabel} untuk ${c.name} (+${actualGain}% Loyalitas).`,
          `DPP ${g.singkatan} memberikan apresiasi ${hadiahLabel} kepada ${c.name}; loyalitas kini ${c.loyalty}%.`,
          "dana"
        );
        playSuccessSound();
        showToast(`${c.name}: Loyalitas +${actualGain}% (${c.loyalty}%)`);
      });
    });
  }

  if (canFire) {
    const fireW = Math.floor((mw - 36) * 0.46);
    const closeW = mw - 28 - fireW - 8;

    drawFlatPanel(mx + 14, btnY, fireW, 38, "#FCA5A5", 10, 3);
    ctx.fillStyle = "#7F1D1D";
    ctx.font = "800 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PECAT KADER", mx + 14 + fireW / 2, btnY + 23);
    addButton(mx + 14, btnY, fireW, 38, () => {
      const idx = g.roster.findIndex(item => item === c || item.id === c.id);
      if (idx > 0) {
        g.roster.splice(idx, 1);
        if (g.presidentCadreId === c.id) {
          g.presidentCadreId = null;
        }
        g.selectedCadreProfile = null;
        setPartyNews(g, `${c.name} resmi dipecat dari kepengurusan ${g.singkatan}.`, `DPP ${g.singkatan} mencopot ${c.name} dari jajaran kader aktif demi menjaga disiplin dan kas partai.`, "krisis");
        playAlertSound();
        showToast(`${c.name} dipecat!`);
      }
    });

    const closeX = mx + 14 + fireW + 8;
    drawFlatPanel(closeX, btnY, closeW, 38, "#34D399", 10, 3);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 11.5px system-ui, sans-serif";
    ctx.fillText("TUTUP", closeX + closeW / 2, btnY + 23);
    addButton(closeX, btnY, closeW, 38, () => {
      g.selectedCadreProfile = null;
    });
  } else {
    drawFlatPanel(mx + 14, btnY, mw - 28, 38, "#34D399", 10, 3);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TUTUP PROFIL", mx + mw / 2, btnY + 23);
    addButton(mx + 14, btnY, mw - 28, 38, () => {
      g.selectedCadreProfile = null;
    });
  }
}

function drawNewsDetailOverlay(g) {
  ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
  ctx.fillRect(0, 0, w, h);

  const mw = getModalWidth(430);
  const maxAvailH = h - safeTop - safeBottom - 20;
  const mh = Math.min(420, Math.max(330, maxAvailH));
  const mx = (w - mw) / 2;
  const my = safeTop + Math.max(8, (maxAvailH - mh) / 2);

  drawFlatPanel(mx, my, mw, mh, "#FFFFFF", 14, 5);

  drawFlatPanel(mx + 14, my + 14, 152, 24, "#FBBF24", 99, 0);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("WARTA POLITIK NASIONAL", mx + 90, my + 30);

  const yearOffset = Math.floor((g.kuartal - 1) / 4);
  const qInYear = ((g.kuartal - 1) % 4) + 1;
  const baseYear = 2026 + ((g.termCount || 1) - 1) * 3;
  ctx.textAlign = "right";
  ctx.fillStyle = "#64748B";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.fillText(`EDISI Q${qInYear} ${baseYear + yearOffset}`, mx + mw - 16, my + 30);

  const illY = my + 46;
  const illH = 88;
  drawNewsIllustration(mx + 14, illY, mw - 28, illH, g.beritaVisual || "survei", g);

  const textY = illY + illH + 20;
  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 13.5px system-ui, sans-serif";
  const hLines = drawWrappedText(g.berita, mx + 14, textY, mw - 28, 17, 2);

  const bodyY = textY + hLines * 17 + 6;
  ctx.fillStyle = "#334155";
  ctx.font = "600 11px system-ui, sans-serif";
  const detailText = g.beritaDetail || g.berita;
  drawWrappedText(detailText, mx + 14, bodyY, mw - 28, 15, 4);

  const statY = my + mh - 104;
  const sGap = 6;
  const sW = (mw - 28 - sGap * 2) / 3;
  const stats = [
    { label: "ELEKTABILITAS", val: `${g.elektabilitas.toFixed(1)}%`, bg: "#E0F2FE" },
    { label: "OPINI PUBLIK", val: `${g.opiniPublik || 60}%`, bg: "#D1FAE5" },
    { label: "RISIKO SKANDAL", val: `${g.risikoSkandal || 15}%`, bg: "#FEF3C7" }
  ];
  stats.forEach((st, idx) => {
    const sx = mx + 14 + idx * (sW + sGap);
    drawFlatPanel(sx, statY, sW, 38, st.bg, 8, 0);
    ctx.textAlign = "center";
    ctx.fillStyle = "#475569";
    ctx.font = "800 8.5px system-ui, sans-serif";
    ctx.fillText(st.label, sx + sW / 2, statY + 14);
    ctx.fillStyle = "#0F172A";
    ctx.font = "900 12px system-ui, sans-serif";
    ctx.fillText(st.val, sx + sW / 2, statY + 30);
  });

  drawFlatPanel(mx + 14, my + mh - 54, mw - 28, 40, "#34D399", 10, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 12.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TUTUP BERITA", mx + mw / 2, my + mh - 29);
  addButton(mx + 14, my + mh - 54, mw - 28, 40, () => {
    g.showNewsModal = false;
  });
}

function drawEventOverlay(g) {
  ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
  ctx.fillRect(0, 0, w, h);

  const ev = g.activeEvent;
  const isScandal = Boolean(ev.isScandal);
  const opts = isScandal
    ? [
        { data: ev.optA, bg: "#D1FAE5" },
        { data: ev.optB, bg: "#FEF08A" },
        { data: ev.optC, bg: "#FECDD3" }
      ]
    : [
        { data: ev.optA, bg: "#FEF08A" },
        { data: ev.optB, bg: "#E0F2FE" }
      ];

  const btnH = isScandal ? 52 : 50;
  const btnGap = 8;
  const optsBlockH = opts.length * btnH + Math.max(0, opts.length - 1) * btnGap;
  const desiredH = 114 + optsBlockH + 16;
  const maxEvH = h - safeTop - safeBottom - 20;
  const modalH = Math.min(desiredH, Math.max(220, maxEvH));
  const mw = getModalWidth(436);
  const mx = (w - mw) / 2;
  const my = safeTop + Math.max(8, (maxEvH - modalH) / 2);

  drawFlatPanel(mx, my, mw, modalH, "#FFFFFF", 14, 5);

  const isDebtModal = Boolean(ev.isDebtModal);
  const badgeW = isScandal ? 148 : isDebtModal ? 156 : 118;
  const badgeBg = isScandal ? "#FCA5A5" : isDebtModal ? "#FDE047" : "#FECDD3";
  const badgeFg = isDebtModal ? "#713F12" : "#881337";
  const badgeLabel = isScandal ? "KRISIS & SKANDAL" : isDebtModal ? "PINJAMAN DARURAT" : ev.isCabinet ? "DINAMIKA KABINET" : "BREAKING NEWS";
  drawFlatPanel(mx + 14, my + 14, badgeW, 24, badgeBg, 6, 0);
  ctx.fillStyle = badgeFg;
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(badgeLabel, mx + 14 + badgeW / 2, my + 30);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 14px system-ui, sans-serif";
  drawFittedText(ev.title, mx + 14, my + 56, mw - 28);

  ctx.fillStyle = "#334155";
  ctx.font = "600 11px system-ui, sans-serif";
  drawWrappedText(ev.desc, mx + 14, my + 74, mw - 28, 15, 2);

  const btnStart = my + 112;
  const innerBtnW = mw - 28;
  const textMaxW = innerBtnW - 18;

  opts.forEach((item, idx) => {
    const by = btnStart + idx * (btnH + btnGap);
    if (by + btnH > my + modalH - 8) return;

    const aff = getEventOptionAffordability(g, item.data);
    const clickable = aff.ok || aff.canDebt;
    const btnFill = aff.ok ? item.bg : aff.canDebt ? "#FFEDD5" : "#E2E8F0";

    drawFlatPanel(mx + 14, by, innerBtnW, btnH, btnFill, 10, clickable ? 2 : 0);
    ctx.textAlign = "center";

    let warnLine = "";
    let warnColor = "#B91C1C";
    if (!aff.lobiOk && !aff.kasOk) {
      warnLine = `Lobi kurang (butuh ${aff.needLobi}) & Kas kurang (Rp ${aff.needKas.toFixed(1)}M)`;
    } else if (!aff.lobiOk) {
      warnLine = `Poin Lobi kurang (butuh ${aff.needLobi})`;
    } else if (aff.canDebt) {
      warnLine = `Kas kurang (Rp ${aff.needKas.toFixed(1)}M) • Ketuk untuk opsi Hutang Kas`;
      warnColor = "#9A3412";
    }

    if (warnLine) {
      ctx.fillStyle = clickable ? "#0F172A" : "#475569";
      ctx.font = "800 10px system-ui, sans-serif";
      drawFittedText(item.data.label, mx + mw / 2, by + 19, textMaxW);

      ctx.fillStyle = warnColor;
      ctx.font = "800 9.5px system-ui, sans-serif";
      drawFittedText(warnLine, mx + mw / 2, by + 37, textMaxW);
    } else {
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 10.5px system-ui, sans-serif";
      drawFittedText(item.data.label, mx + mw / 2, by + btnH / 2 + 4, textMaxW);
    }

    addButton(mx + 14, by, innerBtnW, btnH, () => {
      applyEventChoice(g, item.data, ev.title);
    });
  });
}

function drawTabDapil(left, top, width, height, g) {
  drawFlatPanel(left, top, width, height, "#FFFFFF", 12, 3);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText("FOKUS KAMPANYE DAPIL & KURSI", left + 14, top + 22);

  ctx.fillStyle = "#475569";
  ctx.font = "700 10px system-ui, sans-serif";
  ctx.fillText("Pilih wilayah fokus: swing tinggi = pertumbuhan suara kader lebih cepat", left + 14, top + 36);

  const listTop = top + 44;
  const gap = 5;
  const availH = height - 54;
  const rowH = Math.min(40, Math.floor((availH - gap * (DAPIL_REGIONS.length - 1)) / DAPIL_REGIONS.length));

  const isFirstTerm = (g.termCount || 1) <= 1;
  const passed = g.elektabilitas >= 4.0;
  const shareFactor = passed ? Math.min(0.45, g.elektabilitas / 85) : 0;

  DAPIL_REGIONS.forEach((reg, idx) => {
    const ry = listTop + idx * (rowH + gap);
    const isSel = g.dapilFocus === reg.id;
    const estSeats = passed ? Math.max(1, Math.round(reg.seats * shareFactor * reg.swing)) : 0;

    drawFlatPanel(left + 10, ry, width - 20, rowH, isSel ? "#FEF08A" : "#F8FAFC", 8, isSel ? 2 : 0);

    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 11px system-ui, sans-serif";
    drawFittedText(`${isSel ? "★ " : ""}${reg.name}`, left + 16, ry + rowH * 0.43, width - 98);

    ctx.fillStyle = "#475569";
    ctx.font = "700 9.5px system-ui, sans-serif";
    drawFittedText(`Total ${reg.seats} Kursi • Swing x${reg.swing.toFixed(2)}`, left + 16, ry + rowH * 0.78, width - 98);

    ctx.textAlign = "right";
    ctx.fillStyle = isSel ? "#0F172A" : "#0369A1";
    ctx.font = "900 10.5px system-ui, sans-serif";
    const seatLabel = isFirstTerm
      ? (passed ? `Proy. ~${estSeats}` : "0 Kursi")
      : `~${estSeats} Kursi`;
    ctx.fillText(seatLabel, left + width - 18, ry + rowH * 0.58);

    if (!g.activeEvent && !g.electionResult) {
      addButton(left + 10, ry, width - 20, rowH, () => {
        g.dapilFocus = reg.id;
        g.berita = `Fokus kampanye dialihkan ke ${reg.name} (swing x${reg.swing.toFixed(2)}).`;
        showToast(`Fokus: ${reg.name}`);
      });
    }
  });
}

function runCadrePilpresSimulation(g, km, capresCadre, vpLabel, vpBonusPct) {
  const lvlBonus = ((capresCadre.level || 1) - 1) * 3.2;
  const powerBonus = (capresCadre.power || 3) * 1.0;
  const opiniBonus = ((g.opiniPublik || 60) - 50) * 0.14;
  const coalitionBonus = Math.min(8, (g.coalitionAllies || []).length * 2.5);
  const loyaltyPenalty = (capresCadre.loyalty || 75) < 50 ? 5.5 : 0;
  const riskPenalty = (g.risikoSkandal || 15) * 0.18;
  const rngSwing = (Math.random() * 5) - 2.5;

  const diffCfgPres = getGameDifficulty(g);
  const rawShare = g.elektabilitas * 0.68 + lvlBonus + powerBonus + opiniBonus + coalitionBonus + vpBonusPct + diffCfgPres.pilpresBonus - loyaltyPenalty - riskPenalty + rngSwing;
  const playerShare = +Math.min(68.0, Math.max(18.0, rawShare)).toFixed(1);

  const rem = +(100 - playerShare).toFixed(1);
  const rival1Share = +(rem * 0.54).toFixed(1);
  const rival2Share = +(100 - playerShare - rival1Share).toFixed(1);

  const won = playerShare > rival1Share && playerShare > rival2Share;
  km.pilpresWon = won;
  km.pilpresShare = playerShare;
  km.rival1Share = rival1Share;
  km.rival2Share = rival2Share;
  km.capresName = capresCadre.name;
  km.vpName = vpLabel;
  km.negotiated = true;

  const lastHist = Array.isArray(g.termHistory) && g.termHistory.length > 0 ? g.termHistory[g.termHistory.length - 1] : null;

  if (won) {
    g.presidentCadreId = capresCadre.id;
    g.presidentName = capresCadre.name;
    g.vpName = vpLabel;
    g.presidencyTitle = `Presiden RI: ${capresCadre.name}`;
    g.kas = +(g.kas + 5.0).toFixed(1);
    g.lobi += scaleLobiGain(g, 22);
    g.opiniPublik = Math.min(100, (g.opiniPublik || 60) + 8);
    g.cabinetPortfolio = {
      title: `Presiden ${capresCadre.name} & Wapres ${vpLabel}`,
      kasPerQ: 0.75,
      lobiPerQ: 4,
      opiniPerQ: 2,
      elekPerQ: 0.35
    };
    if (lastHist) lastHist.cabinet = `Presiden ${capresCadre.name}`;
    km.outcomeText = `MENANG PILPRES (${playerShare}% vs ${rival1Share}% & ${rival2Share}%)! ${capresCadre.name} resmi dilantik sebagai Presiden RI didampingi ${vpLabel}!`;
    setPartyNews(
      g,
      `SEJARAH BARU! ${capresCadre.name} terpilih menjadi Presiden RI (${playerShare}%)!`,
      `Pasangan ${capresCadre.name} – ${vpLabel} memenangkan Pilpres Nasional dengan ${playerShare}% suara mengungguli rival (${rival1Share}% & ${rival2Share}%). Partai kini memegang kendali penuh pemerintahan.`,
      "deklarasi"
    );
    playSuccessSound();
    showToast(`👑 ${capresCadre.name} terpilih jadi Presiden RI!`);
  } else {
    g.presidentCadreId = null;
    g.presidentName = null;
    g.vpName = null;
    g.presidencyTitle = "Oposisi Utama Pemerintah";
    g.opiniPublik = Math.min(100, (g.opiniPublik || 60) + 4);
    g.cabinetPortfolio = {
      title: "Poros Oposisi Nasional",
      kasPerQ: 0.15,
      lobiPerQ: 2,
      opiniPerQ: 3,
      elekPerQ: 0.3
    };
    if (lastHist) lastHist.cabinet = "Poros Oposisi Nasional";
    km.outcomeText = `KALAH TIPIS DI PILPRES (${playerShare}% vs ${rival1Share}%). ${capresCadre.name} memimpin Poros Oposisi Nasional untuk periode berikutnya.`;
    setPartyNews(
      g,
      `${capresCadre.name} raih ${playerShare}% di Pilpres, partai pimpin Oposisi.`,
      `Meski belum memenangkan kursi Presiden (${playerShare}% melawan ${rival1Share}%), pencalonan mandiri ${capresCadre.name} memperkuat basis pemilih loyal partai.`,
      "survei"
    );
    playQuarterSound();
    showToast(`Pilpres selesai (${playerShare}% suara)`);
  }
}

function drawElectionOverlay(g) {
  ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
  ctx.fillRect(0, 0, w, h);

  const res = g.electionResult;
  const km = res.kingmakerSession;
  const hasPilpresStage = Boolean(km && !km.negotiated);

  // Cek apakah pemain sudah merekrut kader tambahan (selain Ketum/founder)
  const recruitedCadres = Array.isArray(g.roster) ? g.roster.filter(c => c.id !== "founder") : [];
  const hasRecruitedCadres = recruitedCadres.length > 0;

  let desiredElH = 296;
  if (hasPilpresStage) {
    if (km.mode === "pick_capres" || km.mode === "pick_cawapres") {
      desiredElH = 440;
    } else if (hasRecruitedCadres) {
      // Ada opsi kandidat + Join Koalisi + Oposisi
      const cardCount = (km.canRunSolo ? 1 : 0) + (km.canRunSolo ? 2 : 3);
      desiredElH = 228 + cardCount * 54;
    } else {
      // Belum merekrut kader: hanya muncul JOIN KOALISI & OPOSISI (kotak lebih ramping)
      desiredElH = 246;
    }
  }

  const maxElH = h - safeTop - safeBottom - 16;
  const modalH = Math.min(desiredElH, Math.max(220, maxElH));
  const mw = getModalWidth(430);
  const mx = (w - mw) / 2;
  const my = safeTop + Math.max(8, (maxElH - modalH) / 2);

  drawFlatPanel(mx, my, mw, modalH, "#FFFFFF", 14, 5);

  const pillW = Math.min(204, mw - 36);
  drawFlatPanel(mx + (mw - pillW) / 2, my + 12, pillW, 22, "#FBBF24", 99, 0);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  drawFittedText(`HASIL PEMILU • PERIODE #${g.termCount || 1}`, mx + mw / 2, my + 27, pillW - 14);

  const isPassed = res.seats > 0;
  ctx.fillStyle = "#0F172A";
  ctx.font = "900 19.5px system-ui, sans-serif";
  drawFittedText(`${res.seats} KURSI DPR (${res.elek.toFixed(1)}%)`, mx + mw / 2, my + 56, mw - 28);

  const statusBg = isPassed ? "#DCFCE7" : "#FEE2E2";
  const statusFg = isPassed ? "#166534" : "#991B1B";
  const statusBoxW = mw - 28;
  const statusBoxY = my + 63;
  drawFlatPanel(mx + 14, statusBoxY, statusBoxW, 22, statusBg, 7, 0);
  ctx.fillStyle = statusFg;
  ctx.font = "800 10px system-ui, sans-serif";
  drawFittedText(res.status, mx + mw / 2, statusBoxY + 15, statusBoxW - 14);

  if (hasPilpresStage && km.mode === "pick_capres") {
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 10.5px system-ui, sans-serif";
    drawFittedText("LANGKAH 1/2: PILIH KADER PARTAI SEBAGAI CAPRES", mx + mw / 2, my + 100, mw - 24);

    const rowGap = 6;
    const rowH = 50;
    const startCardY = my + 110;

    g.roster.forEach((cadre, idx) => {
      const cy = startCardY + idx * (rowH + rowGap);
      if (cy + rowH > my + modalH - 54) return;
      drawFlatPanel(mx + 12, cy, mw - 24, rowH, "#FEFCE8", 9, 0);
      drawCandidateAvatar(mx + 34, cy + rowH / 2, 32, cadre.skin, cadre.suit, cadre.gender || (["c2", "c5"].includes(cadre.id) ? "female" : "male"));

      const winEst = Math.min(65, Math.round(g.elektabilitas * 0.85 + ((cadre.level || 1) - 1) * 4.5 + (cadre.power || 3) * 1.4 + ((g.opiniPublik || 60) - 50) * 0.16));
      ctx.textAlign = "left";
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 11px system-ui, sans-serif";
      drawFittedText(`${cadre.name} (Lv.${cadre.level || 1})`, mx + 56, cy + 20, mw - 148);

      ctx.fillStyle = "#475569";
      ctx.font = "700 9.5px system-ui, sans-serif";
      drawFittedText(`${cadre.role} • Daya ${cadre.power} • Est. ~${winEst}%`, mx + 56, cy + 35, mw - 148);

      const bW = 76;
      const bH = 28;
      const bx = mx + mw - bW - 18;
      const by = cy + (rowH - bH) / 2;
      drawFlatPanel(bx, by, bW, bH, "#FBBF24", 7, 2);
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 9.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("CALONKAN", bx + bW / 2, by + 17);

      addButton(bx, by, bW, bH, () => {
        km.chosenCapresIdx = idx;
        km.mode = "pick_cawapres";
      });
    });

    const backY = my + modalH - 48;
    drawFlatPanel(mx + 12, backY, mw - 24, 34, "#F1F5F9", 8, 0);
    ctx.fillStyle = "#334155";
    ctx.font = "800 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("← KEMBALI KE OPSI KOALISI", mx + mw / 2, backY + 21);
    addButton(mx + 12, backY, mw - 24, 34, () => {
      km.mode = "menu";
    });
  } else if (hasPilpresStage && km.mode === "pick_cawapres") {
    const capresCadre = g.roster[km.chosenCapresIdx] || g.roster[0];
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 10.5px system-ui, sans-serif";
    drawFittedText(`CAPRES: ${capresCadre.name.toUpperCase()} • PILIH CAWAPRES`, mx + mw / 2, my + 100, mw - 24);

    const vpOptions = [];
    g.roster.forEach((c, idx) => {
      if (idx !== km.chosenCapresIdx) {
        vpOptions.push({
          name: `${c.name} (Kader Lv.${c.level || 1})`,
          sub: `Soliditas Internal • Bonus +${(2.2 + (c.level || 1) * 0.8).toFixed(1)}% Suara`,
          bonus: 2.2 + (c.level || 1) * 0.8
        });
      }
    });
    vpOptions.push({
      name: "Dr. Hendra Kusuma (Cawapres Koalisi)",
      sub: "Dukungan Teknokrat & Bisnis • Bonus +4.2% Suara",
      bonus: 4.2
    });
    vpOptions.push({
      name: "Bu Ratna Wulandari (Cawapres Populis)",
      sub: "Dukungan Akar Rumput • Bonus +4.5% Suara",
      bonus: 4.5
    });

    const shownVps = vpOptions.slice(0, 4);
    const rowGap = 6;
    const rowH = 50;
    const startCardY = my + 110;

    shownVps.forEach((vp, idx) => {
      const cy = startCardY + idx * (rowH + rowGap);
      if (cy + rowH > my + modalH - 54) return;
      drawFlatPanel(mx + 12, cy, mw - 24, rowH, "#EFF6FF", 9, 0);

      ctx.textAlign = "left";
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 10.8px system-ui, sans-serif";
      drawFittedText(vp.name, mx + 18, cy + 19, mw - 122);

      ctx.fillStyle = "#475569";
      ctx.font = "700 9.2px system-ui, sans-serif";
      drawFittedText(vp.sub, mx + 18, cy + 34, mw - 122);

      const bW = 86;
      const bH = 28;
      const bx = mx + mw - bW - 18;
      const by = cy + (rowH - bH) / 2;
      drawFlatPanel(bx, by, bW, bH, "#34D399", 7, 2);
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MAJU PILPRES", bx + bW / 2, by + 17);

      addButton(bx, by, bW, bH, () => {
        runCadrePilpresSimulation(g, km, capresCadre, vp.name, vp.bonus);
      });
    });

    const backY = my + modalH - 48;
    drawFlatPanel(mx + 12, backY, mw - 24, 34, "#F1F5F9", 8, 0);
    ctx.fillStyle = "#334155";
    ctx.font = "800 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("← GANTI CAPRES KADER", mx + mw / 2, backY + 21);
    addButton(mx + 12, backY, mw - 24, 34, () => {
      km.mode = "pick_capres";
    });
  } else if (hasPilpresStage) {
    const soloBonusLobi = scaleLobiGain(g, 12);
    const soloBonusKas = +(2.5 * getGameDifficulty(g).kasMult).toFixed(1);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 10px system-ui, sans-serif";
    const infoHeader = hasRecruitedCadres
      ? (km.canRunSolo
          ? `BLOK ${km.coalitionSeats} KURSI (≥116): USUNG KADER ATAU PILIH HALUAN`
          : `ARAH PASCA-PEMILU • LOBI: ${g.lobi} • KAS: Rp ${g.kas.toFixed(1)}M • KURSI: ${km.coalitionSeats}`)
      : `PILIH JALUR PARLEMEN • KAS: Rp ${g.kas.toFixed(1)}M • KURSI: ${km.coalitionSeats}`;
    drawFittedText(infoHeader, mx + mw / 2, my + 99, mw - 24);

    // Tampilkan opsi kandidat HANYA jika pemain sudah merekrut kader
    if (hasRecruitedCadres) {
      const capresAvatars = {
        capres_a: { skin: "#E2E8F0", suit: "#1D4ED8", gender: "male" },
        capres_b: { skin: "#FED7AA", suit: "#BE123C", gender: "female" },
        capres_c: { skin: "#FDBA74", suit: "#B45309", gender: "male" }
      };

      const cardsAreaTop = my + 107;
      const cGap = 5;
      const cRowH = 48; // Kotak pembungkus lebih proporsional & tidak terlalu besar
      let curCardY = cardsAreaTop;

      if (km.canRunSolo) {
        const leadCadre = recruitedCadres[0] || g.roster[0];
        drawFlatPanel(mx + 12, curCardY, mw - 24, cRowH, "#FEF08A", 9, 2);
        drawCandidateAvatar(
          mx + 33,
          curCardY + cRowH / 2,
          30,
          leadCadre.skin || "#FDBA74",
          leadCadre.suit || g.color,
          leadCadre.gender || (["c2", "c5"].includes(leadCadre.id) ? "female" : "male")
        );

        const txtX = mx + 54;
        const txtW = mw - 148;
        ctx.textAlign = "left";
        ctx.fillStyle = "#0F172A";
        ctx.font = "900 10.5px system-ui, sans-serif";
        drawFittedText(`👑 USUNG KADER (${km.coalitionSeats} KURSI)`, txtX, curCardY + 19, txtW);

        ctx.fillStyle = "#334155";
        ctx.font = "700 8.8px system-ui, sans-serif";
        drawFittedText(`Capres Kader • Menang +Rp ${soloBonusKas}M & +${soloBonusLobi} Lobi`, txtX, curCardY + 33, txtW);

        const sBtnW = 78;
        const sBtnH = 26;
        const sbx = mx + mw - sBtnW - 18;
        const sby = curCardY + (cRowH - sBtnH) / 2;
        drawFlatPanel(sbx, sby, sBtnW, sBtnH, "#34D399", 7, 2);
        ctx.fillStyle = "#0F172A";
        ctx.font = "800 8.8px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("PILIH CAPRES", sbx + sBtnW / 2, sby + 16);

        addButton(sbx, sby, sBtnW, sBtnH, () => {
          km.mode = "pick_capres";
        });
        curCardY += cRowH + cGap;
      }

      const shownCapres = km.canRunSolo ? PRES_CANDIDATES.slice(0, 2) : PRES_CANDIDATES;
      shownCapres.forEach((cand) => {
        const cy = curCardY;
        const reqLobiEff = getEffectiveCapresRequirement(g, cand);
        const effKasBonus = +(cand.kasBonus * getGameDifficulty(g).kasMult).toFixed(1);
        const effLobiBonus = scaleLobiGain(g, cand.lobiBonus);
        const canBack = g.lobi >= reqLobiEff;
        const av = capresAvatars[cand.id] || { skin: "#FDBA74", suit: "#1E293B", gender: "male" };

        drawFlatPanel(mx + 12, cy, mw - 24, cRowH, canBack ? "#F8FAFC" : "#F1F5F9", 9, 0);
        drawCandidateAvatar(mx + 33, cy + cRowH / 2, 30, av.skin, av.suit, av.gender);

        const txtX = mx + 54;
        const txtW = mw - 148;
        ctx.textAlign = "left";
        ctx.fillStyle = "#0F172A";
        ctx.font = "800 10.5px system-ui, sans-serif";
        drawFittedText(`${cand.name} • Syarat ${reqLobiEff} Lobi`, txtX, cy + 19, txtW);

        // Jarak teks hijau rapat di bawah nama kandidat (cy + 19 -> cy + 33)
        ctx.fillStyle = "#0F766E";
        ctx.font = "700 8.8px system-ui, sans-serif";
        drawFittedText(`Menang: +Rp ${effKasBonus.toFixed(1)}M & +${effLobiBonus} Lobi • ${cand.tag}`, txtX, cy + 33, txtW);

        const bW = 76;
        const bH = 26;
        const bx = mx + mw - bW - 18;
        const by = cy + (cRowH - bH) / 2;

        drawFlatPanel(bx, by, bW, bH, canBack ? "#34D399" : "#E2E8F0", 7, canBack ? 2 : 0);
        ctx.fillStyle = canBack ? "#0F172A" : "#64748B";
        ctx.font = "800 8.8px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(canBack ? "DUKUNG" : `${reqLobiEff} LOBI`, bx + bW / 2, by + 16);

        addButton(bx, by, bW, bH, () => {
          if (!canBack) {
            return showToast(`Butuh minimal ${reqLobiEff} poin Lobi untuk mendukung ${cand.name}!`);
          }
          const totalSupport = cand.baseElek + (g.elektabilitas * 0.9) + (g.lobi * 0.35);
          const won = totalSupport >= 48;
          const lastHist = Array.isArray(g.termHistory) && g.termHistory.length > 0 ? g.termHistory[g.termHistory.length - 1] : null;
          if (won) {
            g.kas = +(g.kas + effKasBonus).toFixed(1);
            g.lobi += effLobiBonus;
            g.presidentCadreId = null;
            g.presidentName = cand.name;
            g.vpName = g.ketumNama || "Ketua Umum";
            g.presidencyTitle = `Kingmaker Kabinet (${cand.name})`;
            g.cabinetPortfolio = {
              title: `Menteri Utama (${cand.name})`,
              kasPerQ: +(0.35 * getGameDifficulty(g).kasMult).toFixed(2),
              lobiPerQ: 2,
              opiniPerQ: 1,
              elekPerQ: 0.15
            };
            if (lastHist) lastHist.cabinet = `Menteri Utama (${cand.name})`;
            km.outcomeText = `MENANG! ${cand.name} terpilih. ${g.partai} dapat kursi kabinet, +Rp ${effKasBonus.toFixed(1)}M & +${effLobiBonus} Lobi!`;
            g.berita = `Koalisi ${g.singkatan} sukses mengantar ${cand.name} ke kursi Presiden!`;
            playSuccessSound();
          } else {
            g.presidencyTitle = "Oposisi Parlemen";
            g.cabinetPortfolio = null;
            if (lastHist) lastHist.cabinet = "Oposisi Parlemen";
            km.outcomeText = `Kandidat ${cand.name} kalah tipis. ${g.partai} tetap kuat di Senayan sebagai oposisi!`;
            g.berita = `Pilpres usai: ${g.singkatan} mengambil posisi oposisi strategis di DPR.`;
            playQuarterSound();
          }
          km.negotiated = true;
        });
        curCardY += cRowH + cGap;
      });

      const divY = curCardY + 2;
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx + 14, divY);
      ctx.lineTo(mx + mw - 14, divY);
      ctx.stroke();
    }

    // 2 Opsi Jalur Parlemen di bawah: JOIN KOALISI & OPOSISI
    const optRowH = 44;
    const optGap = 6;
    const joinY = my + modalH - (optRowH * 2 + optGap + 14);
    const oppY = joinY + optRowH + optGap;

    // 1. JOIN KOALISI
    const joinKasGain = +(1.2 * getGameDifficulty(g).kasMult).toFixed(1);
    const joinLobiGain = scaleLobiGain(g, 8);
    drawFlatPanel(mx + 12, joinY, mw - 24, optRowH, "#DBEAFE", 9, 2);
    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 10.5px system-ui, sans-serif";
    drawFittedText("🤝 JOIN KOALISI PEMERINTAH (JALUR KOALISI)", mx + 18, joinY + 17, mw - 118);

    ctx.fillStyle = "#1E40AF";
    ctx.font = "700 8.8px system-ui, sans-serif";
    drawFittedText(`Masuk parlemen & pos Wamen • +Rp ${joinKasGain}M & +${joinLobiGain} Lobi/Q`, mx + 18, joinY + 32, mw - 118);

    const jBtnW = 82;
    const jBtnH = 26;
    const jbx = mx + mw - jBtnW - 18;
    const jby = joinY + (optRowH - jBtnH) / 2;
    drawFlatPanel(jbx, jby, jBtnW, jBtnH, "#38BDF8", 7, 2);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 8.8px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("JOIN KOALISI", jbx + jBtnW / 2, jby + 16);

    addButton(jbx, jby, jBtnW, jBtnH, () => {
      const lastHist = Array.isArray(g.termHistory) && g.termHistory.length > 0 ? g.termHistory[g.termHistory.length - 1] : null;
      const defaultAlly = COALITION_FACTIONS[0];
      if (!Array.isArray(g.coalitionAllies)) g.coalitionAllies = [];
      if (!g.coalitionAllies.includes(defaultAlly.abbr)) {
        g.coalitionAllies.push(defaultAlly.abbr);
      }
      g.kas = +(g.kas + joinKasGain).toFixed(1);
      g.lobi += joinLobiGain;
      g.presidentCadreId = null;
      g.presidentName = null;
      g.vpName = null;
      g.presidencyTitle = `Mitra Koalisi (${defaultAlly.abbr})`;
      g.cabinetPortfolio = {
        title: `Wakil Menteri Koalisi (${defaultAlly.abbr})`,
        kasPerQ: +(0.30 * getGameDifficulty(g).kasMult).toFixed(2),
        lobiPerQ: 2,
        opiniPerQ: 0,
        elekPerQ: 0.15
      };
      if (lastHist) lastHist.cabinet = `Mitra Koalisi (${defaultAlly.abbr})`;
      km.outcomeText = `RESMI KOALISI! ${g.partai} masuk blok parlemen bersama ${defaultAlly.name} (+${defaultAlly.seats} kursi blok), meraih pos Wakil Menteri, +Rp ${joinKasGain}M & +${joinLobiGain} Lobi!`;
      setPartyNews(
        g,
        `${g.singkatan} resmi bergabung ke Koalisi Parlemen bersama ${defaultAlly.abbr}!`,
        `Melalui jalur koalisi pasca-Pemilu, ${g.partai} mengamankan posisi fraksi parlemen dan kursi Wakil Menteri.`,
        "koalisi"
      );
      playSuccessSound();
      km.negotiated = true;
    });

    // 2. OPOSISI MANDIRI
    const oppModalCost = 2.5;
    const hasOppModal = g.kas >= oppModalCost;
    const oppLobiGain = scaleLobiGain(g, 6);
    drawFlatPanel(mx + 12, oppY, mw - 24, optRowH, hasOppModal ? "#FEF3C7" : "#F1F5F9", 9, hasOppModal ? 2 : 0);
    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 10.5px system-ui, sans-serif";
    drawFittedText(`🛡️ JALUR OPOSISI (MODAL RP ${oppModalCost.toFixed(1)}M)`, mx + 18, oppY + 17, mw - 118);

    ctx.fillStyle = hasOppModal ? "#92400E" : "#B91C1C";
    ctx.font = "700 8.8px system-ui, sans-serif";
    drawFittedText(
      hasOppModal
        ? `Oposisi independen • +2.0% Suara, +10 Opini & -8% Risiko`
        : `Modal kas kurang! Butuh minimal Rp ${oppModalCost.toFixed(1)}M`,
      mx + 18,
      oppY + 32,
      mw - 118
    );

    const oBtnW = 82;
    const oBtnH = 26;
    const obx = mx + mw - oBtnW - 18;
    const oby = oppY + (optRowH - oBtnH) / 2;
    drawFlatPanel(obx, oby, oBtnW, oBtnH, hasOppModal ? "#FBBF24" : "#E2E8F0", 7, hasOppModal ? 2 : 0);
    ctx.fillStyle = hasOppModal ? "#0F172A" : "#64748B";
    ctx.font = "800 8.8px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(hasOppModal ? "OPOSISI" : `RP ${oppModalCost.toFixed(1)}M`, obx + oBtnW / 2, oby + 16);

    addButton(obx, oby, oBtnW, oBtnH, () => {
      if (!hasOppModal) {
        return showToast(`Jalur Oposisi butuh modal kas minimal Rp ${oppModalCost.toFixed(1)}M!`);
      }
      const lastHist = Array.isArray(g.termHistory) && g.termHistory.length > 0 ? g.termHistory[g.termHistory.length - 1] : null;
      g.kas = +(g.kas - oppModalCost).toFixed(1);
      g.elektabilitas = +Math.min(48.0, g.elektabilitas + 2.0).toFixed(1);
      g.opiniPublik = Math.min(100, (g.opiniPublik || 60) + 10);
      g.risikoSkandal = Math.max(0, (g.risikoSkandal || 15) - 8);
      g.lobi += oppLobiGain;
      g.presidentCadreId = null;
      g.presidentName = null;
      g.vpName = null;
      g.presidencyTitle = "Oposisi Kritis Parlemen";
      g.cabinetPortfolio = {
        title: "Fraksi Oposisi Kritis DPR",
        kasPerQ: 0.10,
        lobiPerQ: 1,
        opiniPerQ: 3,
        elekPerQ: 0.25
      };
      if (lastHist) lastHist.cabinet = "Oposisi Kritis Parlemen";
      km.outcomeText = `JALUR OPOSISI DIPILIH! Dengan modal Rp ${oppModalCost.toFixed(1)}M, ${g.partai} berdiri sebagai Oposisi Kritis di Senayan (+2.0% Suara & +10 Opini Publik).`;
      setPartyNews(
        g,
        `${g.singkatan} deklarasikan diri sebagai Oposisi Kritis di Parlemen!`,
        `Berbekal modal operasional Rp ${oppModalCost.toFixed(1)}M, ${g.partai} menolak masuk kabinet dan mengawal kebijakan pemerintah dari DPR (+2.0% suara & +10 opini publik).`,
        "survei"
      );
      playQuarterSound();
      km.negotiated = true;
    });
  } else {
    const descText = km && km.negotiated ? km.outcomeText : res.desc;
    const btnY = my + modalH - 54;
    const descBoxTop = statusBoxY + 32;
    const descBoxH = Math.max(54, btnY - descBoxTop - 10);

    drawFlatPanel(mx + 14, descBoxTop, mw - 28, descBoxH, "#F8FAFC", 10, 0);
    ctx.fillStyle = "#334155";
    ctx.font = "600 11.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    const lines = [];
    const words = String(descText || "").split(/\s+/).filter(Boolean);
    const maxLineW = mw - 48;
    let cur = "";
    words.forEach(wd => {
      const test = cur ? `${cur} ${wd}` : wd;
      if (ctx.measureText(test).width > maxLineW && cur) {
        lines.push(cur);
        cur = wd;
      } else {
        cur = test;
      }
    });
    if (cur) lines.push(cur);

    const lineH = 16;
    const maxVisLines = Math.max(1, Math.floor((descBoxH - 12) / lineH));
    const shownLines = lines.slice(0, maxVisLines);
    if (lines.length > maxVisLines) {
      let last = shownLines[shownLines.length - 1];
      while (last.length > 0 && ctx.measureText(last + "…").width > maxLineW) {
        last = last.slice(0, -1);
      }
      shownLines[shownLines.length - 1] = last + "…";
    }
    const textBlockH = shownLines.length * lineH;
    const startTextY = descBoxTop + (descBoxH - textBlockH) / 2 + 12;
    shownLines.forEach((ln, i) => {
      ctx.fillText(ln, mx + mw / 2, startTextY + i * lineH);
    });

    drawFlatPanel(mx + 18, btnY, mw - 36, 40, "#34D399", 10, 3);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 12.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("LANJUT PERIODE BERIKUTNYA", mx + mw / 2, btnY + 25);
    addButton(mx + 18, btnY, mw - 36, 40, () => {
      g.termCount = (g.termCount || 1) + 1;
      g.electionResult = null;
      g.kuartal = 1;
      g.aksiSisa = 2;
    });
  }
}

// ==================== LAYAR SAVE / LOAD ====================

function drawSaveLoadScreen() {
  drawFlatBackground();

  const pad = Math.min(18, w * 0.045);
  const panelW = isDesktopWide() ? Math.min(560, w - pad * 2) : Math.min(460, w - pad * 2);
  const left = (w - panelW) / 2;
  const top = Math.max(24, h * 0.07);

  drawFlatPanel(left, top, panelW, 56, "#FFFFFF", 12, 4);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("SAVE / LOAD PERMAINAN", left + 16, top + 34);

  const tabTop = top + 68;
  const tabW = (panelW - 10) / 2;
  const isLoad = app.saveMode === "load";

  drawFlatPanel(left, tabTop, tabW, 40, isLoad ? "#34D399" : "#FFFFFF", 10, 3);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MUAT DATA (LOAD)", left + tabW / 2, tabTop + 25);
  addButton(left, tabTop, tabW, 40, () => {
    app.saveMode = "load";
  });

  drawFlatPanel(left + tabW + 10, tabTop, tabW, 40, !isLoad ? "#FBBF24" : "#FFFFFF", 10, 3);
  ctx.fillStyle = "#0F172A";
  ctx.fillText("SIMPAN DATA (SAVE)", left + tabW + 10 + tabW / 2, tabTop + 25);
  addButton(left + tabW + 10, tabTop, tabW, 40, () => {
    app.saveMode = "save";
  });

  const slotStart = tabTop + 54;
  const slotH = 74;
  const gap = 12;

  app.slots.forEach((slot, idx) => {
    const sy = slotStart + idx * (slotH + gap);
    drawFlatPanel(left, sy, panelW, slotH, slot.empty ? "#F8FAFC" : "#FFFFFF", 12, 3);

    if (slot.empty) {
      drawFlatPanel(left + 12, sy + 14, 44, 44, "#E2E8F0", 10, 0);
      ctx.fillStyle = "#0F172A";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`#${slot.id}`, left + 34, sy + 42);
    } else {
      drawPartyEmblem(left + 34, sy + 36, 44, slot.color || "#E11D48", slot.logo || "bintang");
    }

    ctx.textAlign = "left";
    if (slot.empty) {
      ctx.fillStyle = "#64748B";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.fillText("Slot Kosong", left + 68, sy + 33);
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.fillText("Belum ada data partai tersimpan", left + 68, sy + 50);
    } else {
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 14px system-ui, sans-serif";
      drawFittedText(`${slot.partai} (${slot.singkatan || "PNB"})`, left + 66, sy + 31, panelW - 186);
      ctx.fillStyle = "#334155";
      ctx.font = "700 11px system-ui, sans-serif";
      drawFittedText(`Q${slot.kuartal} • Kas Rp ${slot.kas.toFixed(1)}M • ${slot.elektabilitas.toFixed(1)}%`, left + 66, sy + 49, panelW - 186);
    }

    const delW = !slot.empty ? 32 : 0;
    const actW = !slot.empty ? 68 : 84;
    const actH = 36;
    const delX = left + panelW - delW - 10;
    const ax = !slot.empty ? delX - actW - 6 : left + panelW - actW - 12;
    const ay = sy + (slotH - actH) / 2;

    if (!slot.empty) {
      drawFlatPanel(delX, ay, delW, actH, "#FECDD3", 8, 2);
      ctx.fillStyle = "#9F1239";
      ctx.font = "900 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✕", delX + delW / 2, ay + 23);
      addButton(delX, ay, delW, actH, () => {
        if (app.confirmDeleteSlotId !== slot.id) {
          app.confirmDeleteSlotId = slot.id;
          return showToast(`Ketuk ✕ lagi untuk hapus Slot #${slot.id}`);
        }
        app.confirmDeleteSlotId = null;
        app.slots[idx] = { id: slot.id, empty: true };
        saveStorage();
        showToast(`Slot #${slot.id} dihapus.`);
      });
    }

    if (app.saveMode === "load") {
      const canLoad = !slot.empty;
      drawFlatPanel(ax, ay, actW, actH, canLoad ? "#34D399" : "#E2E8F0", 8, canLoad ? 2 : 0);
      ctx.fillStyle = canLoad ? "#0F172A" : "#94A3B8";
      ctx.font = "800 11.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MUAT", ax + actW / 2, ay + 23);

      if (canLoad) {
        addButton(ax, ay, actW, actH, () => {
          app.activeGame = JSON.parse(JSON.stringify(slot.data));
          app.gameTab = "markas";
          showToast(`Slot #${slot.id} berhasil dimuat!`);
          app.screen = "gameplay";
        });
      }
    } else {
      const canSave = Boolean(app.activeGame);
      drawFlatPanel(ax, ay, actW, actH, canSave ? "#FBBF24" : "#E2E8F0", 8, canSave ? 2 : 0);
      ctx.fillStyle = canSave ? "#0F172A" : "#94A3B8";
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SIMPAN", ax + actW / 2, ay + 23);

      if (canSave) {
        addButton(ax, ay, actW, actH, () => {
          if (!slot.empty && app.confirmOverwriteSlotId !== slot.id) {
            app.confirmOverwriteSlotId = slot.id;
            return showToast(`Ketuk SIMPAN lagi untuk menimpa Slot #${slot.id}`);
          }
          app.confirmOverwriteSlotId = null;
          app.slots[idx] = {
            id: slot.id,
            empty: false,
            partai: app.activeGame.partai,
            singkatan: app.activeGame.singkatan,
            color: app.activeGame.color,
            logo: app.activeGame.logo,
            kuartal: app.activeGame.kuartal,
            kas: app.activeGame.kas,
            elektabilitas: app.activeGame.elektabilitas,
            data: JSON.parse(JSON.stringify(app.activeGame))
          };
          saveStorage();
          showToast(`Tersimpan ke Slot #${slot.id}!`);
        });
      } else {
        addButton(ax, ay, actW, actH, () => {
          showToast("Buat partai dulu lewat PLAY sebelum menyimpan!");
        });
      }
    }
  });

  const backY = slotStart + (slotH + gap) * 3 + 6;
  const backLabel = app.activeGame ? "KEMBALI KE PERMAINAN" : "KEMBALI KE MENU UTAMA";
  drawFlatButton(left, backY, panelW, 50, backLabel, null, "#FFFFFF", "back", () => {
    app.screen = app.activeGame ? "gameplay" : "menu";
  });
}

// ==================== LAYAR PENGATURAN ====================

function drawSettingsScreen() {
  drawFlatBackground();

  const pad = Math.min(18, w * 0.045);
  const panelW = isDesktopWide() ? Math.min(560, w - pad * 2) : Math.min(460, w - pad * 2);
  const left = (w - panelW) / 2;
  const top = Math.max(24, h * 0.07);

  drawFlatPanel(left, top, panelW, 56, "#FFFFFF", 12, 4);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("PENGATURAN GAME", left + 16, top + 34);

  const items = [
    {
      title: "Efek Suara (SFX)",
      desc: "Suara klik tombol & notifikasi politik",
      val: app.settings.sfx ? "AKTIF" : "MATI",
      active: app.settings.sfx,
      toggle: () => {
        app.settings.sfx = !app.settings.sfx;
        saveStorage();
      }
    },
    {
      title: "Musik Latar (BGM)",
      desc: "Instrumen suasana ruang sidang & kampanye",
      val: app.settings.bgm ? "AKTIF" : "MATI",
      active: app.settings.bgm,
      toggle: () => {
        app.settings.bgm = !app.settings.bgm;
        saveStorage();
        syncAudioSettings();
      }
    },
    {
      title: "Animasi Vektor 2D",
      desc: "Gerakan awan & bendera di latar belakang",
      val: app.settings.animasi ? "AKTIF" : "MATI",
      active: app.settings.animasi,
      toggle: () => {
        app.settings.animasi = !app.settings.animasi;
        saveStorage();
      }
    },
    {
      title: "Kecepatan Simulasi",
      desc: "Tempo pergantian kuartal & penghitungan suara",
      val: app.settings.kecepatan.toUpperCase(),
      active: true,
      toggle: () => {
        const order = ["Lambat", "Normal", "Cepat"];
        const nextIdx = (order.indexOf(app.settings.kecepatan) + 1) % order.length;
        app.settings.kecepatan = order[nextIdx];
        saveStorage();
        scheduleBgmLoop();
      }
    },
    {
      title: "Layar Penuh (Fullscreen)",
      desc: "Sembunyikan bar status browser/webview",
      val: isFullscreenActive() ? "PENUH" : "AKTIFKAN",
      active: isFullscreenActive(),
      toggle: async () => {
        if (isFullscreenActive()) {
          await exitAppFullscreen();
          showToast("Mode layar penuh dinonaktifkan");
        } else {
          const ok = await requestFullAppFullscreen(true);
          showToast(
            ok
              ? "Mode layar penuh diaktifkan"
              : "Fullscreen diblokir browser/webview ini"
          );
        }
      }
    }
  ];

  const startY = top + 66;
  const availSetH = h - startY - 76 - safeBottom;
  const gap = 8;
  const rowH = Math.min(60, Math.floor((availSetH - gap * (items.length - 1)) / items.length));

  items.forEach((it, idx) => {
    const ry = startY + idx * (rowH + gap);
    drawFlatPanel(left, ry, panelW, rowH, "#FFFFFF", 12, 3);

    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 14px system-ui, sans-serif";
    drawFittedText(it.title, left + 14, ry + rowH * 0.43, panelW - 130);

    ctx.fillStyle = "#475569";
    ctx.font = "600 10.5px system-ui, sans-serif";
    drawFittedText(it.desc, left + 14, ry + rowH * 0.74, panelW - 130);

    const togW = 112;
    const togH = 34;
    const tx = left + panelW - togW - 14;
    const ty = ry + (rowH - togH) / 2;

    drawFlatPanel(tx, ty, togW, togH, it.active ? "#34D399" : "#E2E8F0", 8, 2);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 10.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    drawFittedText(it.val, tx + togW / 2, ty + 21, togW - 8);

    addButton(tx, ty, togW, togH, it.toggle);
  });

  const backY = startY + (rowH + gap) * items.length + 8;
  drawFlatButton(left, backY, panelW, 50, "SIMPAN & KEMBALI", null, "#FBBF24", "back", () => {
    app.screen = "menu";
  });
}

// ==================== TOAST & LOOP ====================

function drawToast() {
  if (app.toastTimer <= 0 || !app.toast) return;
  app.toastTimer--;

  const tw = Math.min(340, w - 32);
  const tx = (w - tw) / 2;
  const ty = h - 122;

  drawFlatPanel(tx, ty, tw, 36, "#0F172A", 10, 0);
  ctx.fillStyle = "#FEF08A";
  ctx.font = "800 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(app.toast, w / 2, ty + 22);
}

function renderLoop() {
  animTick++;
  buttons.length = 0;

  if (app.screen === "menu") {
    drawMainMenu();
  } else if (app.screen === "setup") {
    drawPartySetupScreen();
  } else if (app.screen === "saveload") {
    drawSaveLoadScreen();
  } else if (app.screen === "settings") {
    drawSettingsScreen();
  } else if (app.screen === "gameplay") {
    drawGameplayScreen();
  }

  drawToast();
  requestAnimationFrame(renderLoop);
}

canvas.addEventListener("pointerdown", (e) => {
  requestFullAppFullscreen();
  if (app.settings.bgm) ensureAudioContext();
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;

  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
      playClickSound();
      b.onClick();
      break;
    }
  }
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    const g = app.activeGame;
    if (g && g.showNewsModal) {
      g.showNewsModal = false;
      playClickSound();
    } else if (g && g.selectedCadreProfile) {
      g.selectedCadreProfile = null;
      playClickSound();
    } else if (app.showHallOfFame) {
      app.showHallOfFame = false;
      playClickSound();
    }
  }
});

window.addEventListener("resize", resize);
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", resize);
  window.visualViewport.addEventListener("scroll", resize);
}

loadStorage();
syncAudioSettings();
resize();
renderLoop();
