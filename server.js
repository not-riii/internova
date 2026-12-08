require('dotenv').config();

const bcrypt = require('bcryptjs');
const { createHash, randomBytes, timingSafeEqual } = require('crypto');
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const pool = require('./lib/db');
const MySQLSessionStore = require('./lib/mysql-session-store');

const app = express();
const port = Number(process.env.PORT) || 3000;
const production = process.env.NODE_ENV === 'production';
const demoAuthEnabled = !production && process.env.DEMO_AUTH_ENABLED === 'true';
const staffPasswordLoginEnabled = process.env.STAFF_PASSWORD_LOGIN_ENABLED === 'true';
const staffAdminPassword = process.env.STAFF_ADMIN_PASSWORD || '';
const staffRecruiterPassword = process.env.STAFF_RECRUITER_PASSWORD || '';
const staffRecruiterId = process.env.STAFF_RECRUITER_ID || 'r1';
const staffPasswordLoginAttempts = new Map();
const staffPasswordLoginWindowMs = 15 * 60 * 1000;
const staffPasswordLoginMaxAttempts = 5;
const sessionSecret = process.env.SESSION_SECRET || (!production ? require('crypto').randomBytes(48).toString('hex') : '');
if (staffPasswordLoginEnabled && (
  staffAdminPassword.length < 16
  || staffRecruiterPassword.length < 16
  || staffAdminPassword === staffRecruiterPassword
)) {
  throw new Error('Set distinct STAFF_ADMIN_PASSWORD and STAFF_RECRUITER_PASSWORD values of at least 16 characters.');
}
if (production && (!sessionSecret || sessionSecret.length < 32)) {
  throw new Error('Set SESSION_SECRET to a random value of at least 32 characters in production.');
}
if (production && (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD || !process.env.DB_NAME)) {
  throw new Error('Set DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME for production.');
}
if (production && process.env.DB_USER.toLowerCase() === 'root') {
  throw new Error('Use a dedicated non-root MySQL account in production.');
}

app.disable('x-powered-by');
if (production) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);
app.use(express.json({ limit: '2mb' }));
app.use((_request, response, next) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
  response.setHeader('Referrer-Policy', 'same-origin');
  response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.setHeader('Cache-Control', 'no-store');
  next();
});
app.use(express.static(path.join(__dirname, 'public')));
const sessionStore = production ? new MySQLSessionStore(pool) : undefined;
app.use(session({
  name: 'internova.sid',
  secret: sessionSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: production,
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000
  }
}));
const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 10, fieldSize: 16 * 1024 }
});

function asyncRoute(handler) {
  return (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next);
}

function requireRole(request, response, roles) {
  if (!roles.includes(request.session.user.role)) {
    response.status(403).json({ error: 'You do not have permission to perform this action.' });
    return false;
  }
  return true;
}

function regenerateSession(request) {
  return new Promise((resolve, reject) => {
    request.session.regenerate(error => error ? reject(error) : resolve());
  });
}

function staffPasswordLoginThrottle(request, response, next) {
  const now = Date.now();
  for (const [ip, attempts] of staffPasswordLoginAttempts) {
    const expiresAt = attempts.lockedUntil || attempts.windowStartedAt + staffPasswordLoginWindowMs;
    if (expiresAt <= now) {
      staffPasswordLoginAttempts.delete(ip);
    }
  }
  const attempts = staffPasswordLoginAttempts.get(request.ip);
  if (attempts?.lockedUntil > now) {
    return response.status(429).json({ error: 'Too many sign-in attempts. Try again in 15 minutes.' });
  }
  next();
}

function recordStaffPasswordLoginFailure(ip) {
  const now = Date.now();
  const current = staffPasswordLoginAttempts.get(ip);
  const attempts = !current || now - current.windowStartedAt >= staffPasswordLoginWindowMs
    ? { windowStartedAt: now, count: 0 }
    : current;
  attempts.count += 1;
  if (attempts.count >= staffPasswordLoginMaxAttempts) {
    attempts.lockedUntil = now + staffPasswordLoginWindowMs;
  }
  staffPasswordLoginAttempts.set(ip, attempts);
}

function matchesConfiguredPassword(supplied, expected) {
  const suppliedBytes = Buffer.from(supplied);
  const expectedBytes = Buffer.from(expected);
  return suppliedBytes.length === expectedBytes.length && timingSafeEqual(suppliedBytes, expectedBytes);
}

const allowedStudyFields = [
  'Business & Management', 'Computer Science & IT', 'Data Science & Analytics',
  'Design & Creative Arts', 'Engineering', 'Environmental Science',
  'Finance & Accounting', 'Human Resources', 'Marketing & Communications', 'Other'
];

