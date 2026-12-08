const applicationStatuses = ['Submitted', 'Under review', 'Interview', 'Accepted', 'Rejected'];
const legacyUsdToPhpRate = 62.968;
const sampleCompensationVersion = 2;
const applicantCleanupVersion = 1;
const sampleCompensation = new Map([
  [1, { compensation_type: 'Hourly wage', stipend: '150.00' }],
  [2, { compensation_type: 'Hourly wage', stipend: '150.00' }],
  [3, { compensation_type: 'Hourly wage', stipend: '125.00' }],
  [4, { compensation_type: 'Hourly wage', stipend: '125.00' }],
  [5, { compensation_type: 'Unpaid' }],
  [6, { compensation_type: 'Unpaid' }],
  [7, { compensation_type: 'Hourly wage', stipend: '125.00' }],
  [8, { compensation_type: 'Unpaid' }],
  [9, { compensation_type: 'Hourly wage', stipend: '100.00' }],
  [10, { compensation_type: 'Unpaid' }]
]);
const phpFormatter = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const studyFields = [
  'Business & Management',
  'Computer Science & IT',
  'Data Science & Analytics',
  'Design & Creative Arts',
  'Engineering',
  'Environmental Science',
  'Finance & Accounting',
  'Human Resources',
  'Marketing & Communications',
  'Other'
];
const toast = document.querySelector('#toast');
const modal = document.querySelector('#internship-modal');
const internshipForm = document.querySelector('#internship-form');
let toastTimeout;
let demoMode = false;
let staffPasswordLoginEnabled = false;
let authUser = null;
let studentInternships = [];
let selectedStudentStudyField = '';
const brandIntroCooldownMs = 5 * 60 * 1000;
const brandIntroLastShownKey = 'internova-brand-intro-last-shown';
let brandIntroLastShownAt = 0;

let demoInternships = [
  { id: 1, title: 'Product Design Intern', company: 'Northstar Labs', location: 'New York, NY', internship_type: 'Hybrid', compensation_type: 'Hourly wage', stipend: '150.00', hours_per_week: '20', duration_weeks: '12', deadline: '2026-11-20', description: 'Support product discovery, interaction design, and usability testing with a small design team.', eligibility: 'Current student pursuing design or a related field.', study_fields: ['Design & Creative Arts'], status: 'Closed', created_at: '2026-10-15', applicant_count: 1, assignedRecruiterIds: ['r1'], archived: false },
  { id: 2, title: 'Software Engineering Intern', company: 'Fieldnote', location: 'Remote', internship_type: 'Remote', compensation_type: 'Hourly wage', stipend: '150.00', hours_per_week: '25', duration_weeks: '12', deadline: '2026-11-28', description: 'Build and test features across a modern web application with guidance from senior engineers.', eligibility: 'Experience with programming fundamentals and version control.', study_fields: ['Computer Science & IT', 'Engineering'], status: 'Open', created_at: '2026-10-14', applicant_count: 1, assignedRecruiterIds: ['r2'], archived: false },
  { id: 3, title: 'Data & Insights Intern', company: 'Common Thread', location: 'Chicago, IL', internship_type: 'On-site', compensation_type: 'Hourly wage', stipend: '125.00', hours_per_week: '20', duration_weeks: '10', deadline: '2026-12-05', description: 'Help turn customer and operational data into clear, useful product insights.', eligibility: 'Current student with an interest in data analysis.', study_fields: ['Data Science & Analytics', 'Computer Science & IT'], status: 'Open', created_at: '2026-10-13', applicant_count: 1, assignedRecruiterIds: ['r1', 'r2'], archived: false },
  { id: 4, title: 'Brand Strategy Intern', company: 'Daybreak Studio', location: 'Austin, TX', internship_type: 'Hybrid', compensation_type: 'Hourly wage', stipend: '125.00', hours_per_week: '20', duration_weeks: '10', deadline: '2026-10-30', description: 'Contribute research and creative thinking to brand strategy and campaign work.', eligibility: '', study_fields: ['Marketing & Communications', 'Business & Management'], status: 'Paused', created_at: '2026-10-12', applicant_count: 1, assignedRecruiterIds: ['r2'], archived: false },
  { id: 5, title: 'People Operations Intern', company: 'Northstar Labs', location: 'New York, NY', internship_type: 'On-site', compensation_type: 'Unpaid', hours_per_week: '20', duration_weeks: '12', deadline: '2026-12-12', description: 'Partner with the people team on candidate experience, onboarding, and internal programs.', eligibility: 'Current student or recent graduate.', study_fields: ['Human Resources', 'Business & Management'], status: 'Open', created_at: '2026-10-11', applicant_count: 1, assignedRecruiterIds: ['r1'], archived: false },
  { id: 6, title: 'Digital Marketing Intern', company: 'Brightside Creative', location: 'Remote', internship_type: 'Remote', compensation_type: 'Unpaid', hours_per_week: '18', duration_weeks: '12', deadline: '2027-01-10', description: 'Help plan social campaigns, write short-form content, and review engagement results.', eligibility: 'Interest in digital media, writing, or campaign analytics.', study_fields: ['Marketing & Communications', 'Business & Management'], status: 'Open', created_at: '2026-10-10', applicant_count: 0, assignedRecruiterIds: ['r1'], archived: false },
  { id: 7, title: 'Finance Analyst Intern', company: 'Summit Ledger', location: 'Chicago, IL', internship_type: 'Hybrid', compensation_type: 'Hourly wage', stipend: '125.00', hours_per_week: '20', duration_weeks: '10', deadline: '2027-01-15', description: 'Organize financial data and help prepare clear monthly budget and forecast reports.', eligibility: 'Comfort with spreadsheets and basic accounting or finance concepts.', study_fields: ['Finance & Accounting', 'Business & Management'], status: 'Open', created_at: '2026-10-09', applicant_count: 0, assignedRecruiterIds: ['r2'], archived: false },
  { id: 8, title: 'Environmental Research Intern', company: 'Greenway Collective', location: 'Portland, OR', internship_type: 'Hybrid', compensation_type: 'Unpaid', hours_per_week: '20', duration_weeks: '12', deadline: '2027-01-20', description: 'Support community sustainability research and summarize findings for local projects.', eligibility: 'Interest in environmental research, conservation, or sustainability.', study_fields: ['Environmental Science'], status: 'Open', created_at: '2026-10-08', applicant_count: 0, assignedRecruiterIds: ['r1', 'r2'], archived: false },
  { id: 9, title: 'UX Research Intern', company: 'Fieldnote', location: 'Remote', internship_type: 'Remote', compensation_type: 'Hourly wage', stipend: '100.00', hours_per_week: '20', duration_weeks: '12', deadline: '2027-01-22', description: 'Help prepare user interviews, organize feedback, and turn observations into product insights.', eligibility: 'Curiosity about user research, accessibility, and digital products.', study_fields: ['Design & Creative Arts', 'Computer Science & IT'], status: 'Open', created_at: '2026-10-07', applicant_count: 0, assignedRecruiterIds: ['r2'], archived: false },
  { id: 10, title: 'Business Operations Intern', company: 'Northstar Labs', location: 'New York, NY', internship_type: 'Hybrid', compensation_type: 'Unpaid', hours_per_week: '20', duration_weeks: '12', deadline: '2027-01-25', description: 'Help document team processes, track project milestones, and improve day-to-day operations.', eligibility: 'Interest in operations, project coordination, or business analysis.', study_fields: ['Business & Management'], status: 'Open', created_at: '2026-10-06', applicant_count: 0, assignedRecruiterIds: ['r1'], archived: false }
];
const starterInternships = demoInternships.map(internship => ({ ...internship, study_fields: [...internship.study_fields] }));

let demoApplications = [
  { id: 8, internship_id: 2, status: 'Rejected', applied_at: '2026-10-16T14:12:10.586Z', full_name: 'Loraine', email: 'loraine@example.test', phone: '', school: 'Student', field_of_study: 'Other', internship_title: 'Software Engineering Intern', company: 'Fieldnote', notes: '', rating: 0, interview_at: '', stage_history: [{ status: 'Submitted', changed_at: '2026-10-16T14:12:10.586Z' }, { status: 'Rejected', changed_at: '2026-10-16T16:59:48.248Z' }] },
  { id: 9, internship_id: 1, status: 'Accepted', applied_at: '2026-10-16T13:03:47.965Z', full_name: 'Angela', email: 'angela@example.test', phone: '', school: 'Student', field_of_study: 'Other', internship_title: 'Product Design Intern', company: 'Northstar Labs', notes: '', rating: 0, interview_at: '', stage_history: [{ status: 'Submitted', changed_at: '2026-10-16T13:03:47.965Z' }, { status: 'Accepted', changed_at: '2026-10-16T13:05:01.841Z' }] }
];

const previewStorageKey = 'internshipHub.preview.v3';
let previewNotifications = [];
const recruiterDirectory = [
  { id: 'r1', name: 'Ian', email: 'ian@gmail.com' },
  { id: 'r2', name: 'Cedrick', email: 'cedrick@gmail.com' }
];
const addRecruiterOptionValue = '__add_new__';
let demoRecruiters = recruiterDirectory.map(recruiter => ({ ...recruiter }));
let activityLog = [];
let currentRole = 'student';
let pendingLoginRole = '';
let currentRecruiterId = 'r1';
let sortState = { key: '', direction: 1 };
let editingInternshipId = null;
let resumePreviewUrl = '';
let pendingProfilePhoto = '';
let removeProfilePhoto = false;
let profilePhotoReadToken = 0;
let profilePhotoReadPending = false;
const selectedCandidateIds = new Set();
let previewSettings = {
  hiringSeason: 'Fall 2026',
  brandIntroTitle: 'Internova',
  brandIntroTagline: 'Internship Management System',
  profilePhotos: {},
  profiles: {
    admin: { displayName: 'Yahn Cidx', notifyStage: true, notifyInterview: true, notifyDeadline: true },
    recruiter: { displayName: 'Recruiter', notifyStage: true, notifyInterview: true, notifyDeadline: true }
  }
};

function persistPreviewData() {
  try {
    localStorage.setItem(previewStorageKey, JSON.stringify({
      internships: demoInternships,
      applications: demoApplications,
      notifications: previewNotifications,
      recruiters: demoRecruiters,
      activity: activityLog,
      currency: 'PHP',
      compensationVersion: sampleCompensationVersion,
      applicantCleanupVersion,
      recruiterId: currentRecruiterId,
      settings: previewSettings
    }));
  } catch (error) {
    console.error('Could not save local preview data.', error);
    return false;
  }
  return true;
}

function loadPreviewData() {
  try {
    const stored = localStorage.getItem(previewStorageKey);
    if (!stored) {
      demoInternships.forEach(internship => {
        internship.applicant_count = demoApplications.filter(application => Number(application.internship_id) === Number(internship.id)).length;
      });
      persistPreviewData();
      return;
    }
    const data = JSON.parse(stored);
    if (!Array.isArray(data.internships) || !Array.isArray(data.applications)) {
      throw new Error('Saved preview data has an invalid format.');
    }
    const needsCurrencyMigration = data.currency !== 'PHP';
    const needsCompensationMigration = Number(data.compensationVersion || 0) < sampleCompensationVersion;
    const needsApplicantCleanup = Number(data.applicantCleanupVersion || 0) < applicantCleanupVersion;
    let closedExpiredInternship = false;
    if (needsCurrencyMigration) {
      data.internships.forEach(internship => {
        const stipend = Number(internship.stipend);
        if (Number.isFinite(stipend) && stipend > 0) {
          internship.stipend = (stipend * legacyUsdToPhpRate).toFixed(2);
        }
      });
    }
    if (needsCompensationMigration) {
      data.internships.forEach(internship => {
        const starter = starterInternships.find(item => item.id === Number(internship.id));
        const compensation = sampleCompensation.get(Number(internship.id));
        if (!starter || internship.title !== starter.title || !compensation) return;
        internship.compensation_type = compensation.compensation_type;
        if (compensation.stipend) {
          internship.stipend = compensation.stipend;
        } else {
          delete internship.stipend;
        }
      });
    }
    demoInternships = data.internships;
    const savedInternshipIds = new Set(demoInternships.map(internship => Number(internship.id)));
    demoInternships.push(...starterInternships.filter(internship => !savedInternshipIds.has(internship.id)).map(internship => ({ ...internship, assignedRecruiterIds: [...internship.assignedRecruiterIds], study_fields: [...internship.study_fields] })));
    demoApplications = needsApplicantCleanup
      ? data.applications.filter(application => /loraine|angela/i.test(String(application.full_name || '')))
      : data.applications;
    previewNotifications = Array.isArray(data.notifications) ? data.notifications : [];
    if (Array.isArray(data.recruiters)) {
      const savedRecruiters = data.recruiters.filter(recruiter =>
        recruiter && typeof recruiter.id === 'string' && typeof recruiter.name === 'string' && typeof recruiter.email === 'string'
      );
      const savedRecruiterIds = new Set(savedRecruiters.map(recruiter => recruiter.id));
      const customRecruiters = savedRecruiters.filter(recruiter => !recruiterDirectory.some(item => item.id === recruiter.id));
      demoRecruiters = [
        ...recruiterDirectory.filter(recruiter => savedRecruiterIds.has(recruiter.id)).map(recruiter => ({ ...recruiter })),
        ...customRecruiters.map(recruiter => ({ id: recruiter.id, name: recruiter.name, email: recruiter.email }))
      ];
    } else {
      demoRecruiters = recruiterDirectory.map(recruiter => ({ ...recruiter }));
    }
    if (!demoRecruiters.length) demoRecruiters = recruiterDirectory.map(recruiter => ({ ...recruiter }));
    activityLog = Array.isArray(data.activity) ? data.activity : [];
    currentRecruiterId = demoRecruiters.some(recruiter => recruiter.id === data.recruiterId) ? data.recruiterId : demoRecruiters[0].id;
    demoInternships.forEach((internship, index) => {
      const starter = starterInternships.find(item => item.id === Number(internship.id));
      internship.compensation_type ||= internship.stipend ? 'Hourly wage' : 'Not specified';
      internship.hours_per_week ??= '';
      internship.duration_weeks ??= '';
      internship.eligibility ??= '';
      internship.study_fields = Array.isArray(internship.study_fields) ? internship.study_fields : starter?.study_fields || ['Other'];
      if (!Array.isArray(internship.assignedRecruiterIds)) {
        internship.assignedRecruiterIds = [demoRecruiters[index % demoRecruiters.length].id];
      }
      internship.assignedRecruiterIds = internship.assignedRecruiterIds.filter(id => demoRecruiters.some(recruiter => recruiter.id === id));
      if (typeof internship.archived !== 'boolean') internship.archived = false;
      if (internship.status === 'Open' && isDeadlineExpired(internship.deadline)) {
        internship.status = 'Closed';
        closedExpiredInternship = true;
      }
      internship.applicant_count = demoApplications.filter(application => Number(application.internship_id) === Number(internship.id)).length;
    });
    demoApplications.forEach(application => { if (!Number.isInteger(application.rating)) application.rating = 0; });
    if (data.settings && typeof data.settings === 'object') {
      previewSettings.hiringSeason = typeof data.settings.hiringSeason === 'string' ? data.settings.hiringSeason : previewSettings.hiringSeason;
      previewSettings.brandIntroTitle = typeof data.settings.brandIntroTitle === 'string' ? data.settings.brandIntroTitle : previewSettings.brandIntroTitle;
      previewSettings.brandIntroTagline = typeof data.settings.brandIntroTagline === 'string' ? data.settings.brandIntroTagline : previewSettings.brandIntroTagline;
      if (data.settings.profilePhotos && typeof data.settings.profilePhotos === 'object') {
        previewSettings.profilePhotos = Object.fromEntries(
          Object.entries(data.settings.profilePhotos).filter(([, photo]) => typeof photo === 'string' && photo.startsWith('data:image/jpeg;base64,'))
        );
      }
      for (const role of ['admin', 'recruiter']) {
        if (data.settings.profiles?.[role]) {
          previewSettings.profiles[role] = { ...previewSettings.profiles[role], ...data.settings.profiles[role] };
        }
      }
    }
    if (needsCurrencyMigration || needsCompensationMigration || needsApplicantCleanup || closedExpiredInternship) persistPreviewData();
  } catch (error) {
    console.error('Could not load local preview data.', error);
    if (error instanceof SyntaxError || error instanceof Error && error.message.includes('invalid format')) {
      try {
        localStorage.removeItem(previewStorageKey);
      } catch (storageError) {
        console.warn('Could not clear invalid preview data.', storageError);
      }
    }
    persistPreviewData();
  }
}

