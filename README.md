# Codrax Academy website

## Run locally

Open this folder in VS Code and use Live Server to open `index.html`. Keep the
HTML, JavaScript, CSS and `images` folder together. The site does not need an
npm build.

## Courses and current fees

- Java Backend Development (Java + SQL + Spring Boot + Git & GitHub): ₹16,749
- Data Structures & Algorithms: ₹7,999
- Low-Level Design: ₹5,499
- Git & GitHub: ₹1,999
- HTML & CSS: ₹2,999
- High-Level Design: ₹9,999 (listed regular fee ₹15,000)
- AI & Agents: ₹3,999 (listed regular fee ₹7,999)
- Complete Developer Package: ₹21,999; includes Java Backend Development,
  DSA, LLD and HTML & CSS. Git & GitHub is counted once inside the backend
  batch. The listed individual launch fees total ₹33,246; package difference
  is ₹11,247.

Mentoring: 1 session with the Java Backend Development batch and 3 sessions
total with the complete package. Standalone courses do not include mentor
sessions. The published durations are Java (1 month), SQL (15 days), Spring
Boot (1 month), LLD (2 months), HLD (2 months) and AI & Agents (21 days). DSA,
Git & GitHub, HTML & CSS, and the complete package sequence need confirmation.

## Main files

- `index.html` — homepage and interactive Java quiz
- `courses.html` — combined backend batch, package and course catalogue
- `course-data.js` — course fees, durations, topic lists and highlights
- `courses-page.js` — homepage and catalogue cards
- `course-page.js` — data-driven course details
- `course-hld.html`, `course-ai-agents.html` — added course detail pages
- `chatbot.js` — prepared course FAQ assistant
- `launch.js` — demo enquiry form submission
- `style.css` — shared responsive site styling
- `dashboard.html` — frontend dashboard demonstration; real accounts and
  access control require the Java backend

Course outlines show selected topics. Confirm final dates, times, class length,
teaching language, recording access, certificate conditions, support hours,
mentor booking rules and written payment/refund terms before enrolment.

## Contact

Email: codestart9989@gmail.com  
Phone: +91 70754 05512


# Codrax Academy dashboard bundle

## Frontend files

Keep these four files together and serve `dashboard.html` with Live Server:

- `dashboard.html`: page structure
- `dashboard.css`: layout, theme, and responsive styles
- `dashboard.js`: role-specific pages and API interactions
- `dashboard.config.js`: backend base URL

Change the API base URL only in `dashboard.config.js` when the backend address changes.

## Admin learner detail endpoint

The Admin Performance page's “View learner details” button calls:

`GET /api/admin/students/{studentId}/dashboard`

It expects JSON with `studentId`, `studentName`, `studentEmail`, `enrollments`, `courseProgress`, `attendance`, `assignments`, and `supportRequests`. The matching DTO, service, and controller are in `backend/com/codestart/codraxacademy/`.

Add this rule to `SecurityConfig` before `.anyRequest().denyAll()`:

```java
.requestMatchers(HttpMethod.GET, "/api/admin/students/**")
.hasRole("ADMIN")
```

No database migration is needed. The service uses existing student, enrollment, attendance, assignment, submission, and support records.

If `AdminStudentProgressResponse` already exists, do not create a duplicate. Ensure it has the field names used by the dashboard and the learner dashboard service.

## Future updates

Adding students, courses, batches, or lessons should come from backend data and should not require editing the dashboard. New features still need code, but the dashboard is separated by responsibility and no longer needs to be replaced as one large HTML file.