function philippinesDateValue(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function closeExpiredInternships() {
  await pool.execute(
    "UPDATE internships SET status = 'Closed' WHERE status = 'Open' AND deadline IS NOT NULL AND deadline < ?",
    [philippinesDateValue()]
  );
}

async function userCanAccessApplication(user, applicationId) {
  if (user.role === 'admin') return true;
  const [rows] = user.role === 'student'
    ? await pool.execute(
      'SELECT id FROM applications WHERE id = ? AND applicant_id = ?',
      [applicationId, user.applicant_id]
    )
    : user.role === 'recruiter'
      ? await pool.execute(`
        SELECT a.id FROM applications a
        JOIN internship_recruiter_assignments ira ON ira.internship_id = a.internship_id
        WHERE a.id = ? AND ira.recruiter_id = ?
      `, [applicationId, user.recruiter_id])
      : [[]];
  return rows.length > 0;
}

function inspectResume(file) {
  const extension = path.extname(file.originalname).toLowerCase();
  const buffer = file.buffer;
  if (extension === '.pdf' && buffer.subarray(0, 5).toString() === '%PDF-') {
    return { mimeType: 'application/pdf', extension };
  }
  if (['.jpg', '.jpeg'].includes(extension) && buffer.length >= 3 &&
      buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', extension: '.jpg' };
  }
  if (extension === '.docx' && buffer.length >= 4 &&
      buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
    return { mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', extension };
  }
  return null;
}

function sendDatabaseError(response, error) {
  console.error(error);
  if (error instanceof multer.MulterError) {
    return response.status(400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'Resume must be 2 MB or smaller.' : 'Upload one resume file only.' });
  }
  const unavailable = ['ECONNREFUSED', 'ENOTFOUND', 'ER_BAD_DB_ERROR', 'ER_ACCESS_DENIED_ERROR'].includes(error.code);
  response.status(unavailable ? 503 : 500).json({
    error: unavailable ? 'MySQL is unavailable. Check your database service and .env settings.' : 'The request could not be completed.'
  });
}

app.get('/api/health', asyncRoute(async (_request, response) => {
  await pool.query('SELECT 1 FROM application_tracking_codes LIMIT 0');
  response.json({
    status: 'ok',
    database: 'connected',
    staffPasswordLogin: staffPasswordLoginEnabled
  });
}));

app.use('/api', (request, response, next) => {
  const publicEndpoints = new Set([
    'GET /health',
    'GET /auth/me',
    'POST /auth/login',
    'POST /auth/demo-login',
    'POST /auth/staff-password-login',
    'POST /auth/register',
    'POST /auth/logout',
    'GET /internships',
    'POST /applications',
    'POST /applications/lookup'
  ]);
  if (publicEndpoints.has(`${request.method} ${request.path}`) || request.session.user) return next();
  response.status(401).json({ error: 'Sign in to continue.' });
});

app.post('/api/auth/login', asyncRoute(async (request, response) => {
  const email = String(request.body.email || '').trim().toLowerCase();
  const password = String(request.body.password || '');
  const expectedRole = String(request.body.role || '').trim().toLowerCase();
  if (!email || email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length > 128) {
    return response.status(400).json({ error: 'Enter a valid email and password.' });
  }
  if (expectedRole && !['admin', 'recruiter'].includes(expectedRole)) {
    return response.status(400).json({ error: 'Choose Admin or Recruiter to sign in.' });
  }
  const [rows] = await pool.execute(`
    SELECT u.id, u.email, u.password_hash, u.role, u.display_name, u.applicant_id, u.recruiter_id,
      a.school, a.field_of_study
    FROM users u LEFT JOIN applicants a ON a.id = u.applicant_id
    WHERE u.email = ?
  `, [email]);
  if (!rows.length || !await bcrypt.compare(password, rows[0].password_hash)) {
    return response.status(401).json({ error: 'Email or password is incorrect.' });
  }
  const user = rows[0];
  if (expectedRole && user.role !== expectedRole) {
    return response.status(401).json({ error: 'This account does not match the selected role.' });
  }
  await regenerateSession(request);
  request.session.user = {
    id: user.id,
    email: user.email,
    role: user.role,
    display_name: user.display_name,
    applicant_id: user.applicant_id,
    recruiter_id: user.recruiter_id,
    school: user.school || '',
    field_of_study: user.field_of_study || ''
  };
  response.json({ user: request.session.user });
}));

app.post('/api/auth/staff-password-login', staffPasswordLoginThrottle, asyncRoute(async (request, response) => {
  if (!staffPasswordLoginEnabled) {
    return response.status(404).json({ error: 'Password-only staff sign-in is not enabled.' });
  }
  const role = String(request.body.role || '').trim().toLowerCase();
  const password = String(request.body.password || '');
  if (!['admin', 'recruiter'].includes(role) || !password || password.length > 128) {
    return response.status(400).json({ error: 'Choose a staff role and enter its password.' });
  }
  const expectedPassword = role === 'admin' ? staffAdminPassword : staffRecruiterPassword;
  if (!matchesConfiguredPassword(password, expectedPassword)) {
    recordStaffPasswordLoginFailure(request.ip);
    return response.status(401).json({ error: 'The password is incorrect.' });
  }

  let user = {
    id: 0,
    email: 'admin@staff.local',
    role,
    display_name: 'Admin',
    applicant_id: null,
    recruiter_id: null,
    school: '',
    field_of_study: ''
  };
  if (role === 'recruiter') {
    const [recruiters] = await pool.execute(
      'SELECT id, name, email FROM recruiters WHERE id = ? LIMIT 1',
      [staffRecruiterId]
    );
    if (!recruiters.length) {
      return response.status(503).json({ error: 'The configured recruiter account is missing from the database.' });
    }
    user = {
      ...user,
      email: recruiters[0].email,
      display_name: recruiters[0].name,
      recruiter_id: recruiters[0].id
    };
  }
  await regenerateSession(request);
  request.session.user = user;
  staffPasswordLoginAttempts.delete(request.ip);
  response.json({ user: request.session.user });
}));

if (demoAuthEnabled) {
  app.post('/api/auth/demo-login', (request, response) => {
    const role = String(request.body.role || '').trim().toLowerCase();
    const password = String(request.body.password || '');
    if (!['admin', 'recruiter'].includes(role) || !password || password.length > 128) {
      return response.status(400).json({ error: 'Choose a staff role and enter its demo password.' });
    }
    const expectedPassword = role === 'admin'
      ? process.env.DEMO_ADMIN_PASSWORD || 'admin123'
      : process.env.DEMO_RECRUITER_PASSWORD || 'recruiter123';
    if (password !== expectedPassword) {
      return response.status(401).json({ error: 'The demo password is incorrect.' });
    }
    response.json({
      user: {
        id: 0,
        email: `${role}@demo.local`,
        role,
        display_name: role === 'admin' ? 'Admin Demo' : 'Recruiter Demo',
        applicant_id: null,
        recruiter_id: role === 'recruiter' ? 'r1' : null,
        school: '',
        field_of_study: ''
      }
    });
  });
}

app.post('/api/auth/register', asyncRoute(async (request, response) => {
  const fullName = String(request.body.full_name || '').trim();
  const email = String(request.body.email || '').trim().toLowerCase();
  const password = String(request.body.password || '');
  const school = String(request.body.school || '').trim();
  const fieldOfStudy = String(request.body.field_of_study || '').trim();
  if (!fullName || !email || !school || !fieldOfStudy || !allowedStudyFields.includes(fieldOfStudy)) {
    return response.status(400).json({ error: 'Complete your name, email, school, and field of study.' });
  }
  if (fullName.length > 160 || school.length > 160 || email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response.status(400).json({ error: 'Enter valid profile details.' });
  }
  if (password.length < 12 || password.length > 128) {
    return response.status(400).json({ error: 'Use a password between 12 and 128 characters.' });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) {
      await connection.rollback();
      return response.status(409).json({ error: 'An account with this email already exists.' });
    }
    const [applicantResult] = await connection.execute(
      'INSERT INTO applicants (full_name, email, school, field_of_study) VALUES (?, ?, ?, ?)',
      [fullName, email, school, fieldOfStudy]
    );
    const passwordHash = await bcrypt.hash(password, 12);
    const [userResult] = await connection.execute(
      "INSERT INTO users (email, password_hash, role, display_name, applicant_id) VALUES (?, ?, 'student', ?, ?)",
      [email, passwordHash, fullName, applicantResult.insertId]
    );
    await connection.commit();
    await regenerateSession(request);
    request.session.user = {
      id: userResult.insertId,
      email,
      role: 'student',
      display_name: fullName,
      applicant_id: applicantResult.insertId,
      recruiter_id: null,
      school,
      field_of_study: fieldOfStudy
    };
    response.status(201).json({ user: request.session.user });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'An account with this email already exists.' });
    throw error;
  } finally {
    connection.release();
  }
}));