const internshipTemplates = {
  design: {
    title: 'Product Design Intern',
    company: 'Northstar Labs',
    location: 'New York, NY',
    internship_type: 'Hybrid',
    compensation_type: 'Hourly wage',
    stipend: '1763.10',
    hours_per_week: '20',
    duration_weeks: '12',
    description: 'Support product discovery, interaction design, and usability testing with a small design team.',
    eligibility: 'Current student pursuing design or a related field.'
  },
  engineering: {
    title: 'Software Engineering Intern',
    company: 'Fieldnote',
    location: 'Remote',
    internship_type: 'Remote',
    compensation_type: 'Hourly wage',
    stipend: '2014.98',
    hours_per_week: '25',
    duration_weeks: '12',
    description: 'Build and test features across a modern web application with guidance from senior engineers.',
    eligibility: 'Experience with programming fundamentals and version control.'
  },
  data: {
    title: 'Data & Insights Intern',
    company: 'Common Thread',
    location: 'Chicago, IL',
    internship_type: 'On-site',
    compensation_type: 'Hourly wage',
    stipend: '1574.20',
    hours_per_week: '20',
    duration_weeks: '10',
    description: 'Help turn customer and operational data into clear, useful product insights.',
    eligibility: 'Current student with an interest in data analysis.'
  },
  marketing: {
    title: 'Marketing Intern',
    company: 'Daybreak Studio',
    location: 'Austin, TX',
    internship_type: 'Hybrid',
    compensation_type: 'Hourly wage',
    stipend: '1385.30',
    hours_per_week: '20',
    duration_weeks: '10',
    description: 'Support campaign planning, audience research, and content creation with the marketing team.',
    eligibility: ''
  },
  people: {
    title: 'People Operations Intern',
    company: 'Northstar Labs',
    location: 'New York, NY',
    internship_type: 'On-site',
    compensation_type: 'Hourly wage',
    stipend: '1322.33',
    hours_per_week: '20',
    duration_weeks: '12',
    description: 'Help the people team improve candidate experience, onboarding, and internal programs.',
    eligibility: 'Current student or recent graduate.'
  }
};

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
}

function activeRecruiter() {
  if (!demoMode && authUser?.role === 'recruiter') {
    return { id: authUser.recruiter_id, name: authUser.display_name, email: authUser.email };
  }
  return demoRecruiters.find(recruiter => recruiter.id === currentRecruiterId) || demoRecruiters[0];
}

function createRecruiterId() {
  const uniquePart = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `custom-${uniquePart}`;
}

function currentProfilePhotoKey() {
  return currentRole === 'admin' ? 'admin' : currentRecruiterId;
}

function defaultProfilePhoto(role, recruiterId = currentRecruiterId) {
  if (role === 'admin') return 'images/admin-profile.jpg';
  return recruiterId === 'r1' ? 'images/recruiter-ian.jpg' : 'images/recruiter-cedrick.jpg';
}

function readBlobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('Could not include a saved resume in the backup.'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

async function getAllStoredResumes() {
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('resumes');
    const store = transaction.objectStore('resumes');
    const keysRequest = store.getAllKeys();
    const valuesRequest = store.getAll();
    transaction.oncomplete = () => {
      database.close();
      resolve(keysRequest.result.map((id, index) => ({ id, file: valuesRequest.result[index] })));
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Could not read saved resumes for the backup.'));
    };
  });
}

async function putStoredResumes(resumes) {
  if (!resumes.length) return;
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('resumes', 'readwrite');
    const store = transaction.objectStore('resumes');
    resumes.forEach(resume => store.put(resume.file, resume.id));
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Could not restore the resume files.'));
    };
  });
}

function decodeBackupResume(resume) {
  if (!resume || typeof resume.id !== 'string' || !resume.id || typeof resume.name !== 'string' || typeof resume.data !== 'string') {
    throw new Error('The backup contains an invalid resume record.');
  }
  const match = resume.data.match(/^data:(application\/pdf|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|image\/jpeg);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) throw new Error('The backup contains a resume with an unsupported format.');
  const binary = atob(match[2]);
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
  const file = new File([bytes], resume.name, { type: match[1], lastModified: Number(resume.lastModified) || Date.now() });
  if (file.size > 2 * 1024 * 1024) throw new Error('The backup contains a resume larger than 2 MB.');
  return { id: resume.id, file };
}

async function downloadPreviewBackup() {
  persistPreviewData();
  const preview = JSON.parse(localStorage.getItem(previewStorageKey));
  const referencedResumeIds = new Set(preview.applications.map(application => application.resume_id).filter(Boolean));
  const storedResumes = await getAllStoredResumes();
  const storedResumeIds = new Set(storedResumes.map(({ id }) => id));
  if ([...referencedResumeIds].some(id => !storedResumeIds.has(id))) {
    throw new Error('At least one application resume is missing from local storage, so a complete backup could not be created.');
  }
  const resumes = await Promise.all(storedResumes
    .filter(({ id }) => referencedResumeIds.has(id))
    .map(async ({ id, file }) => {
    if (!(file instanceof Blob)) throw new Error('A saved resume could not be read for backup.');
    return { id, name: file.name || 'candidate-resume', lastModified: file.lastModified || Date.now(), data: await readBlobAsDataUrl(file) };
    }));
  const backup = { format: 'internship-hub-preview', version: 1, createdAt: new Date().toISOString(), preview, resumes };
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
  if (blob.size > 100 * 1024 * 1024) throw new Error('This backup is larger than 100 MB. Remove old resume files before exporting.');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `internship-hub-backup-${localDateValue()}.json`;
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function restorePreviewBackup(file) {
  if (file.size > 100 * 1024 * 1024) throw new Error('Choose a backup smaller than 100 MB.');
  let backup;
  try {
    backup = JSON.parse(await file.text());
  } catch {
    throw new Error('This file is not a readable Internova backup.');
  }
  if (backup.format !== 'internship-hub-preview' || backup.version !== 1
    || !backup.preview || !Array.isArray(backup.preview.internships) || !Array.isArray(backup.preview.applications)
    || !Array.isArray(backup.resumes)) {
    throw new Error('This file is not a supported Internova backup.');
  }
  const resumes = backup.resumes.map(decodeBackupResume);
  if (new Set(resumes.map(resume => resume.id)).size !== resumes.length) {
    throw new Error('The backup contains duplicate resume records.');
  }
  const includedResumeIds = new Set(resumes.map(resume => resume.id));
  if (backup.preview.applications.some(application => application.resume_id && !includedResumeIds.has(application.resume_id))) {
    throw new Error('The backup is missing a resume referenced by an application.');
  }
  if (!window.confirm('Restore this backup? It will replace the preview data and settings in this browser.')) return false;
  await putStoredResumes(resumes);
  localStorage.setItem(previewStorageKey, JSON.stringify(backup.preview));
  notify('Backup restored. Reloading the workspace…');
  window.setTimeout(() => window.location.reload(), 500);
  return true;
}

function recruiterName(id) {
  return demoRecruiters.find(recruiter => recruiter.id === id)?.name || 'Unassigned';
}

function actorName() {
  return currentRole === 'admin'
    ? previewSettings.profiles.admin.displayName
    : currentRole === 'recruiter' ? activeRecruiter().name : 'Student preview';
}

function logActivity(action, target) {
  activityLog.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    actor: actorName(),
    role: currentRole,
    action,
    target,
    created_at: new Date().toISOString()
  });
  activityLog = activityLog.slice(0, 200);
}

function recruiterInternshipIds() {
  return demoInternships.filter(internship => internship.assignedRecruiterIds?.includes(currentRecruiterId)).map(internship => internship.id);
}

function visibleApplications() {
  if (currentRole !== 'recruiter') return demoApplications;
  const ids = recruiterInternshipIds();
  return demoApplications.filter(application => ids.includes(Number(application.internship_id)));
}

function visibleInternships(includeArchived = false) {
  let internships = currentRole === 'recruiter'
    ? demoInternships.filter(internship => internship.assignedRecruiterIds?.includes(currentRecruiterId))
    : demoInternships;
  if (currentRole === 'student') internships = internships.filter(internship => !internship.archived);
  if (!includeArchived && currentRole !== 'student') internships = internships.filter(internship => !internship.archived);
  return internships;
}

function statusClass(status) {
  return `status-${String(status).toLowerCase().replace(/\s+/g, '-')}`;
}

