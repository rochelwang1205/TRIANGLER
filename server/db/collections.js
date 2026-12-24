// 資料表與 services 使用的物件互相轉換。
// 每個集合：load 讀取全部、key 識別一筆資料，insert / update / remove 寫回資料表。
import { createDefaultProfile } from '../../src/lib/api/services/auth.js';
import { timestamp } from '../../src/lib/api/services/common.js';

// 畫面使用的時間格式是「YYYY-MM-DD HH:mm」（伺服器所在時區）
const TIME = { read: (value) => value && timestamp(value), write: (value) => value && new Date(value) };
const ISO = { read: (value) => value && value.toISOString(), write: (value) => value };
const EPOCH = { read: (value) => value.getTime(), write: (value) => new Date(value) };
const PLAIN = { read: (value) => value, write: (value) => value };

// columns：{ 物件屬性: '欄位' } 或 { 物件屬性: ['欄位', 轉換方式] }
function table(name, columns, { primaryKey = 'id', autoId = true, orderBy = primaryKey } = {}) {
  const fields = Object.entries(columns).map(([prop, value]) => {
    const [column, type] = Array.isArray(value) ? value : [value, PLAIN];
    return { prop, column, type };
  });
  const keyColumn = columns[primaryKey];
  const values = (item) => fields.map(({ prop, type }) => type.write(item[prop]) ?? null);

  return {
    key: (item) => item[primaryKey],
    read: (row) =>
      Object.fromEntries(fields.map(({ prop, column, type }) => [prop, type.read(row[column])])),
    async load(client) {
      const { rows } = await client.query(`SELECT * FROM ${name} ORDER BY ${columns[orderBy]}`);
      return rows.map(this.read);
    },
    async insert(client, item) {
      const names = fields.map(({ column }) => column).join(', ');
      const slots = fields.map((_, index) => `$${index + 1}`).join(', ');
      await client.query(`INSERT INTO ${name} (${names}) VALUES (${slots})`, values(item));
      // id 由 services 指定，同步序號讓直接在資料庫新增資料時不會重複
      if (autoId) {
        await client.query(
          `SELECT setval(pg_get_serial_sequence('${name}', 'id'), (SELECT max(id) FROM ${name}))`
        );
      }
    },
    async update(client, item) {
      const changes = fields.map(({ column }, index) => `${column} = $${index + 1}`).join(', ');
      await client.query(
        `UPDATE ${name} SET ${changes} WHERE ${keyColumn} = $${fields.length + 1}`,
        [...values(item), item[primaryKey]]
      );
    },
    async remove(client, item) {
      await client.query(`DELETE FROM ${name} WHERE ${keyColumn} = $1`, [item[primaryKey]]);
    },
  };
}

const tokenTable = (name) =>
  table(
    name,
    { tokenHash: 'token_hash', userId: 'user_id', expiresAt: ['expires_at', EPOCH] },
    { primaryKey: 'tokenHash', autoId: false }
  );

function groupBy(rows, column) {
  const groups = new Map();
  rows.forEach((row) => groups.set(row[column], [...(groups.get(row[column]) ?? []), row]));
  return (key) => groups.get(key) ?? [];
}

async function selectAll(client, sql) {
  return (await client.query(sql)).rows;
}

// --- 會員 ---
const usersTable = table('users', {
  id: 'id',
  account: 'account',
  password: 'password_hash',
  name: 'name',
  role: 'role',
  provider: 'provider',
});