app.get('/api/auth/me', (request, response) => {
  if (!request.session.user) return response.status(401).json({ error: 'Sign in to continue.' });
  response.json({ user: request.session.user });
});

app.post('/api/auth/logout', (request, response, next) => {
  request.session.destroy(error => {
    if (error) return next(error);
    response.clearCookie('internova.sid', {
      httpOnly: true,
      secure: production,
      sameSite: 'lax'
    });
    response.json({ message: 'Signed out.' });
  });
});

app.get('/api/dashboard/summary', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin', 'recruiter'])) return;
  await closeExpiredInternships();
  const user = request.session.user;
  const scopedApplications = user.role === 'recruiter'
    ? 'JOIN internship_recruiter_assignments ira ON ira.internship_id = a.internship_id AND ira.recruiter_id = ?'
    : '';
  const [[summary]] = await pool.execute(`
    SELECT
      (SELECT COUNT(*) FROM internships i ${user.role === 'recruiter' ? 'JOIN internship_recruiter_assignments ira ON ira.internship_id = i.id' : ''}
        ${user.role === 'recruiter' ? 'WHERE ira.recruiter_id = ?' : ''}) AS internship_count,
      (SELECT COUNT(*) FROM internships i ${user.role === 'recruiter' ? 'JOIN internship_recruiter_assignments ira ON ira.internship_id = i.id' : ''}
        WHERE i.status = 'Open' AND (i.deadline IS NULL OR i.deadline >= ?) ${user.role === 'recruiter' ? 'AND ira.recruiter_id = ?' : ''}) AS open_count,
      (SELECT COUNT(DISTINCT a.id) FROM applications a ${scopedApplications}) AS application_count,
      (SELECT COUNT(DISTINCT a.id) FROM applications a ${scopedApplications} WHERE a.status IN ('Submitted', 'Under review')) AS review_count,
      (SELECT COUNT(DISTINCT a.id) FROM applications a ${scopedApplications} WHERE a.status = 'Accepted') AS accepted_count
  `, user.role === 'recruiter'
    ? [user.recruiter_id, philippinesDateValue(), user.recruiter_id, user.recruiter_id, user.recruiter_id, user.recruiter_id]
    : [philippinesDateValue()]);
  response.json(summary);
}));

