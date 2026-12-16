import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vivek-clinic-test-'));
process.env.NODE_ENV = 'test';
process.env.DATA_MODE = 'demo';
process.env.PORT = '0';
process.env.PUBLIC_BASE_URL = 'http://127.0.0.1:5999';
process.env.CORS_ORIGINS = 'http://localhost:5173,https://clinic.example';
process.env.DEMO_ADMIN_EMAIL = 'admin@test.local';
process.env.DEMO_ADMIN_PASSWORD = 'StrongDemoPass123!';
process.env.DEMO_AUTH_SECRET = 'test-secret-for-local-tests-only-1234567890';
process.env.DEMO_DATA_FILE = path.join(tempDir, 'store.json');
process.env.UPLOAD_DIR = path.join(tempDir, 'uploads');
process.env.MAX_IMAGE_MB = '1';
process.env.MAX_VIDEO_MB = '5';

const { config } = await import('../src/config.js');
const { createRuntime } = await import('../src/runtime.js');

const runtime = createRuntime(config);
let server;
let base;
let token = '';
let refreshToken = '';

async function api(pathname, { method = 'GET', body, auth = true, headers = {} } = {}) {
  const isForm = body instanceof FormData;
  const requestHeaders = { ...headers };
  if (auth && token) requestHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined && !isForm) requestHeaders['Content-Type'] = 'application/json';
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();
  return { status: response.status, data, headers: response.headers };
}

function expectStatus(result, status, label) {
  assert.equal(result.status, status, `${label}: expected ${status}, got ${result.status} - ${JSON.stringify(result.data)}`);
}

function sevenDays(overrides = {}) {
  return Array.from({ length: 7 }, (_, day) => ({
    day_of_week: day,
    is_closed: day === 0,
    opens_at: '10:00',
    closes_at: '18:00',
    notes: '',
    ...(overrides[day] || {}),
  }));
}