function formatDate(value) {
  if (!value) return 'No deadline';
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

function compensationSummary(internship) {
  if (internship.compensation_type === 'Unpaid') return 'Unpaid';
  if (!internship.stipend) return internship.compensation_type === 'Not specified' ? 'Compensation not listed' : 'Amount not listed';
  const amount = phpFormatter.format(Number(internship.stipend));
  if (internship.compensation_type === 'Fixed stipend') return `${amount} total stipend`;
  return `${amount}/hour`;
}

function compensationStatus(internship) {
  if (internship.compensation_type === 'Unpaid') return { label: 'Unpaid', status: 'unpaid' };
  if (internship.compensation_type === 'Not specified' && !internship.stipend) {
    return { label: 'Pay not listed', status: 'unspecified' };
  }
  if (internship.stipend || ['Hourly wage', 'Fixed stipend'].includes(internship.compensation_type)) {
    return { label: 'Paid', status: 'paid' };
  }
  return { label: 'Pay not listed', status: 'unspecified' };
}

function roleCommitmentSummary(internship) {
  const details = [];
  if (internship.hours_per_week) details.push(`${internship.hours_per_week} hrs/week`);
  if (internship.duration_weeks) details.push(`${internship.duration_weeks} weeks`);
  return details.join(' · ');
}

function localDateValue(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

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

function isDeadlineExpired(deadline) {
  return Boolean(deadline && String(deadline).slice(0, 10) < philippinesDateValue());
}

function updatePhilippinesClock() {
  const now = new Date();
  const dateParts = new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).formatToParts(now);
  const dateValues = Object.fromEntries(dateParts.map(part => [part.type, part.value]));
  document.querySelector('#ph-calendar-weekday').textContent = dateValues.weekday.slice(0, 3).toUpperCase();
  document.querySelector('#ph-calendar-day').textContent = dateValues.day;
  document.querySelector('#ph-calendar-date').textContent =
    `${dateValues.weekday}, ${dateValues.month} ${dateValues.day}, ${dateValues.year}`;
  document.querySelector('#ph-clock-time').textContent = new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(now);

  if (currentRole !== 'recruiter') {
    const name = currentRole === 'student' ? 'Student' : previewSettings.profiles.admin.displayName.split(/\s+/)[0];
    document.querySelector('#page-title').textContent = `Hi, ${name}`;
  }
}

function playBrandIntro() {
  const dialog = document.querySelector('#brand-intro-dialog');
  const animation = document.querySelector('#brand-intro-animation');
  const customIntro = previewSettings.brandIntroTitle !== 'Internova' ||
    previewSettings.brandIntroTagline !== 'Internship Management System';
  document.querySelector('#intro-wordmark-text').textContent = previewSettings.brandIntroTitle;
  document.querySelector('#intro-tagline-text').textContent = previewSettings.brandIntroTagline;
  document.querySelector('.intro-mark').classList.toggle('custom-brand-intro', customIntro);
  animation.classList.remove('playing');
  void animation.offsetWidth;
  animation.classList.add('playing');
  dialog.showModal();
}

function enterWorkspace(role) {
  const previousRole = currentRole;
  applyRole(role);
  if (previousRole === role || !['admin', 'recruiter'].includes(role)) return;

  let lastShownAt = brandIntroLastShownAt;
  try {
    lastShownAt = Number(localStorage.getItem(brandIntroLastShownKey)) || 0;
  } catch (error) {
    console.warn('Could not read the brand intro cooldown from browser storage.', error);
  }
  if (Date.now() - lastShownAt < brandIntroCooldownMs) return;

  playBrandIntro();
  brandIntroLastShownAt = Date.now();
  try {
    localStorage.setItem(brandIntroLastShownKey, String(brandIntroLastShownAt));
  } catch (error) {
    console.warn('Could not save the brand intro cooldown to browser storage.', error);
  }
}

function showRoleChooser() {
  document.querySelector('#app-shell').hidden = true;
  document.querySelector('#device-chooser').hidden = true;
  document.querySelector('#role-chooser').hidden = false;
}

function showWorkspace() {
  document.querySelector('#device-chooser').hidden = true;
  document.querySelector('#role-chooser').hidden = true;
  document.querySelector('#app-shell').hidden = false;
}

function notify(message, isError = false) {
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.classList.toggle('error', isError);
  toast.classList.add('visible');
  toastTimeout = setTimeout(() => toast.classList.remove('visible'), 3200);
}

function setAuthMode(role) {
  const form = document.querySelector('#login-form');
  form.reset();
  form.elements.namedItem('role').value = role;
  const emailField = document.querySelector('#login-email-field');
  const passwordOnlyLogin = demoMode || staffPasswordLoginEnabled;
  emailField.hidden = passwordOnlyLogin;
  emailField.querySelector('input').required = !passwordOnlyLogin;
  document.querySelector('#auth-modal-title').textContent = `${role === 'admin' ? 'Admin' : 'Recruiter'} sign in`;
  document.querySelector('#login-hint').textContent = demoMode
    ? 'Local demo only: enter the shared password for this role.'
    : staffPasswordLoginEnabled
      ? 'Enter the shared password for this staff role.'
      : 'Sign in with your individual staff account.';
}

async function completeAuthentication(user) {
  pendingLoginRole = '';
  authUser = user;
  currentRole = user.role;
  if (user.recruiter_id) currentRecruiterId = user.recruiter_id;
  document.querySelector('#auth-modal').close();
  showWorkspace();
  applyRole(user.role);
  notify(`Signed in as ${user.display_name}.`);
  if (user.role === 'admin') await loadNotifications();
  if (user.role === 'student') await loadStudentApplications();
}

async function api(path, options = {}) {
  if (demoMode) return demoApi(path, options);
  const headers = { ...options.headers };
  if (!(options.body instanceof FormData) && options.body !== undefined) headers['Content-Type'] ||= 'application/json';
  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'same-origin'
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

async function demoLogin(role, password) {
  const response = await fetch('/api/auth/demo-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ role, password })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Shared demo sign-in is available only through the local Node server.');
  }
  return data;
}

function demoApi(path, options = {}) {
  const [route, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  const body = options.body ? JSON.parse(options.body) : {};
  const search = (params.get('search') || '').toLowerCase();
  const status = params.get('status') || '';

  if (route === '/api/dashboard/summary') {
    const applications = visibleApplications();
    const internships = visibleInternships();
    return Promise.resolve({
      internship_count: internships.length,
      open_count: internships.filter(internship => internship.status === 'Open' && !isDeadlineExpired(internship.deadline)).length,
      application_count: applications.length,
      review_count: applications.filter(application => ['Submitted', 'Under review'].includes(application.status)).length,
      accepted_count: applications.filter(application => application.status === 'Accepted').length
    });
  }

  if (route === '/api/team' && (!options.method || options.method === 'GET')) return Promise.resolve(demoRecruiters.map(recruiter => ({
    ...recruiter,
    assigned_count: demoInternships.filter(internship => !internship.archived && internship.assignedRecruiterIds?.includes(recruiter.id)).length
  })));
  if (route === '/api/team' && options.method === 'POST') {
    if (currentRole !== 'admin') return Promise.reject(new Error('Only an admin can manage the recruiter team.'));
    const recruiter = body.recruiterId
      ? recruiterDirectory.find(item => item.id === body.recruiterId)
      : body.recruiter && typeof body.recruiter.name === 'string' && typeof body.recruiter.email === 'string'
        ? { ...body.recruiter }
        : null;
    if (!recruiter) return Promise.reject(new Error('Choose a recruiter or enter a new recruiter name and email.'));
    recruiter.name = recruiter.name.trim();
    recruiter.email = recruiter.email.trim();
    if (!recruiter.name || !recruiter.email) return Promise.reject(new Error('Enter both a recruiter name and email.'));
    if (demoRecruiters.some(item => item.id === recruiter.id || item.email.toLowerCase() === recruiter.email.toLowerCase())) {
      return Promise.reject(new Error('This recruiter is already on the team.'));
    }
    demoRecruiters.push({ ...recruiter });
    logActivity('added recruiter', `${recruiter.name} (${recruiter.email})`);
    persistPreviewData();
    return Promise.resolve({ message: 'Recruiter added.' });
  }
  const teamMemberMatch = route.match(/^\/api\/team\/([^/]+)$/);
  if (teamMemberMatch && options.method === 'DELETE') {
    if (currentRole !== 'admin') return Promise.reject(new Error('Only an admin can manage the recruiter team.'));
    const recruiter = demoRecruiters.find(item => item.id === decodeURIComponent(teamMemberMatch[1]));
    if (!recruiter) return Promise.reject(new Error('Recruiter not found.'));
    if (demoRecruiters.length < 2) return Promise.reject(new Error('Keep at least one recruiter on the team.'));
    demoRecruiters = demoRecruiters.filter(item => item.id !== recruiter.id);
    demoInternships.forEach(internship => {
      internship.assignedRecruiterIds = (internship.assignedRecruiterIds || []).filter(id => id !== recruiter.id);
    });
    if (currentRecruiterId === recruiter.id) currentRecruiterId = demoRecruiters[0].id;
    logActivity('removed recruiter and cleared their assignments', recruiter.name);
    persistPreviewData();
    return Promise.resolve({ message: 'Recruiter removed and their role assignments cleared.' });
  }
  if (route === '/api/activity') return Promise.resolve(activityLog);

  if (route === '/api/internships' && options.method === 'POST') {
    if (currentRole !== 'admin') return Promise.reject(new Error('Only an admin can create internships.'));
    const id = Math.max(0, ...demoInternships.map(internship => internship.id)) + 1;
    demoInternships.unshift({ ...body, id, status: 'Open', created_at: new Date().toISOString(), applicant_count: 0, assignedRecruiterIds: [], archived: false });
    logActivity('created internship', body.title);
    addNotification(`New role created: ${body.title}`);
    persistPreviewData();
    return Promise.resolve({ id, message: 'Internship added to this preview.' });
  }

  const internshipEditMatch = route.match(/^\/api\/internships\/(\d+)$/);
  if (internshipEditMatch && options.method === 'PUT') {
    if (currentRole !== 'admin') return Promise.reject(new Error('Only an admin can edit internships.'));
    const internship = demoInternships.find(item => item.id === Number(internshipEditMatch[1]));
    if (!internship) return Promise.reject(new Error('Internship not found.'));
    Object.assign(internship, body);
    logActivity('updated internship details', internship.title);
    addNotification(`Internship details updated: ${internship.title}.`);
    persistPreviewData();
    return Promise.resolve({ message: 'Internship updated.' });
  }

  const archiveMatch = route.match(/^\/api\/internships\/(\d+)\/archive$/);
  if (archiveMatch && options.method === 'PATCH') {
    if (currentRole !== 'admin') return Promise.reject(new Error('Only an admin can archive internships.'));
    const internship = demoInternships.find(item => item.id === Number(archiveMatch[1]));
    if (!internship) return Promise.reject(new Error('Internship not found.'));
    internship.archived = Boolean(body.archived);
    logActivity(internship.archived ? 'archived internship' : 'restored internship', internship.title);
    persistPreviewData();
    return Promise.resolve({ message: internship.archived ? 'Internship archived.' : 'Internship restored.' });
  }

  const assignMatch = route.match(/^\/api\/internships\/(\d+)\/assignments$/);
  if (assignMatch && options.method === 'PATCH') {
    if (currentRole !== 'admin') return Promise.reject(new Error('Only an admin can assign recruiters.'));
    const internship = demoInternships.find(item => item.id === Number(assignMatch[1]));
    if (!internship) return Promise.reject(new Error('Internship not found.'));
    const recruiterIds = [...new Set(body.recruiterIds || [])];
    if (recruiterIds.some(id => !demoRecruiters.some(recruiter => recruiter.id === id))) return Promise.reject(new Error('Choose an active recruiter.'));
    internship.assignedRecruiterIds = recruiterIds;
    logActivity('changed internship assignments', `${internship.title}: ${recruiterIds.map(recruiterName).join(', ') || 'unassigned'}`);
    persistPreviewData();
    return Promise.resolve({ message: 'Internship assignments updated.' });
  }

  if (route === '/api/internships') {
    const internships = visibleInternships(params.get('include_archived') === 'true');
    return Promise.resolve(internships.filter(internship =>
      (!status || internship.status === status && !(status === 'Open' && isDeadlineExpired(internship.deadline))) &&
      (!search || `${internship.title} ${internship.company} ${internship.location}`.toLowerCase().includes(search))
    ).map(internship => ({
      ...internship,
      applicant_count: demoApplications.filter(application => Number(application.internship_id) === Number(internship.id)).length
    })));
  }

  const internshipStatusMatch = route.match(/^\/api\/internships\/(\d+)\/status$/);
  if (internshipStatusMatch) {
    const internship = demoInternships.find(item => item.id === Number(internshipStatusMatch[1]));
    if (!internship) return Promise.reject(new Error('Internship not found.'));
    if (!['Open', 'Paused', 'Closed'].includes(body.status)) return Promise.reject(new Error('Choose a valid internship status.'));
    if (body.status === 'Open' && isDeadlineExpired(internship.deadline)) return Promise.reject(new Error('Update the deadline before reopening this internship.'));
    if (currentRole !== 'admin') return Promise.reject(new Error('Only an admin can change internship status.'));
    internship.status = body.status;
    logActivity('changed internship status', `${internship.title} → ${body.status}`);
    addNotification(`${internship.title} is now ${body.status.toLowerCase()}.`);
    persistPreviewData();
    return Promise.resolve({ message: 'Internship status updated in this preview.' });
  }

  const applicationDetailMatch = route.match(/^\/api\/applications\/(\d+)\/details$/);
  if (applicationDetailMatch && options.method === 'PATCH') {
    const application = demoApplications.find(item => item.id === Number(applicationDetailMatch[1]));
    if (!application) return Promise.reject(new Error('Application not found.'));
    if (currentRole !== 'recruiter' || !visibleApplications().some(item => item.id === application.id)) return Promise.reject(new Error('Candidate details can only be managed by the assigned recruiter.'));
    const changed = Object.keys(body).filter(key => application[key] !== body[key]);
    Object.assign(application, body);
    if (changed.length) logActivity(`updated candidate ${changed.join(', ')}`, application.full_name);
    persistPreviewData();
    return Promise.resolve({ message: 'Candidate details saved.' });
  }

  const applicationStatusMatch = route.match(/^\/api\/applications\/(\d+)\/status$/);
  if (applicationStatusMatch) {
    const application = demoApplications.find(item => item.id === Number(applicationStatusMatch[1]));
    if (!application) return Promise.reject(new Error('Application not found.'));
    if (!['admin', 'recruiter'].includes(currentRole) || !visibleApplications().some(item => item.id === application.id)) return Promise.reject(new Error('Only staff with access to this candidate can update their stage.'));
    if (!applicationStatuses.includes(body.status)) return Promise.reject(new Error('Choose a valid application status.'));
    if (currentRole === 'recruiter') {
      if (['Accepted', 'Rejected'].includes(body.status)) return Promise.reject(new Error('Only admins can accept or reject applications.'));
      const recruiterStages = ['Submitted', 'Under review', 'Interview'];
      const currentStage = recruiterStages.indexOf(application.status);
      const nextStage = recruiterStages.indexOf(body.status);
      if (currentStage < 0 || nextStage < currentStage) return Promise.reject(new Error('Recruiters can only advance candidates through review stages.'));
    }
    const oldStatus = application.status;
    if (oldStatus === body.status) return Promise.resolve({ message: 'Application status is unchanged.' });
    application.status = body.status;
    application.stage_history = application.stage_history || [];
    application.stage_history.push({ status: body.status, changed_at: new Date().toISOString() });
    logActivity(`moved ${application.full_name} from ${oldStatus} to ${body.status}`, application.internship_title);
    addNotification(`${application.full_name}: ${oldStatus} → ${body.status}.`, 'stage');
    persistPreviewData();
    return Promise.resolve({ message: 'Application status updated in this preview.' });
  }

  if (route === '/api/applications' && options.method === 'POST') {
    const internship = demoInternships.find(item => item.id === Number(body.internship_id));
    if (!internship || internship.status !== 'Open' || internship.archived || isDeadlineExpired(internship.deadline)) return Promise.reject(new Error('This internship is no longer accepting applications.'));
    if (!studyFields.includes(body.field_of_study)) return Promise.reject(new Error('Choose a valid field of study.'));
    const duplicate = demoApplications.some(item => item.internship_id === internship.id && item.email.toLowerCase() === body.email.toLowerCase());
    if (duplicate) return Promise.reject(new Error('You have already applied for this internship.'));
    const application = {
      ...body,
      id: Math.max(0, ...demoApplications.map(item => item.id)) + 1,
      status: 'Submitted',
      applied_at: new Date().toISOString(),
      internship_title: internship.title,
      company: internship.company,
      stage_history: [{ status: 'Submitted', changed_at: new Date().toISOString() }],
      notes: '',
      rating: 0,
      interview_at: ''
    };
    delete application.resume;
    demoApplications.unshift(application);
    internship.applicant_count = Number(internship.applicant_count || 0) + 1;
    addNotification(`New application from ${application.full_name} for ${internship.title}.`);
    persistPreviewData();
    return Promise.resolve({ id: application.id, message: 'Application received in this browser preview.' });
  }

  const candidateMatch = route.match(/^\/api\/applications\/(\d+)$/);
  if (candidateMatch) {
    const application = demoApplications.find(item => item.id === Number(candidateMatch[1]));
    if (currentRole === 'recruiter' && application && !visibleApplications().some(item => item.id === application.id)) return Promise.reject(new Error('This candidate is not assigned to your pipeline.'));
    return application ? Promise.resolve(application) : Promise.reject(new Error('Application not found.'));
  }

  if (route === '/api/notifications' && options.method === 'DELETE') {
    previewNotifications = [];
    persistPreviewData();
    return Promise.resolve({ message: 'Notifications cleared.' });
  }
  if (route === '/api/notifications') return Promise.resolve(previewNotifications);

  if (route === '/api/applications') {
    return Promise.resolve(visibleApplications().filter(application =>
      (!status || application.status === status) &&
      (!search || `${application.full_name} ${application.email} ${application.internship_title} ${application.company}`.toLowerCase().includes(search))
    ));
  }

  return Promise.reject(new Error('API route not found.'));
}

function addNotification(message, category = 'general') {
  const profile = previewSettings.profiles[currentRole] || previewSettings.profiles.admin;
  const enabled = {
    stage: profile.notifyStage,
    interview: profile.notifyInterview,
    deadline: profile.notifyDeadline,
    general: true
  };
  if (!enabled[category]) return;
  previewNotifications.unshift({ id: Date.now(), message, created_at: new Date().toISOString() });
  previewNotifications = previewNotifications.slice(0, 50);
}

function updateConnection(connected, message) {
  const connection = document.querySelector('#connection-state');
  connection.classList.toggle('connected', connected);
  connection.classList.toggle('disconnected', !connected);
  connection.classList.toggle('preview-mode', demoMode);
  connection.lastElementChild.textContent = message;
  connection.title = demoMode ? 'Saved in this browser. Admins can download a manual backup in Settings; data is not synced.' : message;
}

function showLoadError(selector, message) {
  document.querySelector(selector).innerHTML = `<div class="loading-row">${escapeHtml(message)}</div>`;
}

async function loadDashboard() {
  try {
    const [summary, applications, internships] = await Promise.all([
      api('/api/dashboard/summary'), api('/api/applications'), api('/api/internships?status=Open')
    ]);
    if (!demoMode) {
      demoApplications = applications;
      demoInternships = internships;
    }
    updateConnection(!demoMode, demoMode ? 'Local storage' : 'MySQL connected');
    document.querySelector('#metric-open').textContent = summary.open_count;
    document.querySelector('#metric-applications').textContent = summary.application_count;
    document.querySelector('#metric-review').textContent = `${summary.review_count} in review`;
    document.querySelector('#metric-accepted').textContent = summary.accepted_count;
    document.querySelector('#metric-total').textContent = summary.internship_count;
    document.querySelector('#nav-internship-count').textContent = demoInternships.filter(internship => !internship.archived).length;
    document.querySelector('#nav-recruiter-internship-count').textContent = summary.internship_count;
    document.querySelector('#nav-application-count').textContent = summary.application_count;
    document.querySelector('#pipeline-review-count').textContent = summary.review_count;
    document.querySelector('#updated-label').textContent = `Updated just now · ${summary.internship_count} roles`;
    renderRecentApplications(applications.slice(0, 4));
    renderOpenings(internships.slice(0, 4));
    renderAdminOversight();
    renderNextDeadline(internships);
    renderRecruiterWork(applications, visibleInternships());
    let addedReminder = false;
    for (const internship of internships) {
      if (!internship.deadline) continue;
      const daysLeft = Math.ceil((new Date(`${String(internship.deadline).slice(0, 10)}T00:00:00`) - new Date(new Date().toDateString())) / 86400000);
      const reminder = `${internship.title} deadline is in ${daysLeft} days.`;
      if (daysLeft >= 0 && daysLeft <= 7 && !previewNotifications.some(item => item.message === reminder)) {
        addNotification(reminder, 'deadline');
        addedReminder = true;
      }
    }
    if (addedReminder) persistPreviewData();
  } catch (error) {
    updateConnection(false, 'Preview unavailable');
    showLoadError('#recent-applications', error.message);
    showLoadError('#openings-list', 'Check your MySQL connection to load open roles.');
    ['#metric-open', '#metric-applications', '#metric-review', '#metric-accepted', '#metric-total'].forEach(selector => {
      document.querySelector(selector).textContent = '—';
    });
  }
}

function renderAdminOversight() {
  document.querySelector('#team-coverage-list').innerHTML = demoRecruiters.map(recruiter => {
    const assigned = demoInternships.filter(internship => !internship.archived && internship.assignedRecruiterIds?.includes(recruiter.id));
    return `<div class="opening-item"><div class="role-copy"><strong>${escapeHtml(recruiter.name)}</strong><div class="opening-company">${escapeHtml(assigned.map(internship => internship.title).join(', ') || 'No assigned internships')}</div></div><span class="opening-count">${assigned.length} roles</span></div>`;
  }).join('') || '<div class="empty-row">Add recruiters to start assigning program roles.</div>';
  document.querySelector('#recent-activity-list').innerHTML = activityLog.length
    ? activityLog.slice(0, 3).map(entry => `<div class="activity-preview-item"><strong>${escapeHtml(entry.actor)} · ${escapeHtml(entry.role)}</strong><span>${escapeHtml(entry.action)} · ${escapeHtml(entry.target)}</span></div>`).join('')
    : '<div class="empty-row">No program changes recorded yet.</div>';
}

function renderRecruiterWork(applications, internships) {
  const today = localDateValue();
  const waiting = applications.filter(application => ['Submitted', 'Under review'].includes(application.status));
  const interviews = applications.filter(application => application.interview_at && application.interview_at.slice(0, 10) === today);
  const deadlines = internships.filter(internship => {
    if (!internship.deadline || internship.status !== 'Open') return false;
    const daysLeft = Math.ceil((new Date(`${internship.deadline.slice(0, 10)}T00:00:00`) - new Date(new Date().toDateString())) / 86400000);
    return daysLeft >= 0 && daysLeft <= 7;
  });
  document.querySelector('#my-review-count').textContent = waiting.length;
  document.querySelector('#my-interview-count').textContent = interviews.length;
  document.querySelector('#my-deadline-count').textContent = deadlines.length;
  document.querySelector('#my-candidate-count').textContent = applications.length;
  document.querySelector('#recruiter-queue').innerHTML = waiting.length ? waiting.map(application => `
    <div class="recruiter-queue-row"><div><button class="candidate-open table-primary" data-id="${application.id}" type="button">${escapeHtml(application.full_name)}</button><small>${escapeHtml(application.internship_title)} · Applied ${escapeHtml(formatDate(application.applied_at))}</small></div><span class="status-pill ${statusClass(application.status)}">${escapeHtml(application.status)}</span><div class="quick-actions"><button class="table-action advance-candidate" data-id="${application.id}" type="button">Advance</button></div></div>`).join('')
    : '<div class="empty-row">You’re all caught up. No candidates are waiting for review.</div>';
  document.querySelector('#recruiter-interviews-list').innerHTML = interviews.length ? interviews.map(application => `
    <div class="recruiter-queue-row"><div><button class="candidate-open table-primary" data-id="${application.id}" type="button">${escapeHtml(application.full_name)}</button><small>${escapeHtml(application.internship_title)} · ${escapeHtml(new Date(application.interview_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))}</small></div><span class="status-pill status-interview">Interview</span></div>`).join('')
    : '<div class="empty-row">No interviews scheduled for today.</div>';
  document.querySelector('#recruiter-deadline-list').innerHTML = deadlines.length ? deadlines.map(internship => `
    <div class="recruiter-queue-row"><div><strong>${escapeHtml(internship.title)}</strong><small>${escapeHtml(internship.company)}</small></div><span>${escapeHtml(formatDate(internship.deadline))}</span></div>`).join('')
    : '<div class="empty-row">No assigned role deadlines are closing in the next seven days.</div>';
}

function renderNextDeadline(internships) {
  const upcoming = internships
    .filter(internship => internship.deadline)
    .map(internship => ({
      ...internship,
      daysLeft: Math.ceil((new Date(`${String(internship.deadline).slice(0, 10)}T00:00:00`) - new Date(new Date().toDateString())) / 86400000)
    }))
    .filter(internship => internship.daysLeft >= 0)
    .sort((left, right) => left.daysLeft - right.daysLeft)[0];

  const title = document.querySelector('#deadline-title');
  const detail = document.querySelector('#deadline-detail');
  const timing = document.querySelector('#deadline-timing');
  if (!upcoming) {
    title.textContent = 'No upcoming deadlines';
    detail.textContent = 'Add a deadline to an open role to see it here.';
    timing.textContent = '';
    return;
  }

  title.textContent = upcoming.title;
  detail.textContent = `${upcoming.company} · Apply by ${formatDate(upcoming.deadline)}`;
  timing.textContent = upcoming.daysLeft === 0 ? 'Due today' : `${upcoming.daysLeft} days left`;
}

function renderRecentApplications(applications) {
  const target = document.querySelector('#recent-applications');
  if (!applications.length) {
    target.innerHTML = '<div class="empty-row">No applications yet. New candidates will show up here.</div>';
    return;
  }
  target.innerHTML = applications.map(application => `
    <div class="recent-item">
      <div class="candidate-cell"><span class="candidate-initials">${escapeHtml(initials(application.full_name))}</span><span class="candidate-copy"><strong>${escapeHtml(application.full_name)}</strong><small>${escapeHtml(application.school)}</small></span></div>
      <span class="recent-role">${escapeHtml(application.internship_title)}</span>
      <span class="status-pill ${statusClass(application.status)}">${escapeHtml(application.status)}</span>
    </div>`).join('');
}

function renderOpenings(internships) {
  const target = document.querySelector('#openings-list');
  if (!internships.length) {
    target.innerHTML = '<div class="empty-row">There are no open roles right now.</div>';
    return;
  }
  target.innerHTML = internships.map(internship => `
    <div class="opening-item"><div class="role-copy"><strong>${escapeHtml(internship.title)}</strong><div class="opening-company">${escapeHtml(internship.company)} · ${escapeHtml(internship.location)}</div></div><span class="opening-count">${internship.applicant_count} applicants</span></div>`).join('');
}

async function loadInternships() {
  const query = new URLSearchParams({
    search: document.querySelector('#internship-search').value,
    status: document.querySelector('#internship-status-filter').value,
    include_archived: String(currentRole === 'admin' && document.querySelector('#show-archived').checked)
  });
  const target = document.querySelector('#internship-table-body');
  target.innerHTML = '<tr><td colspan="8" class="loading-row">Loading internships…</td></tr>';
  try {
    const internships = await api(`/api/internships?${query}`);
    if (!demoMode) demoInternships = internships;
    document.querySelector('#internship-result-count').textContent = `${internships.length} ${internships.length === 1 ? 'role' : 'roles'}`;
    const sorted = sortRows(internships, sortState);
    target.innerHTML = sorted.length ? sorted.map(internship => `
      <tr class="${internship.archived ? 'archived-row' : ''}"><td><div class="company-cell"><span class="company-mark">${escapeHtml(initials(internship.company).slice(0, 1))}</span><span><span class="table-primary">${escapeHtml(internship.title)}${internship.archived ? ' · Archived' : ''}</span><span class="table-secondary">${escapeHtml(internship.company)} · ${escapeHtml(compensationSummary(internship))}</span></span></div></td>
      <td>${escapeHtml(internship.location)}</td><td>${escapeHtml(internship.internship_type)}</td><td>${internship.applicant_count || 0}</td><td>${formatDate(internship.deadline)}</td>
      <td>${currentRole === 'admin' && !internship.archived
        ? `<select class="table-status internship-status-select" data-id="${internship.id}" aria-label="Status for ${escapeHtml(internship.title)}">${['Open', 'Paused', 'Closed'].map(value => `<option${value === internship.status ? ' selected' : ''}>${value}</option>`).join('')}</select>`
        : escapeHtml(internship.archived ? 'Archived' : internship.status)}</td>
      <td class="assignment-cell" ${currentRole !== 'admin' ? 'hidden' : ''}>${currentRole === 'admin' ? `<select class="internship-assignee" data-id="${internship.id}" aria-label="Recruiters assigned to ${escapeHtml(internship.title)}" multiple size="2">${demoRecruiters.map(recruiter => `<option value="${escapeHtml(recruiter.id)}"${internship.assignedRecruiterIds?.includes(recruiter.id) ? ' selected' : ''}>${escapeHtml(recruiter.name)}</option>`).join('')}</select>` : ''}</td>
      <td class="action-cell">${currentRole === 'admin' ? `${internship.archived ? '' : `<button class="table-action edit-internship" data-id="${internship.id}" type="button">Edit</button>`}<button class="table-action archive-internship" data-id="${internship.id}" data-archived="${internship.archived}" type="button">${internship.archived ? 'Restore' : 'Archive'}</button>` : '<span class="table-secondary">View only</span>'}</td></tr>`).join('')
      : '<tr><td colspan="8" class="empty-row">No internships match this search.</td></tr>';
  } catch (error) {
    target.innerHTML = `<tr><td colspan="8" class="empty-row">${escapeHtml(error.message)}</td></tr>`;
  }
}

function sortRows(rows, state) {
  if (!state.key) return rows;
  return [...rows].sort((left, right) => {
    const a = left[state.key] ?? '';
    const b = right[state.key] ?? '';
    return (typeof a === 'number' && typeof b === 'number'
      ? a - b
      : String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })) * state.direction;
  });
}