app.get('/api/internships', asyncRoute(async (request, response) => {
  await closeExpiredInternships();
  const search = `%${String(request.query.search || '').trim()}%`;
  const user = request.session.user;
  const status = user && user.role !== 'student' ? String(request.query.status || '').trim() : 'Open';
  const includeArchived = user?.role === 'admin' && String(request.query.include_archived || '') === 'true';
  const recruiterFilter = user?.role === 'recruiter';
  const [rows] = await pool.execute(`
    SELECT i.*, COUNT(a.id) AS applicant_count
    FROM internships i LEFT JOIN applications a ON a.internship_id = i.id
    WHERE (i.title LIKE ? OR i.company LIKE ? OR i.location LIKE ?)
      AND (? = '' OR i.status = ?)
      AND (? = TRUE OR i.archived = FALSE)
      AND (? = FALSE OR EXISTS (
        SELECT 1 FROM internship_recruiter_assignments assigned
        WHERE assigned.internship_id = i.id AND assigned.recruiter_id = ?
      ))
    GROUP BY i.id ORDER BY i.created_at DESC, i.id DESC
  `, [search, search, search, status, status, includeArchived, recruiterFilter, user?.recruiter_id || '']);
  for (const row of rows) {
    if (user?.role === 'admin') {
      const [assignments] = await pool.execute(`
        SELECT recruiter_id FROM internship_recruiter_assignments WHERE internship_id = ?
      `, [row.id]);
      row.assignedRecruiterIds = assignments.map(item => item.recruiter_id);
    } else if (user?.role === 'recruiter') {
      row.assignedRecruiterIds = [user.recruiter_id];
    } else {
      delete row.applicant_count;
    }
  }
  response.json(rows);
}));

app.post('/api/internships', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin'])) return;
  const { title, company, location, internship_type, compensation_type, stipend, deadline, description,
    hours_per_week, duration_weeks, eligibility, study_fields } = request.body;
  if (![title, company, location, internship_type].every(value => typeof value === 'string' && value.trim())) {
    return response.status(400).json({ error: 'Title, company, location, and internship type are required.' });
  }
  if (!['On-site', 'Hybrid', 'Remote'].includes(internship_type)) {
    return response.status(400).json({ error: 'Choose a valid internship type.' });
  }
  if (!['Hourly wage', 'Fixed stipend', 'Unpaid', 'Not specified'].includes(compensation_type)) {
    return response.status(400).json({ error: 'Choose a valid compensation type.' });
  }
  const payAmount = stipend === undefined || stipend === null || stipend === '' ? null : Number(stipend);
  if (['Hourly wage', 'Fixed stipend'].includes(compensation_type) && (payAmount === null || !Number.isFinite(payAmount) || payAmount < 0)) {
    return response.status(400).json({ error: 'Enter a valid non-negative pay amount in PHP.' });
  }
  const [result] = await pool.execute(`
    INSERT INTO internships (title, company, location, internship_type, compensation_type, stipend, hours_per_week, duration_weeks, deadline, description, eligibility, study_fields)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON))
  `, [
    title.trim(),
    company.trim(),
    location.trim(),
    internship_type,
    compensation_type,
    ['Unpaid', 'Not specified'].includes(compensation_type) ? null : payAmount,
    hours_per_week === '' || hours_per_week == null ? null : Number(hours_per_week),
    duration_weeks === '' || duration_weeks == null ? null : Number(duration_weeks),
    deadline || null,
    description?.trim() || null,
    eligibility?.trim() || null,
    JSON.stringify(Array.isArray(study_fields) ? study_fields : [])
  ]);
  response.status(201).json({ id: result.insertId, message: 'Internship created.' });
}));

