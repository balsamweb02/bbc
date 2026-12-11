// ---- Membership rules (single place). A real backend must repeat these server-side. ----
export const FEE = 3000;            // ₹ per year
export const DAYS = 365;            // plan length
export const DAY = 864e5;
export const PLAN_NAME = 'BBC Annual Membership';
export const REMIND_DAYS = 10;      // in-app reminder before expiry
export const LEAST_DAYS = 15;       // no activity for this long = "Least active"
export const UPI_ID = 'bbcskin@upi';

export const IND = ['Retail','Sales','Developer','Designer','Technology','Marketing','Consulting','Finance','Education','Healthcare','Real Estate','Trading','Freelancer','Manufacturing','Logistics','Food & Catering','Organic Food & Agriculture','Tailoring & Apparel','Textiles & Handloom','Home Interiors & Furnishing','Cleaning & Facility Services','Events & Photography','Gardening & Landscaping','Vehicle Care & Maintenance','Childcare & Learning','Other'];
export const BANKS = ['State Bank of India','HDFC Bank','ICICI Bank','Axis Bank','Indian Bank','Canara Bank','Indian Overseas Bank','Other bank'];

export const PLAN_FEAT = [
  ['chatbubbles', 'Community chat', 'Shared community chat with photos and @mentions'],
  ['people', 'Member directory', 'Find and view every BBC member by industry and location'],
  ['bag-handle', 'Business profile & catalogue', 'Your own business profile and product / service catalogue'],
  ['shield-checkmark', 'Verified member badge', '“BBC verified member” tag on your profile'],
  ['calendar', 'Events', 'Register for official BBC events and meets'],
  ['book', 'Learning hub', 'Articles, videos and short courses'],
  ['megaphone', 'Announcements & opportunities', 'Official updates and business opportunities from BBC Skin'],
  ['notifications', 'Alerts & reminders', 'In-app alerts, event reminders and plan-expiry reminders'],
];

export const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const p2 = (n) => String(n).padStart(2, '0');
export const ymd = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
export const today = () => ymd(new Date());
export const dplus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
export const fmtDate = (ts) => { const d = new Date(ts); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
export const fmtTime = (ts) => { const d = new Date(ts); let h = d.getHours(); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + ':' + p2(d.getMinutes()) + ' ' + ap; };
export const fmtDT = (ts) => { const d = new Date(ts); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + fmtTime(ts); };
export const dayLabel = (ds) => { const d = new Date(ds + 'T00:00'); return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
export const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