async function loadApplications() {
  const query = new URLSearchParams({
    search: document.querySelector('#application-search').value,
    status: document.querySelector('#application-status-filter').value
  });
  const cabinet = document.querySelector('#resume-cabinet');
  cabinet.innerHTML = '<div class="loading-row">Loading candidates…</div>';
  document.querySelector('#pipeline-empty').hidden = true;
  try {
    const applications = await api(`/api/applications?${query}`);
    if (!demoMode) demoApplications = applications;
    const reviewCount = applications.filter(application => ['Submitted', 'Under review'].includes(application.status)).length;
    document.querySelector('#application-result-count').textContent = `${applications.length} ${applications.length === 1 ? 'candidate' : 'candidates'}`;
    document.querySelector('#pipeline-review-count').textContent = reviewCount;
    document.querySelector('#candidate-pipeline-heading').textContent = currentRole === 'recruiter' ? 'My candidate pipeline' : 'Candidate pipeline';
    document.querySelector('#bulk-stage-bar').hidden = currentRole !== 'recruiter';
    document.querySelectorAll('.candidate-select-heading').forEach(heading => { heading.hidden = currentRole !== 'recruiter'; });
    document.querySelectorAll('.candidate-actions-heading').forEach(heading => { heading.hidden = currentRole !== 'recruiter'; });
    document.querySelector('#select-all-candidates').checked = false;
    selectedCandidateIds.clear();
    const sorted = [...applications].sort((left, right) =>
      String(left.full_name || '').localeCompare(String(right.full_name || ''), undefined, { sensitivity: 'base', numeric: true })
    );
    cabinet.innerHTML = sorted.map(application => `
      <article class="resume-folder">
        <div class="resume-folder-tab">${escapeHtml(initials(application.full_name) || 'A')}</div>
        <div class="resume-folder-content">
          <div class="applicant-cell">
            <span class="candidate-initials">${escapeHtml(initials(application.full_name))}</span>
            <span><button class="candidate-open table-primary" data-id="${application.id}" type="button">${escapeHtml(application.full_name)}</button><span class="table-secondary">${escapeHtml(application.email)}</span></span>
          </div>
          <div class="resume-folder-role"><strong>${escapeHtml(application.internship_title)}</strong><span>${escapeHtml(application.company)}</span></div>
          <div class="resume-folder-status"><span class="status-pill ${statusClass(application.status)}">${escapeHtml(application.status)}</span><small>${formatDate(application.applied_at)}</small></div>
          ${currentRole === 'recruiter' ? `<button class="table-action open-resume" data-resume-id="${escapeHtml(application.resume_id || '')}" data-id="${application.id}" type="button">Open resume</button>` : ''}
        </div>
      </article>
    `).join('');
    document.querySelector('#pipeline-empty').hidden = applications.length > 0;
  } catch (error) {
    cabinet.innerHTML = `<div class="empty-row">${escapeHtml(error.message)}</div>`;
  }
}

async function loadStudentRoles() {
  studentInternships = (await api('/api/internships?status=Open')).map(internship => ({
    ...internship,
    study_fields: normalizeStudyFields(internship.study_fields)
  }));
  if (!demoMode) demoInternships = studentInternships;
  renderStudentRoles();
}

function normalizeStudyFields(value) {
  if (typeof value === 'string' && value.trim().startsWith('[')) {
    try {
      value = JSON.parse(value);
    } catch (error) {
      console.warn('Could not parse internship study fields.', error);
      return [];
    }
  }
  if (typeof value === 'string') value = [value];
  if (!Array.isArray(value)) return [];
  return value.filter(field => typeof field === 'string' && field.trim()).map(field => field.trim());
}

function renderStudentRoles() {
  const target = document.querySelector('#public-role-list');
  const search = document.querySelector('#student-role-search').value.trim().toLocaleLowerCase();
  const workStyle = document.querySelector('#student-work-style-filter').value;
  const studyField = selectedStudentStudyField;
  const filteredRoles = studentInternships.filter(role => {
    const searchableText = [role.title, role.company, role.location].join(' ').toLocaleLowerCase();
    return (!search || searchableText.includes(search))
      && (!workStyle || role.internship_type === workStyle)
      && (!studyField || normalizeStudyFields(role.study_fields).some(field => field.toLocaleLowerCase() === studyField.toLocaleLowerCase()));
  });
  document.querySelector('#student-study-filter-label').textContent = studyField || 'All fields';
  document.querySelectorAll('#student-study-filter-options [data-study-field-option]').forEach(option => {
    option.setAttribute('aria-pressed', String(option.dataset.studyFieldOption === studyField));
  });
  document.querySelector('#student-role-count').textContent = `${filteredRoles.length} ${filteredRoles.length === 1 ? 'opportunity' : 'opportunities'}${search || workStyle || studyField ? ` · ${studentInternships.length} open total` : ''}`;
  target.innerHTML = filteredRoles.length ? filteredRoles.map(role => {
    const pay = compensationStatus(role);
    return `
    <button class="panel public-role-card public-role-open" data-id="${escapeHtml(role.id)}" type="button" aria-label="View details for ${escapeHtml(role.title)}">
      <span class="public-role-type">${escapeHtml(role.internship_type)}</span><h2>${escapeHtml(role.title)}</h2>
      <span class="public-role-company">${escapeHtml(role.company)} · ${escapeHtml(role.location)}</span>
      <span class="student-pay-status ${pay.status}"><span class="student-pay-dot" aria-hidden="true"></span>${pay.label}</span>
      <span class="public-role-study">${escapeHtml(normalizeStudyFields(role.study_fields).join(' · ') || 'Other')}</span>
      <span class="public-role-open-hint">View internship details <span aria-hidden="true">→</span></span>
    </button>`;
  }).join('')
    : studentInternships.length
      ? '<div class="empty-row student-empty-results"><strong>No matching internships</strong><p>Try another search or clear your filters to see all open roles.</p></div>'
      : '<div class="empty-row student-empty-results"><strong>No open internships right now</strong><p>Check back later for new opportunities.</p></div>';
}

function populateStudyFieldOptions() {
  const filterOptions = document.querySelector('#student-study-filter-options');
  const applicationSelect = document.querySelector('#application-form').elements.namedItem('field_of_study');
  filterOptions.innerHTML = [
    { label: 'All fields', value: '' },
    ...studyFields.map(field => ({ label: field, value: field }))
  ].map(option => `<button class="study-field-option" type="button" data-study-field-option="${escapeHtml(option.value)}" aria-pressed="${option.value === selectedStudentStudyField}">${escapeHtml(option.label)}</button>`).join('');
  for (const field of studyFields) {
    applicationSelect.add(new Option(field, field));
  }
}

function openInternshipDetails(internshipId) {
  const role = studentInternships.find(item => Number(item.id) === Number(internshipId));
  if (!role) return notify('This internship could not be found.', true);
  const studyFieldsForRole = normalizeStudyFields(role.study_fields);
  const details = document.querySelector('#internship-details-modal');
  details.innerHTML = `<header class="internship-detail-header"><div class="internship-detail-heading"><p class="eyebrow">INTERNSHIP OPPORTUNITY</p><h2 id="internship-details-title">${escapeHtml(role.title)}</h2><p class="internship-detail-company">${escapeHtml(role.company)}<span aria-hidden="true">·</span>${escapeHtml(role.location)}</p></div><button class="modal-close" type="button" data-close-internship-details aria-label="Close">×</button></header>
    <div class="internship-detail-tags"><span class="public-role-type">${escapeHtml(role.internship_type)}</span>${studyFieldsForRole.map(field => `<span class="internship-study-tag">${escapeHtml(field)}</span>`).join('')}</div>
    <section class="internship-detail-section"><h3>About the role</h3><p class="internship-detail-description">${escapeHtml(role.description || 'Learn with a supportive team and work on meaningful projects.')}</p></section>
    <section class="internship-detail-section"><h3>Opportunity at a glance</h3><dl class="internship-detail-list"><div><dt>Compensation</dt><dd>${escapeHtml(compensationSummary(role))}</dd></div><div><dt>Time commitment</dt><dd>${escapeHtml(roleCommitmentSummary(role) || 'Details not specified')}</dd></div><div><dt>Application deadline</dt><dd>${escapeHtml(formatDate(role.deadline))}</dd></div><div><dt>Work style</dt><dd>${escapeHtml(role.internship_type)}</dd></div></dl></section>
    <section class="internship-detail-section internship-detail-fit"><h3>Who this role is for</h3><p><strong>Fields of study</strong><span>${escapeHtml(studyFieldsForRole.join(', ') || 'Other')}</span></p><p><strong>Eligibility</strong><span>${escapeHtml(role.eligibility || 'See the role description; no additional requirements listed.')}</span></p></section>
    <footer class="internship-detail-footer"><span>Want to apply?</span><div class="internship-detail-actions"><button class="button button-secondary" type="button" data-close-internship-details>Close</button><button class="button button-primary apply-role" data-id="${escapeHtml(role.id)}" type="button">Apply for this internship</button></div></footer>`;
  details.showModal();
}

