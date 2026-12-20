/**
 * A tiny local stand-in for the Blanket Run API, written by reading the Lambda handlers
 * in blanket-run-backend.zip. It mirrors their routes, role checks, validation messages,
 * response shapes and status codes (including the atomic "claim" rule), so the frontend's
 * real service code can be exercised without AWS.
 *
 * It is NOT the real backend. Passing against it proves the frontend sends/reads the
 * shapes the Lambda code expects; it does not prove the deployed AWS stack works.
 */
type Json = Record<string, any>;
const ROLES = ['collection_centre', 'shelter', 'volunteer'];
const CATEGORIES = ['Winter Clothing', 'Bedding', 'Food Essentials', 'Hygiene Essentials', 'Daily Essentials', 'Other'];
const URGENCIES = ['Critical', 'High', 'Medium', 'Normal'];
const STAGES = ['Pickup Claimed', 'Items Collected', 'In Transit', 'Delivered', 'Receipt Confirmed'];

class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

export function startFakeBackend() {
  const users = new Map<string, Json>(); const byEmail = new Map<string, string>();
  const inventory = new Map<string, Json>(); const requests = new Map<string, Json>();
  const pickups = new Map<string, Json>(); const deliveries = new Map<string, Json>();
  const seen: { method: string; path: string; auth: string | null; body: Json | null }[] = [];
  let n = 0; const id = (p: string) => `${p}-${(++n).toString(16).toUpperCase().padStart(6, '0')}`;
  const today = () => new Date().toISOString().slice(0, 10);
  const now = () => new Date().toISOString().replace('T', ' ').slice(0, 16);

  const normName = (s: string) => { let c = s.trim().toLowerCase().replace(/\s+/g, ' '); const w = c.split(' '); const l = w[w.length - 1];
    if (l.length > 3 && l.endsWith('s') && !l.endsWith('ss')) w[w.length - 1] = l.slice(0, -1); return w.join(' '); };
  const itemKey = (name: string, unit: string) => `${normName(name)}::${unit.trim().toLowerCase().replace(/\s+/g, ' ')}`;
  const whole = (v: any, f: string) => { if (typeof v === 'boolean' || !Number.isInteger(Number(v)) || Number(v) <= 0) throw new ApiError(400, `${f} must be a whole number above 0.`); return Number(v); };
  const text = (b: Json, f: string, req = false, label?: string) => { const v = b[f]; if (v == null || String(v).trim() === '') { if (req) throw new ApiError(400, `${label || f} is required.`); return undefined; } return String(v).trim(); };
  const choice = (v: any, allowed: string[], label: string) => { if (!allowed.includes(v)) throw new ApiError(400, `Unknown ${label}.`); return v; };

  const invView = (i: Json) => { const a = i.allocatedQuantity, q = i.quantity; return { ...i, status: a === 0 ? 'Available' : a >= q ? 'Fully Allocated' : 'Partially Allocated' }; };
  const reqView = (r: Json) => { const a = r.quantityAllocated, rem = r.remainingQuantity; return { ...r, fulfilmentStatus: a === 0 ? 'Pending' : rem === 0 ? 'Fulfilled' : 'Partially Fulfilled' }; };

  function caller(req: Request, requiresAuth = true) {
    const h = req.headers.get('authorization');
    if (!h) throw new ApiError(401, 'Unauthorized');       // API Gateway authorizer: bare "Unauthorized"
    const tok = h.replace(/^Bearer /, '');
    const u = users.get(tok.replace(/^tok-/, ''));
    if (!u) throw new ApiError(401, 'Unauthorized');
    return u;
  }
  const need = (u: Json, ...roles: string[]) => { if (!roles.includes(u.role)) throw new ApiError(403, 'Your role cannot do this.'); return u; };
  const userView = (p: Json) => ({ id: p.userId, fullName: p.fullName, email: p.email, role: p.role, organizationName: p.organizationName, location: p.location, contactNumber: p.contactNumber, joinedDate: p.joinedDate });

  async function route(req: Request): Promise<[number, any]> {
    const url = new URL(req.url); const path = url.pathname.replace(/^\/prod/, ''); const m = req.method;
    const body: Json = ['POST', 'PATCH'].includes(m) ? await req.json().catch(() => ({})) : {};
    let mt: RegExpMatchArray | null;

    if (m === 'POST' && path === '/auth/signup') {
      const full = text(body, 'fullName', true, 'Full name'); const email = text(body, 'email', true, 'Email')!.toLowerCase();
      const pw = body.password || ''; const loc = text(body, 'location', true, 'Location'); const phone = text(body, 'contactNumber', true, 'Contact number');
      if (!ROLES.includes(body.role)) throw new ApiError(400, 'Please choose a valid role.');
      if (pw.length < 8 || !/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/[0-9]/.test(pw)) throw new ApiError(400, 'Password needs 8+ characters with upper case, lower case and a number.');
      if (byEmail.has(email)) throw new ApiError(409, 'This email is already registered.');
      const uid = id('usr'); const p: Json = { userId: uid, fullName: full, email, role: body.role, location: loc, contactNumber: phone, joinedDate: today(), pw };
      const org = text(body, 'organizationName'); if (org) p.organizationName = org;
      users.set(uid, p); byEmail.set(email, uid); return [201, { user: userView(p), idToken: `tok-${uid}` }];
    }
    if (m === 'POST' && path === '/auth/login') {
      const uid = byEmail.get(String(body.email || '').toLowerCase()); const p = uid && users.get(uid);
      if (!p || p.pw !== body.password) throw new ApiError(401, 'Incorrect email or password.');
      return [200, { user: userView(p), idToken: `tok-${uid}` }];
    }
    if (m === 'POST' && path === '/auth/forgot-password') return [200, { message: 'If an account matches this email, a verification code has been sent.' }];

    const u = caller(req);
    if (path === '/inventory' && m === 'GET') { need(u, 'collection_centre'); return [200, [...inventory.values()].filter(i => i.centreId === u.userId).map(invView)]; }
    if (path === '/inventory' && m === 'POST') {
      need(u, 'collection_centre'); const name = text(body, 'itemName', true, 'Item name')!; const unit = text(body, 'unit', true, 'Unit')!;
      const qty = whole(body.quantity, 'Quantity'); const cat = choice(body.category, CATEGORIES, 'category');
      const it: Json = { id: id('DON'), centreId: u.userId, centreName: u.organizationName || u.fullName, itemKey: itemKey(name, unit), itemName: name, unit, category: cat,
        isCustomItem: !!body.isCustomItem, quantity: qty, allocatedQuantity: 0, remainingQuantity: qty, dateAdded: body.dateAdded || today() };
      for (const f of ['condition', 'description', 'size', 'expiryDate', 'notes']) { const v = text(body, f); if (v) it[f] = v; }
      inventory.set(it.id, it); return [201, invView(it)];
    }
    if ((mt = path.match(/^\/inventory\/([^/]+)$/)) && m === 'PATCH') {
      need(u, 'collection_centre'); const it = inventory.get(mt[1]); if (!it) throw new ApiError(404, 'Inventory batch not found.');
      if (it.centreId !== u.userId) throw new ApiError(403, 'This batch belongs to another centre.');
      if ('quantity' in body) { const q = whole(body.quantity, 'Quantity'); if (q < it.allocatedQuantity) throw new ApiError(400, `Quantity cannot be lower than already allocated stock (${it.allocatedQuantity} ${it.unit}).`); it.quantity = q; it.remainingQuantity = q - it.allocatedQuantity; }
      return [200, invView(it)];
    }
    if (path === '/shelters/requests' && m === 'GET') { need(u, 'shelter', 'collection_centre'); return [200, [...requests.values()].filter(r => u.role === 'shelter' ? r.shelterId === u.userId : true).map(reqView)]; }
    if (path === '/shelters/requests' && m === 'POST') {
      need(u, 'shelter'); const name = text(body, 'itemName', true, 'Item name')!; const unit = text(body, 'unit', true, 'Unit')!; const qty = whole(body.quantityRequired, 'Quantity required');
      const r: Json = { id: id('REQ'), shelterId: u.userId, shelterName: u.organizationName || u.fullName, itemKey: itemKey(name, unit), itemName: name, unit, category: choice(body.category, CATEGORIES, 'category'),
        isCustomItem: !!body.isCustomItem, quantityRequired: qty, quantityAllocated: 0, remainingQuantity: qty, urgency: choice(body.urgency, URGENCIES, 'urgency'),
        requiredDate: text(body, 'requiredDate', true, 'Required date'), requestDate: today(), location: text(body, 'location', true, 'Location') };
      for (const f of ['specifications', 'size', 'notes']) { const v = text(body, f); if (v) r[f] = v; }
      requests.set(r.id, r); return [201, reqView(r)];
    }
    if (path === '/allocations/suggestions' && m === 'GET') {
      need(u, 'collection_centre'); const stock = [...inventory.values()].filter(i => i.centreId === u.userId); const out: Json[] = [], unmatched: Json[] = [];
      for (const r of [...requests.values()].filter(r => r.remainingQuantity > 0)) {
        const match = stock.filter(s => s.itemKey === r.itemKey && s.remainingQuantity > 0).sort((a, b) => b.remainingQuantity - a.remainingQuantity)[0];
        if (match) { const q = Math.min(r.remainingQuantity, match.remainingQuantity);
          out.push({ id: `SUG-${r.id}-${match.id}`, requestId: r.id, shelterId: r.shelterId, shelterName: r.shelterName, itemKey: r.itemKey, itemName: r.itemName, category: r.category, unit: r.unit,
            quantityRequired: r.quantityRequired, quantityAlreadyAllocated: r.quantityAllocated, remainingShelterNeed: r.remainingQuantity, urgency: r.urgency, sourceInventoryId: match.id,
            sourceCentreName: u.organizationName || u.fullName, availableMatchingStock: match.remainingQuantity, suggestedAllocation: q, remainingCentreInventory: match.remainingQuantity - q, matchScoreNote: 'Exact item and unit match' }); }
        else unmatched.push({ requestId: r.id, shelterName: r.shelterName, itemName: r.itemName, category: r.category, remainingShelterNeed: r.remainingQuantity, unit: r.unit, urgency: r.urgency, reason: 'no_matching_item' });
      }
      return [200, { suggestions: out, unmatched }];
    }
    if (path === '/allocations' && m === 'POST') {
      need(u, 'collection_centre'); const qty = whole(body.quantity, 'Quantity'); const rid = text(body, 'requestId', true, 'requestId')!; const iid = text(body, 'inventoryId', true, 'inventoryId')!;
      const inv = inventory.get(iid), rq = requests.get(rid); if (!inv || !rq) throw new ApiError(404, 'Request or inventory batch not found.');
      if (inv.centreId !== u.userId) throw new ApiError(403, 'This inventory batch belongs to another centre.');
      if (rq.itemKey !== inv.itemKey || (body.itemKey && body.itemKey !== inv.itemKey)) throw new ApiError(409, 'Item or unit mismatch between the request and the inventory batch.');
      if (inv.remainingQuantity < qty || rq.remainingQuantity < qty) throw new ApiError(409, 'Available stock changed. Please refresh allocations.');
      inv.allocatedQuantity += qty; inv.remainingQuantity -= qty; rq.quantityAllocated += qty; rq.remainingQuantity -= qty;   // atomic: single-threaded
      const pk: Json = { id: id('PKP'), inventoryId: iid, requestId: rid, collectionCentreId: u.userId, collectionCentreName: inv.centreName, collectionAddress: u.location, shelterId: rq.shelterId, shelterName: rq.shelterName,
        shelterAddress: rq.location, location: 'A → B', itemKey: inv.itemKey, itemName: rq.itemName, unit: rq.unit, category: rq.category, quantity: qty, urgency: rq.urgency, pickupDeadline: rq.requiredDate + 'T18:00:00', status: 'Available', estimatedDistanceKm: 5 };
      pickups.set(pk.id, pk); return [201, { message: 'Allocation created', pickup: pk }];
    }
    if (path === '/pickups' && m === 'GET') {
      need(u, ...ROLES); const all = [...pickups.values()];
      const list = u.role === 'collection_centre' ? all.filter(p => p.collectionCentreId === u.userId) : u.role === 'shelter' ? all.filter(p => p.shelterId === u.userId) : all.filter(p => p.status === 'Available' || p.claimedById === u.userId);
      return [200, list];
    }
    if ((mt = path.match(/^\/pickups\/([^/]+)\/claim$/)) && m === 'POST') {
      need(u, 'volunteer'); const pk = pickups.get(mt[1]); if (!pk) throw new ApiError(404, 'This pickup is no longer available.');
      const taken = 'This pickup has already been claimed by another volunteer.';
      await new Promise(r => setTimeout(r, 15));            // widen the race window, like real network/DB latency
      if (pk.status !== 'Available') throw new ApiError(409, taken);   // conditional write: status = Available
      pk.status = 'Claimed'; pk.claimedById = u.userId; pk.claimedByName = u.fullName;
      const tl: Json[] = STAGES.map(s => ({ stage: s, timestamp: null })); tl[0] = { stage: STAGES[0], timestamp: now(), actor: u.fullName, note: `Claimed assignment ${pk.id}` };
      const d: Json = { id: id('DEL'), pickupId: pk.id, collectionCentreName: pk.collectionCentreName, collectionAddress: pk.collectionAddress, shelterId: pk.shelterId, shelterName: pk.shelterName, shelterAddress: pk.shelterAddress,
        volunteerId: u.userId, volunteerName: u.fullName, volunteerPhone: u.contactNumber, itemKey: pk.itemKey, itemName: pk.itemName, unit: pk.unit, category: pk.category, quantity: pk.quantity, currentStage: STAGES[0], estimatedArrival: 'Pending pickup', timeline: tl };
      deliveries.set(d.id, d); return [200, { pickup: pk, delivery: d }];
    }
    if (path === '/deliveries/my' && m === 'GET') { need(u, 'volunteer', 'shelter'); return [200, [...deliveries.values()].filter(d => u.role === 'volunteer' ? d.volunteerId === u.userId : d.shelterId === u.userId)]; }
    if ((mt = path.match(/^\/deliveries\/([^/]+)\/status$/)) && m === 'PATCH') {
      need(u, 'volunteer'); const d = deliveries.get(mt[1]); if (!d) throw new ApiError(404, 'Delivery not found.'); if (d.volunteerId !== u.userId) throw new ApiError(403, 'You are not the assigned volunteer.');
      const stage = body.stage; if (stage === 'Receipt Confirmed') throw new ApiError(403, 'Only the shelter can confirm receipt.');
      if (!['Items Collected', 'In Transit', 'Delivered'].includes(stage)) throw new ApiError(400, 'Invalid delivery stage.');
      const cur = STAGES.indexOf(d.currentStage), nw = STAGES.indexOf(stage);
      if (nw <= cur) throw new ApiError(409, 'This delivery is already at or past that stage.'); if (nw > cur + 1) throw new ApiError(400, `Delivery must move to ${STAGES[cur + 1]} first.`);
      d.currentStage = stage; d.timeline[nw] = { stage, timestamp: now(), actor: d.volunteerName, note: (body.note || '').trim() || `Marked as ${stage}` };
      const pk = pickups.get(d.pickupId)!; pk.status = ({ 'Items Collected': 'Collected', 'In Transit': 'In Transit', Delivered: 'Delivered' } as Json)[stage]; return [200, d];
    }
    if ((mt = path.match(/^\/deliveries\/([^/]+)\/confirm-receipt$/)) && m === 'POST') {
      need(u, 'shelter'); const d = deliveries.get(mt[1]); if (!d) throw new ApiError(404, 'Delivery not found.'); if (d.shelterId !== u.userId) throw new ApiError(403, 'This delivery is for another shelter.');
      if (d.currentStage === 'Receipt Confirmed') throw new ApiError(409, 'Receipt for this delivery has already been confirmed.');
      if (d.currentStage !== 'Delivered') throw new ApiError(409, 'The delivery must be at stage Delivered first.');
      const notes = (body.notes || '').trim(); d.currentStage = 'Receipt Confirmed'; d.receiptConfirmedBy = u.organizationName || u.fullName; d.receiptConfirmedAt = now(); d.receiptNotes = notes;
      d.timeline[4] = { stage: 'Receipt Confirmed', timestamp: now(), actor: d.receiptConfirmedBy, note: notes || 'Receipt confirmed' }; pickups.get(d.pickupId)!.status = 'Receipt Confirmed'; return [200, d];
    }
    if (path === '/dashboard/stats' && m === 'GET') {
      need(u, ...ROLES); const card = (label: string, value: number, subtitle: string) => ({ label, value, subtitle });
      if (u.role === 'volunteer') { const av = [...pickups.values()].filter(p => p.status === 'Available').length; const ds = [...deliveries.values()].filter(d => d.volunteerId === u.userId);
        return [200, { dataSource: 'aws', cards: [card('Available pickups', av, 'Open for you to claim'), card('My claimed pickups', ds.filter(d => d.currentStage === 'Pickup Claimed').length, 'Not collected yet'), card('Completed deliveries', ds.filter(d => ['Delivered', 'Receipt Confirmed'].includes(d.currentStage)).length, 'Delivered by you')] }]; }
      if (u.role === 'shelter') return [200, { dataSource: 'aws', cards: [card('Total requirements', [...requests.values()].filter(r => r.shelterId === u.userId).length, 'Requests posted')] }];
      return [200, { dataSource: 'aws', cards: [card('Registered batches', [...inventory.values()].filter(i => i.centreId === u.userId).length, 'Donation batches logged')] }];
    }
    if (path === '/analytics/impact' && m === 'GET') { need(u, ...ROLES); return [200, { dataSource: 'aws', periodLabel: 'All time', totalBatches: inventory.size, totalUnitsCollected: 0, totalUnitsAllocated: 0, distinctItemTypes: 0, activePickups: 0, confirmedDeliveries: 0, sheltersWithRequests: 0, activeCategories: 0, monthlyTrends: [], categoryDistribution: [], deliveryBreakdown: [], allocationProgress: [] }]; }
    if (path === '/notifications' && m === 'GET') { need(u, ...ROLES); return [200, []]; }
    throw new ApiError(404, 'Route not found.');
  }

  const server = Bun.serve({ port: 0, async fetch(req) {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
    if (req.method === 'OPTIONS') return new Response('{}', { headers: cors });
    try {
      const clone = req.clone(); const b = ['POST', 'PATCH'].includes(req.method) ? await clone.json().catch(() => null) : null;
      seen.push({ method: req.method, path: new URL(req.url).pathname.replace(/^\/prod/, ''), auth: req.headers.get('authorization'), body: b });
      const [status, payload] = await route(req); return new Response(JSON.stringify(payload), { status, headers: cors });
    } catch (e: any) {
      if (e instanceof ApiError) return new Response(JSON.stringify({ message: e.message }), { status: e.status, headers: cors });
      return new Response(JSON.stringify({ message: 'Something went wrong. Please try again.' }), { status: 500, headers: cors });
    } } });
  return { url: `http://localhost:${server.port}/prod`, seen, stop: () => server.stop(true) };
}
