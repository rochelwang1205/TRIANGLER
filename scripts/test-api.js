const BASE = process.env.API_BASE || 'http://localhost:3001/api';

// 模擬瀏覽器：保存伺服器寫入的 cookie，之後的請求自動帶上
function createClient() {
  const cookies = new Map();
  return async function request(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; '),
      ...options.headers,
    };
    const res = await fetch(`${BASE}${path}`, { ...options, headers });
    res.headers.getSetCookie().forEach((cookie) => {
      const [name, value] = cookie.split(';')[0].split('=');
      cookies.set(name, value);
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  };
}

const request = createClient();

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function run() {
  const results = [];

  const step = async (name, fn) => {
    try {
      await fn();
      results.push({ name, pass: true });
      console.log(`✓ ${name}`);
    } catch (err) {
      results.push({ name, pass: false, error: err.message });
      console.error(`✗ ${name}: ${err.message}`);
    }
  };

  await step('GET /courses returns list', async () => {
    const { ok, data } = await request('/courses');
    assert(ok && Array.isArray(data) && data.length > 0, 'courses empty');
  });

  await step('GET /courses/1 includes detail fields', async () => {
    const { ok, data } = await request('/courses/1');
    assert(ok && data.description && data.units && data.reviews, 'missing detail fields');
  });

  await step('POST /auth/login', async () => {
    const { ok, data } = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ account: 'demo_user', password: 'TriangleDemo2026' }),
    });
    assert(ok && data.user.account === 'demo_user' && !data.token, 'login failed');
  });

  await step('GET /profile for demo user', async () => {
    const { ok, data } = await request('/profile');
    assert(ok && data.user && Array.isArray(data.orders), 'profile invalid');
  });

  await step('POST /likeGoods add favorite', async () => {
    const { ok, data } = await request('/likeGoods', {
      method: 'POST',
      body: JSON.stringify({ courseId: 3 }),
    });
    assert(ok && data.savedCourses.some((item) => item.courseId === 3), 'favorite not added');
  });

  await step('DELETE /likeGoods remove favorite', async () => {
    const { ok, data } = await request('/likeGoods/3', { method: 'DELETE' });
    assert(ok && !data.savedCourses.some((item) => item.courseId === 3), 'favorite not removed');
  });

  await step('Cart add and purchase flow', async () => {
    await request('/cart', { method: 'DELETE' });
    for (const courseId of [3, 12]) {
      const add = await request('/cart', { method: 'POST', body: JSON.stringify({ courseId }) });
      assert(add.ok, 'add to cart failed');
    }

    const purchase = await request('/purchase', {
      method: 'POST',
      body: JSON.stringify({ paymentMethodId: 1, couponCode: 'WELCOME10' }),
    });
    const { id: orderId, items, subtotal, discount, total } = purchase.data;
    assert(purchase.ok && items.length === 2, 'purchase failed');
    assert(discount === Math.round(subtotal / 10) && total === subtotal - discount, 'wrong total');

    const history = await request('/purchaseHistory');
    assert(history.ok && history.data.some((order) => order.id === orderId), 'order not in history');

    const one = await request(`/purchaseHistory/${orderId}`);
    assert(one.ok && one.data.id === orderId, 'get one order failed');

    const updated = await request(`/purchaseHistory/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'refunded' }),
    });
    assert(updated.ok && updated.data.status === 'refunded', 'update status failed');
  });

  await step('Study time is added to achievements', async () => {
    const record = () =>
      request('/learning/12/time', { method: 'POST', body: JSON.stringify({ seconds: 30 }) });
    const first = await record();
    const second = await record();
    assert(second.ok && second.data.seconds === first.data.seconds + 30, 'study time not added');
    const { data } = await request('/profile');
    assert(!data.achievements[0].value.startsWith('0'), 'streak not counted');
  });

  await step('POST /auth/register creates profile', async () => {
    const account = `test_${Date.now()}`;
    const newUser = createClient();
    const reg = await newUser('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        account,
        password: 'TriangleDemo2026',
        confirmPassword: 'TriangleDemo2026',
        birthday: '2000-01-31',
      }),
    });
    assert(reg.ok && reg.data.user.account === account, 'register failed');

    const profile = await newUser('/profile');
    assert(profile.ok && profile.data.user.account === account, 'new user profile missing');
  });

  await step('Session cookie is required and ends on logout', async () => {
    const user = createClient();
    const forged = await user('/profile', {
      headers: { Authorization: 'Bearer mock-jwt-token-1', Cookie: 'triangle_session=1' },
    });
    assert(forged.status === 401, 'forged session accepted');

    await user('/auth/social', { method: 'POST', body: JSON.stringify({ provider: 'google' }) });
    assert((await user('/auth/session')).data.user?.account === 'google-demo', 'no session');
    await user('/auth/logout', { method: 'POST' });
    assert((await user('/auth/session')).data.user === null, 'session still active');
  });

  await step('Changing password signs out other devices', async () => {
    const account = `pw_${Date.now()}`;
    const password = 'TriangleDemo2026';
    const [laptop, phone] = [createClient(), createClient()];
    const post = (body) => ({ method: 'POST', body: JSON.stringify(body) });
    await laptop(
      '/auth/register',
      post({ account, password, confirmPassword: password, birthday: '2000-01-31' })
    );
    await phone('/auth/login', post({ account, password }));
    const changed = await laptop('/settings/password', {
      ...post({ currentPassword: password, newPassword: 'NewPass2026', confirmPassword: 'NewPass2026' }),
      method: 'PATCH',
    });
    assert(changed.ok, 'change password failed');
    assert((await laptop('/profile')).ok, 'current device signed out');
    assert((await phone('/profile')).status === 401, 'other device still signed in');
  });

  await step('Guest carts are separate', async () => {
    const [guest, other] = [createClient(), createClient()];
    await guest('/cart', { method: 'POST', body: JSON.stringify({ courseId: 1 }) });
    assert((await guest('/cart')).data.items.length === 1, 'guest cart not saved');
    assert((await other('/cart')).data.items.length === 0, 'guest cart is shared');
  });

  await step('Repeated wrong passwords are blocked', async () => {
    const wrong = { method: 'POST', body: JSON.stringify({ account: 'nobody', password: 'wrong' }) };
    let last;
    for (let i = 0; i < 11; i += 1) last = await createClient()('/auth/login', wrong);
    assert(last.status === 429, `expected 429, got ${last.status}`);
  });

  const failed = results.filter((item) => !item.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
