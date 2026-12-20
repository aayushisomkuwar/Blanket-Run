/**
 * Runs the frontend's REAL service layer (src/services/*) against fake-backend.ts.
 * Run with:  bun run verification/contract.test.ts      (from the project root)
 */
import { startFakeBackend } from './fake-backend';

const backend = startFakeBackend();
process.env.VITE_API_BASE_URL = backend.url + '/';          // trailing slash on purpose: config must strip it
process.env.VITE_AUTH_MODE = 'cognito';
process.env.VITE_DATA_MODE = 'api';
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });

const { appConfig, configWarnings } = await import('../src/config/env');
const { authService } = await import('../src/services/authService');
const { apiRequest, registerAuthTokenProvider, registerUnauthorizedHandler } = await import('../src/services/api');
const { inventoryService } = await import('../src/services/inventoryService');
const { shelterService } = await import('../src/services/shelterService');
const { allocationService } = await import('../src/services/allocationService');
const { pickupService } = await import('../src/services/pickupService');
const { deliveryService } = await import('../src/services/deliveryService');
const { analyticsService } = await import('../src/services/analyticsService');
const { ApiError, DeliveryStage, ItemCategory, ItemCondition, UrgencyLevel, UserRole } = await import('../src/types');

let failed = 0;
const check = (name: string, ok: boolean, extra: unknown = '') => { console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (ok ? '' : `   -> ${JSON.stringify(extra)}`)); if (!ok) failed++; };
const expectErr = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { return e as InstanceType<typeof ApiError>; } };

// session helpers: the frontend keeps ONE active session; keep each user's token to switch between them
const sessions: Record<string, { user: any; token: string }> = {};
async function signupAs(key: string, role: any, org?: string) {
  const user = await authService.signup({ fullName: `User ${key}`, email: `${key}@example.com`, password: 'Test1234', role, organizationName: org, location: 'Kothrud, Pune', contactNumber: '+91 90000 00000' });
  sessions[key] = { user, token: `tok-${user.id}` };
  return user;
}
let currentUserId = '';          // only used after the race section replaces the real token provider
const loginAs = async (key: string) => { const u = await authService.login({ email: `${key}@example.com`, password: 'Test1234' }); currentUserId = u.id; return u; };

console.log('== config ==');
check('base URL trailing slash is stripped', !appConfig.apiBaseUrl.endsWith('/'), appConfig.apiBaseUrl);
check('API + Cognito modes active, no config warnings', !appConfig.isMockData && !appConfig.isMockAuth && configWarnings.length === 0, configWarnings);

console.log('\n== auth ==');
const centre = await signupAs('centre', UserRole.COLLECTION_CENTRE, 'Pune Relief Centre');
const shelter = await signupAs('shelter', UserRole.SHELTER, 'Hope Shelter');
const vol1 = await signupAs('vol1', UserRole.VOLUNTEER);
const vol2 = await signupAs('vol2', UserRole.VOLUNTEER);
check('signup returns profile with role and id', centre.role === 'collection_centre' && !!centre.id);
check('signup sent no token (public route)', backend.seen.find(s => s.path === '/auth/signup')!.auth === null);
const weak = await expectErr(authService.signup({ fullName: 'W', email: 'w@example.com', password: 'weakpass', role: UserRole.VOLUNTEER, location: 'x', contactNumber: '1' }));
check('weak password -> 400 with backend message', weak?.status === 400 && /upper case/.test(weak.message), weak?.message);
const dup = await expectErr(authService.signup({ fullName: 'D', email: 'centre@example.com', password: 'Test1234', role: UserRole.SHELTER, location: 'x', contactNumber: '1' }));
check('duplicate email -> 409', dup?.status === 409, dup?.message);
const badLogin = await expectErr(authService.login({ email: 'centre@example.com', password: 'Nope1234' }));
check('wrong password -> 401 (login does NOT trigger auto-logout)', badLogin?.status === 401);
await loginAs('centre');
check('login stores user in memory', authService.getCurrentUser()?.id === centre.id);

console.log('\n== token handling ==');
let sawUnauthorized = 0; const off = registerUnauthorizedHandler(() => { sawUnauthorized++; });
const before = backend.seen.length;
await inventoryService.listInventory();
const req1 = backend.seen[before];
check('protected call carries "Bearer <idToken>"', req1.auth === `Bearer tok-${centre.id}`, req1.auth);
authService.expireSession();
const noTok = await expectErr(inventoryService.listInventory());
check('no token -> 401 with clear message + logout handler fired', noTok?.status === 401 && /sign in again/i.test(noTok.message) && sawUnauthorized === 1, { m: noTok?.message, sawUnauthorized });
check('login page gets a one-time "session expired" notice', /expired/.test(authService.consumeSessionNotice() ?? '') && authService.consumeSessionNotice() === null);
off();

