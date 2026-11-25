CREATE DATABASE IF NOT EXISTS internship_hub;
USE internship_hub;

CREATE TABLE IF NOT EXISTS internships (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  company VARCHAR(160) NOT NULL,
  location VARCHAR(120) NOT NULL,
  internship_type ENUM('On-site', 'Hybrid', 'Remote') NOT NULL,
  compensation_type ENUM('Hourly wage', 'Fixed stipend', 'Unpaid', 'Not specified') NOT NULL DEFAULT 'Not specified',
  stipend DECIMAL(10, 2) NULL,
  hours_per_week DECIMAL(5, 2) NULL,
  duration_weeks SMALLINT UNSIGNED NULL,
  deadline DATE NULL,
  description TEXT NULL,
  eligibility TEXT NULL,
  study_fields JSON NULL,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  status ENUM('Open', 'Paused', 'Closed') NOT NULL DEFAULT 'Open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_internships_status (status),
  INDEX idx_internships_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS applicants (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  school VARCHAR(160) NOT NULL,
  field_of_study VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS applications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  applicant_id INT UNSIGNED NOT NULL,
  internship_id INT UNSIGNED NOT NULL,
  status ENUM('Submitted', 'Under review', 'Interview', 'Accepted', 'Rejected') NOT NULL DEFAULT 'Submitted',
  phone VARCHAR(40) NULL,
  notes TEXT NULL,
  rating TINYINT UNSIGNED NOT NULL DEFAULT 0,
  interview_at DATETIME NULL,
  resume_id VARCHAR(255) NULL,
  resume_name VARCHAR(255) NULL,
  resume_type VARCHAR(100) NULL,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_applicant_internship (applicant_id, internship_id),
  INDEX idx_applications_status (status),
  CONSTRAINT fk_applications_applicant FOREIGN KEY (applicant_id) REFERENCES applicants (id) ON DELETE CASCADE,
  CONSTRAINT fk_applications_internship FOREIGN KEY (internship_id) REFERENCES internships (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS application_tracking_codes (
  application_id INT UNSIGNED NOT NULL PRIMARY KEY,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tracking_code_application FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS application_resumes (
  application_id INT UNSIGNED NOT NULL PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  file_data MEDIUMBLOB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_resume_application FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS application_stage_history (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  application_id INT UNSIGNED NOT NULL,
  status ENUM('Submitted', 'Under review', 'Interview', 'Accepted', 'Rejected') NOT NULL,
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_stage_history_application (application_id),
  CONSTRAINT fk_stage_history_application FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS recruiters (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'recruiter', 'student') NOT NULL,
  display_name VARCHAR(160) NOT NULL,
  applicant_id INT UNSIGNED NULL UNIQUE,
  recruiter_id VARCHAR(36) NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_applicant FOREIGN KEY (applicant_id) REFERENCES applicants (id) ON DELETE CASCADE,
  CONSTRAINT fk_users_recruiter FOREIGN KEY (recruiter_id) REFERENCES recruiters (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS internship_recruiter_assignments (
  internship_id INT UNSIGNED NOT NULL,
  recruiter_id VARCHAR(36) NOT NULL,
  PRIMARY KEY (internship_id, recruiter_id),
  CONSTRAINT fk_assignment_internship FOREIGN KEY (internship_id) REFERENCES internships (id) ON DELETE CASCADE,
  CONSTRAINT fk_assignment_recruiter FOREIGN KEY (recruiter_id) REFERENCES recruiters (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_log (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  actor VARCHAR(160) NOT NULL,
  role VARCHAR(40) NOT NULL,
  action VARCHAR(160) NOT NULL,
  target VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  message VARCHAR(255) NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'general',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_sessions (
  session_id VARCHAR(128) NOT NULL PRIMARY KEY,
  session_data MEDIUMTEXT NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  INDEX idx_user_sessions_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO internships (id, title, company, location, internship_type, compensation_type, stipend, deadline, description, status) VALUES
  (1, 'Product Design Intern', 'Northstar Labs', 'New York, NY', 'Hybrid', 'Hourly wage', 150.00, '2026-11-20', 'Support product discovery, interaction design, and usability testing with a small design team.', 'Closed'),
  (2, 'Software Engineering Intern', 'Fieldnote', 'Remote', 'Remote', 'Hourly wage', 150.00, '2026-11-28', 'Build and test features across a modern web application with guidance from senior engineers.', 'Open'),
  (3, 'Data & Insights Intern', 'Common Thread', 'Chicago, IL', 'On-site', 'Hourly wage', 125.00, '2026-12-05', 'Help turn customer and operational data into clear, useful product insights.', 'Open'),
  (4, 'Brand Strategy Intern', 'Daybreak Studio', 'Austin, TX', 'Hybrid', 'Hourly wage', 125.00, '2026-10-30', 'Contribute research and creative thinking to brand strategy and campaign work.', 'Paused'),
  (5, 'People Operations Intern', 'Northstar Labs', 'New York, NY', 'On-site', 'Unpaid', NULL, '2026-12-12', 'Partner with the people team on candidate experience, onboarding, and internal programs.', 'Open'),
  (6, 'Digital Marketing Intern', 'Brightside Creative', 'Remote', 'Remote', 'Unpaid', NULL, '2027-01-10', 'Help plan social campaigns, write short-form content, and review engagement results.', 'Open'),
  (7, 'Finance Analyst Intern', 'Summit Ledger', 'Chicago, IL', 'Hybrid', 'Hourly wage', 125.00, '2027-01-15', 'Organize financial data and help prepare clear monthly budget and forecast reports.', 'Open'),
  (8, 'Environmental Research Intern', 'Greenway Collective', 'Portland, OR', 'Hybrid', 'Unpaid', NULL, '2027-01-20', 'Support community sustainability research and summarize findings for local projects.', 'Open'),
  (9, 'UX Research Intern', 'Fieldnote', 'Remote', 'Remote', 'Hourly wage', 100.00, '2027-01-22', 'Help prepare user interviews, organize feedback, and turn observations into product insights.', 'Open'),
  (10, 'Business Operations Intern', 'Northstar Labs', 'New York, NY', 'Hybrid', 'Unpaid', NULL, '2027-01-25', 'Help document team processes, track project milestones, and improve day-to-day operations.', 'Open');

DELETE FROM applicants
WHERE email IN (
  'maya.chen@example.com',
  'jordan.rivera@example.com',
  'amara.okafor@example.com',
  'theo.martin@example.com',
  'priya.nair@example.com',
  'elliot.brooks@example.com',
  'sofia.alvarez@example.com'
);

INSERT IGNORE INTO applicants (full_name, email, school, field_of_study) VALUES
  ('Loraine', 'loraine@example.test', 'Student', 'Other'),
  ('Angela', 'angela@example.test', 'Student', 'Other');

INSERT IGNORE INTO applications (applicant_id, internship_id, status, applied_at)
SELECT id, 2, 'Rejected', '2026-10-16 22:12:10'
FROM applicants WHERE email = 'loraine@example.test'
UNION ALL
SELECT id, 1, 'Accepted', '2026-10-16 21:03:47'
FROM applicants WHERE email = 'angela@example.test';

INSERT IGNORE INTO recruiters (id, name, email) VALUES
  ('r1', 'Ian', 'ian@gmail.com'),
  ('r2', 'Cedrick', 'cedrick@gmail.com');

INSERT IGNORE INTO internship_recruiter_assignments (internship_id, recruiter_id) VALUES
  (1, 'r1'),
  (2, 'r2'),
  (3, 'r1'),
  (3, 'r2'),
  (4, 'r2'),
  (5, 'r1'),
  (6, 'r1'),
  (7, 'r2'),
  (8, 'r1'),
  (8, 'r2'),
  (9, 'r2'),
  (10, 'r1');