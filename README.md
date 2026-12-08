# Internova

Internova is a simple internship management system that I made using Node.js, Express, MySQL, HTML, CSS, and JavaScript.

This project is made to help manage internship applications. Applicants can submit their information and resume, while admins and recruiters can check and manage the applications.

## How to Run the Project

To run this project, you need to have Node.js and MySQL installed on your computer.

1. Install Node.js version 18 or higher.
2. Install MySQL version 8 or higher.
3. Open MySQL and create a database for the project.
4. Run the `database/schema.sql` file to create the tables.
5. Find the `.env.example` file and make a copy of it.
6. Rename the copied file to `.env`.
7. Put your MySQL username, password, and database name in the `.env` file.
8. Open the project folder in the terminal.
9. Type `npm install` to install the needed packages.
10. After that, type `npm start` to run the project.

Once the server is running, open your browser and go to `http://localhost:3000`.

**Note:** Do not upload your `.env` file because it contains private information like your database password.

## Accounts

There are three types of users in the system:

- **Applicant** - Can submit an internship application without making an account. They will receive a tracking code after submitting.
- **Recruiter** - Can view applicants assigned to their internships and advance them through review and interview stages.
- **Admin** - Can manage the system and make final application decisions, accepting or rejecting candidates.

Admin and recruiter accounts are not created through the normal registration page. They are created using the `npm run create-account` command.

The system also uses bcrypt to protect user passwords by saving them as hashed passwords instead of plain text.

On the homepage, students can continue without signing in. Admins and recruiters normally sign in with individual staff accounts. For a local demo without a database, set `DEMO_AUTH_ENABLED=true` to use the sample passwords in `.env.example`.

For a Railway deployment that needs password-only staff sign-in, set `STAFF_PASSWORD_LOGIN_ENABLED=true`, then set distinct `STAFF_ADMIN_PASSWORD` and `STAFF_RECRUITER_PASSWORD` values of at least 16 characters in Railway's Variables. Set `STAFF_RECRUITER_ID` to the recruiter record that should be used for the shared recruiter login (defaults to `r1`). Do not use the sample demo passwords in production. Shared passwords allow anyone who knows them to act as that staff role; use unique, private passwords and rotate them if exposed. Sign-in is temporarily rate-limited after repeated incorrect attempts.

## Applications and Resumes

Applicants need to enter their name, email, school, and field of study. They also need to upload their resume when applying.

The accepted resume formats are PDF, DOCX, and JPEG. The maximum file size is 2 MB.

After submitting an application, the system saves the applicant's information and resume in the database. A tracking code is also given to the applicant so they can check their application status later.

The system has an email preview where applicants can see their application decision. However, these are only previews and no real emails are sent.

If the MySQL database is not working, the project can still show a preview using the browser. The information saved in this preview stays only in the browser and is not added to the actual database.

## GitHub Pages Preview

The project can also be shown using GitHub Pages for free.

To do this:

1. Create a repository on GitHub.
2. Upload the project files to the repository.
3. Make sure the branch is named `main`.
4. Go to the repository settings.
5. Find the Pages section.
6. Under Build and deployment, select GitHub Actions.

After setting this up, GitHub will automatically update the preview whenever changes are pushed to the `main` branch.

**Note:** The GitHub Pages version is only a preview of the website. It does not connect to the MySQL database or the Express server. Some features like real accounts and resume uploads will not work there.

## Checking the Project

You can run this command to check if there are JavaScript syntax errors:

`npm run check`

To start the project normally, use:

`npm start`

For development, you can also use:

`npm run dev`

## Deployment

If you want to put the project online using a Node.js hosting service, you need to set up the database and environment variables first.

Some things that need to be done before deployment:

- Create the MySQL database and run the schema file.
- Create an admin account.
- Set up the environment variables.
- Make sure the database connection is working.
- Check `/api/health` to see if the application is connected to MySQL.

The actual hosting, domain, and DNS setup still need to be done separately. These are not included in the project.