app.patch('/api/internships/:id/status', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin'])) return;
  const { status } = request.body;
  if (!['Open', 'Paused', 'Closed'].includes(status)) return response.status(400).json({ error: 'Choose a valid internship status.' });
  const [rows] = await pool.execute('SELECT id, deadline FROM internships WHERE id = ?', [request.params.id]);
  if (!rows.length) return response.status(404).json({ error: 'Internship not found.' });
  if (status === 'Open' && rows[0].deadline && rows[0].deadline < philippinesDateValue()) {
    return response.status(400).json({ error: 'Update the deadline before reopening this internship.' });
  }
  const [result] = await pool.execute('UPDATE internships SET status = ? WHERE id = ?', [status, request.params.id]);
  response.json({ message: 'Internship status updated.' });
}));

app.get('/api/applications', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin', 'recruiter', 'student'])) return;
  const search = `%${String(request.query.search || '').trim()}%`;
  const status = String(request.query.status || '').trim();
  const user = request.session.user;
  const accessFilter = user.role === 'student'
    ? 'AND a.applicant_id = ?'
    : user.role === 'recruiter'
      ? `AND EXISTS (SELECT 1 FROM internship_recruiter_assignments ira
          WHERE ira.internship_id = a.internship_id AND ira.recruiter_id = ?)`
      : '';
  const values = [search, search, search, search, status, status];
  if (user.role === 'student') values.push(user.applicant_id);
  if (user.role === 'recruiter') values.push(user.recruiter_id);
  const applicationFields = user.role === 'student'
    ? 'a.id, a.status, a.applied_at, a.updated_at, a.phone, a.resume_id, a.resume_name, a.resume_type, p.full_name, p.email, p.school, p.field_of_study, i.id AS internship_id, i.title AS internship_title, i.company'
    : 'a.id, a.status, a.applied_at, a.updated_at, a.phone, a.notes, a.rating, a.interview_at, a.resume_id, a.resume_name, a.resume_type, p.full_name, p.email, p.school, p.field_of_study, i.id AS internship_id, i.title AS internship_title, i.company';
  const [rows] = await pool.execute(`
    SELECT ${applicationFields}
    FROM applications a JOIN applicants p ON p.id = a.applicant_id JOIN internships i ON i.id = a.internship_id
    WHERE (p.full_name LIKE ? OR p.email LIKE ? OR i.title LIKE ? OR i.company LIKE ?)
      AND (? = '' OR a.status = ?)
      ${accessFilter}
    ORDER BY a.applied_at DESC, a.id DESC
  `, values);
  response.json(rows);
}));

app.patch('/api/applications/:id/status', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin', 'recruiter'])) return;
  const { status } = request.body;
  if (!['Submitted', 'Under review', 'Interview', 'Accepted', 'Rejected'].includes(status)) {
    return response.status(400).json({ error: 'Choose a valid application status.' });
  }
  if (!await userCanAccessApplication(request.session.user, request.params.id)) return response.status(404).json({ error: 'Application not found.' });
  const [rows] = await pool.execute('SELECT id, status FROM applications WHERE id = ?', [request.params.id]);
  if (!rows.length) return response.status(404).json({ error: 'Application not found.' });
  if (request.session.user.role === 'recruiter') {
    if (['Accepted', 'Rejected'].includes(status)) {
      return response.status(403).json({ error: 'Only admins can accept or reject applications.' });
    }
    const recruiterStages = ['Submitted', 'Under review', 'Interview'];
    const currentStage = recruiterStages.indexOf(rows[0].status);
    const nextStage = recruiterStages.indexOf(status);
    if (currentStage < 0 || nextStage < currentStage) {
      return response.status(403).json({ error: 'Recruiters can only advance candidates through review stages.' });
    }
  }
  if (rows[0].status === status) return response.json({ message: 'Application status is unchanged.' });
  await pool.execute('UPDATE applications SET status = ? WHERE id = ?', [status, request.params.id]);
  await pool.execute('INSERT INTO application_stage_history (application_id, status) VALUES (?, ?)', [request.params.id, status]);
  response.json({ message: 'Application status updated.' });
}));

