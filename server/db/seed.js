// 把 server/db.json 的示範資料寫入資料庫，與 GitHub Pages 的靜態版使用同一份內容
import fs from 'fs';
import { createDefaultProfile } from '../../src/lib/api/services/auth.js';
import { buildLessons, getCompletedLessons } from '../../src/lib/api/services/learning.js';
import { fromSeed } from '../../src/lib/api/services/study.js';
import { collections } from './collections.js';
import { hashPassword } from './password.js';

const data = JSON.parse(fs.readFileSync(new URL('../db.json', import.meta.url), 'utf8'));

async function insertAll(client, name, items = data[name]) {
  for (const item of items) await collections[name].insert(client, item);
}

async function insertRows(client, table, rows) {
  for (const row of rows) {
    const columns = Object.keys(row);
    const slots = columns.map((_, index) => `$${index + 1}`);
    await client.query(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${slots.join(', ')})`,
      Object.values(row)
    );
  }
}

// 示範資料的進度只有百分比，換算成已完成的章節
function withCompletedLessons(profile) {
  return {
    ...createDefaultProfile(profile.userId, ''),
    ...profile,
    myCourses: profile.myCourses.map((item) => {
      const detail = data.courseDetails.find((entry) => entry.courseId === item.courseId);
      return { ...item, completedLessons: getCompletedLessons(item, buildLessons(detail.units)) };
    }),
  };
}

export async function seed(client) {
  const users = data.users.map((user) => ({ ...user, password: hashPassword(user.password) }));
  await insertAll(client, 'users', users);
  await insertAll(client, 'tags');
  await insertAll(client, 'courses');
  await insertRows(
    client,
    'course_details',
    data.courseDetails.map(({ courseId, description, chapters, duration }) => ({
      course_id: courseId,
      description,
      chapters,
      duration,
    }))
  );
  await insertRows(
    client,
    'course_units',
    data.courseDetails.flatMap(({ courseId, units }) =>
      units.map((unit, index) => ({
        course_id: courseId,
        is_template: true,
        position: index + 1,
        unit_no: unit.id,
        title: unit.title,
        lessons: unit.items ?? [],
      }))
    )
  );
  await insertRows(
    client,
    'testimonials',
    [
      ...data.testimonials,
      ...data.courseDetails.flatMap((detail) =>
        detail.reviews.map((review) => ({ ...review, courseId: detail.courseId }))
      ),
    ].map(({ courseId = null, name, title, rating, text }) => ({
      course_id: courseId,
      name,
      title,
      rating,
      text,
    }))
  );
  await insertAll(client, 'profiles', data.userProfiles.map(withCompletedLessons));

  await insertAll(client, 'studyLogs', fromSeed(data.studyLogs));

  for (const name of [
    'coupons',
    'orders',
    'reviews',
    'discussions',
    'notifications',
    'announcements',
    'paymentMethods',
    'ads',
  ]) {
    await insertAll(client, name);
  }

  await insertRows(client, 'platform_stats', [{ total_visits: data.platformStats.totalVisits }]);
  await insertRows(
    client,
    'faq_categories',
    data.faqCategories.map(({ id, title }, position) => ({ id, title, position }))
  );
  await insertRows(
    client,
    'faq_items',
    data.faqCategories.flatMap((category) =>
      category.items.map(({ title, content }, position) => ({
        category_id: category.id,
        position,
        title,
        content,
      }))
    )
  );
  await insertRows(client, 'quiz_questions', data.quizQuestions);
  await insertRows(
    client,
    'themes',
    data.themes.map((theme, position) => ({ ...theme, position }))
  );
  await insertRows(client, 'popular_searches', data.popularSearches.map(({ term }) => ({ term })));
}