const users = {
  ...usersTable,
  async insert(client, user) {
    const profile = createDefaultProfile(user.id, user.account);
    await client.query(
      `INSERT INTO users (id, account, password_hash, name, role, provider, email)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [user.id, user.account, user.password, user.name, user.role, user.provider, profile.email]
    );
    await client.query(
      `SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT max(id) FROM users))`
    );
  },
};

async function saveEnrollments(client, { userId, myCourses }) {
  const courseIds = myCourses.map((item) => item.courseId);
  await client.query('DELETE FROM enrollments WHERE user_id = $1 AND course_id <> ALL($2)', [
    userId,
    courseIds,
  ]);
  for (const item of myCourses) {
    await client.query(
      `INSERT INTO enrollments (user_id, course_id, progress, last_lesson_id, last_study_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, course_id) DO UPDATE SET
         progress = excluded.progress,
         last_lesson_id = excluded.last_lesson_id,
         last_study_at = excluded.last_study_at`,
      [userId, item.courseId, item.progress, item.lastLessonId, TIME.write(item.lastStudy)]
    );
    const lessons = item.completedLessons ?? [];
    await client.query(
      `DELETE FROM lesson_completions
       WHERE user_id = $1 AND course_id = $2 AND lesson_id <> ALL($3)`,
      [userId, item.courseId, lessons]
    );
    await client.query(
      `INSERT INTO lesson_completions (user_id, course_id, lesson_id)
       SELECT $1, $2, unnest($3::text[]) ON CONFLICT DO NOTHING`,
      [userId, item.courseId, lessons]
    );
  }
}

async function saveFavorites(client, { userId, savedCourses }) {
  const courseIds = savedCourses.map((item) => item.courseId);
  await client.query('DELETE FROM favorites WHERE user_id = $1 AND course_id <> ALL($2)', [
    userId,
    courseIds,
  ]);
  for (const courseId of courseIds) {
    await client.query(
      'INSERT INTO favorites (user_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [userId, courseId]
    );
  }
}

async function saveProfile(client, profile) {
  await client.query('UPDATE users SET email = $2, birthday = $3, avatar = $4 WHERE id = $1', [
    profile.userId,
    profile.email,
    profile.birthday,
    profile.avatar,
  ]);
  await saveEnrollments(client, profile);
  await saveFavorites(client, profile);
}

const profiles = {
  key: (profile) => profile.userId,
  insert: saveProfile,
  update: saveProfile,
  async load(client) {
    const people = await selectAll(client, 'SELECT id, email, birthday, avatar FROM users');
    const enrollments = groupBy(
      await selectAll(
        client,
        `SELECT e.*, c.title, c.image,
                ARRAY(SELECT lesson_id FROM lesson_completions l
                      WHERE l.user_id = e.user_id AND l.course_id = e.course_id) AS completed
         FROM enrollments e JOIN courses c ON c.id = e.course_id
         ORDER BY e.course_id`
      ),
      'user_id'
    );
    const favorites = groupBy(
      await selectAll(
        client,
        `SELECT f.user_id, c.id, c.title, c.image, c.category, c.level
         FROM favorites f JOIN courses c ON c.id = f.course_id
         ORDER BY f.created_at, c.id`
      ),
      'user_id'
    );
    return people.map((person) => ({
      userId: person.id,
      email: person.email,
      birthday: person.birthday,
      avatar: person.avatar,
      myCourses: enrollments(person.id).map((row) => ({
        courseId: row.course_id,
        title: row.title,
        image: row.image,
        progress: row.progress,
        lastStudy: TIME.read(row.last_study_at),
        lastLessonId: row.last_lesson_id,
        completedLessons: row.completed,
      })),
      savedCourses: favorites(person.id).map((row) => ({
        courseId: row.id,
        title: row.title,
        image: row.image,
        tag: row.category,
        level: row.level,
      })),
    }));
  },
};

// --- 課程 ---
const coursesTable = table('courses', {
  id: 'id',
  teacherId: 'teacher_id',
  title: 'title',
  author: 'author',
  image: 'image',
  tag: 'category',
  level: 'level',
  dept: 'dept',
  courseType: 'course_type',
  description: 'description',
  price: 'price',
  students: 'students',
  isHot: 'is_hot',
  previewVideo: 'preview_video',
  status: 'status',
  publishAt: ['publish_at', ISO],
  createdAt: ['created_at', ISO],
});

async function saveCourseRelations(client, course) {
  await client.query('DELETE FROM course_units WHERE course_id = $1 AND NOT is_template', [
    course.id,
  ]);
  for (const [index, unit] of (course.units ?? []).entries()) {
    await client.query(
      `INSERT INTO course_units (course_id, position, unit_no, title, video, duration)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [course.id, index + 1, unit.id, unit.title, unit.video, Math.round(unit.duration ?? 0)]
    );
  }
  await client.query('DELETE FROM course_tags WHERE course_id = $1', [course.id]);
  await client.query(
    'INSERT INTO course_tags (course_id, tag_id) SELECT $1, unnest($2::integer[]) ON CONFLICT DO NOTHING',
    [course.id, course.tagIds ?? []]
  );
}

const courses = {
  ...coursesTable,
  async load(client) {
    const items = await coursesTable.load(client);
    const units = groupBy(
      await selectAll(client, 'SELECT * FROM course_units WHERE NOT is_template ORDER BY position'),
      'course_id'
    );
    const tagIds = groupBy(
      await selectAll(client, 'SELECT * FROM course_tags ORDER BY tag_id'),
      'course_id'
    );
    return items.map((course) => ({
      ...course,
      units: units(course.id).map((row) => ({
        id: row.unit_no,
        title: row.title,
        video: row.video,
        duration: row.duration,
      })),
      tagIds: tagIds(course.id).map((row) => row.tag_id),
    }));
  },
  async insert(client, course) {
    await coursesTable.insert(client, { ...course, description: course.description ?? '' });
    await saveCourseRelations(client, course);
  },
  async update(client, course) {
    await coursesTable.update(client, course);
    await saveCourseRelations(client, course);
  },
};