app.put('/api/internships/:id', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin'])) return;
  const id = Number(request.params.id);
  const body = request.body;
  const allowed = ['title', 'company', 'location', 'internship_type', 'compensation_type', 'stipend', 'hours_per_week', 'duration_weeks', 'deadline', 'description', 'eligibility', 'study_fields'];
  const fields = allowed.filter(field => Object.prototype.hasOwnProperty.call(body, field));
  if (!fields.length) return response.status(400).json({ error: 'No internship changes supplied.' });
  const values = fields.map(field => {
    if (field === 'study_fields') return JSON.stringify(Array.isArray(body[field]) ? body[field] : []);
    return body[field] === '' ? null : body[field];
  });
  await pool.execute(
    `UPDATE internships SET ${fields.map(field => `${field} = ?`).join(', ')} WHERE id = ?`,
    [...values, id]
  );
  const [rows] = await pool.execute('SELECT id FROM internships WHERE id = ?', [id]);
  if (!rows.length) return response.status(404).json({ error: 'Internship not found.' });
  response.json({ message: 'Internship updated.' });
}));

app.patch('/api/internships/:id/archive', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin'])) return;
  const id = Number(request.params.id);
  const [rows] = await pool.execute('SELECT id FROM internships WHERE id = ?', [id]);
  if (!rows.length) return response.status(404).json({ error: 'Internship not found.' });
  await pool.execute('UPDATE internships SET archived = ? WHERE id = ?', [Boolean(request.body.archived), id]);
  response.json({ message: request.body.archived ? 'Internship archived.' : 'Internship restored.' });
}));