console.log('\n== role-based access ==');
await loginAs('vol1');
const vNoInv = await expectErr(inventoryService.listInventory());
check('volunteer cannot read inventory -> 403', vNoInv?.status === 403, vNoInv?.message);
await loginAs('shelter');
const sNoAlloc = await expectErr(allocationService.getOverview());
check('shelter cannot see allocations -> 403', sNoAlloc?.status === 403);

console.log('\n== inventory (centre) ==');
await loginAs('centre');
const blanket = await inventoryService.createDonation({ itemName: 'Wool Blankets', category: ItemCategory.BEDDING, quantity: 50, unit: 'Pieces', condition: ItemCondition.NEW, dateAdded: '2026-12-01', centreId: centre.id, centreName: 'IGNORED' });
const createReq = backend.seen.filter(s => s.path === '/inventory' && s.method === 'POST').at(-1)!;
check('create inventory: returns backend record with status', blanket.id.startsWith('DON-') && blanket.status === 'Available' && blanket.remainingQuantity === 50, blanket);
check('create inventory: client does NOT send centreId/centreName/itemKey', !('centreId' in createReq.body!) && !('centreName' in createReq.body!) && !('itemKey' in createReq.body!), createReq.body);
check('create inventory: owner/name come from the signed-in account', blanket.centreId === centre.id && blanket.centreName === 'Pune Relief Centre');
const upd = await inventoryService.updateDonation(blanket.id, { quantity: 60 });
check('update inventory (PATCH) recalculates remaining', upd.quantity === 60 && upd.remainingQuantity === 60, upd);
const list = await inventoryService.listInventory(); check('list inventory', list.length === 1 && list[0].id === blanket.id);

console.log('\n== shelter requests ==');
await loginAs('shelter');
const rq = await shelterService.createRequest({ shelterId: shelter.id, shelterName: 'IGNORED', itemName: 'Wool Blanket', category: ItemCategory.BEDDING, quantityRequired: 30, unit: 'pieces', urgency: UrgencyLevel.CRITICAL, requiredDate: '2026-12-31', location: 'Shivajinagar, Pune' });
const rqReq = backend.seen.filter(s => s.path === '/shelters/requests' && s.method === 'POST').at(-1)!;
check('create request: Pending, shelter identity from token', rq.fulfilmentStatus === 'Pending' && rq.shelterId === shelter.id && rq.shelterName === 'Hope Shelter', rq);
check('create request: client does NOT send shelterId/shelterName/itemKey', !('shelterId' in rqReq.body!) && !('shelterName' in rqReq.body!) && !('itemKey' in rqReq.body!), rqReq.body);
check('list requests (shelter sees own)', (await shelterService.listRequests()).length === 1);

console.log('\n== allocation ==');
await loginAs('centre');
const ov = await allocationService.getOverview();
const sug = ov.suggestions.find(s => s.requestId === rq.id)!;
check('suggestion matches singular/plural names by itemKey; suggests 30', !!sug && sug.suggestedAllocation === 30 && sug.sourceInventoryId === blanket.id, ov);
await allocationService.executeAllocation(sug);
const allocBody = backend.seen.filter(s => s.path === '/allocations').at(-1)!.body!;
check('allocation body = {requestId, inventoryId, itemKey, quantity}', allocBody.requestId === rq.id && allocBody.inventoryId === blanket.id && allocBody.quantity === 30 && !!allocBody.itemKey, allocBody);
const inv2 = (await inventoryService.listInventory())[0];
check('inventory now Partially Allocated (30 of 60)', inv2.allocatedQuantity === 30 && inv2.status === 'Partially Allocated', inv2);
const again = await expectErr(allocationService.executeAllocation(sug));
check('re-allocating a fulfilled request fails with 409 + message', again?.status === 409, again?.message);
const cPk = await pickupService.listPickups();
check('centre sees its outbound pickup', cPk.length === 1 && cPk[0].status === 'Available');

console.log('\n== simultaneous claim (the race) ==');
await loginAs('vol1');
const open = (await pickupService.listPickups()).filter(p => p.status === 'Available');
check('volunteer sees the available pickup', open.length === 1, open);
const pid = open[0].id;
// two volunteers click Claim at the same instant: hand out their two tokens in call order
let logoutsDuringRace = 0; const offRace = registerUnauthorizedHandler(() => { logoutsDuringRace++; });
const toks = [`tok-${vol1.id}`, `tok-${vol2.id}`]; let call = 0; registerAuthTokenProvider(async () => toks[call++ % 2]);
const results = await Promise.allSettled([pickupService.claimPickup(pid, vol1), pickupService.claimPickup(pid, vol2)]);
// afterwards, keep using whichever user was logged in last (the real provider was replaced for the race)
registerAuthTokenProvider(async () => `tok-${currentUserId}`);
const won = results.filter(r => r.status === 'fulfilled'), lost = results.filter(r => r.status === 'rejected') as PromiseRejectedResult[];
check('exactly ONE volunteer wins', won.length === 1 && lost.length === 1, results.map(r => r.status));
const loser = lost[0]?.reason;
check('loser gets ApiError 409 with "already been claimed" message', loser instanceof ApiError && loser.status === 409 && /already been claimed/.test(loser.message), loser?.message);
offRace();
check('loser is NOT treated as an expired session (no auto-logout)', logoutsDuringRace === 0, logoutsDuringRace);
const winnerId = (won[0] as PromiseFulfilledResult<any>).value.pickup.claimedById;
check('winner recorded on the pickup', [vol1.id, vol2.id].includes(winnerId));
const winnerKey = winnerId === vol1.id ? 'vol1' : 'vol2';
const late = await expectErr(pickupService.claimPickup(pid, vol2));
check('claiming again later also -> 409', late?.status === 409);
const ghost = await expectErr(pickupService.claimPickup('PKP-NOPE', vol2));
check('claiming a missing pickup -> 404', ghost?.status === 404, ghost?.message);
const cShelter = (await (async () => { await loginAs('shelter'); return pickupService.claimPickup(pid, vol1).catch((e: any) => e); })());
check('non-volunteer cannot claim -> 403', cShelter?.status === 403, cShelter?.message);