const courseDetails = {
  async load(client) {
    const units = groupBy(
      await selectAll(client, 'SELECT * FROM course_units WHERE is_template ORDER BY position'),
      'course_id'
    );
    const reviews = groupBy(
      await selectAll(client, 'SELECT * FROM testimonials WHERE course_id IS NOT NULL ORDER BY id'),
      'course_id'
    );
    const details = await selectAll(client, 'SELECT * FROM course_details');
    return details.map((row) => ({
      courseId: row.course_id,
      description: row.description,
      chapters: row.chapters,
      duration: row.duration,
      units: units(row.course_id).map(({ unit_no: id, title, lessons }) => ({
        id,
        title,
        ...(lessons.length ? { items: lessons } : {}),
      })),
      reviews: reviews(row.course_id).map(({ name, title, rating, text }) => ({
        name,
        title,
        rating,
        text,
      })),
    }));
  },
};

// --- 學習 ---
const reviewsTable = table('reviews', {
  id: 'id',
  courseId: 'course_id',
  userId: 'user_id',
  recommend: 'recommend',
  satisfaction: 'satisfaction',
  text: 'text',
  createdAt: ['created_at', TIME],
});

const reviews = {
  ...reviewsTable,
  async load(client) {
    const rows = await selectAll(
      client,
      'SELECT r.*, u.name FROM reviews r JOIN users u ON u.id = r.user_id ORDER BY r.id'
    );
    return rows.map((row) => ({ ...reviewsTable.read(row), name: row.name }));
  },
};

const discussionsTable = table('discussions', {
  id: 'id',
  courseId: 'course_id',
  userId: 'user_id',
  lessonId: 'lesson_id',
  lessonTitle: 'lesson_title',
  text: 'text',
  createdAt: ['created_at', TIME],
});