app.patch('/api/internships/:id/assignments', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin'])) return;
  const id = Number(request.params.id);
  const recruiterIds = [...new Set(Array.isArray(request.body.recruiterIds) ? request.body.recruiterIds : [])];
  const [rows] = await pool.execute('SELECT id FROM internships WHERE id = ?', [id]);
  if (!rows.length) return response.status(404).json({ error: 'Internship not found.' });
  if (recruiterIds.length) {
    const placeholders = recruiterIds.map(() => '?').join(',');
    const [active] = await pool.execute(`SELECT id FROM recruiters WHERE id IN (${placeholders})`, recruiterIds);
    if (active.length !== recruiterIds.length) return response.status(400).json({ error: 'Choose active recruiters only.' });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('DELETE FROM internship_recruiter_assignments WHERE internship_id = ?', [id]);
    for (const recruiterId of recruiterIds) {
      await connection.execute('INSERT INTO internship_recruiter_assignments (internship_id, recruiter_id) VALUES (?, ?)', [id, recruiterId]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  response.json({ message: 'Internship assignments updated.' });
}));

app.get('/api/team', asyncRoute(async (_request, response) => {
  if (!requireRole(_request, response, ['admin'])) return;
  const [rows] = await pool.query(`
    SELECT r.*, COUNT(i.id) AS assigned_count
    FROM recruiters r
    LEFT JOIN internship_recruiter_assignments ira ON ira.recruiter_id = r.id
    LEFT JOIN internships i ON i.id = ira.internship_id AND i.archived = FALSE
    GROUP BY r.id ORDER BY r.name
  `);
  response.json(rows);
}));

app.post('/api/team', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin'])) return;
  const recruiter = request.body.recruiter;
  if (!recruiter || typeof recruiter.name !== 'string' || typeof recruiter.email !== 'string') {
    return response.status(400).json({ error: 'Enter a recruiter name and email.' });
  }
  const name = recruiter.name.trim();
  const email = recruiter.email.trim();
  if (!name || name.length > 160 || !email || email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response.status(400).json({ error: 'Enter a valid recruiter name and email.' });
  }
  if (recruiter.id !== undefined && (typeof recruiter.id !== 'string' || recruiter.id.length > 36)) {
    return response.status(400).json({ error: 'Recruiter ID is invalid.' });
  }
  const id = recruiter.id || `r-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await pool.execute('INSERT INTO recruiters (id, name, email) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), email = VALUES(email)', [id, name, email]);
  response.status(201).json({ message: 'Recruiter added.' });
}));

app.delete('/api/team/:id', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin'])) return;
  const [rows] = await pool.execute('SELECT id FROM recruiters WHERE id = ?', [request.params.id]);
  if (!rows.length) return response.status(404).json({ error: 'Recruiter not found.' });
  await pool.execute('DELETE FROM recruiters WHERE id = ?', [request.params.id]);
  response.json({ message: 'Recruiter removed and their role assignments cleared.' });
}));

app.get('/api/activity', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin'])) return;
  const [rows] = await pool.query('SELECT * FROM activity_log ORDER BY created_at DESC LIMIT 100');
  response.json(rows);
}));

app.get('/api/notifications', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin'])) return;
  const [rows] = await pool.query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50');
  response.json(rows);
}));

app.delete('/api/notifications', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin'])) return;
  await pool.query('DELETE FROM notifications');
  response.json({ message: 'Notifications cleared.' });
}));

app.post('/api/applications/lookup', asyncRoute(async (request, response) => {
  const trackingCode = String(request.body.tracking_code || '').trim();
  if (!/^[A-Za-z0-9_-]{32}$/.test(trackingCode)) {
    return response.status(400).json({ error: 'Enter the 32-character tracking code.' });
  }
  const tokenHash = createHash('sha256').update(trackingCode).digest('hex');
  const [rows] = await pool.execute(`
    SELECT a.id, a.status, a.applied_at, a.updated_at, p.full_name, p.email,
      i.title AS internship_title, i.company
    FROM application_tracking_codes t
    JOIN applications a ON a.id = t.application_id
    JOIN applicants p ON p.id = a.applicant_id
    JOIN internships i ON i.id = a.internship_id
    WHERE t.token_hash = ?
  `, [tokenHash]);
  if (!rows.length) return response.status(404).json({ error: 'Tracking code not found.' });
  response.json(rows[0]);
}));

app.post('/api/applications', resumeUpload.single('resume'), asyncRoute(async (request, response) => {
  const body = request.body;
  const fullName = String(body.full_name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const school = String(body.school || '').trim();
  const fieldOfStudy = String(body.field_of_study || '').trim();
  const required = [fullName, email, school, fieldOfStudy, body.internship_id];
  if (required.some(field => field === undefined || field === null || String(field).trim() === '')) {
    return response.status(400).json({ error: 'Complete all required application fields.' });
  }
  if (fullName.length > 160 || email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      school.length > 160 || String(body.phone || '').trim().length > 40) {
    return response.status(400).json({ error: 'Enter valid application details.' });
  }
  if (!allowedStudyFields.includes(fieldOfStudy)) {
    return response.status(400).json({ error: 'Choose a valid field of study.' });
  }
  if (!request.file) return response.status(400).json({ error: 'Attach a PDF, DOCX, or JPEG resume.' });
  const resumeType = inspectResume(request.file);
  if (!resumeType) return response.status(400).json({ error: 'Resume contents must match a PDF, DOCX, or JPEG file.' });
  const resumeName = path.basename(request.file.originalname.replace(/\\/g, '/')).replace(/[^\w.-]/g, '_').slice(-255) || `resume${resumeType.extension}`;
  const trackingCode = randomBytes(24).toString('base64url');
  const trackingCodeHash = createHash('sha256').update(trackingCode).digest('hex');
  const internshipId = Number(body.internship_id);
  if (!Number.isSafeInteger(internshipId) || internshipId < 1) {
    return response.status(400).json({ error: 'Choose a valid internship.' });
  }
  await closeExpiredInternships();
  const [internships] = await pool.execute(
    'SELECT id FROM internships WHERE id = ? AND status = ? AND archived = FALSE AND (deadline IS NULL OR deadline >= ?)',
    [internshipId, 'Open', philippinesDateValue()]
  );
  if (!internships.length) return response.status(400).json({ error: 'This internship is no longer accepting applications.' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existingApplicants] = await connection.execute(
      'SELECT id FROM applicants WHERE email = ? FOR UPDATE',
      [email]
    );
    let applicantId;
    if (existingApplicants.length) {
      applicantId = existingApplicants[0].id;
      await connection.execute(
        'UPDATE applicants SET full_name = ?, school = ?, field_of_study = ? WHERE id = ?',
        [fullName, school, fieldOfStudy, applicantId]
      );
    } else {
      const [applicantResult] = await connection.execute(
        'INSERT INTO applicants (full_name, email, school, field_of_study) VALUES (?, ?, ?, ?)',
        [fullName, email, school, fieldOfStudy]
      );
      applicantId = applicantResult.insertId;
    }
    const [insertedApplication] = await connection.execute(`
      INSERT INTO applications (applicant_id, internship_id, phone, resume_name, resume_type)
      VALUES (?, ?, ?, ?, ?)
    `, [
      applicantId,
      internshipId,
      String(body.phone || '').trim() || null,
      resumeName,
      resumeType.mimeType
    ]);
    await connection.execute(
      'INSERT INTO application_tracking_codes (application_id, token_hash) VALUES (?, ?)',
      [insertedApplication.insertId, trackingCodeHash]
    );
    await connection.execute(`
      INSERT INTO application_resumes (application_id, file_name, mime_type, file_size, file_data)
      VALUES (?, ?, ?, ?, ?)
    `, [
      insertedApplication.insertId,
      resumeName,
      resumeType.mimeType,
      request.file.size,
      request.file.buffer
    ]);
    await connection.execute('UPDATE applications SET resume_id = ? WHERE id = ?', [String(insertedApplication.insertId), insertedApplication.insertId]);
    await connection.execute('INSERT INTO application_stage_history (application_id, status) VALUES (?, ?)', [insertedApplication.insertId, 'Submitted']);
    await connection.execute('INSERT INTO notifications (message) VALUES (?)', [`New application from ${fullName}.`]);
    await connection.commit();
    response.status(201).json({
      id: insertedApplication.insertId,
      trackingCode,
      message: 'Application received. Save your tracking code to check your decision preview later.'
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'You have already applied for this internship.' });
    throw error;
  } finally {
    connection.release();
  }
}));

app.get('/api/applications/:id/resume', asyncRoute(async (request, response) => {
  if (!await userCanAccessApplication(request.session.user, request.params.id)) {
    return response.status(404).json({ error: 'Resume not found.' });
  }
  const [rows] = await pool.execute(
    'SELECT file_name, mime_type, file_data FROM application_resumes WHERE application_id = ?',
    [request.params.id]
  );
  if (!rows.length) return response.status(404).json({ error: 'Resume not found.' });
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.attachment(rows[0].file_name);
  response.type(rows[0].mime_type).send(rows[0].file_data);
}));

app.get('/api/applications/:id', asyncRoute(async (request, response) => {
  if (!await userCanAccessApplication(request.session.user, request.params.id)) {
    return response.status(404).json({ error: 'Application not found.' });
  }
  const student = request.session.user.role === 'student';
  const applicationFields = student
    ? 'a.id, a.status, a.applied_at, a.updated_at, a.phone, a.resume_id, a.resume_name, a.resume_type, p.full_name, p.email, p.school, p.field_of_study, i.id AS internship_id, i.title AS internship_title, i.company'
    : 'a.id, a.status, a.applied_at, a.updated_at, a.phone, a.notes, a.rating, a.interview_at, a.resume_id, a.resume_name, a.resume_type, p.full_name, p.email, p.school, p.field_of_study, i.id AS internship_id, i.title AS internship_title, i.company';
  const [rows] = await pool.execute(`
    SELECT ${applicationFields}
    FROM applications a
    JOIN applicants p ON p.id = a.applicant_id
    JOIN internships i ON i.id = a.internship_id
    WHERE a.id = ?
  `, [request.params.id]);
  if (!rows.length) return response.status(404).json({ error: 'Application not found.' });
  if (student) return response.json({ ...rows[0], stage_history: [] });
  const [history] = await pool.execute(
    'SELECT status, changed_at FROM application_stage_history WHERE application_id = ? ORDER BY changed_at, id',
    [request.params.id]
  );
  response.json({ ...rows[0], stage_history: history });
}));

app.patch('/api/applications/:id/details', asyncRoute(async (request, response) => {
  if (!requireRole(request, response, ['admin', 'recruiter'])) return;
  if (!await userCanAccessApplication(request.session.user, request.params.id)) {
    return response.status(404).json({ error: 'Application not found.' });
  }
  const allowed = ['notes', 'interview_at', 'rating'];
  const fields = allowed.filter(field => Object.prototype.hasOwnProperty.call(request.body, field));
  if (!fields.length) return response.status(400).json({ error: 'No candidate details supplied.' });
  if (fields.includes('notes') && (typeof request.body.notes !== 'string' || request.body.notes.length > 2000)) {
    return response.status(400).json({ error: 'Notes must be 2,000 characters or fewer.' });
  }
  if (fields.includes('rating') && (!Number.isInteger(Number(request.body.rating)) || Number(request.body.rating) < 0 || Number(request.body.rating) > 5)) {
    return response.status(400).json({ error: 'Rating must be a whole number from 0 to 5.' });
  }
  if (fields.includes('interview_at') && request.body.interview_at &&
      !Number.isFinite(new Date(request.body.interview_at).getTime())) {
    return response.status(400).json({ error: 'Enter a valid interview date and time.' });
  }
  const values = fields.map(field => request.body[field] === '' ? null : request.body[field]);
  await pool.execute(
    `UPDATE applications SET ${fields.map(field => `${field} = ?`).join(', ')} WHERE id = ?`,
    [...values, request.params.id]
  );
  const [rows] = await pool.execute('SELECT id FROM applications WHERE id = ?', [request.params.id]);
  if (!rows.length) return response.status(404).json({ error: 'Application not found.' });
  response.json({ message: 'Candidate details saved.' });
}));

app.use('/api', (_request, response) => response.status(404).json({ error: 'API route not found.' }));
app.use((error, _request, response, _next) => sendDatabaseError(response, error));
app.listen(port, () => console.log(`Internship Hub running at http://localhost:${port}`));
