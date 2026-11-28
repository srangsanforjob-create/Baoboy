// สินค้า + การจับคำใกล้เคียง (รองรับพิมพ์เล็ก/ใหญ่ การเว้นวรรค และรูปแบบการพิมพ์ที่ยืดหยุ่น)
const CATS = {
  d: 'Draft Beer (เบียร์สด)',
  amenity: 'Amenity (อุปกรณ์เสริม / CO2)',
  install: 'Install (อุปกรณ์ติดตั้ง)',
  posm: 'POSM (สื่อส่งเสริมการขาย)',
  otheralc: 'OtherALC (เครื่องดื่ม ALC อื่นๆ)',
  b: 'Bottle/Cans Beer',
};

const P = [
  // Draft Beer (เบียร์สด) — หมวด d (0..2)
  ['GTD LAGER 20L', 'd', 'l lager เบียร์สด ลาเกอร์ 20l'],
  ['GTD ROSE 20L', 'd', 'r rose โรเซ่ โรเซ เบียร์สด 20l'],
  ['GTD DUNKEL', 'd', 'd dunkel ดังเคล ดันเคล เบียร์สด'],

  // Amenity (อุปกรณ์เสริม / CO2) — หมวด amenity (3..9)
  ['แก้ว (Mug)', 'amenity', 'm mug แก้ว มัค'],
  ['แก้ว (Pint)', 'amenity', 'p pint แก้ว พายน์ ไพน์'],
  ['เหยือก (Jug)', 'amenity', 'j jug เหยือก'],
  ['ทาวเวอร์ (Tower)', 'amenity', 't tower ทาวเวอร์'],
  ['CO2', 'amenity', 'co co2 คาร์บอน'],
  ['ถังน้ำแข็ง', 'amenity', 'ice ถังน้ำแข็ง น้ำแข็ง'],
  ['ที่รองแก้ว', 'amenity', 'coast coaster ที่รองแก้ว'],

  // Install (อุปกรณ์ติดตั้ง) — หมวด install (10..15)
  ['Hoshizaki 40L', 'install', 'h40l hoshizaki 40 โฮชิซากิ 40'],
  ['Hoshizaki 90L', 'install', 'h90 hoshizaki 90 โฮชิซากิ 90'],
  ['Hoshizaki 120L', 'install', 'h120 hoshizaki 120 โฮชิซากิ 120'],
  ['Celli', 'install', 'celli เซลลี่'],
  ['Standless Counter', 'install', 'sct counter เคาน์เตอร์ สแตนเลส'],
  ['Standless Table', 'install', 'table โต๊ะ สแตนเลส'],

  // POSM (สื่อส่งเสริมการขาย) — หมวด posm (16..26)
  ['A-Stand', 'posm', 'ast a-stand astand เอสแตนด์'],
  ['LED Signage A2 แนวตั้ง', 'posm', 'leda2v a2 แนวตั้ง led a2'],
  ['LED Signage A2 แนวนอน', 'posm', 'leda2l a2 แนวนอน led a2'],
  ['LED Signage A3 แนวตั้ง', 'posm', 'leda3v a3 แนวตั้ง led a3'],
  ['LED Signage A3 แนวนอน', 'posm', 'leda3l a3 แนวนอน led a3'],
  ['LED Signage A4 แนวตั้ง', 'posm', 'leda4v a4 แนวตั้ง led a4'],
  ['LED Signage A4 แนวนอน', 'posm', 'leda4l a4 แนวนอน led a4'],
  ['อะคริลิกตั้งโต๊ะ A5', 'posm', 'acla5 a5 อะคริลิก a5'],
  ['อะคริลิกตั้งโต๊ะ A6', 'posm', 'acla6 a6 อะคริลิก a6'],
  ['ตัวหนีบเมนู / Menu Holder', 'posm', 'mhd menu holder ตัวหนีบเมนู เมนูโฮลเดอร์'],
  ['Standee', 'posm', 'std standee สแตนดี้'],

  // OtherALC (เครื่องดื่ม ALC อื่นๆ) (27..36)
  ['Galaxy แบน 350ml', 'otheralc', 'galf galaxy แบน 350ml กาแลคซี่'],
  ['Galaxy กลม 700ml', 'otheralc', 'galr galaxy กลม 700ml กาแลคซี่'],
  ['Tendo 360ml', 'otheralc', 'tend3 tendo 360ml เท็นโด เทนโด'],
  ['Tendo 700ml', 'otheralc', 'tend7 tendo 700ml เท็นโด เทนโด'],
  ['Kacha 375ml', 'otheralc', 'kach kacha 375ml คาชา บ๊วย'],
  ['Soju โยเกิร์ต', 'otheralc', 'sojy soju โยเกิร์ต โซจู'],
  ['Soju พีช', 'otheralc', 'sojp soju พีช โซจู'],
  ['Soju องุ่น', 'otheralc', 'sojg soju องุ่น โซจู'],
  ['Soju เกรปฟรุ๊ต', 'otheralc', 'sojf soju เกรปฟรุ๊ต โซจู'],
  ['Soju สตรอเบอรี่', 'otheralc', 'sojs soju สตรอเบอรี่ โซจู'],

  // Bottle/Cans Beer (37..45)
  ['CARABAO LAGER bottle 620ml', 'b', 'lb carabao lager bottle 620ml ลาเกอร์ ขวด'],
  ['CARABAO DUNKEL bottle 620ml', 'b', 'db carabao dunkel bottle 620ml ดังเคล ขวด'],
  ['CARABAO LAGER can 490ml', 'b', 'lc carabao lager can 490ml ลาเกอร์ กระป๋อง'],
  ['CARABAO DUNKEL can 490ml', 'b', 'dc carabao dunkel can 490ml ดังเคล กระป๋อง'],
  ['TAWANDANG WEIZEN can 490ml', 'b', 'wc tawandang weizen can 490ml ไวเซ่น กระป๋อง'],
  ['TAWANDANG ROSE can 490ml', 'b', 'rc tawandang rose can 490ml โรเซ่ กระป๋อง'],
  ['TAWANDANG IPA can 490ml', 'b', 'ipac tawandang ipa can 490ml ไอพีเอ กระป๋อง'],
  ['PATTAYA 320ml / PHUKET 320ml', 'b', 'ptyb pattaya 320ml phuket 320ml พัทยา ภูเก็ต 320'],
  ['PATTAYA 490ml / PHUKET 490ml', 'b', 'ptyc pattaya 490ml phuket 490ml พัทยา ภูเก็ต 490'],
];