async function saveReplies(client, discussion) {
  for (const reply of discussion.replies) {
    await client.query(
      `INSERT INTO discussion_replies (discussion_id, id, user_id, text, created_at)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
      [discussion.id, reply.id, reply.userId, reply.text, TIME.write(reply.createdAt)]
    );
  }
}

const discussions = {
  ...discussionsTable,
  async load(client) {
    const rows = await selectAll(
      client,
      'SELECT d.*, u.name, u.role FROM discussions d JOIN users u ON u.id = d.user_id ORDER BY d.id'
    );
    const replies = groupBy(
      await selectAll(
        client,
        `SELECT r.*, u.name, u.role FROM discussion_replies r
         JOIN users u ON u.id = r.user_id ORDER BY r.id`
      ),
      'discussion_id'
    );
    return rows.map((row) => ({
      ...discussionsTable.read(row),
      name: row.name,
      role: row.role,
      replies: replies(row.id).map((reply) => ({
        id: reply.id,
        userId: reply.user_id,
        name: reply.name,
        role: reply.role,
        text: reply.text,
        createdAt: TIME.read(reply.created_at),
      })),
    }));
  },
  async insert(client, discussion) {
    await discussionsTable.insert(client, discussion);
    await saveReplies(client, discussion);
  },
  async update(client, discussion) {
    await discussionsTable.update(client, discussion);
    await saveReplies(client, discussion);
  },
};

async function saveStudyLog(client, { userId, courseId, date, seconds }) {
  await client.query(
    `INSERT INTO study_logs (user_id, course_id, studied_on, seconds) VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, course_id, studied_on) DO UPDATE SET seconds = excluded.seconds`,
    [userId, courseId, date, seconds]
  );
}

const studyLogs = {
  key: (item) => `${item.userId}:${item.courseId}:${item.date}`,
  async load(client) {
    const rows = await selectAll(client, 'SELECT * FROM study_logs ORDER BY studied_on');
    return rows.map((row) => ({
      userId: row.user_id,
      courseId: row.course_id,
      date: row.studied_on,
      seconds: row.seconds,
    }));
  },
  insert: saveStudyLog,
  update: saveStudyLog,
};

// --- 購物車：屬於會員或訪客，名稱與價格一律用課程目前的資料 ---
const cartItems = {
  key: (item) => `${item.userId}:${item.guestId}:${item.courseId}`,
  async load(client) {
    const rows = await selectAll(
      client,
      `SELECT i.user_id, i.guest_id, i.course_id, c.title, c.price
       FROM cart_items i JOIN courses c ON c.id = i.course_id ORDER BY i.id`
    );
    return rows.map((row) => ({
      userId: row.user_id,
      guestId: row.guest_id,
      courseId: row.course_id,
      title: row.title,
      price: row.price,
    }));
  },
  async insert(client, { userId, guestId, courseId }) {
    await client.query(
      'INSERT INTO cart_items (user_id, guest_id, course_id) VALUES ($1, $2, $3)',
      [userId, guestId, courseId]
    );
  },
  async remove(client, { userId, guestId, courseId }) {
    await client.query(
      `DELETE FROM cart_items WHERE course_id = $3
       AND user_id IS NOT DISTINCT FROM $1 AND guest_id IS NOT DISTINCT FROM $2`,
      [userId, guestId, courseId]
    );
  },
};

// --- 訂單 ---
const ordersTable = table(
  'orders',
  {
    id: 'id',
    userId: 'user_id',
    subtotal: 'subtotal',
    discount: 'discount',
    total: 'total',
    couponCode: 'coupon_code',
    paymentMethod: 'payment_method',
    status: 'status',
    date: 'ordered_on',
  },
  { autoId: false, orderBy: 'date' }
);

const orders = {
  ...ordersTable,
  async load(client) {
    const items = groupBy(
      await selectAll(client, 'SELECT * FROM order_items ORDER BY course_id'),
      'order_id'
    );
    return (await ordersTable.load(client)).map((order) => ({
      ...order,
      items: items(order.id).map((row) => ({
        courseId: row.course_id,
        title: row.title,
        price: row.price,
      })),
    }));
  },
  // 訂單成立後只會更新狀態，明細不再變動
  async insert(client, order) {
    await ordersTable.insert(client, order);
    for (const { courseId, title, price } of order.items) {
      await client.query(
        'INSERT INTO order_items (order_id, course_id, title, price) VALUES ($1, $2, $3, $4)',
        [order.id, courseId, title, price]
      );
    }
  },
};

// --- 網站內容（只讀） ---
const readOnly = (sql, toItem = (row) => row) => ({
  load: async (client) => (await selectAll(client, sql)).map(toItem),
});

const faqCategories = {
  async load(client) {
    const items = groupBy(
      await selectAll(client, 'SELECT * FROM faq_items ORDER BY position'),
      'category_id'
    );
    const categories = await selectAll(client, 'SELECT * FROM faq_categories ORDER BY position');
    return categories.map(({ id, title }) => ({
      id,
      title,
      items: items(id).map((item) => ({ title: item.title, content: item.content })),
    }));
  },
};

// 依外鍵關係排序：被參照的資料表在前，寫入時照這個順序
export const collections = {
  users,
  profiles,
  tags: table('tags', { id: 'id', name: 'name', description: 'description', style: 'style' }),
  courses,
  courseDetails,
  cartItems,
  coupons: table('coupons', {
    id: 'id',
    code: 'code',
    name: 'name',
    type: 'discount_type',
    value: 'value',
    minSpend: 'min_spend',
    expiresOn: 'expires_on',
    listed: 'is_listed',
    enabled: 'enabled',
  }),
  orders,
  studyLogs,
  reviews,
  discussions,
  notifications: table('notifications', {
    id: 'id',
    userId: 'user_id',
    type: 'type',
    title: 'title',
    message: 'message',
    link: 'link',
    read: 'is_read',
    createdAt: ['created_at', TIME],
  }),
  announcements: table('announcements', {
    id: 'id',
    title: 'title',
    type: 'type',
    content: 'content',
    status: 'status',
    updatedAt: ['updated_at', TIME],
  }),
  paymentMethods: table('payment_methods', {
    id: 'id',
    name: 'name',
    note: 'note',
    enabled: 'enabled',
    requiresCard: 'requires_card',
  }),
  ads: table('ads', {
    id: 'id',
    title: 'title',
    image: 'image',
    link: 'link',
    active: 'active',
    sortOrder: 'sort_order',
  }),
  sessions: tokenTable('sessions'),
  passwordResets: tokenTable('password_resets'),
  inquiries: table('inquiries', { id: 'id', name: 'name', email: 'email', message: 'message' }),
  emails: table('emails', { id: 'id', to: 'recipient', subject: 'subject', body: 'body' }),
  platformStats: readOnly('SELECT total_visits AS "totalVisits" FROM platform_stats'),
  testimonials: readOnly(
    'SELECT id, name, title, rating, text FROM testimonials WHERE course_id IS NULL ORDER BY id'
  ),
  faqCategories,
  quizQuestions: readOnly('SELECT * FROM quiz_questions ORDER BY id'),
  themes: readOnly('SELECT id, label, icon FROM themes ORDER BY position'),
  popularSearches: readOnly('SELECT term FROM popular_searches ORDER BY id', (row) => row.term),
};
