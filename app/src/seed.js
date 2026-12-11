import { DAY, FEE, DAYS, dplus } from './config';

const P = (g, n) => `https://randomuser.me/api/portraits/${g}/${n}.jpg`;
const ago = (m) => Date.now() - m * 6e4;
const plan = (daysLeft, txn) => {
  const end = Date.now() + daysLeft * DAY;
  return { amt: FEE, days: DAYS, start: end - DAYS * DAY, end, txn, method: 'UPI', ref: '', payStatus: 'verified', paidOn: end - DAYS * DAY };
};

export function seed() {
  const M = (id, name, g, pn, biz, ind, loc, desc, services, offer, need, extra = {}) => ({
    id, name, biz, desig: 'Founder', ind, loc, desc, services, offer, need, cat: [],
    img: P(g, pn), email: name.split(' ')[0].toLowerCase() + '@bbc.demo', phone: '+91 90000 0' + (1000 + id),
    status: 'approved', role: 'Member', visible: true, since: String(2022 + (id % 4)), pw: 'demo123',
    plan: plan(120 + id * 20, 'BBCSEED' + id), lastActive: Date.now() - id * 2 * DAY, ...extra,
  });
  const members = [
    M(1, 'Kumaravel', 'men', 32, 'Green Basket Organic Foods', 'Organic Food & Agriculture', 'Coimbatore', 'We supply fresh organic vegetables, fruits, and naturally grown groceries to households and local retailers.', ['Organic vegetable and fruit delivery', 'Weekly family grocery baskets', 'Farm-to-store supply', 'Custom subscription packages'], 'Fresh organic produce and reliable local delivery', 'Apartment communities, grocery stores, and health-conscious households', { email: 'member@bbc.demo', cat: [{ id: 1, n: 'Weekly family basket', d: 'Seasonal vegetables and fruits delivered every week.', c: 'Groceries', p: '₹899' }] }),
    M(2, 'Pugazhendi', 'men', 45, 'Thanjai Heritage Catering', 'Food & Catering', 'Thanjavur', 'Traditional South Indian catering for family functions, weddings, and corporate gatherings.', ['Wedding and reception catering', 'Small-party food packages', 'Corporate lunch catering'], 'Freshly prepared traditional meals and event catering', 'Event planners, wedding halls, offices, and families'),
    M(3, 'Priya', 'women', 44, 'Kovai CleanCare Services', 'Cleaning & Facility Services', 'Coimbatore', 'We help homes, offices, and commercial spaces stay clean through scheduled and one-time cleaning.', ['Home deep cleaning', 'Office cleaning', 'Move-in and move-out cleaning'], 'Professional cleaning with flexible schedules', 'Apartment associations, offices, landlords, and retail stores'),
    M(4, 'Lakshmi', 'women', 65, 'Madurai Wedding Moments', 'Events & Photography', 'Madurai', 'We capture meaningful celebrations and help families plan memorable weddings and special events.', ['Wedding photography', 'Engagement and family shoots', 'Event decoration coordination'], 'Event photography and celebration planning support', 'Wedding planners, banquet halls, families, and event venues'),
    M(5, 'Raj', 'men', 52, 'Nellai HomeStyle Interiors', 'Home Interiors & Furnishing', 'Tirunelveli', 'Practical interior styling, furnishings, and décor for living spaces.', ['Room styling consultations', 'Curtains and blinds', 'Home décor packages'], 'Affordable home styling and furnishing solutions', 'Homeowners, property developers, rental hosts, and furniture shops'),
    M(6, 'Srinivasan', 'men', 61, 'Salem Stitch & Style', 'Tailoring & Apparel', 'Salem', 'Custom tailoring and alterations for everyday wear, uniforms, and special occasions.', ['Custom blouse stitching', 'Alterations and repairs', 'School and office uniforms'], 'Made-to-measure clothing and dependable alterations', 'Schools, boutiques, uniform suppliers, and local families'),
    M(7, 'Kavitha', 'women', 33, 'Erode Bloom Landscaping', 'Gardening & Landscaping', 'Erode', 'We design and maintain attractive green spaces for homes, offices, and small commercial properties.', ['Garden design and setup', 'Lawn and plant maintenance', 'Terrace gardens'], 'Garden setup and regular plant-care services', 'Homeowners, schools, resorts, offices, and property managers'),
    M(8, 'Venmathi', 'women', 21, 'Trichy Care Mobility', 'Vehicle Care & Maintenance', 'Tiruchirappalli', 'Convenient vehicle cleaning and routine care for individual and small-business customers.', ['Car and two-wheeler washing', 'Interior cleaning', 'Fleet cleaning plans'], 'Convenient vehicle cleaning and care packages', 'Apartment communities, taxi operators, used-car dealers, and offices'),
    M(9, 'Jothi', 'women', 12, 'Vellore Little Steps', 'Childcare & Learning', 'Vellore', 'Activity-based early learning and supervised childcare in a welcoming environment.', ['Early-learning activity sessions', 'After-school supervision', 'Weekend creative workshops'], 'Child-friendly learning and supervised activities', 'Parents, working families, schools, and community groups'),
    M(10, 'Prakash', 'men', 78, 'Kanchi PureCotton Textiles', 'Textiles & Handloom', 'Kanchipuram', 'Quality traditional textiles, cotton clothing, and gift-ready fabric products.', ['Cotton clothing retail', 'Traditional saree selection', 'Bulk textile orders'], 'Traditional textiles and curated fabric gift packages', 'Boutiques, gift shops, wedding shoppers, and retail resellers'),
  ];
  members.push({
    id: 100, name: 'BBC Skin Team', biz: 'Beyond Business Community', desig: 'BBC Skin Administrator', ind: 'Consulting', loc: 'Puducherry',
    desc: 'Official BBC Skin administration. We publish announcements and events, approve registrations and keep the community useful and respectful.',
    services: ['Community management', 'Official events', 'Member support'], offer: 'A trusted network for business owners', need: '', cat: [],
    img: '', email: 'admin@bbc.demo', phone: '', status: 'approved', role: 'BBC Skin Admin', visible: false, since: '2022', pw: 'admin123',
  });

  return {
    v: 1, session: null, members,
    msgs: [
      { id: 21, by: 2, ts: ago(7300), ty: 'Message', tx: 'Good morning BBC family! Reminder that the community guidelines are pinned above.' },
      { id: 22, by: 9, ts: ago(5700), ty: 'Opportunity', tx: 'We have two free slots for website audits this month for BBC members. Mention me if interested.' },
      { id: 23, by: 8, ts: ago(4400), ty: 'Message', tx: 'GST due dates are coming up. I will share a simple checklist in Learning.' },
      { id: 1, by: 2, ts: ago(1500), ty: 'Message', tx: 'Welcome everyone! Please introduce yourself and your business here.' },
      { id: 2, by: 3, ts: ago(1490), ty: 'Message', tx: 'Hello all, I help growing firms with strategy and funding readiness.', rp: 1 },
      { id: 3, by: 5, ts: ago(300), ty: 'Opportunity', tx: 'Looking for retail brands to pilot our compostable mailers. Small first order, long-term supply.', re: { '👍': [2, 3, 8], '🙏': [1] } },
      { id: 4, by: 1, ts: ago(280), ty: 'Message', tx: '@Raj we have three stores and would like to try these. Can you share a price list?', rp: 3 },
      { id: 5, by: 4, ts: ago(90), ty: 'Opportunity', tx: 'Cold-chain capacity available from Chennai port for Gulf exports. Please mention me for rates.' },
      { id: 7, by: 2, ts: ago(30), ty: 'Activity', tx: 'We are hosting a free branding clinic next Friday for BBC members.' },
      { id: 8, by: 10, ts: ago(12), ty: 'Message', tx: 'Happy to supply fabric for any of the new brands joining. 🙌' },
    ],
    anns: [
      { id: 1, t: 'Business Growth Workshop', b: 'A practical session on growing your business online. Register from the Events tab.', d: dplus(-2), status: 'published' },
      { id: 2, t: 'Community guidelines', b: 'Please be respectful and share only useful, relevant information with fellow members. All conversation happens in the common community chat.', d: dplus(-9), status: 'published' },
      { id: 3, t: 'Draft: Annual meet plan', b: 'Not yet published.', d: dplus(-1), status: 'draft' },
    ],
    events: [
      { id: 1, t: 'Networking Meet', date: dplus(7), time: '10:00', loc: 'City Business Center, Puducherry', mode: 'In person', desc: 'An evening to meet fellow members, share what you do and find partners.', status: 'published', regs: [2, 3, 8] },
      { id: 2, t: 'Digital Marketing Workshop', date: dplus(14), time: '14:00', loc: 'Online (link shared after registration)', mode: 'Online', desc: 'A practical walkthrough of low-cost marketing channels.', status: 'published', regs: [4, 9] },
      { id: 3, t: 'Business Expo 2027', date: dplus(30), time: '10:00', loc: 'Convention Center, Chennai', mode: 'In person', desc: 'The annual showcase of member businesses with talks and stalls.', status: 'published', regs: [] },
      { id: 4, t: 'Startup Pitch Evening', date: dplus(-20), time: '18:00', loc: 'Hub 21, Puducherry', mode: 'In person', desc: 'Members pitched ideas to a panel of mentors.', status: 'published', regs: [1, 10] },
    ],
    res: [
      { id: 1, t: 'Digital Marketing Basics', ty: 'Article', cat: 'Marketing', d: 'Choosing channels, budgeting and measuring results.', status: 'published' },
      { id: 2, t: 'Five Levers of Growth', ty: 'Video', cat: 'Growth', d: 'A 12-minute talk on growing a small business.', status: 'published' },
      { id: 3, t: 'Leadership for Small Teams', ty: 'Course', cat: 'Leadership', d: 'Four short lessons on leading with clarity.', status: 'published' },
      { id: 4, t: 'GST and Invoicing Checklist', ty: 'Article', cat: 'Finance', d: 'A simple checklist to stay compliant.', status: 'published' },
    ],
    notifs: [
      { id: 1, ty: 'approval', t: 'Welcome to BBC', x: 'Your registration was approved by BBC Skin.', ts: ago(2000), read: false },
      { id: 2, ty: 'ann', t: 'New announcement', x: 'Business Growth Workshop', ts: ago(1500), read: false },
      { id: 3, ty: 'event', t: 'Event reminder', x: 'Networking Meet is coming up soon.', ts: ago(600), read: false },
    ],
    payments: members.filter((m) => m.plan).map((m) => ({ id: 'PAY' + m.plan.txn, memberId: m.id, type: 'Membership', txn: m.plan.txn, method: m.plan.method, amt: m.plan.amt, paidOn: m.plan.paidOn, status: 'verified' })),
    log: [],
    pref: { ann: true, events: true, msgs: true },
  };
}