const PT = P.map((p) => (p[0] + ' ' + p[2]).toLowerCase().split(/\s+/));
const ST = {
  order: 'order', ออเดอร์: 'order', ออเดอ: 'order',
  done: 'done', เสร็จ: 'done', ส่งแล้ว: 'done', จัดส่ง: 'done',
  paid: 'paid', จ่ายแล้ว: 'paid', ชำระ: 'paid', ชำระแล้ว: 'paid',
  bill: 'delivery',
};

const CODE_MAP = {
  // Draft Beer (d)
  l: 0,
  r: 1,
  d: 2,

  // Amenity
  m: 3,
  mug: 3,
  แก้ว: 3,
  p: 4,
  pint: 4,
  j: 5,
  jug: 5,
  เหยือก: 5,
  t: 6,
  tower: 6,
  ทาวเวอร์: 6,
  co: 7,
  co2: 7,
  ice: 8,
  coast: 9,
  coaster: 9,

  // Install
  h40l: 10,
  hoshizaki40: 10,
  h90: 11,
  hoshizaki90: 11,
  h120: 12,
  hoshizaki120: 12,
  celli: 13,
  sct: 14,
  counter: 14,
  table: 15,

  // POSM
  ast: 16,
  'a-stand': 16,
  astand: 16,
  leda2v: 17,
  leda2l: 18,
  leda3v: 19,
  leda3l: 20,
  leda4v: 21,
  leda4l: 22,
  acla5: 23,
  a5: 23,
  acla6: 24,
  a6: 24,
  mhd: 25,
  menuholder: 25,
  std: 26,
  standee: 26,

  // OtherALC
  galf: 27,
  galr: 28,
  tend3: 29,
  tend7: 30,
  kach: 31,
  sojy: 32,
  sojp: 33,
  sojg: 34,
  sojf: 35,
  sojs: 36,

  // Bottle/Cans Beer
  lb: 37,
  db: 38,
  lc: 39,
  dc: 40,
  wc: 41,
  rc: 42,
  ipac: 43,
  ptyb: 44,
  ptyc: 45,
};

function lev(a, b) {
  const m = [];
  for (let i = 0; i <= a.length; i++) m[i] = [i];
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return m[a.length][b.length];
}

function sim(q, t) {
  if (q === t) return 1;
  if (q.length >= 3 && t.startsWith(q)) return 0.9;
  if (q.length >= 4 && t.includes(q)) return 0.75;
  const d = lev(q, t);
  if (q.length >= 5 && d <= 1) return 0.7;
  if (q.length >= 7 && d <= 2) return 0.55;
  return 0;
}