function renderStudentDecisionUpdates(applications = demoApplications, selectedApplicationId) {
  const decisions = applications
    .filter(application => ['Accepted', 'Rejected'].includes(application.status))
    .sort((left, right) => {
      const leftDate = [...(left.stage_history || [])].reverse().find(entry => entry.status === left.status)?.changed_at || left.updated_at || left.applied_at;
      const rightDate = [...(right.stage_history || [])].reverse().find(entry => entry.status === right.status)?.changed_at || right.updated_at || right.applied_at;
      return new Date(rightDate).getTime() - new Date(leftDate).getTime();
    });
  document.querySelector('#student-inbox-count').textContent = decisions.length;
  const list = document.querySelector('#student-email-list');
  const reader = document.querySelector('#student-email-reader');
  if (!decisions.length) {
    list.innerHTML = '<p class="student-inbox-empty">No decision emails yet.</p>';
    reader.innerHTML = `<div class="email-empty-state"><span aria-hidden="true">✉</span><strong>${applications.length ? 'No final decision yet.' : 'Enter your tracking code.'}</strong><p>${applications.length ? `Check back later for the decision on ${escapeHtml(applications[0].internship_title)}.` : 'Your decision preview will appear here after the recruiting team accepts or rejects your application.'}</p></div>`;
    return;
  }
  const activeId = decisions.some(application => application.id === Number(selectedApplicationId))
    ? Number(selectedApplicationId)
    : decisions.find(application => application.status === 'Accepted')?.id || decisions[0].id;
  list.innerHTML = decisions.map(application => {
    const accepted = application.status === 'Accepted';
    const firstName = application.full_name.split(/\s+/)[0];
    const subject = accepted
      ? `Offer: ${application.internship_title}`
      : `Update on ${application.internship_title}`;
    const changedAt = [...(application.stage_history || [])].reverse().find(entry => entry.status === application.status)?.changed_at || application.updated_at || application.applied_at;
    return `<button class="student-email-list-item ${application.id === activeId ? 'active' : ''}" data-id="${application.id}" type="button">
      <span class="student-email-status ${accepted ? 'accepted' : 'rejected'}">${accepted ? 'Accepted' : 'Update'}</span>
      <strong>${escapeHtml(application.company)}</strong>
      <span>${escapeHtml(subject)}</span>
      <small>${escapeHtml(formatDate(changedAt))}</small>
    </button>`;
  }).join('');
  const application = decisions.find(item => item.id === activeId);
  const accepted = application.status === 'Accepted';
  const firstName = application.full_name.split(/\s+/)[0];
  const subject = accepted
    ? `Offer: ${application.internship_title}`
    : `Update on ${application.internship_title}`;
  const changedAt = [...(application.stage_history || [])].reverse().find(entry => entry.status === application.status)?.changed_at || application.updated_at || application.applied_at;
  const messageBody = accepted
    ? `<p>Hi ${escapeHtml(firstName)},</p>
       <p>You got the <strong>${escapeHtml(application.internship_title)}</strong> spot at <strong>${escapeHtml(application.company)}</strong>.</p>
       <p>Reply if you still want it. We'll send the start date after that.</p>
       <p>${escapeHtml(application.company)}</p>`
    : `<p>Hi ${escapeHtml(firstName)},</p>
       <p>Thanks for applying to <strong>${escapeHtml(application.internship_title)}</strong> at <strong>${escapeHtml(application.company)}</strong>.</p>
       <p>We filled this opening with someone else. You can still apply to the other roles.</p>
       <p>${escapeHtml(application.company)}</p>`;
  reader.innerHTML = `<div class="email-preview-label">${accepted ? 'ACCEPTANCE' : 'DECISION'} EMAIL PREVIEW · NOT SENT</div>
    <h2 class="email-subject">${escapeHtml(subject)}</h2>
    <div class="email-message-meta"><div class="email-sender-avatar">${escapeHtml(initials(application.company).slice(0, 1))}</div><div><strong>${escapeHtml(application.company)} Recruiting Team</strong><small>To: ${escapeHtml(application.full_name)} &lt;${escapeHtml(application.email)}&gt;</small></div><time>${escapeHtml(new Date(changedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }))}</time></div>
    <div class="email-body">${messageBody}</div>
    ${accepted ? '<div class="email-reply-hint">In a real email, the student would reply to confirm the offer.</div>' : ''}`;
  list.querySelectorAll('.student-email-list-item').forEach(button => {
    button.addEventListener('click', () => renderStudentDecisionUpdates(applications, button.dataset.id));
  });
}

async function loadStudentApplications() {
  if (demoMode) {
    demoApplications = await api('/api/applications');
    renderStudentDecisionUpdates(demoApplications);
  } else if (authUser?.role === 'student') {
    demoApplications = await api('/api/applications');
    renderStudentDecisionUpdates(demoApplications);
  } else {
    renderStudentDecisionUpdates([]);
  }
}

async function loadAnalytics() {
  const [applications, internships] = await Promise.all([api('/api/applications'), api('/api/internships')]);
  const stages = ['Submitted', 'Under review', 'Interview', 'Accepted'];
  const counts = stages.map(stage => applications.filter(application => application.status === stage).length);
  const maximum = Math.max(1, ...counts);
  document.querySelector('#funnel-chart').innerHTML = stages.map((stage, index) => `
    <div class="funnel-row"><div class="funnel-label"><span>${escapeHtml(stage)}</span><strong>${counts[index]}</strong></div><div class="funnel-track"><span style="width:${Math.max(counts[index] ? 8 : 0, counts[index] / maximum * 100)}%"></span></div></div>`).join('');
  const perRole = internships.map(role => ({
    ...role,
    applicant_count: applications.filter(application => Number(application.internship_id) === Number(role.id)).length
  })).sort((left, right) => right.applicant_count - left.applicant_count);
  document.querySelector('#role-analytics').innerHTML = perRole.length ? perRole.map(role => `
    <div class="role-analytics-row"><span>${escapeHtml(role.title)}<small>${escapeHtml(role.company)}</small></span><strong>${role.applicant_count} applicants</strong></div>`).join('')
    : '<div class="empty-row">Create internships to see applicant interest.</div>';
  const decisions = applications.filter(application => ['Accepted', 'Rejected'].includes(application.status));
  const accepted = applications.filter(application => application.status === 'Accepted');
  const hiringDays = accepted.map(application => {
    const decision = [...(application.stage_history || [])].reverse().find(entry => entry.status === 'Accepted');
    const start = new Date(application.applied_at).getTime();
    const end = new Date(decision?.changed_at || application.updated_at || application.applied_at).getTime();
    return Number.isFinite(start) && Number.isFinite(end) ? Math.max(0, (end - start) / 86400000) : null;
  }).filter(days => days !== null);
  document.querySelector('#time-to-hire').textContent = hiringDays.length
    ? `${(hiringDays.reduce((total, days) => total + days, 0) / hiringDays.length).toFixed(1)} days`
    : '—';
  document.querySelector('#acceptance-rate').textContent = decisions.length
    ? `${Math.round(accepted.length / decisions.length * 100)}%`
    : '—';
  document.querySelector('#acceptance-rate-detail').textContent = `${accepted.length} accepted · ${decisions.length} decided`;
  document.querySelector('#assigned-role-count').textContent = internships.filter(internship => internship.assignedRecruiterIds?.length).length;
}

async function loadTeam() {
  const recruiters = await api('/api/team');
  if (!demoMode) demoRecruiters = recruiters.map(recruiter => ({ id: recruiter.id, name: recruiter.name, email: recruiter.email }));
  document.querySelector('#team-result-count').textContent = `${recruiters.length} ${recruiters.length === 1 ? 'recruiter' : 'recruiters'}`;
  document.querySelector('#team-table-body').innerHTML = recruiters.map(recruiter => `
    <tr><td><span class="table-primary">${escapeHtml(recruiter.name)}</span></td><td>${escapeHtml(recruiter.email)}</td><td>${recruiter.assigned_count} roles</td><td><button class="table-action remove-recruiter" data-id="${escapeHtml(recruiter.id)}" type="button" ${recruiters.length === 1 ? 'disabled' : ''}>Remove</button></td></tr>`).join('')
    || '<tr><td colspan="4" class="empty-row">No recruiters have been added.</td></tr>';
  const choice = document.querySelector('#recruiter-choice');
  choice.replaceChildren(
    new Option('Select a recruiter', ''),
    ...recruiterDirectory.map(recruiter => new Option(recruiter.name, recruiter.id)),
    new Option('Add someone else…', addRecruiterOptionValue)
  );
  choice.value = '';
  document.querySelector('#new-recruiter-name').value = '';
  document.querySelector('#recruiter-email').value = '';
  updateRecruiterChoiceActions();
}

function updateRecruiterChoiceActions() {
  const recruiterId = document.querySelector('#recruiter-choice').value;
  const isManual = recruiterId === addRecruiterOptionValue;
  const recruiter = recruiterDirectory.find(item => item.id === recruiterId);
  const isOnTeam = demoRecruiters.some(item => item.id === recruiterId);
  const nameField = document.querySelector('#new-recruiter-name');
  const nameLabel = document.querySelector('#new-recruiter-name-field');
  const emailField = document.querySelector('#recruiter-email');
  nameLabel.hidden = !isManual;
  nameField.required = isManual;
  emailField.readOnly = !isManual;
  emailField.required = isManual;
  if (recruiter) emailField.value = recruiter.email;
  if (!isManual && !recruiter) emailField.value = '';
  const hasManualDetails = isManual && nameField.value.trim() && emailField.value.trim() && emailField.checkValidity();
  document.querySelector('#add-recruiter-button').disabled = isManual ? !hasManualDetails : !recruiter || isOnTeam;
  document.querySelector('#add-recruiter-button').textContent = isOnTeam ? 'Already on team' : 'Add recruiter';
  document.querySelector('#open-recruiter-preview').disabled = !recruiter || !isOnTeam;
  document.querySelector('#team-form-hint').textContent = isManual
    ? 'Enter a name and email to add a recruiter to this browser preview.'
    : !recruiter
    ? 'Choose Ian or Cedrick for a quick add, or add a new recruiter by name and email.'
    : isOnTeam
      ? `${recruiter.name} is on the team. Open their recruiter workspace to preview their assigned roles and candidates.`
      : `${recruiter.name} is not on the team. Add them to restore this recruiter profile.`;
}

async function loadActivity() {
  const entries = await api('/api/activity');
  document.querySelector('#activity-list').innerHTML = entries.length ? entries.map(entry => `
    <article class="activity-item"><span class="activity-mark">${escapeHtml(initials(entry.actor))}</span><div><strong>${escapeHtml(entry.actor)} <small>${escapeHtml(entry.role)}</small></strong><span>${escapeHtml(entry.action)} · ${escapeHtml(entry.target)}</span></div><time datetime="${escapeHtml(entry.created_at)}">${escapeHtml(new Date(entry.created_at).toLocaleString())}</time></article>`).join('')
    : '<div class="empty-row">No activity yet. Role changes, assignments, and candidate updates will appear here.</div>';
}

async function loadNotifications() {
  if (currentRole !== 'admin') return;
  const notifications = await api('/api/notifications');
  document.querySelector('#nav-notification-count').textContent = notifications.length;
  document.querySelector('#notification-list').innerHTML = notifications.length ? notifications.map(item => {
    const message = String(item.message || '');
    let name = 'Program update';
    let detail = message;
    let stage = '';
    let stageType = '';
    let match = message.match(/^(.+?): (Submitted|Under review|Interview|Accepted|Rejected) → (Submitted|Under review|Interview|Accepted|Rejected)\.$/);
    if (match) {
      [, name] = match;
      stage = match[3];
      stageType = statusClass(stage);
      detail = `${match[2]} → ${match[3]}`;
    } else if ((match = message.match(/^New application from (.+?) for (.+)\.$/))) {
      [, name] = match;
      stage = 'Submitted';
      stageType = statusClass(stage);
      detail = `Applied for ${match[2]}`;
    } else if ((match = message.match(/^Interview scheduled for (.+?): (.+)\.$/))) {
      [, name] = match;
      stage = 'Interview';
      stageType = statusClass(stage);
      detail = `Interview scheduled · ${match[2]}`;
    }
    return `<article class="notification-item"><span class="notification-dot ${stageType}"></span><div class="notification-copy"><strong>${escapeHtml(name)}</strong><span class="notification-detail">${stage ? `<span class="notification-stage ${stageType}">${escapeHtml(stage)}</span>` : ''}${escapeHtml(detail)}</span></div><time class="notification-date" datetime="${escapeHtml(item.created_at)}">${escapeHtml(formatDate(item.created_at))}</time></article>`;
  }).join('')
    : '<div class="empty-row">You’re all caught up. Stage changes and reminders will appear here.</div>';
}

async function openCandidate(id) {
  const candidate = await api(`/api/applications/${id}`);
  clearResumePreview();
  const canManageCandidate = currentRole === 'recruiter';
  const isFinalDecision = ['Accepted', 'Rejected'].includes(candidate.status);
  const recruiterStages = ['Submitted', 'Under review', 'Interview'];
  const currentRecruiterStage = recruiterStages.indexOf(candidate.status);
  const recruiterStageOptions = currentRecruiterStage < 0 ? [] : recruiterStages.slice(currentRecruiterStage);
  const stageControl = canManageCandidate && !isFinalDecision
    ? `<select name="status">${recruiterStageOptions.map(stage => `<option${stage === candidate.status ? ' selected' : ''}>${stage}</option>`).join('')}</select>`
    : `<span class="status-pill ${statusClass(candidate.status)}">${escapeHtml(candidate.status)}</span>`;
  const adminDecisionActions = currentRole === 'admin'
    ? `<div class="admin-decision-actions"><p>Final decision · Admin only</p><div><button class="button button-primary" data-admin-decision="Accepted" data-id="${candidate.id}" type="button">Accept</button><button class="button button-secondary admin-decision-reject" data-admin-decision="Rejected" data-id="${candidate.id}" type="button">Reject</button></div></div>`
    : '';
  const earliestInterview = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const history = (candidate.stage_history || [{ status: candidate.status, changed_at: candidate.applied_at }])
    .map(entry => `<li><strong>${escapeHtml(entry.status)}</strong><span>${escapeHtml(formatDate(entry.changed_at))}</span></li>`).join('');
  const imageResume = candidate.resume_type === 'image/jpeg' || /\.(jpe?g)$/i.test(candidate.resume_name || '');
  const resume = candidate.resume_id
    ? `<button class="text-button ${imageResume ? 'preview-resume' : 'open-resume'}" data-resume-id="${escapeHtml(candidate.resume_id)}" data-file-name="${escapeHtml(candidate.resume_name || 'candidate-resume')}" type="button">${imageResume ? 'Preview' : 'Open'} ${escapeHtml(candidate.resume_name || 'resume')}</button>`
    : candidate.resume_url && /^https?:\/\//i.test(candidate.resume_url)
      ? `<a class="text-button" href="${escapeHtml(candidate.resume_url)}" target="_blank" rel="noopener noreferrer">Open resume ↗</a>`
      : '<span class="template-hint">No resume attached</span>';
  const rating = canManageCandidate
    ? `<select name="rating" aria-label="Candidate rating">${[0, 1, 2, 3, 4, 5].map(value => `<option value="${value}"${Number(candidate.rating || 0) === value ? ' selected' : ''}>${value ? `${value} / 5` : 'Not rated'}</option>`).join('')}</select>`
    : `<strong>${Number(candidate.rating || 0) ? `${Number(candidate.rating)} / 5` : 'Not rated'}</strong>`;
  const dialog = document.querySelector('#candidate-modal');
  dialog.innerHTML = `<form id="candidate-details-form" data-id="${candidate.id}"><div class="modal-header"><div><p class="eyebrow">CANDIDATE PROFILE</p><h2 id="candidate-modal-title">${escapeHtml(candidate.full_name)}</h2><p class="page-subtitle">${escapeHtml(candidate.internship_title)} · ${escapeHtml(candidate.company)}</p></div><button class="modal-close" type="button" data-close-candidate aria-label="Close">×</button></div>
    <div class="candidate-info-grid"><div><small>EMAIL</small><a href="mailto:${escapeHtml(candidate.email)}">${escapeHtml(candidate.email)}</a></div><div><small>PHONE</small><a href="tel:${escapeHtml(candidate.phone || '')}">${escapeHtml(candidate.phone || 'Not provided')}</a></div><div><small>EDUCATION</small><strong>${escapeHtml(candidate.school)} · ${escapeHtml(candidate.field_of_study)}</strong></div><div><small>RESUME</small>${resume}</div><div><small>RECRUITER RATING</small>${rating}</div></div><div class="resume-preview" hidden></div>
    <label class="form-field">Application stage${stageControl}</label>
    ${canManageCandidate ? '<p class="template-hint">Recruiters can advance candidates through review stages. Only admins can accept or reject.</p>' : ''}
    <label class="form-field candidate-notes">Recruiter notes${canManageCandidate ? `<textarea name="notes" rows="3" maxlength="2000">${escapeHtml(candidate.notes || '')}</textarea>` : `<p class="readonly-notes">${escapeHtml(candidate.notes || 'No recruiter notes yet.')}</p>`}</label>
    ${canManageCandidate ? `<div class="candidate-schedule"><label class="form-field">Interview date and time<input name="interview_at" type="datetime-local" min="${earliestInterview}" value="${escapeHtml(candidate.interview_at || '')}"></label><button class="button button-secondary save-candidate" type="submit">Save details</button></div>` : ''}
    ${adminDecisionActions}
    <div class="history-heading">STAGE HISTORY</div><ol class="stage-history">${history || '<li>No history yet</li>'}</ol></form>`;
  if (!dialog.open) dialog.showModal();
}

function clearResumePreview() {
  if (resumePreviewUrl) URL.revokeObjectURL(resumePreviewUrl);
  resumePreviewUrl = '';
}

async function previewStoredResume(id) {
  const file = demoMode ? await getStoredResume(id) : await fetchApplicationResume(id);
  if (!(file instanceof Blob) || file.type !== 'image/jpeg') {
    return notify('This saved file is not a supported JPEG image.', true);
  }
  clearResumePreview();
  resumePreviewUrl = URL.createObjectURL(file);
  const preview = document.querySelector('#candidate-modal .resume-preview');
  const image = document.createElement('img');
  image.src = resumePreviewUrl;
  image.alt = `Resume image: ${file.name || 'candidate resume'}`;
  preview.replaceChildren(image);
  preview.hidden = false;
}