console.log('\n== delivery progress ==');
await loginAs(winnerKey);
const winnerUser = sessions[winnerKey].user;
let dels = await deliveryService.listDeliveries(); const del = dels[0];
check('volunteer sees own delivery at "Pickup Claimed"', dels.length === 1 && del.currentStage === DeliveryStage.PICKUP_CLAIMED);
const skip = await expectErr(deliveryService.updateDeliveryStage(del.id, DeliveryStage.DELIVERED, winnerUser));
check('skipping a stage is rejected (400)', skip?.status === 400, skip?.message);
const fake = await expectErr(deliveryService.updateDeliveryStage(del.id, DeliveryStage.RECEIPT_CONFIRMED, winnerUser));
check('volunteer cannot confirm receipt (blocked client-side, 403)', fake?.status === 403);
for (const st of [DeliveryStage.ITEMS_COLLECTED, DeliveryStage.IN_TRANSIT, DeliveryStage.DELIVERED]) {
  const r = await deliveryService.updateDeliveryStage(del.id, st, winnerUser, 'on my way'); check(`advance -> ${st}`, r.currentStage === st, r);
}
const sendBody = backend.seen.filter(s => s.path.endsWith('/status')).at(-1)!.body!;
check('status body = {stage, note}', sendBody.stage === 'Delivered' && sendBody.note === 'on my way', sendBody);
const back = await expectErr(deliveryService.updateDeliveryStage(del.id, DeliveryStage.IN_TRANSIT, winnerUser));
check('going backwards -> 409', back?.status === 409);
const loserKey = winnerKey === 'vol1' ? 'vol2' : 'vol1'; await loginAs(loserKey);
const notMine = await expectErr(deliveryService.updateDeliveryStage(del.id, DeliveryStage.ITEMS_COLLECTED, sessions[loserKey].user));
check("another volunteer cannot move someone else's delivery -> 403", notMine?.status === 403, notMine?.message);

console.log('\n== shelter confirms receipt ==');
await loginAs('shelter');
const sdel = (await deliveryService.listDeliveries())[0];
check('shelter sees the delivery at "Delivered"', sdel.currentStage === DeliveryStage.DELIVERED);
const done = await deliveryService.confirmReceipt(sdel.id, shelter, 'All counted');
check('confirm receipt -> Receipt Confirmed with note', done.currentStage === DeliveryStage.RECEIPT_CONFIRMED && done.receiptNotes === 'All counted' && done.receiptConfirmedBy === 'Hope Shelter', done);
const dbl = await expectErr(deliveryService.confirmReceipt(sdel.id, shelter, ''));
check('confirming twice -> 409 with backend message', dbl?.status === 409 && /already been confirmed/.test(dbl.message), dbl?.message);

console.log('\n== dashboard statistics ==');
for (const [key, role] of [['centre', UserRole.COLLECTION_CENTRE], ['shelter', UserRole.SHELTER], [winnerKey, UserRole.VOLUNTEER]] as const) {
  await loginAs(key); const s = await analyticsService.getRoleDashboardStats(role);
  check(`GET /dashboard/stats (${role}) -> { dataSource:"aws", cards[] }`, s.dataSource === 'aws' && s.cards.length > 0 && typeof s.cards[0].value === 'number', s);
}
const imp = await analyticsService.getImpactAnalytics(); check('GET /analytics/impact', imp.dataSource === 'aws' && imp.totalBatches === 1, imp);
check('GET /notifications?role= returns []', (await analyticsService.listNotifications(UserRole.VOLUNTEER)).length === 0);

console.log('\n== network failure ==');
const savedBase = appConfig.apiBaseUrl; (appConfig as any).apiBaseUrl = 'http://localhost:1';
const net = await expectErr(apiRequest('/inventory')); (appConfig as any).apiBaseUrl = savedBase;
check('unreachable server -> ApiError status 0 (UI shows Retry)', net?.status === 0 && net.code === 'NETWORK_ERROR', net);

backend.stop();
console.log(failed === 0 ? '\nALL CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