// ฟังก์ชันจับคู่สินค้า (รองรับรหัสย่อทุกหมวด และคำว่า support/แถม แบบไม่สนตัวพิมพ์เล็กใหญ่)
function match(raw) {
  let cleanRaw = String(raw || '').toLowerCase().trim();
  let isSupport = false;

  if (cleanRaw.startsWith('support') || cleanRaw.startsWith('sup') || cleanRaw.startsWith('แถม')) {
    isSupport = true;
    cleanRaw = cleanRaw.replace(/^(support|sup|แถม)\s*/i, '').trim();
  }

  const r = cleanRaw;
  if (!r) return { pid: null, c: [], isSupport };

  const normalized = r.replace(/\s+/g, '');
  const code = CODE_MAP[r] !== undefined ? CODE_MAP[r] : CODE_MAP[normalized];
  if (code !== undefined) return { pid: code, c: [], isSupport };

  const qs = r.split(/\s+/).filter(Boolean);
  if (!qs.length) return { pid: null, c: [], isSupport };

  const sc = PT.map((ts, i) => [
    i,
    qs.reduce((a, q) => a + Math.max(...ts.map((t) => sim(q, t))), 0) / qs.length,
  ])
    .filter((x) => x[1] >= 0.55)
    .sort((a, b) => b[1] - a[1]);

  if (!sc.length) return { pid: null, c: [], isSupport };
  if (sc[0][1] >= 0.9 && (sc.length === 1 || sc[1][1] < sc[0][1] - 0.15)) {
    return { pid: sc[0][0], c: [], isSupport };
  }
  return { pid: null, c: sc.slice(0, 5).map((x) => x[0]), isSupport };
}

// ฟังก์ชันแยกข้อความออเดอร์ (รองรับทั้งรูปแบบวันเดี่ยว และรูปแบบ วว/ดด/ปป เช่น 15/11/26)
function parse(text) {
  if (typeof text !== 'string') return null;
  const toks = text.trim().split(/\s+/).filter(Boolean);
  if (toks.length === 0) return null;

  let day = null;
  let customYm = null;
  const startIndex = 1;

  const dateMatch = toks[0].match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (dateMatch) {
    day = +dateMatch[1];
    const m = +dateMatch[2];
    let y = +dateMatch[3];
    if (y < 100) y += 2000;
    if (day < 1 || day > 31 || m < 1 || m > 12) return null;
    customYm = `${y}-${String(m).padStart(2, '0')}`;
  } else if (/^\d{1,2}$/.test(toks[0])) {
    day = +toks[0];
    if (day < 1 || day > 31) return null;
  } else {
    return null;
  }

  let status = 'order';
  const lastToken = toks[toks.length - 1].toLowerCase();

  if (lastToken === 'paid') {
    status = 'paid';
    toks.pop();
  } else if (lastToken === 'bill') {
    status = 'delivery';
    toks.pop();
  }

  const rest = [];
  toks.slice(startIndex).forEach((t) => {
    const l = t.toLowerCase();
    if (ST[l]) {
      status = ST[l];
    } else {
      rest.push(t);
    }
  });

  const items = [];
  let q = [];
  let supportPrefix = false;

  const pushItem = (rawTokens, qty) => {
    const joined = rawTokens.join(' ').trim();
    if (!joined) return;
    const finalRaw = supportPrefix ? `แถม ${joined}` : joined;
    items.push({ raw: finalRaw, q: qty });
    supportPrefix = false;
  };

  for (const t of rest) {
    const tl = t.toLowerCase();
    if (tl === 'แถม' || tl === 'support' || tl === 'sup') {
      if (q.length) {
        pushItem(q, 1);
        q = [];
      }
      supportPrefix = true;
      continue;
    }

    const isKnownCode = Boolean(CODE_MAP[tl] !== undefined || CODE_MAP[tl.replace(/\s+/g, '')] !== undefined);
    const attachedQtyMatch = !isKnownCode && t.match(/^([A-Za-zก-๙.-]+?)(\d+)$/);

    if (attachedQtyMatch) {
      q.push(attachedQtyMatch[1]);
      pushItem(q, +attachedQtyMatch[2]);
      q = [];
    } else if (/^\d+$/.test(t)) {
      if (q.length) {
        pushItem(q, +t);
        q = [];
      }
    } else {
      q.push(t);
    }
  }
  if (q.length) pushItem(q, 1);
  if (!items.length) return null;

  items.forEach((it) => {
    const matched = match(it.raw);
    it.pid = matched.pid;
    it.c = matched.c;
    it.isSupport = matched.isSupport;
  });

  return { day, ym: customYm, status, items };
}

module.exports = { CATS, P, parse, match };