function applyRole(role) {
  profilePhotoReadToken += 1;
  profilePhotoReadPending = false;
  pendingProfilePhoto = '';
  removeProfilePhoto = false;
  currentRole = role;
  document.body.dataset.role = role;
  document.querySelector('#role-switcher').value = role;
  const profile = previewSettings.profiles[role] || previewSettings.profiles.admin;
  const displayName = authUser?.display_name || (role === 'student' ? (demoMode ? 'Student preview' : 'Guest') : role === 'recruiter' ? activeRecruiter().name : profile.displayName);
  const recruiterPicker = document.querySelector('#recruiter-switcher');
  recruiterPicker.replaceChildren(...demoRecruiters.map(recruiter => {
    const option = document.createElement('option');
    option.value = recruiter.id;
    option.textContent = recruiter.name;
    return option;
  }));
  recruiterPicker.value = currentRecruiterId;
  document.querySelector('#recruiter-preview-wrap').hidden = role !== 'recruiter';
  document.querySelector('#sidebar-user-name').textContent = displayName;
  document.querySelector('#sidebar-user-role').textContent = demoMode
    ? `${role[0].toUpperCase()}${role.slice(1)} preview`
    : authUser ? `${role[0].toUpperCase()}${role.slice(1)} account` : 'Browse opportunities';
  document.querySelector('#role-switcher').hidden = true;
  document.querySelector('.role-preview-label').hidden = true;
  document.querySelector('#session-action').hidden = false;
  document.querySelector('#session-action').textContent = authUser ? 'Sign out' : 'Choose role';
  document.querySelector('#page-title').textContent = role === 'recruiter'
    ? 'My list'
    : `Hi, ${displayName.split(/\s+/)[0]}`;
  document.querySelector('#overview-ph-clock').hidden = role !== 'admin';
  updatePhilippinesClock();
  document.querySelector('#overview-subtitle').textContent = role === 'recruiter'
    ? 'Your candidates, interviews, and deadlines.'
    : 'Open roles, applications, and who is covering them.';
  document.querySelector('#overview-eyebrow').textContent = role === 'recruiter' ? 'RECRUITER WORKSPACE' : 'PROGRAM MANAGEMENT';
  ['#program-metrics', '#program-deadline', '#program-overview-heading', '#program-overview-grid'].forEach(selector => {
    document.querySelector(selector).hidden = role !== 'admin';
  });
  document.querySelector('#program-analytics').hidden = role !== 'admin';
  document.querySelector('#recruiter-work').classList.toggle('hidden', role !== 'recruiter');
  document.querySelector('#recent-panel').hidden = role !== 'recruiter';
  document.querySelector('#admin-oversight').hidden = role !== 'admin';
  document.querySelector('#new-internship-button').hidden = role !== 'admin';
  document.querySelector('#internships-new-button').hidden = role !== 'admin';
  document.querySelector('[data-export="internships"]').hidden = role !== 'admin';
  document.querySelector('#show-archived').closest('.archive-filter').hidden = role !== 'admin';
  document.querySelector('#internships-eyebrow').textContent = role === 'recruiter' ? 'ASSIGNED OPPORTUNITIES' : 'PROGRAM MANAGEMENT';
  document.querySelector('#internships-subtitle').textContent = role === 'recruiter'
    ? 'Roles assigned to you.'
    : 'Add roles, assign recruiters, or archive old ones.';
  document.querySelector('#internships-table-heading').textContent = role === 'recruiter' ? 'My assigned internships' : 'All internships';
  document.querySelector('#internship-assignment-heading').hidden = role !== 'admin';
  document.querySelector('#applications-nav-label').textContent = role === 'recruiter' ? 'My candidates' : 'Applications';
  document.querySelector('#candidate-pipeline-heading').textContent = role === 'recruiter' ? 'My candidate pipeline' : 'Candidate pipeline';
  document.querySelector('#sidebar-season').textContent = `${previewSettings.hiringSeason} · In progress`;
  document.querySelector('#view-student .eyebrow').textContent = demoMode ? 'STUDENT PREVIEW' : 'STUDENT OPPORTUNITIES';
  document.querySelector('#view-student-inbox .eyebrow').textContent = 'DECISION PREVIEW';
  document.querySelector('#view-student-inbox .page-subtitle').textContent = demoMode
    ? 'Sample decision emails. These are not sent.'
    : 'No account needed. Enter your private tracking code to view a decision preview.';
  document.querySelector('#view-student-inbox .inbox-preview-notice').hidden = false;
  document.querySelector('#decision-lookup-form').hidden = demoMode;
  document.querySelectorAll('.avatar-admin,.avatar-small').forEach(avatar => {
    avatar.textContent = role === 'student' ? 'ST' : initials(displayName) || 'YC';
    const customPhoto = role !== 'student' ? previewSettings.profilePhotos[role === 'admin' ? 'admin' : currentRecruiterId] : '';
    avatar.classList.toggle('admin-profile-photo', role === 'admin' && !customPhoto);
    avatar.classList.toggle('recruiter-profile-ian', role === 'recruiter' && currentRecruiterId === 'r1' && !customPhoto);
    avatar.classList.toggle('recruiter-profile-cedrick', role === 'recruiter' && currentRecruiterId === 'r2' && !customPhoto);
    avatar.classList.toggle('custom-profile-photo', Boolean(customPhoto));
    avatar.style.backgroundImage = customPhoto ? `url("${customPhoto}")` : '';
    avatar.setAttribute('role', 'img');
    avatar.setAttribute('aria-label', role === 'admin' ? 'Admin profile photo' : role === 'recruiter' ? `${displayName} profile photo` : `${displayName} avatar`);
  });
  document.querySelectorAll('.nav-link').forEach(link => {
    const allowed = (link.dataset.roles || 'admin,recruiter').split(',').includes(role);
    link.hidden = !allowed;
    link.classList.remove('active');
  });
  if (role !== 'admin' && document.querySelector('#brand-intro-dialog').open) {
    document.querySelector('#brand-intro-dialog').close();
  }
  if (role !== 'admin' && document.querySelector('#mobile-preview-dialog').open) {
    document.querySelector('#mobile-preview-dialog').close();
  }
  document.querySelector('#season-settings').hidden = role !== 'admin';
  document.querySelector('#brand-intro-settings').hidden = !['admin', 'recruiter'].includes(role);
  document.querySelector('#backup-settings').hidden = role !== 'admin';
  renderSettingsForm();
  if (demoMode) persistPreviewData();
  switchView(role === 'student' ? 'student' : 'overview');
  if (role !== 'student') loadDashboard().catch(error => notify(error.message, true));
  if (role === 'admin') loadAnalytics().catch(error => notify(error.message, true));
}

function renderSettingsForm() {
  const form = document.querySelector('#settings-form');
  const profile = previewSettings.profiles[currentRole] || previewSettings.profiles.admin;
  form.elements.namedItem('display_name').value = currentRole === 'recruiter' ? activeRecruiter().name : profile.displayName;
  form.elements.namedItem('display_name').readOnly = currentRole === 'recruiter';
  form.elements.namedItem('profile_photo').value = '';
  document.querySelector('#settings-role-note').textContent = currentRole === 'recruiter'
    ? 'Your name is tied to this recruiter profile. You can update your photo.'
    : 'Your display name and photo appear in the Admin workspace.';
  const photoPreview = document.querySelector('#settings-photo-preview');
  const customPhoto = previewSettings.profilePhotos[currentProfilePhotoKey()];
  photoPreview.textContent = currentRole === 'admin' ? initials(profile.displayName) || 'YC' : initials(activeRecruiter().name);
  photoPreview.classList.toggle('admin-profile-photo', currentRole === 'admin' && !customPhoto);
  photoPreview.classList.toggle('recruiter-profile-ian', currentRole === 'recruiter' && currentRecruiterId === 'r1' && !customPhoto);
  photoPreview.classList.toggle('recruiter-profile-cedrick', currentRole === 'recruiter' && currentRecruiterId === 'r2' && !customPhoto);
  photoPreview.classList.toggle('custom-profile-photo', Boolean(customPhoto));
  photoPreview.style.backgroundImage = customPhoto ? `url("${customPhoto}")` : '';
  photoPreview.setAttribute('aria-label', `${currentRole === 'admin' ? 'Admin' : activeRecruiter().name} profile photo preview`);
  form.elements.namedItem('hiring_season').value = previewSettings.hiringSeason;
  form.elements.namedItem('brand_intro_title').value = previewSettings.brandIntroTitle;
  form.elements.namedItem('brand_intro_tagline').value = previewSettings.brandIntroTagline;
  form.elements.namedItem('notify_stage').checked = Boolean(profile.notifyStage);
  form.elements.namedItem('notify_interview').checked = Boolean(profile.notifyInterview);
  form.elements.namedItem('notify_deadline').checked = Boolean(profile.notifyDeadline);
}

function readProfilePhoto(file) {
  return new Promise((resolve, reject) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      reject(new Error('Choose a JPG, PNG, or WebP image.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Choose an image smaller than 5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected profile photo.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('The selected file is not a readable image.'));
      image.onload = () => {
        const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Could not prepare the selected profile photo.'));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function downloadCsv(type) {
  if (type === 'internships' && currentRole !== 'admin') return notify('Only admins can export program-wide internship data.', true);
  const records = type === 'internships' ? visibleInternships(true) : visibleApplications();
  const columns = type === 'internships'
    ? [['Role', 'title'], ['Company', 'company'], ['Location', 'location'], ['Type', 'internship_type'], ['Applicants', 'applicant_count'], ['Deadline', 'deadline'], ['Status', 'status']]
    : [['Candidate', 'full_name'], ['Email', 'email'], ['Phone', 'phone'], ['School', 'school'], ['Field of study', 'field_of_study'], ['Role', 'internship_title'], ['Company', 'company'], ['Stage', 'status'], ['Applied', 'applied_at'], ['Interview', 'interview_at']];
  const csv = [columns.map(([label]) => csvCell(label)).join(','), ...records.map(record => columns.map(([, key]) => csvCell(record[key] ?? '')).join(','))].join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `internship-hub-${type}.csv`;
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify(`${records.length} ${type} exported as CSV.`);
}

function csvCell(value) {
  const text = String(value);
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function switchView(view) {
  const allowedViews = currentRole === 'admin'
    ? ['overview', 'internships', 'team', 'activity', 'applications', 'notifications', 'settings']
    : currentRole === 'recruiter'
      ? ['overview', 'internships', 'applications', 'settings']
      : ['student', 'student-inbox'];
  if (!allowedViews.includes(view)) view = currentRole === 'student' ? 'student' : 'overview';
  document.querySelectorAll('.view-panel').forEach(panel => panel.classList.toggle('hidden', panel.id !== `view-${view}`));
  document.querySelectorAll('.nav-link').forEach(link => link.classList.toggle('active', !link.hidden && link.dataset.view === view));
  const labels = { overview: currentRole === 'recruiter' ? 'My work' : 'Program overview', internships: currentRole === 'recruiter' ? 'My internships' : 'Internships', activity: 'Activity log', team: 'Recruiter team' };
  document.querySelector('#breadcrumb-current').textContent = view === 'student' ? 'Browse internships' : view === 'student-inbox' ? 'Student inbox' : labels[view] || view[0].toUpperCase() + view.slice(1);
  if (view === 'internships') loadInternships();
  if (view === 'applications') loadApplications();
  if (view === 'student') loadStudentRoles().catch(error => notify(error.message, true));
  if (view === 'student-inbox') loadStudentApplications().catch(error => notify(error.message, true));
  if (view === 'team') loadTeam().catch(error => notify(error.message, true));
  if (view === 'activity') loadActivity().catch(error => notify(error.message, true));
  if (view === 'notifications') loadNotifications().catch(error => notify(error.message, true));
  if (view === 'settings') renderSettingsForm();
}

function openInternshipForm(id = null) {
  if (currentRole !== 'admin') return notify('Only admins can create or edit internships.', true);
  editingInternshipId = id;
  internshipForm.reset();
  document.querySelector('#internship-template').disabled = Boolean(id);
  document.querySelector('#modal-title').textContent = id ? 'Edit internship' : 'Create an internship';
  internshipForm.querySelector('[type="submit"]').textContent = id ? 'Save changes' : 'Create internship';
  setTodayAsMinimum();
  if (id) {
    const role = demoInternships.find(item => item.id === Number(id));
    if (!role) return notify('Internship not found.', true);
    for (const name of ['title', 'company', 'location', 'internship_type', 'compensation_type', 'stipend', 'hours_per_week', 'duration_weeks', 'deadline', 'description', 'eligibility']) {
      internshipForm.elements.namedItem(name).value = role[name] || '';
    }
  }
  updateCompensationAmountField();
  modal.showModal();
}

function updateCompensationAmountField() {
  const compensationType = internshipForm.elements.namedItem('compensation_type').value;
  const amountInput = internshipForm.elements.namedItem('stipend');
  const amountField = document.querySelector('#compensation-amount-field');
  const amountApplies = ['Hourly wage', 'Fixed stipend'].includes(compensationType);
  amountField.hidden = !amountApplies;
  amountInput.required = amountApplies;
}

function openApplicationForm(internshipId) {
  const role = demoInternships.find(item => item.id === Number(internshipId));
  if (!role || role.status !== 'Open' || isDeadlineExpired(role.deadline)) return notify('This role is no longer accepting applications.', true);
  if (!demoMode && authUser && authUser.role !== 'student') return notify('Sign out of the staff account before applying as an applicant.', true);
  const form = document.querySelector('#application-form');
  form.reset();
  form.elements.namedItem('internship_id').value = role.id;
  document.querySelector('#application-modal .template-hint').textContent = demoMode
    ? 'Local preview only: applicant information and resume stay in this browser and are not sent to an employer.'
    : 'Your application and resume will be stored securely in the Internova database and shared with the assigned recruiting team.';
  if (!demoMode && authUser?.role === 'student') {
    form.elements.namedItem('full_name').value = authUser.display_name;
    form.elements.namedItem('email').value = authUser.email;
    form.elements.namedItem('school').value = authUser.school || '';
    form.elements.namedItem('field_of_study').value = authUser.field_of_study || '';
  }
  form.elements.namedItem('full_name').readOnly = false;
  form.elements.namedItem('email').readOnly = false;
  document.querySelector('#application-modal-title').textContent = `Apply: ${role.title}`;
  document.querySelector('#application-modal').showModal();
}

function openResumeDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('internshipHubResumes', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('resumes');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not access browser file storage.'));
  });
}

async function storeResume(id, file) {
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('resumes', 'readwrite');
    transaction.objectStore('resumes').put(file, id);
    transaction.oncomplete = () => { database.close(); resolve(); };
    transaction.onerror = () => { database.close(); reject(transaction.error || new Error('Could not save the resume file.')); };
  });
}

async function getStoredResume(id) {
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction('resumes').objectStore('resumes').get(id);
    request.onsuccess = () => { database.close(); resolve(request.result); };
    request.onerror = () => { database.close(); reject(request.error || new Error('Could not open the resume file.')); };
  });
}

async function removeStoredResume(id) {
  if (!id) return;
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('resumes', 'readwrite');
    transaction.objectStore('resumes').delete(id);
    transaction.oncomplete = () => { database.close(); resolve(); };
    transaction.onerror = () => { database.close(); reject(transaction.error || new Error('Could not remove the stored resume.')); };
  });
}

async function downloadStoredResume(id) {
  const file = demoMode ? await getStoredResume(id) : await fetchApplicationResume(id);
  if (!(file instanceof Blob)) return notify('The saved resume file could not be found.', true);
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name || 'candidate-resume';
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function fetchApplicationResume(applicationId) {
  const response = await fetch(`/api/applications/${encodeURIComponent(applicationId)}/resume`, { credentials: 'same-origin' });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Could not retrieve the resume.');
  }
  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const fileName = disposition.match(/filename="([^"]+)"/i)?.[1] || 'candidate-resume';
  return new File([blob], fileName, { type: blob.type });
}

function setTodayAsMinimum() {
  internshipForm.elements.namedItem('deadline').min = localDateValue();
}