async function login(email, password) {
  return api('/api/admin/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
}

before(async () => {
  server = runtime.app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('Vivek Clinic API end-to-end (demo repository + local upload storage)', { timeout: 60000 }, async (t) => {
  await t.test('health check and CORS allowlist', async () => {
    const health = await api('/api/health', { auth: false });
    expectStatus(health, 200, 'health');
    assert.equal(health.data.status, 'ok');
    assert.equal(health.data.mode, 'demo');

    const allowed = await api('/api/health', { auth: false, headers: { Origin: 'http://localhost:5173' } });
    expectStatus(allowed, 200, 'allowed CORS origin');
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    const blocked = await api('/api/health', { auth: false, headers: { Origin: 'https://evil.example' } });
    expectStatus(blocked, 403, 'blocked CORS origin');
  });

  await t.test('public content reflects clinic-supplied seed data', async () => {
    const res = await api('/api/public/content', { auth: false });
    expectStatus(res, 200, 'public content');
    const content = res.data;
    assert.equal(content.site_settings.clinic_name, 'Vivek Acupressure & Natural Health Care');
    assert.equal(content.hero.stats.length, 2);
    assert.equal(content.hero.focus_areas.length, 18);
    assert.equal(content.specialists.length, 2);
    assert.equal(content.branches.length, 2);
    assert.equal(content.branches[0].name, 'Salempur Clinic');
    assert.equal(content.branches[0].timings.length, 7);
    assert.equal(content.branches[0].timings[4].is_closed, true);
    assert.equal(content.branches[0].timings[1].opens_at, '10:00');
    assert.equal(content.branches[1].timings[0].opens_at, null);
    assert.equal(content.branches[1].timings[0].notes, 'Call to confirm timing');
    assert.equal(content.medicines.length, 2);
    assert.equal(content.contact.phones.length, 2);
    assert.equal(content.happy_patients.length, 0, 'no invented patient testimonials');
    assert.equal(content.notifications.length, 0);
    assert.equal(res.headers.get('cache-control'), 'no-store');

    const specialists = await api('/api/public/specialists', { auth: false });
    expectStatus(specialists, 200, 'public specialists');
    assert.equal(specialists.data.specialists.length, 2);
  });

  await t.test('admin routes require a valid administrator session', async () => {
    const noAuth = await api('/api/admin/specialists', { auth: false });
    expectStatus(noAuth, 401, 'no token');
    const badToken = await api('/api/admin/specialists', { auth: false, headers: { Authorization: 'Bearer not.a.token' } });
    expectStatus(badToken, 401, 'bad token');

    const wrong = await login('admin@test.local', 'definitely-wrong');
    expectStatus(wrong, 401, 'wrong password');
    const unknown = await login('nobody@test.local', 'StrongDemoPass123!');
    expectStatus(unknown, 401, 'unknown email');

    const ok = await login('admin@test.local', 'StrongDemoPass123!');
    expectStatus(ok, 200, 'login');
    assert.ok(ok.data.session.access_token);
    assert.ok(ok.data.session.refresh_token);
    assert.equal(ok.data.profile.email, 'admin@test.local');
    assert.equal(ok.data.profile.role, 'admin');
    token = ok.data.session.access_token;
    refreshToken = ok.data.session.refresh_token;

    const me = await api('/api/admin/auth/me');
    expectStatus(me, 200, 'me');
    assert.equal(me.data.profile.email, 'admin@test.local');

    const refreshed = await api('/api/admin/auth/refresh', {
      method: 'POST',
      auth: false,
      body: { refresh_token: refreshToken },
    });
    expectStatus(refreshed, 200, 'refresh');
    assert.ok(refreshed.data.session.access_token);
    token = refreshed.data.session.access_token;
    refreshToken = refreshed.data.session.refresh_token;

    const badRefresh = await api('/api/admin/auth/refresh', {
      method: 'POST',
      auth: false,
      body: { refresh_token: 'invalid-refresh-token' },
    });
    expectStatus(badRefresh, 401, 'bad refresh');
  });

  let tempSpecialistId;
  await t.test('specialists CRUD, publish/hide and reorder', async () => {
    const payload = {
      name: 'Test Specialist',
      qualification: 'Test Qualification',
      specialization: 'Test Care',
      experience: '5 years',
      description: 'Test description for automated testing only.',
      photo_url: '',
      status: 'hidden',
    };
    const created = await api('/api/admin/specialists', { method: 'POST', body: payload });
    expectStatus(created, 201, 'create specialist');
    tempSpecialistId = created.data.item.id;
    assert.equal(created.data.item.status, 'hidden');
    assert.equal(created.data.item.sort_order, 3);

    let publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.specialists.length, 2, 'hidden specialist not public');

    const published = await api(`/api/admin/specialists/${tempSpecialistId}/status`, {
      method: 'PATCH',
      body: { status: 'published' },
    });
    expectStatus(published, 200, 'publish specialist');
    assert.equal(published.data.item.status, 'published');
    publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.specialists.length, 3);

    const all = await api('/api/admin/specialists');
    const order = [tempSpecialistId, ...all.data.items.filter((i) => i.id !== tempSpecialistId).map((i) => i.id)];
    const reordered = await api('/api/admin/specialists/reorder', { method: 'PATCH', body: { ids: order } });
    expectStatus(reordered, 200, 'reorder specialists');
    assert.equal(reordered.data.items[0].id, tempSpecialistId);
    assert.equal(reordered.data.items[0].sort_order, 1);

    const badOrder = await api('/api/admin/specialists/reorder', { method: 'PATCH', body: { ids: ['missing-id'] } });
    expectStatus(badOrder, 422, 'reorder unknown id');

    const updated = await api(`/api/admin/specialists/${tempSpecialistId}`, {
      method: 'PUT',
      body: { ...payload, name: 'Updated Specialist', status: 'published', sort_order: 1 },
    });
    expectStatus(updated, 200, 'update specialist');
    assert.equal(updated.data.item.name, 'Updated Specialist');

    const invalid = await api('/api/admin/specialists', { method: 'POST', body: { ...payload, name: '' } });
    expectStatus(invalid, 422, 'invalid specialist');

    const hidden = await api(`/api/admin/specialists/${tempSpecialistId}/status`, {
      method: 'PATCH',
      body: { status: 'hidden' },
    });
    expectStatus(hidden, 200, 'hide specialist');
    publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.specialists.length, 2);

    const removed = await api(`/api/admin/specialists/${tempSpecialistId}`, { method: 'DELETE' });
    expectStatus(removed, 200, 'delete specialist');
    const removedAgain = await api(`/api/admin/specialists/${tempSpecialistId}`, { method: 'DELETE' });
    expectStatus(removedAgain, 404, 'delete missing specialist');
  });

  await t.test('clinic branches with weekly timings, closure and validation', async () => {
    const payload = {
      name: 'Test Branch',
      address: '1 Test Road, Test City',
      phone: '+911234567890',
      maps_url: 'https://maps.google.com/?q=test',
      description: 'Temporary branch for tests.',
      image_url: '',
      hours_note: '',
      temporarily_closed: false,
      temporary_closure_note: '',
      closure_until: null,
      status: 'hidden',
      timings: sevenDays(),
    };
    const created = await api('/api/admin/branches', { method: 'POST', body: payload });
    expectStatus(created, 201, 'create branch');
    const branchId = created.data.item.id;
    assert.equal(created.data.item.timings.length, 7);
    assert.equal(created.data.item.timings[0].is_closed, true);
    assert.equal(created.data.item.timings[1].opens_at, '10:00');

    let publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.branches.length, 2, 'hidden branch not public');

    const published = await api(`/api/admin/branches/${branchId}/status`, {
      method: 'PATCH',
      body: { status: 'published' },
    });
    expectStatus(published, 200, 'publish branch');
    publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.branches.length, 3);

    const specialDay = [
      { is_closed: false, opens_at: null, closes_at: null, notes: 'Call to confirm timing' },
      { is_closed: false, opens_at: '09:30', closes_at: '16:00', notes: '' },
    ];
    const updatedTimings = sevenDays();
    updatedTimings[0] = { day_of_week: 0, ...specialDay[0] };
    updatedTimings[1] = { day_of_week: 1, ...specialDay[1] };
    const updated = await api(`/api/admin/branches/${branchId}`, {
      method: 'PUT',
      body: {
        ...payload,
        status: 'published',
        temporarily_closed: true,
        temporary_closure_note: 'Closed for maintenance this week.',
        closure_until: new Date(Date.now() + 86400000).toISOString(),
        timings: updatedTimings,
      },
    });
    expectStatus(updated, 200, 'update branch');
    assert.equal(updated.data.item.temporarily_closed, true);
    assert.equal(updated.data.item.timings[0].opens_at, null);
    assert.equal(updated.data.item.timings[0].notes, 'Call to confirm timing');
    assert.equal(updated.data.item.timings[1].opens_at, '09:30');

    const badHours = await api('/api/admin/branches', {
      method: 'POST',
      body: { ...payload, timings: sevenDays({ 1: { opens_at: '18:00', closes_at: '09:00' } }) },
    });
    expectStatus(badHours, 422, 'closing before opening');

    const badDays = await api('/api/admin/branches', {
      method: 'POST',
      body: { ...payload, timings: sevenDays().slice(0, 6) },
    });
    expectStatus(badDays, 422, 'missing weekdays');

    const removed = await api(`/api/admin/branches/${branchId}`, { method: 'DELETE' });
    expectStatus(removed, 200, 'delete branch');
    publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.branches.length, 2);
  });

  await t.test('special medicines CRUD and publish/hide', async () => {
    const payload = {
      name: 'Test Medicine',
      image_url: '',
      description: 'Test only description.',
      intended_use: 'Test only use.',
      patient_information: 'Test only patient information.',
      how_to_take: 'Test only instructions.',
      when_to_take: 'Test only timing.',
      precautions: 'Test only precautions.',
      status: 'hidden',
    };
    const missingField = { ...payload };
    delete missingField.precautions;
    expectStatus(await api('/api/admin/medicines', { method: 'POST', body: missingField }), 422, 'medicine missing precautions');

    const created = await api('/api/admin/medicines', { method: 'POST', body: payload });
    expectStatus(created, 201, 'create medicine');
    const id = created.data.item.id;
    let publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.medicines.length, 2);

    expectStatus(await api(`/api/admin/medicines/${id}/status`, { method: 'PATCH', body: { status: 'published' } }), 200, 'publish medicine');
    publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.medicines.length, 3);

    const updated = await api(`/api/admin/medicines/${id}`, {
      method: 'PUT',
      body: { ...payload, name: 'Updated Medicine', status: 'published' },
    });
    expectStatus(updated, 200, 'update medicine');
    assert.equal(updated.data.item.name, 'Updated Medicine');

    expectStatus(await api(`/api/admin/medicines/${id}/status`, { method: 'PATCH', body: { status: 'hidden' } }), 200, 'hide medicine');
    publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.medicines.length, 2);

    expectStatus(await api(`/api/admin/medicines/${id}`, { method: 'DELETE' }), 200, 'delete medicine');
  });

  await t.test('happy patients consent guard, video CRUD and ordering', async () => {
    const payload = {
      patient_label: 'Anonymous patient',
      is_anonymous: true,
      review_title: 'Test review',
      review_description: 'Test review description.',
      video_url: 'https://example.com/test-video.mp4',
      thumbnail_url: 'https://example.com/test-thumb.jpg',
      review_date: '2026-12-01',
      consent_confirmed: false,
      status: 'hidden',
    };

    const unsafePublish = await api('/api/admin/happy-patients', {
      method: 'POST',
      body: { ...payload, status: 'published', consent_confirmed: false },
    });
    expectStatus(unsafePublish, 422, 'cannot publish without consent');

    const created = await api('/api/admin/happy-patients', { method: 'POST', body: payload });
    expectStatus(created, 201, 'create hidden review');
    const id = created.data.item.id;

    const publishWithoutConsent = await api(`/api/admin/happy-patients/${id}/status`, {
      method: 'PATCH',
      body: { status: 'published' },
    });
    expectStatus(publishWithoutConsent, 422, 'status publish needs consent');

    const consentUpdate = await api(`/api/admin/happy-patients/${id}`, {
      method: 'PUT',
      body: { ...payload, consent_confirmed: true, status: 'hidden', patient_label: 'Consented patient' },
    });
    expectStatus(consentUpdate, 200, 'confirm consent');
    assert.equal(consentUpdate.data.item.consent_confirmed, true);

    const published = await api(`/api/admin/happy-patients/${id}/status`, {
      method: 'PATCH',
      body: { status: 'published' },
    });
    expectStatus(published, 200, 'publish with consent');

    const publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.happy_patients.length, 1);
    assert.equal(publicContent.data.happy_patients[0].patient_label, 'Consented patient');

    // Create a second story, then reorder it ahead of the first.
    const second = await api('/api/admin/happy-patients', {
      method: 'POST',
      body: { ...payload, patient_label: 'Second patient', consent_confirmed: true, status: 'hidden' },
    });
    expectStatus(second, 201, 'create second review');
    const secondId = second.data.item.id;
    expectStatus(await api(`/api/admin/happy-patients/${secondId}/status`, { method: 'PATCH', body: { status: 'published' } }), 200, 'publish second review');
    const reordered = await api('/api/admin/happy-patients/reorder', { method: 'PATCH', body: { ids: [secondId, id] } });
    expectStatus(reordered, 200, 'reorder reviews');
    assert.equal(reordered.data.items[0].id, secondId);

    expectStatus(await api(`/api/admin/happy-patients/${secondId}`, { method: 'DELETE' }), 200, 'delete second review');
    expectStatus(await api(`/api/admin/happy-patients/${id}`, { method: 'DELETE' }), 200, 'delete first review');
    const after = await api('/api/public/content', { auth: false });
    assert.equal(after.data.happy_patients.length, 0);
  });

  await t.test('notifications scheduling and automatic expiry', async () => {
    const hour = 3600 * 1000;
    const now = Date.now();
    const make = async (title, startOffset, endOffset, status = 'published') => {
      const res = await api('/api/admin/notifications', {
        method: 'POST',
        body: {
          title,
          description: `${title} description.`,
          image_url: '',
          start_date: new Date(now + startOffset).toISOString(),
          end_date: new Date(now + endOffset).toISOString(),
          status,
        },
      });
      expectStatus(res, 201, `create notification ${title}`);
      return res.data.item;
    };

    const future = await make('Future notice', 24 * hour, 48 * hour);
    const active = await make('Active notice', -1 * hour, 24 * hour);
    const expired = await make('Expired notice', -3 * 24 * hour, -2 * 24 * hour);
    const hidden = await make('Hidden active notice', -1 * hour, 24 * hour, 'hidden');

    assert.equal(future.state, 'scheduled');
    assert.equal(active.state, 'active');
    assert.equal(expired.state, 'expired');
    assert.equal(hidden.state, 'hidden');

    const publicContent = await api('/api/public/content', { auth: false });
    assert.deepEqual(publicContent.data.notifications.map((item) => item.title), ['Active notice']);

    const list = await api('/api/admin/notifications');
    expectStatus(list, 200, 'list notifications');
    const states = Object.fromEntries(list.data.items.map((item) => [item.title, item.state]));
    assert.equal(states['Future notice'], 'scheduled');
    assert.equal(states['Expired notice'], 'expired');
    assert.equal(states['Hidden active notice'], 'hidden');

    const invalidRange = await api('/api/admin/notifications', {
      method: 'POST',
      body: {
        title: 'Bad range',
        description: 'End before start.',
        image_url: '',
        start_date: new Date(now + 2 * hour).toISOString(),
        end_date: new Date(now + hour).toISOString(),
        status: 'hidden',
      },
    });
    expectStatus(invalidRange, 422, 'end before start');

    // End the active notice early: it must disappear from the public API at once.
    const ended = await api(`/api/admin/notifications/${active.id}`, {
      method: 'PUT',
      body: {
        title: 'Active notice',
        description: 'Now ended.',
        image_url: '',
        start_date: new Date(now - 2 * hour).toISOString(),
        end_date: new Date(now - 1 * hour).toISOString(),
        status: 'published',
      },
    });
    expectStatus(ended, 200, 'end active notice');
    assert.equal(ended.data.item.state, 'expired');
    const after = await api('/api/public/content', { auth: false });
    assert.equal(after.data.notifications.length, 0);

    for (const item of [future, active, expired, hidden]) {
      expectStatus(await api(`/api/admin/notifications/${item.id}`, { method: 'DELETE' }), 200, 'delete notification');
    }
  });

  await t.test('editable singleton content appears immediately in public API', async () => {
    const settings = await api('/api/admin/site-settings');
    expectStatus(settings, 200, 'get site settings');
    const newSettings = await api('/api/admin/site-settings', {
      method: 'PUT',
      body: {
        clinic_name: settings.data.item.clinic_name,
        clinic_name_hi: settings.data.item.clinic_name_hi,
        location_line: 'Updated location line',
        logo_url: '',
      },
    });
    expectStatus(newSettings, 200, 'update site settings');

    const hero = await api('/api/admin/hero-content');
    expectStatus(hero, 200, 'get hero');
    const newHero = await api('/api/admin/hero-content', {
      method: 'PUT',
      body: {
        ...hero.data.item,
        headline: 'Updated headline for test',
        stats: [{ value: '10+', label: 'Test years' }],
        focus_areas: ['Test focus one', 'Test focus two'],
      },
    });
    expectStatus(newHero, 200, 'update hero');
    const badHero = await api('/api/admin/hero-content', {
      method: 'PUT',
      body: { ...hero.data.item, primary_cta_url: 'javascript:alert(1)' },
    });
    expectStatus(badHero, 422, 'unsafe hero link');

    const about = await api('/api/admin/clinic-information');
    expectStatus(about, 200, 'get about');
    expectStatus(
      await api('/api/admin/clinic-information', {
        method: 'PUT',
        body: { ...about.data.item, image_caption: 'Updated caption' },
      }),
      200,
      'update about',
    );

    const contact = await api('/api/admin/contact-details');
    expectStatus(contact, 200, 'get contact');
    const newContact = await api('/api/admin/contact-details', {
      method: 'PUT',
      body: {
        phones: [{ label: 'Reception', number: '+919999999999' }],
        address: 'Updated address',
        maps_url: 'https://maps.google.com/?q=updated',
        email: 'clinic@example.com',
      },
    });
    expectStatus(newContact, 200, 'update contact');
    const badContact = await api('/api/admin/contact-details', {
      method: 'PUT',
      body: { phones: [{ label: 'Bad', number: 'not-a-phone' }], address: '', maps_url: '', email: '' },
    });
    expectStatus(badContact, 422, 'invalid phone');

    const footer = await api('/api/admin/footer-content');
    expectStatus(footer, 200, 'get footer');
    expectStatus(
      await api('/api/admin/footer-content', {
        method: 'PUT',
        body: { ...footer.data.item, copyright_text: 'Updated copyright' },
      }),
      200,
      'update footer',
    );

    const publicContent = await api('/api/public/content', { auth: false });
    assert.equal(publicContent.data.site_settings.location_line, 'Updated location line');
    assert.equal(publicContent.data.hero.headline, 'Updated headline for test');
    assert.equal(publicContent.data.hero.stats[0].value, '10+');
    assert.equal(publicContent.data.about.image_caption, 'Updated caption');
    assert.equal(publicContent.data.contact.phones[0].label, 'Reception');
    assert.equal(publicContent.data.footer.copyright_text, 'Updated copyright');
  });

  await t.test('image upload, video upload, library, restrictions and deletion', async () => {
    const imageBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
    const imageForm = new FormData();
    imageForm.append('file', new Blob([imageBytes], { type: 'image/png' }), 'test-image.png');
    imageForm.append('folder', 'patients');
    const uploadedImage = await api('/api/admin/media/upload', { method: 'POST', body: imageForm });
    expectStatus(uploadedImage, 201, 'upload image');
    assert.equal(uploadedImage.data.item.file_type, 'image');
    assert.ok(uploadedImage.data.item.public_url.includes('/uploads/patients/'));
    const imageId = uploadedImage.data.item.id;

    const imageFile = await fetch(`${base}/uploads/${uploadedImage.data.item.storage_path}`);
    expectStatus({ status: imageFile.status, data: '' }, 200, 'serve uploaded image');
    assert.deepEqual(new Uint8Array(await imageFile.arrayBuffer()), imageBytes);

    const videoBytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112, 109, 112, 52, 50]);
    const videoForm = new FormData();
    videoForm.append('file', new Blob([videoBytes], { type: 'video/mp4' }), 'test-video.mp4');
    videoForm.append('folder', 'happy-patients');
    const uploadedVideo = await api('/api/admin/media/upload', { method: 'POST', body: videoForm });
    expectStatus(uploadedVideo, 201, 'upload video');
    assert.equal(uploadedVideo.data.item.file_type, 'video');
    const videoId = uploadedVideo.data.item.id;

    const videoFile = await fetch(`${base}/uploads/${uploadedVideo.data.item.storage_path}`);
    expectStatus({ status: videoFile.status, data: '' }, 200, 'serve uploaded video');

    const tooBigForm = new FormData();
    tooBigForm.append('file', new Blob([new Uint8Array(2 * 1024 * 1024)], { type: 'image/png' }), 'too-big.png');
    const tooBig = await api('/api/admin/media/upload', { method: 'POST', body: tooBigForm });
    expectStatus(tooBig, 413, 'image over size limit');

    const badTypeForm = new FormData();
    badTypeForm.append('file', new Blob(['not allowed'], { type: 'text/plain' }), 'notes.txt');
    const badType = await api('/api/admin/media/upload', { method: 'POST', body: badTypeForm });
    expectStatus(badType, 415, 'unsupported file type');

    const library = await api('/api/admin/media');
    expectStatus(library, 200, 'list media');
    assert.ok(library.data.items.some((item) => item.id === imageId));
    assert.ok(library.data.items.some((item) => item.id === videoId));

    const altUpdated = await api(`/api/admin/media/${imageId}`, {
      method: 'PATCH',
      body: { alt_text: 'Test image description' },
    });
    expectStatus(altUpdated, 200, 'update alt text');
    assert.equal(altUpdated.data.item.alt_text, 'Test image description');

    expectStatus(await api(`/api/admin/media/${imageId}`, { method: 'DELETE' }), 200, 'delete image');
    expectStatus(await api(`/api/admin/media/${videoId}`, { method: 'DELETE' }), 200, 'delete video');

    const goneImage = await fetch(`${base}/uploads/${uploadedImage.data.item.storage_path}`);
    assert.equal(goneImage.status, 404, 'deleted image is no longer served');
    const goneVideo = await fetch(`${base}/uploads/${uploadedVideo.data.item.storage_path}`);
    assert.equal(goneVideo.status, 404, 'deleted video is no longer served');

    expectStatus(await api(`/api/admin/media/${imageId}`, { method: 'DELETE' }), 404, 'delete missing media');
  });

  await t.test('account profile, password change and logout', async () => {
    const profile = await api('/api/admin/auth/profile', {
      method: 'PUT',
      body: { full_name: 'Test Clinic Admin' },
    });
    expectStatus(profile, 200, 'update profile');
    assert.equal(profile.data.profile.full_name, 'Test Clinic Admin');

    const wrongCurrent = await api('/api/admin/auth/change-password', {
      method: 'POST',
      body: { current_password: 'WrongPassword1', new_password: 'NewStrongPass456!', confirm_password: 'NewStrongPass456!' },
    });
    expectStatus(wrongCurrent, 400, 'wrong current password');

    const weakNew = await api('/api/admin/auth/change-password', {
      method: 'POST',
      body: { current_password: 'StrongDemoPass123!', new_password: 'weak', confirm_password: 'weak' },
    });
    expectStatus(weakNew, 422, 'weak new password');

    const changed = await api('/api/admin/auth/change-password', {
      method: 'POST',
      body: { current_password: 'StrongDemoPass123!', new_password: 'NewStrongPass456!', confirm_password: 'NewStrongPass456!' },
    });
    expectStatus(changed, 200, 'change password');

    expectStatus(await login('admin@test.local', 'StrongDemoPass123!'), 401, 'old password rejected');
    const relogin = await login('admin@test.local', 'NewStrongPass456!');
    expectStatus(relogin, 200, 'new password accepted');
    token = relogin.data.session.access_token;

    const me = await api('/api/admin/auth/me');
    expectStatus(me, 200, 'me after password change');
    assert.equal(me.data.profile.full_name, 'Test Clinic Admin');

    const logout = await api('/api/admin/auth/logout', { method: 'POST' });
    expectStatus(logout, 200, 'logout');
  });

  await t.test('unknown endpoint returns JSON 404', async () => {
    const res = await api('/api/does-not-exist', { auth: false });
    expectStatus(res, 404, 'unknown endpoint');
    assert.ok(res.data.error.message);
  });
});