document.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', () => switchView(link.dataset.view)));
document.querySelectorAll('[data-go-view]').forEach(button => button.addEventListener('click', () => switchView(button.dataset.goView)));
document.querySelectorAll('[data-open-internship]').forEach(button => button.addEventListener('click', () => openInternshipForm()));
document.querySelectorAll('[data-close-modal]').forEach(button => button.addEventListener('click', () => modal.close()));
modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
document.querySelector('#candidate-modal').addEventListener('click', event => {
  if (event.target === event.currentTarget || event.target.closest('[data-close-candidate]')) {
    clearResumePreview();
    event.currentTarget.close();
  }
});
document.querySelector('#application-modal').addEventListener('click', event => {
  if (event.target === event.currentTarget || event.target.closest('[data-close-application]')) event.currentTarget.close();
});
document.querySelector('#application-tracking-dialog').addEventListener('click', event => {
  if (event.target === event.currentTarget || event.target.closest('[data-close-tracking]')) event.currentTarget.close();
});
document.querySelector('#copy-application-tracking-code').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(document.querySelector('#application-tracking-code').textContent);
    notify('Tracking code copied.');
  } catch (error) {
    console.error('Could not copy the application tracking code.', error);
    notify('Copy failed. Select and copy the tracking code manually.', true);
  }
});
document.querySelector('#decision-lookup-form').addEventListener('submit', async event => {
  event.preventDefault();
  renderStudentDecisionUpdates([]);
  const trackingCode = event.currentTarget.elements.namedItem('tracking_code').value.trim();
  try {
    const application = await api('/api/applications/lookup', {
      method: 'POST',
      body: JSON.stringify({ tracking_code: trackingCode })
    });
    renderStudentDecisionUpdates([application]);
  } catch (error) {
    notify(error.message, true);
  }
});
document.querySelector('#internship-details-modal').addEventListener('click', event => {
  if (event.target === event.currentTarget || event.target.closest('[data-close-internship-details]')) event.currentTarget.close();
});
document.querySelector('#role-switcher').addEventListener('change', event => {
  event.currentTarget.value = currentRole;
});
document.querySelectorAll('[data-choose-role]').forEach(button => button.addEventListener('click', () => {
  const role = button.dataset.chooseRole;
  if (role === 'student') {
    showWorkspace();
    currentRole = 'student';
    applyRole('student');
    loadStudentRoles().catch(error => notify(error.message, true));
    return;
  }
  pendingLoginRole = role;
  setAuthMode(role);
  document.querySelector('#auth-modal').showModal();
}));
document.querySelector('#session-action').addEventListener('click', async () => {
  if (!authUser) {
    showRoleChooser();
    return;
  }
  try {
    if (!demoMode) await api('/api/auth/logout', { method: 'POST' });
    authUser = null;
    demoApplications = [];
    currentRole = 'student';
    pendingLoginRole = '';
    showRoleChooser();
    notify('You have signed out.');
  } catch (error) {
    notify(error.message, true);
  }
});
document.querySelectorAll('[data-close-auth]').forEach(button => button.addEventListener('click', () => {
  document.querySelector('#auth-modal').close();
}));
document.querySelector('#auth-modal').addEventListener('click', event => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});
document.querySelector('#auth-modal').addEventListener('close', () => {
  if (!pendingLoginRole) return;
  pendingLoginRole = '';
  document.querySelector('#login-form').reset();
  showRoleChooser();
});
document.querySelector('#login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form).entries());
  try {
    const result = demoMode
      ? await demoLogin(values.role, values.password)
      : staffPasswordLoginEnabled
        ? await api('/api/auth/staff-password-login', {
          method: 'POST',
          body: JSON.stringify({ role: values.role, password: values.password })
        })
        : await api('/api/auth/login', { method: 'POST', body: JSON.stringify(values) });
    form.reset();
    await completeAuthentication(result.user);
  } catch (error) {
    notify(error.message, true);
  }
});
document.querySelector('#play-brand-intro').addEventListener('click', () => {
  if (!['admin', 'recruiter'].includes(currentRole)) return notify('The brand intro is available in Admin and Recruiter workspaces.', true);
  playBrandIntro();
});
document.querySelector('#close-brand-intro').addEventListener('click', () => {
  document.querySelector('#brand-intro-dialog').close();
});
document.querySelector('#brand-intro-dialog').addEventListener('click', event => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});
document.querySelector('#open-device-chooser').addEventListener('click', () => {
  document.querySelector('#device-chooser').hidden = false;
  document.body.classList.add('device-selection-pending');
  window.scrollTo({ top: 0 });
});
document.querySelector('#close-mobile-preview').addEventListener('click', () => {
  document.querySelector('#mobile-preview-dialog').close();
});
document.querySelector('#mobile-preview-dialog').addEventListener('click', event => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});
document.querySelectorAll('[data-mobile-role]').forEach(tab => {
  tab.addEventListener('click', () => {
    const role = tab.dataset.mobileRole;
    const descriptions = {
      student: 'Students can look through open roles and apply.',
      recruiter: 'Recruiters can check assigned candidates and interviews.',
      admin: 'Admins can check counts, roles, and applications.'
    };
    document.querySelectorAll('[data-mobile-role]').forEach(roleTab => {
      const selected = roleTab === tab;
      roleTab.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll('.mobile-screen-panel').forEach(panel => {
      panel.hidden = panel.id !== `mobile-screen-${role}`;
    });
    document.querySelector('#mobile-role-description').textContent = descriptions[role];
  });
});
document.querySelector('#recruiter-switcher').addEventListener('change', event => {
  currentRecruiterId = event.target.value;
  applyRole('recruiter');
  enterWorkspace('recruiter');
});
document.querySelector('#settings-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!['admin', 'recruiter'].includes(currentRole)) return notify('Settings are only available to Admin and Recruiter previews.', true);
  if (profilePhotoReadPending) return notify('Please wait for the profile photo to finish loading.', true);
  const form = event.currentTarget;
  const displayName = form.elements.namedItem('display_name').value.trim();
  if (!displayName) return notify('Please enter a display name.', true);
  const hiringSeason = form.elements.namedItem('hiring_season').value.trim();
  if (currentRole === 'admin' && !hiringSeason) return notify('Please enter a hiring season.', true);
  const brandIntroTitle = form.elements.namedItem('brand_intro_title').value.trim();
  const brandIntroTagline = form.elements.namedItem('brand_intro_tagline').value.trim();
  if (['admin', 'recruiter'].includes(currentRole) && (!brandIntroTitle || !brandIntroTagline)) {
    return notify('Please enter both brand intro fields.', true);
  }

  const profile = previewSettings.profiles[currentRole];
  if (currentRole === 'admin') profile.displayName = displayName;
  profile.notifyStage = form.elements.namedItem('notify_stage').checked;
  profile.notifyInterview = form.elements.namedItem('notify_interview').checked;
  profile.notifyDeadline = form.elements.namedItem('notify_deadline').checked;
  if (currentRole === 'admin') previewSettings.hiringSeason = hiringSeason;
  if (['admin', 'recruiter'].includes(currentRole)) {
    previewSettings.brandIntroTitle = brandIntroTitle;
    previewSettings.brandIntroTagline = brandIntroTagline;
  }
  const photoKey = currentProfilePhotoKey();
  if (removeProfilePhoto) delete previewSettings.profilePhotos[photoKey];
  else if (pendingProfilePhoto) previewSettings.profilePhotos[photoKey] = pendingProfilePhoto;
  applyRole(currentRole);
  switchView('settings');
  notify('Settings saved in this browser.');
});
document.querySelector('#download-preview-backup').addEventListener('click', async () => {
  if (currentRole !== 'admin') return notify('Only admins can export a full preview backup.', true);
  try {
    await downloadPreviewBackup();
    notify('Full preview backup downloaded.');
  } catch (error) {
    notify(error.message, true);
  }
});
document.querySelector('#restore-preview-backup').addEventListener('change', event => {
  document.querySelector('#restore-preview-backup-button').disabled = !event.currentTarget.files.length;
});
document.querySelector('#restore-preview-backup-button').addEventListener('click', async () => {
  if (currentRole !== 'admin') return notify('Only admins can restore a full preview backup.', true);
  const input = document.querySelector('#restore-preview-backup');
  const file = input.files[0];
  if (!file) return notify('Choose an Internova backup file first.', true);
  try {
    const restored = await restorePreviewBackup(file);
    if (restored) document.querySelector('#restore-preview-backup-button').disabled = true;
  } catch (error) {
    notify(error.message, true);
  }
});
internshipForm.elements.namedItem('compensation_type').addEventListener('change', updateCompensationAmountField);
document.querySelector('#settings-form').elements.namedItem('profile_photo').addEventListener('change', async event => {
  const file = event.currentTarget.files[0];
  if (!file) return;
  const readToken = ++profilePhotoReadToken;
  profilePhotoReadPending = true;
  try {
    const photo = await readProfilePhoto(file);
    if (readToken !== profilePhotoReadToken) return;
    pendingProfilePhoto = photo;
    removeProfilePhoto = false;
    const preview = document.querySelector('#settings-photo-preview');
    preview.classList.remove('admin-profile-photo', 'recruiter-profile-ian', 'recruiter-profile-cedrick');
    preview.classList.add('custom-profile-photo');
    preview.style.backgroundImage = `url("${photo}")`;
    preview.textContent = '';
    preview.setAttribute('aria-label', 'Selected profile photo preview');
  } catch (error) {
    if (readToken !== profilePhotoReadToken) return;
    event.currentTarget.value = '';
    notify(error.message, true);
  } finally {
    if (readToken === profilePhotoReadToken) profilePhotoReadPending = false;
  }
});
document.querySelector('#reset-profile-photo').addEventListener('click', () => {
  profilePhotoReadToken += 1;
  profilePhotoReadPending = false;
  pendingProfilePhoto = '';
  removeProfilePhoto = true;
  const preview = document.querySelector('#settings-photo-preview');
  preview.textContent = currentRole === 'admin'
    ? initials(previewSettings.profiles.admin.displayName) || 'YC'
    : initials(activeRecruiter().name);
  preview.classList.toggle('admin-profile-photo', currentRole === 'admin');
  preview.classList.toggle('recruiter-profile-ian', currentRole === 'recruiter' && currentRecruiterId === 'r1');
  preview.classList.toggle('recruiter-profile-cedrick', currentRole === 'recruiter' && currentRecruiterId === 'r2');
  preview.classList.remove('custom-profile-photo');
  preview.style.backgroundImage = '';
  preview.setAttribute('aria-label', `${currentRole === 'admin' ? 'Admin' : activeRecruiter().name} default profile photo preview`);
});
document.querySelector('#team-add-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (currentRole !== 'admin') return notify('Only admins can manage the recruiter team.', true);
  const form = event.currentTarget;
  const recruiterId = form.elements.namedItem('recruiter_id').value;
  const recruiter = recruiterDirectory.find(item => item.id === recruiterId);
  const requestBody = recruiter
    ? { recruiterId: recruiter.id }
    : recruiterId === addRecruiterOptionValue
      ? {
          recruiter: {
            id: createRecruiterId(),
            name: document.querySelector('#new-recruiter-name').value.trim(),
            email: document.querySelector('#recruiter-email').value.trim()
          }
        }
      : null;
  if (!requestBody) return notify('Choose a recruiter or enter a new recruiter name and email.', true);
  try {
    await api('/api/team', {
      method: 'POST',
      body: JSON.stringify(requestBody)
    });
    form.reset();
    await Promise.all([loadTeam(), loadInternships(), loadActivity()]);
    notify('Recruiter added to the team.');
  } catch (error) { notify(error.message, true); }
});
document.querySelector('#recruiter-choice').addEventListener('change', event => {
  updateRecruiterChoiceActions();
});
document.querySelector('#new-recruiter-name').addEventListener('input', updateRecruiterChoiceActions);
document.querySelector('#recruiter-email').addEventListener('input', updateRecruiterChoiceActions);
document.querySelector('#open-recruiter-preview').addEventListener('click', () => {
  const recruiter = demoRecruiters.find(item => item.id === document.querySelector('#recruiter-choice').value);
  if (!recruiter) return notify('Choose an active recruiter first.', true);
  currentRecruiterId = recruiter.id;
  enterWorkspace('recruiter');
});
document.querySelector('#internship-template').addEventListener('change', event => {
  const template = internshipTemplates[event.target.value];
  if (!template) return;

  for (const [name, value] of Object.entries(template)) {
    internshipForm.elements.namedItem(name).value = value;
  }
  updateCompensationAmountField();
  const deadline = new Date();
  deadline.setDate(deadline.getDate() + 30);
  internshipForm.elements.namedItem('deadline').value = localDateValue(deadline);
});
document.querySelector('#internship-search').addEventListener('input', loadInternships);
document.querySelector('#internship-status-filter').addEventListener('change', loadInternships);
document.querySelector('#show-archived').addEventListener('change', loadInternships);
document.querySelector('#application-search').addEventListener('input', loadApplications);
document.querySelector('#application-status-filter').addEventListener('change', loadApplications);
document.querySelector('#student-role-search').addEventListener('input', renderStudentRoles);
document.querySelector('#student-work-style-filter').addEventListener('change', renderStudentRoles);
document.querySelector('#student-study-filter-options').addEventListener('click', event => {
  const option = event.target.closest('[data-study-field-option]');
  if (!option) return;
  selectedStudentStudyField = option.dataset.studyFieldOption;
  document.querySelector('#student-study-filter-menu').open = false;
  renderStudentRoles();
});
document.querySelector('#clear-student-role-filters').addEventListener('click', () => {
  document.querySelector('#student-role-search').value = '';
  document.querySelector('#student-work-style-filter').value = '';
  selectedStudentStudyField = '';
  document.querySelector('#student-study-filter-menu').open = false;
  renderStudentRoles();
  document.querySelector('#student-role-search').focus();
});
document.querySelector('#select-all-candidates').addEventListener('change', event => {
  const checkboxes = [...document.querySelectorAll('.candidate-row-select')];
  checkboxes.forEach(checkbox => {
    checkbox.checked = event.target.checked;
    const id = Number(checkbox.dataset.id);
    if (event.target.checked) selectedCandidateIds.add(id);
    else selectedCandidateIds.delete(id);
  });
  document.querySelector('#bulk-selected-count').textContent = `${selectedCandidateIds.size} selected`;
});
document.querySelector('#apply-bulk-stage').addEventListener('click', async () => {
  const stage = document.querySelector('#bulk-stage-select').value;
  const ids = [...selectedCandidateIds];
  if (currentRole !== 'recruiter') return notify('Bulk stage updates are available to recruiters.', true);
  if (!ids.length || !stage) return notify('Select candidates and choose a stage first.', true);
  if (!['Under review', 'Interview'].includes(stage)) return notify('Recruiters can only advance candidates through review stages.', true);
  if (stage === 'Interview') return notify('Schedule interviews one candidate at a time from their profile.', true);
  try {
    for (const id of ids) {
      await api(`/api/applications/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: stage }) });
    }
    selectedCandidateIds.clear();
    await Promise.all([loadApplications(), loadDashboard(), loadAnalytics()]);
    notify(`${ids.length} candidates moved to ${stage}.`);
  } catch (error) {
    await loadApplications();
    notify(error.message, true);
  }
});

internshipForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (currentRole !== 'admin') return notify('Only admins can create or edit internships.', true);
  const payload = Object.fromEntries(new FormData(internshipForm).entries());
  payload.title = String(payload.title).trim();
  payload.company = String(payload.company).trim();
  payload.location = String(payload.location).trim();
  payload.description = String(payload.description).trim();
  if (!payload.title || !payload.company || !payload.location) {
    return notify('Please fill in the role title, company, and location.', true);
  }
  payload.compensation_type = String(payload.compensation_type || '');
  if (!['Hourly wage', 'Fixed stipend', 'Unpaid', 'Not specified'].includes(payload.compensation_type)) {
    return notify('Choose a compensation type.', true);
  }
  if (['Hourly wage', 'Fixed stipend'].includes(payload.compensation_type) && !payload.stipend) {
    return notify('Enter the pay amount for a paid internship.', true);
  }
  if (payload.stipend && (!Number.isFinite(Number(payload.stipend)) || Number(payload.stipend) < 0)) {
    return notify('Pay amount must be zero or more.', true);
  }
  if (payload.compensation_type === 'Unpaid' || payload.compensation_type === 'Not specified') {
    delete payload.stipend;
  }
  for (const field of ['hours_per_week', 'duration_weeks']) {
    if (payload[field] && (!Number.isInteger(Number(payload[field])) || Number(payload[field]) < 1)) {
      return notify('Hours per week and internship length must be positive whole numbers.', true);
    }
  }
  if (payload.hours_per_week && Number(payload.hours_per_week) > 80) {
    return notify('Hours per week cannot exceed 80.', true);
  }
  if (payload.duration_weeks && Number(payload.duration_weeks) > 104) {
    return notify('Internship length cannot exceed 104 weeks.', true);
  }
  if (payload.deadline && payload.deadline < localDateValue()) {
    return notify('Application deadline cannot be in the past.', true);
  }
  if (!payload.stipend) delete payload.stipend;
  if (!payload.deadline) delete payload.deadline;
  if (!payload.hours_per_week) delete payload.hours_per_week;
  if (!payload.duration_weeks) delete payload.duration_weeks;
  payload.eligibility = String(payload.eligibility || '').trim();
  try {
    const editingId = editingInternshipId;
    await api(editingId ? `/api/internships/${editingId}` : '/api/internships', {
      method: editingId ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    internshipForm.reset();
    editingInternshipId = null;
    modal.close();
    notify(editingId ? 'Internship updated.' : 'Internship created.');
    await Promise.all([loadDashboard(), loadInternships(), loadAnalytics()]);
  } catch (error) { notify(error.message, true); }
});

document.querySelector('#application-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const file = form.elements.namedItem('resume').files[0];
  if (!file) return notify('Please attach a resume file.', true);
  const extension = file.name.toLowerCase().match(/\.([^.]+)$/)?.[1];
  const typeMatches = extension === 'pdf'
    ? !file.type || file.type === 'application/pdf'
    : extension === 'docx'
      ? !file.type || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : ['jpg', 'jpeg'].includes(extension) && file.type === 'image/jpeg';
  if (!typeMatches || file.size > 2 * 1024 * 1024) {
    return notify('Resume must be a PDF, DOCX, or JPEG image no larger than 2 MB.', true);
  }
  let localResumeId = '';
  let trackingCode = '';
  try {
    if (demoMode) {
      localResumeId = `resume-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await storeResume(localResumeId, file);
      const payload = Object.fromEntries(new FormData(form).entries());
      delete payload.resume;
      payload.resume_id = localResumeId;
      payload.resume_name = file.name;
      payload.resume_type = file.type;
      await api('/api/applications', { method: 'POST', body: JSON.stringify(payload) });
      localResumeId = '';
    } else {
      const result = await api('/api/applications', { method: 'POST', body: new FormData(form) });
      trackingCode = result.trackingCode;
      if (authUser?.role === 'student') {
        authUser.school = form.elements.namedItem('school').value.trim();
        authUser.field_of_study = form.elements.namedItem('field_of_study').value;
      }
    }
    form.reset();
    document.querySelector('#application-modal').close();
    notify(demoMode
      ? 'Application submitted in this browser preview.'
      : 'Application submitted. Save your tracking code to check your decision later.');
    if (trackingCode) {
      document.querySelector('#application-tracking-code').textContent = trackingCode;
      document.querySelector('#decision-lookup-form').elements.namedItem('tracking_code').value = trackingCode;
      document.querySelector('#application-tracking-dialog').showModal();
    }
    await loadStudentRoles();
    if (demoMode) {
      await Promise.all([loadDashboard(), loadAnalytics()]);
    }
  } catch (error) {
    if (localResumeId) {
      try {
        await removeStoredResume(localResumeId);
      } catch (cleanupError) {
        console.error('Could not remove an unused local resume file.', cleanupError);
      }
    }
    notify(error.message, true);
  }
});

document.querySelector('#candidate-modal').addEventListener('submit', async event => {
  if (!event.target.matches('#candidate-details-form')) return;
  event.preventDefault();
  if (currentRole !== 'recruiter') return notify('Candidate workflow changes are available to assigned recruiters.', true);
  const form = event.target;
  const id = form.dataset.id;
  const candidate = demoApplications.find(application => application.id === Number(id));
  const statusField = form.elements.namedItem('status');
  const nextStatus = statusField ? statusField.value : candidate.status;
  const interviewAt = form.elements.namedItem('interview_at').value;
  if (nextStatus === 'Interview' && !interviewAt) {
    return notify('Choose an interview date and time before moving the candidate to Interview.', true);
  }
  if (interviewAt && new Date(interviewAt).getTime() < Date.now()) {
    return notify('Interview time must be in the future.', true);
  }
  try {
    if (nextStatus !== candidate.status) {
      await api(`/api/applications/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
    }
    await api(`/api/applications/${id}/details`, {
      method: 'PATCH',
      body: JSON.stringify({ notes: form.elements.namedItem('notes').value.trim(), interview_at: interviewAt, rating: Number(form.elements.namedItem('rating').value) })
    });
    if (interviewAt && interviewAt !== candidate.interview_at) {
      logActivity('scheduled an interview', `${candidate.full_name} · ${formatDate(interviewAt)}`);
      addNotification(`Interview scheduled for ${candidate.full_name}: ${formatDate(interviewAt)}.`, 'interview');
    }
    persistPreviewData();
    notify('Candidate details saved.');
    await Promise.all([loadApplications(), loadDashboard(), loadAnalytics()]);
    await openCandidate(id);
  } catch (error) { notify(error.message, true); }
});

document.querySelector('#clear-notifications').addEventListener('click', async () => {
  try {
    await api('/api/notifications', { method: 'DELETE' });
    await loadNotifications();
    notify('Notifications cleared.');
  } catch (error) { notify(error.message, true); }
});

document.querySelectorAll('[data-export]').forEach(button => button.addEventListener('click', () => downloadCsv(button.dataset.export)));

async function changeCandidateStatus(id, status) {
  const candidate = demoApplications.find(application => application.id === Number(id));
  if (!candidate || !visibleApplications().some(application => application.id === candidate.id)) {
    return notify('This candidate is not assigned to your pipeline.', true);
  }
  if (currentRole !== 'recruiter' || ['Accepted', 'Rejected'].includes(status)) {
    return notify('Recruiters can advance candidates through review stages; only admins can accept or reject.', true);
  }
  if (status === 'Interview') {
    await openCandidate(id);
    document.querySelector('#candidate-details-form select[name="status"]').value = 'Interview';
    document.querySelector('#candidate-details-form input[name="interview_at"]').focus();
    notify('Choose an interview date and time, then save the candidate details.');
    return;
  }
  await api(`/api/applications/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
  await Promise.all([loadApplications(), loadDashboard(), loadAnalytics()]);
  notify(`${candidate.full_name} moved to ${status}.`);
}

document.addEventListener('click', async event => {
  const editButton = event.target.closest('.edit-internship');
  const archiveButton = event.target.closest('.archive-internship');
  const removeRecruiterButton = event.target.closest('.remove-recruiter');
  const candidateButton = event.target.closest('.candidate-open');
  const advanceButton = event.target.closest('.advance-candidate');
  const adminDecisionButton = event.target.closest('[data-admin-decision]');
  const applyButton = event.target.closest('.apply-role');
  const resumeButton = event.target.closest('.open-resume');
  const previewResumeButton = event.target.closest('.preview-resume');
  const sortHeader = event.target.closest('th[data-sort-key]');
  try {
    if (editButton && currentRole === 'admin') openInternshipForm(editButton.dataset.id);
    if (archiveButton && currentRole === 'admin') {
      const role = demoInternships.find(item => item.id === Number(archiveButton.dataset.id));
      if (!role) return notify('Internship not found.', true);
      const archived = archiveButton.dataset.archived !== 'true';
      if (archived && !window.confirm(`Archive "${role.title}"? Its candidates and history will be kept.`)) return;
      await api(`/api/internships/${role.id}/archive`, { method: 'PATCH', body: JSON.stringify({ archived }) });
      await Promise.all([loadDashboard(), loadInternships(), loadApplications(), loadAnalytics(), loadActivity()]);
      notify(archived ? 'Internship archived. Its history is preserved.' : 'Internship restored.');
    }
    if (removeRecruiterButton && currentRole === 'admin') {
      const recruiter = demoRecruiters.find(item => item.id === removeRecruiterButton.dataset.id);
      if (!recruiter || !window.confirm(`Remove ${recruiter.name}? Their role assignments will be cleared.`)) return;
      await api(`/api/team/${encodeURIComponent(recruiter.id)}`, { method: 'DELETE' });
      await Promise.all([loadTeam(), loadInternships(), loadActivity()]);
      if (document.querySelector('#recruiter-switcher').value !== currentRecruiterId) document.querySelector('#recruiter-switcher').value = currentRecruiterId;
      notify('Recruiter removed and their assignments cleared.');
    }
    if (candidateButton) await openCandidate(candidateButton.dataset.id);
    if (adminDecisionButton) {
      if (currentRole !== 'admin') return notify('Only admins can accept or reject applications.', true);
      const candidate = demoApplications.find(item => item.id === Number(adminDecisionButton.dataset.id));
      if (!candidate) return notify('Candidate not found.', true);
      const decision = adminDecisionButton.dataset.adminDecision;
      if (!['Accepted', 'Rejected'].includes(decision)) return notify('Choose Accept or Reject.', true);
      if (!window.confirm(`${decision} ${candidate.full_name}'s application?`)) return;
      await api(`/api/applications/${candidate.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: decision }) });
      await Promise.all([loadApplications(), loadDashboard(), loadAnalytics(), loadNotifications()]);
      notify(`${candidate.full_name} marked ${decision}. The student decision preview is now available.`);
      await openCandidate(candidate.id);
    }
    if (advanceButton) {
      const candidate = demoApplications.find(item => item.id === Number(advanceButton.dataset.id));
      const progression = ['Submitted', 'Under review', 'Interview'];
      const nextStatus = progression[progression.indexOf(candidate?.status) + 1];
      if (nextStatus) await changeCandidateStatus(candidate.id, nextStatus);
    }
    const roleButton = event.target.closest('.public-role-open');
    if (roleButton) openInternshipDetails(roleButton.dataset.id);
    if (applyButton) {
      document.querySelector('#internship-details-modal').close();
      openApplicationForm(applyButton.dataset.id);
    }
    if (resumeButton) await downloadStoredResume(resumeButton.dataset.resumeId);
    if (previewResumeButton) await previewStoredResume(previewResumeButton.dataset.resumeId);
    if (sortHeader) {
      const key = sortHeader.dataset.sortKey;
      sortState = { key, direction: sortState.key === key ? -sortState.direction : 1 };
      if (document.querySelector('#view-internships').classList.contains('hidden') === false) await loadInternships();
      if (document.querySelector('#view-applications').classList.contains('hidden') === false) await loadApplications();
    }
  } catch (error) {
    notify(error.message, true);
  }
});

document.addEventListener('change', async event => {
  const assigneeSelect = event.target.closest('.internship-assignee');
  if (assigneeSelect) {
    if (currentRole !== 'admin') return notify('Only admins can assign internships.', true);
    try {
      const recruiterIds = [...assigneeSelect.selectedOptions].map(option => option.value);
      await api(`/api/internships/${assigneeSelect.dataset.id}/assignments`, { method: 'PATCH', body: JSON.stringify({ recruiterIds }) });
      await Promise.all([loadInternships(), loadTeam(), loadDashboard(), loadAnalytics(), loadActivity()]);
      notify('Recruiter assignments updated.');
    } catch (error) { notify(error.message, true); await loadInternships(); }
    return;
  }
  const candidateCheckbox = event.target.closest('.candidate-row-select');
  if (candidateCheckbox) {
    const id = Number(candidateCheckbox.dataset.id);
    if (candidateCheckbox.checked) selectedCandidateIds.add(id);
    else selectedCandidateIds.delete(id);
    document.querySelector('#bulk-selected-count').textContent = `${selectedCandidateIds.size} selected`;
    const rowCheckboxes = [...document.querySelectorAll('.candidate-row-select')];
    document.querySelector('#select-all-candidates').checked = rowCheckboxes.length > 0 && rowCheckboxes.every(checkbox => checkbox.checked);
    return;
  }
  const internshipSelect = event.target.closest('.internship-status-select');
  const applicationSelect = event.target.closest('.application-status-select');
  const select = internshipSelect || applicationSelect;
  if (!select) return;
  if (applicationSelect && select.value === 'Interview') {
    const candidate = demoApplications.find(application => application.id === Number(select.dataset.id));
    if (candidate && candidate.status !== 'Interview') {
      try {
        await openCandidate(select.dataset.id);
        document.querySelector('#candidate-details-form select[name="status"]').value = 'Interview';
        document.querySelector('#candidate-details-form input[name="interview_at"]').focus();
        notify('Choose an interview date and time, then save the candidate details.');
      } catch (error) { notify(error.message, true); }
      return;
    }
  }
  const endpoint = internshipSelect ? `/api/internships/${select.dataset.id}/status` : `/api/applications/${select.dataset.id}/status`;
  try {
    await api(endpoint, { method: 'PATCH', body: JSON.stringify({ status: select.value }) });
    notify(applicationSelect && ['Accepted', 'Rejected'].includes(select.value)
      ? 'Status updated. A decision preview will appear in the student inbox.'
      : 'Status updated.');
    const refresh = [loadDashboard(), loadAnalytics()];
    if (currentRole === 'admin') refresh.push(loadNotifications());
    if (applicationSelect) refresh.push(loadApplications());
    if (internshipSelect) refresh.push(loadInternships());
    await Promise.all(refresh);
  } catch (error) {
    notify(error.message, true);
    if (applicationSelect) await loadApplications();
    if (internshipSelect) await loadInternships();
  }
});

const deviceViewKey = 'internova-device-view';

function applyDeviceView(view) {
  const normalized = view === 'computer' ? 'computer' : 'mobile';
  document.body.dataset.deviceView = normalized;
  document.body.classList.remove('device-selection-pending');
  document.body.classList.toggle('force-mobile-view', normalized === 'mobile');
  document.body.classList.toggle('force-computer-view', normalized === 'computer');
  document.querySelector('#device-chooser').hidden = true;
  document.querySelector('#device-switch-label').textContent = normalized === 'mobile' ? 'Mobile view' : 'Computer view';
  document.querySelector('#device-switch-button').setAttribute('aria-label', `Change from ${normalized} view`);
  try {
    localStorage.setItem(deviceViewKey, normalized);
  } catch (error) {
    console.warn('Could not save device view preference.', error);
  }
}

function chooseDeviceView(view) {
  applyDeviceView(view);
  if (authUser) showWorkspace();
  else showRoleChooser();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelector('#choose-mobile-device').addEventListener('click', () => chooseDeviceView('mobile'));
document.querySelector('#choose-computer-device').addEventListener('click', () => chooseDeviceView('computer'));
document.querySelector('#device-switch-button').addEventListener('click', () => {
  document.querySelector('#device-chooser').hidden = false;
  document.body.classList.add('device-selection-pending');
  window.scrollTo({ top: 0 });
});

async function start() {
  currentRole = 'student';
  currentRecruiterId = 'r1';
  populateStudyFieldOptions();
  let savedDeviceView = '';
  try {
    savedDeviceView = localStorage.getItem(deviceViewKey) || '';
  } catch (error) {
    console.warn('Could not read device view preference.', error);
  }
  if (savedDeviceView === 'mobile' || savedDeviceView === 'computer') {
    applyDeviceView(savedDeviceView);
  }
  updateConnection(false, 'Local storage');
  try {
    try {
      const health = await api('/api/health');
      demoMode = false;
      staffPasswordLoginEnabled = health.staffPasswordLogin === true;
      document.querySelector('#preview-banner').hidden = true;
      try {
        const result = await api('/api/auth/me');
        authUser = result.user;
      } catch (error) {
        if (!/sign in/i.test(error.message)) throw error;
        authUser = null;
      }
    } catch (_databaseError) {
      demoMode = true;
      authUser = null;
      document.querySelector('#preview-banner').hidden = false;
      loadPreviewData();
    }
    currentRole = authUser?.role || 'student';
    if (authUser?.recruiter_id) currentRecruiterId = authUser.recruiter_id;
    else currentRecruiterId = 'r1';
    updatePhilippinesClock();
    setInterval(updatePhilippinesClock, 30_000);
    document.querySelector('#role-switcher').value = currentRole;
    if (authUser) {
      if (savedDeviceView) showWorkspace();
      applyRole(currentRole);
    } else if (savedDeviceView) {
      showRoleChooser();
    } else {
      document.querySelector('#role-chooser').hidden = true;
      document.querySelector('#app-shell').hidden = true;
      document.querySelector('#device-chooser').hidden = false;
    }
    updateConnection(!demoMode, demoMode ? 'Local storage' : 'MySQL connected');
    if (authUser && currentRole === 'student') {
      await loadStudentRoles();
      await loadStudentApplications();
    } else if (authUser && currentRole === 'admin') {
      await loadNotifications();
    }
  } catch (error) {
    console.error('Local preview could not be initialized.', error);
    updateConnection(false, 'Storage unavailable');
    console.warn('Using in-memory demo data because browser storage is unavailable.');
  }
}

start();
