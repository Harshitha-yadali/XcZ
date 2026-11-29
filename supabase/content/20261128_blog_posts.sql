-- Six new blog posts for freshers (resume, interviews, projects, LinkedIn, JD tailoring).
-- Body format: plain semantic HTML (h2/h3/p/ul/ol/table/blockquote). No <h1> (the page
-- already renders the title as H1) and no <style> block (the page wraps body_content in
-- Tailwind "prose-invert" on a dark card, so inline dark-text CSS would fight it).
-- published_at is in the past on purpose: the site shows any row with status='published'
-- (RLS + blogService only check status), so a future date would show immediately with a
-- future date on it.
-- Safe to re-run: slug is UNIQUE -> ON CONFLICT (slug) DO NOTHING; category links use the PK.
-- DO NOT RUN without review.

BEGIN;

INSERT INTO public.blog_posts
  (title, slug, excerpt, body_content, featured_image_url, author_id, author_name, status, published_at, meta_title, meta_description)
VALUES

-- 1 ---------------------------------------------------------------------------
($t$How to Make an ATS-Friendly Resume as a Fresher (Step by Step)$t$,
 'ats-friendly-resume-for-freshers-step-by-step',
 $t$An ATS-friendly resume is mostly about clean structure and honest, relevant wording, not tricks. Here is a step-by-step way for freshers to build one, with a before and after example you can copy.$t$,
$body$
<p>If you have applied to a few jobs online and heard nothing back, it is easy to blame "the ATS". An ATS (Applicant Tracking System) is the software many companies use to collect applications, store resumes and help recruiters search and filter them. It is not a robot that hates freshers. But it does read your resume differently from a person, and a resume that looks nice in a PDF viewer can come out jumbled when the software tries to read it.</p>

<p>The good news: making a resume ATS-friendly is mostly about simple, boring choices. This guide walks you through them in order.</p>

<h2>What "ATS-friendly" actually means</h2>

<p>When you upload a resume, the system tries to pull out your name, contact details, education, skills and experience into fields. Recruiters then search those fields, for example "Java" or "B.Com" or "Hyderabad". Two things matter:</p>

<ul>
  <li><strong>Can the software read it?</strong> If your text sits inside images, text boxes or complex tables, some systems may skip it or mix up the order.</li>
  <li><strong>Does it contain the words a recruiter would search for?</strong> If the job asks for "SQL" and your resume says "databases" only, a keyword search may not find you.</li>
</ul>

<p>Everything below serves those two goals.</p>

<h2>Step 1: Start with a plain, single-column layout</h2>

<p>Fancy two-column templates with icons and skill bars are popular on design sites. They are also the most likely to confuse a parser. Use one column, top to bottom.</p>

<ul>
  <li>Use a common font such as Calibri, Arial or Times New Roman, at 10.5 to 12 points.</li>
  <li>Keep your name and contact details in the main body, not in the page header or footer.</li>
  <li>Avoid skill rating bars ("Python: 4 out of 5 stars"). They mean nothing to a recruiter and nothing to software.</li>
  <li>Skip your photo, date of birth and full address unless the employer asks for them. City and state are enough.</li>
</ul>

<h2>Step 2: Use standard section headings</h2>

<p>Software looks for familiar headings. Creative names like "My Journey" or "What I Bring" may not be recognised. For a fresher, this order works well:</p>

<ol>
  <li>Name and contact (phone, professional email, LinkedIn, GitHub or portfolio if relevant)</li>
  <li>Summary (two or three lines, optional but useful)</li>
  <li>Education</li>
  <li>Skills</li>
  <li>Projects</li>
  <li>Internships / Experience</li>
  <li>Certifications</li>
  <li>Achievements and Activities</li>
</ol>

<p>If you have a strong internship, you can move it above Projects. The point is to keep the names standard.</p>

<h2>Step 3: Write a short, specific summary</h2>

<p>Your summary should say who you are, what you are good at and what you want, in plain words. Avoid lines like "Hardworking and passionate individual seeking a challenging role". Every fresher writes that.</p>

<blockquote>Final-year B.Tech (ECE) student with hands-on work in embedded C and Python. Built a soil-moisture monitoring prototype with an ESP32 during a college project. Looking for an entry-level embedded or IoT role.</blockquote>

<p>Notice that it names real skills and one real piece of work. Change it slightly for each type of role you apply to.</p>

<h2>Step 4: Build a skills section from real job descriptions</h2>

<p>Open five job posts for the role you want. Note the skills that appear again and again. Then list only the ones you can actually discuss in an interview.</p>

<p>Group them so they are easy to scan:</p>

<ul>
  <li><strong>Languages:</strong> Python, Java, SQL</li>
  <li><strong>Tools:</strong> Git, VS Code, Excel, Power BI</li>
  <li><strong>Concepts:</strong> OOP, REST APIs, data structures</li>
</ul>

<p>Write the skill the way the job writes it. If posts say "MS Excel", use "MS Excel". If they say "JavaScript", do not shorten it to "JS" only. Soft skills like "teamwork" are better shown inside your project and internship bullets than listed here.</p>

<h2>Step 5: Turn duties into results (the before and after)</h2>

<p>This is where most fresher resumes lose interest. Bullets often describe what the task was, not what you did or what changed. A simple pattern helps: <strong>action verb + what you did + tool or method + result or scale</strong>.</p>

<table>
  <thead>
    <tr><th>Before</th><th>After</th></tr>
  </thead>
  <tbody>
    <tr>
      <td>Worked on a library management project.</td>
      <td>Built a library management web app in Django and MySQL with search, issue and return features; used by our department lab for one semester.</td>
    </tr>
    <tr>
      <td>Responsible for social media during internship.</td>
      <td>Planned and posted 3 Instagram posts a week for a local bakery for 8 weeks; tracked reach in Instagram Insights and shared a weekly summary with the owner.</td>
    </tr>
    <tr>
      <td>Did data cleaning.</td>
      <td>Cleaned a 12,000-row sales dataset in Python (pandas), removing duplicates and fixing date formats before building a Power BI dashboard.</td>
    </tr>
  </tbody>
</table>

<p>Only use numbers you can stand behind. "Used by our department lab for one semester" is honest and specific. Inventing "improved efficiency by 40%" is risky, because interviewers often ask how you measured it.</p>

<h2>Step 6: Write education clearly</h2>

<p>For freshers, education is often the first thing a recruiter checks. Include degree, branch, college, university, years and your CGPA or percentage. Many campus and off-campus drives have academic eligibility rules, so if your scores are good, make them easy to find. If a score is weak, you are not required to highlight it, but do not hide or alter it if the application form asks.</p>

<h2>Step 7: Save and name the file properly</h2>

<ul>
  <li>Save as PDF unless the portal asks for Word (.docx). A PDF exported from Word or Google Docs is usually readable. A scanned image of a resume is not.</li>
  <li>Name it like <em>Priya_Sharma_Resume_Data_Analyst.pdf</em>, not <em>final_final_v3.pdf</em>.</li>
  <li>Quick test: open the PDF, select all text and paste it into Notepad. If the order looks wrong or text is missing, software may see the same mess.</li>
</ul>

<h2>Common mistakes to avoid</h2>

<ul>
  <li>Copying the entire job description in white text to "trick" the ATS. Recruiters see the parsed text, and this looks bad.</li>
  <li>Listing 30 skills to look impressive. A long list without proof reduces trust.</li>
  <li>Using the same resume for a testing role, a data role and a sales role.</li>
  <li>Spelling and grammar errors. Read it aloud once before you send it.</li>
  <li>An email address like <em>coolboy_99@...</em>. Make a simple name-based one.</li>
</ul>

<h2>Your ATS-friendly resume checklist</h2>

<ul>
  <li>Single column, standard font, no images or icons carrying information</li>
  <li>Contact details in the body, not the header</li>
  <li>Standard section headings</li>
  <li>Two to three line summary aimed at one type of role</li>
  <li>Skills that match real job posts and that you can explain</li>
  <li>Project and internship bullets with action, tool and honest result</li>
  <li>Education with CGPA or percentage and years</li>
  <li>One page for most freshers</li>
  <li>Text-based PDF with a clear file name</li>
  <li>Copy-paste test passed</li>
</ul>

<h2>Check it before you send it</h2>

<p>Once your draft is ready, it helps to see it the way software might. You can upload it to the free <a href="/score-checker">PrimoBoost ATS score checker</a> to spot missing sections, formatting problems and keywords you may have skipped. Treat the result as a second opinion, then make the final call yourself. A clear, honest, well-organised resume will always do more for you than any trick.</p>
$body$,
 NULL, '0387d80f-83e8-426c-96cd-cb654656bf15', 'Primoboost AI', 'published', '2026-11-24 10:00:00+05:30',
 $t$ATS-Friendly Resume for Freshers: Step-by-Step Guide$t$,
 $t$Build an ATS-friendly resume as a fresher: simple layout, standard headings, real skills and strong project bullets, with a before and after example.$t$),

-- 2 ---------------------------------------------------------------------------
($t$Resume Tips for Mass Fresher Hiring Drives (TCS, Infosys, Wipro, Accenture and More)$t$,
 'resume-tips-for-mass-fresher-hiring-drives',
 $t$Large IT services companies screen thousands of fresher applications, so your resume needs to be clear, accurate and easy to check. Here is what to include, what to skip and how to stay safe from fake offers.$t$,
$body$
<p>Every year, large IT services and consulting companies such as TCS, Infosys, Wipro, Accenture, Cognizant, HCLTech, Capgemini and Tech Mahindra hire freshers in big numbers. Some of this happens through campus placements, and some through off-campus drives where you apply directly on the company's careers website.</p>

<p>Because these drives handle so many applicants, the process is usually structured: an online application, an online assessment, then one or more interviews. The exact steps, test names and rules change from company to company and year to year. So the most reliable source is always the company's official careers page and the official emails or messages they send you.</p>

<p>This article does not claim to know any company's internal scoring. It covers what generally helps a resume work well in a high-volume process, based on how such drives are publicly described.</p>

<h2>How a mass drive differs from a regular job application</h2>

<p>In a regular job, a hiring manager may read your resume closely and compare it with three or four others. In a mass drive, the early stages focus more on eligibility and test performance. Your resume matters most in two places:</p>

<ul>
  <li><strong>Eligibility checks:</strong> degree, branch, year of passing, academic scores, backlogs and gaps. Drives often publish minimum criteria for these.</li>
  <li><strong>Interviews:</strong> the interviewer usually has your resume in front of them and asks questions from it. Anything you write can become a question.</li>
</ul>

<p>That changes what a "good" resume looks like. Accuracy and clarity matter more than clever design.</p>

<h2>What to include</h2>

<h3>1. Education details that match your documents</h3>

<p>Write your 10th, 12th (or diploma) and graduation details with board or university, year of passing and percentage or CGPA. Use the same format as your mark sheets. If the application form asks for percentage and your college uses CGPA, follow the conversion rule your university provides, and mention which one you used.</p>

<p>Mismatches between your resume, the form and your certificates can cause trouble during document verification, which often happens before joining. Double-check every number.</p>

<h3>2. A clean, honest skills section</h3>

<p>For most IT services roles, interviewers commonly ask about at least one programming language, basic data structures, OOP concepts, SQL and your projects. List the languages and tools you have actually practised. If you write "C++, Java, Python, JavaScript, Go", be ready to write simple code in any of them.</p>

<p>Non-CS students applying to these roles can list what they genuinely know, such as C or Python basics, Excel, or a certification course, and show it through a small project.</p>

<h3>3. One or two projects you can explain fully</h3>

<p>Interviewers in technical rounds often spend a good part of the time on your final-year or mini project. Pick the projects you understand end to end. For each, write:</p>

<ul>
  <li>What problem it solved, in one line</li>
  <li>The tech stack</li>
  <li>Your specific part if it was a team project</li>
  <li>One concrete outcome (a working demo, a test result, users, a GitHub link)</li>
</ul>

<h3>4. Certifications and internships, if real</h3>

<p>Certifications from recognised platforms, NPTEL courses, hackathon participation and internships all help show initiative. Add the issuing body and the month and year. Do not list a course you only started.</p>

<h3>5. Contact details you actually check</h3>

<p>Mass drives communicate by email and sometimes SMS. Use an email address you check daily, and keep your phone number reachable. Many candidates miss test links or interview slots because the mail went to an old inbox or the spam folder.</p>

<h2>What to skip</h2>

<table>
  <thead>
    <tr><th>Skip this</th><th>Why</th></tr>
  </thead>
  <tbody>
    <tr><td>Photo, religion, caste, marital status, parents' names</td><td>Not needed to judge your fit; the application form will ask for anything required.</td></tr>
    <tr><td>Long "career objective" paragraphs</td><td>A two-line summary is enough. Interviewers rarely read long objectives.</td></tr>
    <tr><td>Skill rating bars and graphics</td><td>They are hard for software to read and tell the interviewer nothing.</td></tr>
    <tr><td>Hobbies you cannot talk about</td><td>"Reading books" invites "Which book did you read last?"</td></tr>
    <tr><td>Exaggerated claims</td><td>Interviewers ask follow-up questions from your resume. Being caught out hurts more than a modest resume.</td></tr>
    <tr><td>More than two pages</td><td>For a fresher, one page is usually plenty.</td></tr>
  </tbody>
</table>

<h2>Campus drive or off-campus: small differences</h2>

<p>In a campus drive, your placement cell usually shares your details with the company, and sometimes a standard resume format is required. Follow that format exactly, even if you prefer your own design. In off-campus drives, you fill in an online form on the company's portal and often upload your resume as well. Here, the form data is usually what gets checked for eligibility, so fill every field carefully and keep it consistent with your resume. In both cases, keep a copy of what you submitted, because you may be asked about it weeks later in an interview.</p>

<h2>Handling gaps and backlogs honestly</h2>

<p>Many drives state rules about active backlogs and education gaps. Read the eligibility section of each drive carefully, because these rules differ. If you have a gap, do not hide it with false dates. Be ready to explain it briefly: preparing for an exam, a health reason, family responsibility, or a course you took. If you used the time to learn something, mention it in your resume as a certification or project.</p>

<h2>Prepare for the test, not only the resume</h2>

<p>In mass hiring, your assessment score usually decides whether your resume even reaches an interviewer. Typical areas include aptitude (quantitative, logical, verbal), basic coding, and sometimes a communication or written English section. Practise timed tests regularly in the weeks before a drive. A strong resume cannot make up for skipping test preparation.</p>

<h2>Stay safe from fake job offers</h2>

<p>Large companies are often impersonated by scammers. Keep these habits:</p>

<ul>
  <li>Apply only through the company's official careers website or your college placement cell.</li>
  <li>Be very careful with anyone asking for money for registration, training, laptops or "confirmation". Genuine large employers generally say clearly on their official sites that they do not charge candidates; check that page if you are unsure.</li>
  <li>Check the sender's email domain. Offers from free email accounts or look-alike domains are a warning sign.</li>
  <li>When in doubt, compare with what the company's official site and social media accounts say.</li>
</ul>

<h2>Mass-drive resume checklist</h2>

<ul>
  <li>10th, 12th or diploma, and graduation details match your mark sheets exactly</li>
  <li>Year of passing and branch are clearly written</li>
  <li>Skills list contains only what you can code or explain</li>
  <li>One or two projects with your role and stack</li>
  <li>Certifications with issuer and date</li>
  <li>Working email and phone number</li>
  <li>No personal details that are not required</li>
  <li>One page, simple layout, PDF format</li>
  <li>Applied only through official portals</li>
</ul>

<h2>A calm final step</h2>

<p>Before a big drive, read your resume as if you were the interviewer and circle every line that could become a question. If you would hesitate on any of them, fix or remove that line. If you want a quick outside check of structure and keywords, you can run it through the <a href="/score-checker">free resume score checker</a>. Then put your energy into aptitude and coding practice, which is where many of these drives are decided.</p>
$body$,
 NULL, '0387d80f-83e8-426c-96cd-cb654656bf15', 'Primoboost AI', 'published', '2026-11-25 10:00:00+05:30',
 $t$Resume Tips for Mass Fresher Hiring Drives$t$,
 $t$Applying to TCS, Infosys, Wipro or Accenture drives? What to put on your fresher resume, what to skip, how to handle gaps and how to avoid fake offers.$t$),

-- 3 ---------------------------------------------------------------------------
($t$"Tell Me About Yourself" for Freshers: A Simple Structure and 3 Sample Answers$t$,
 'tell-me-about-yourself-for-freshers-sample-answers',
 $t$"Tell me about yourself" is usually the first interview question, and most freshers either recite their resume or ramble. Use this four-part structure and adapt one of three sample answers: CS, non-CS and career gap.$t$,
$body$
<p>Almost every interview, whether it is HR, technical or a managerial round, opens with some version of "Tell me about yourself" or "Introduce yourself". It feels like an easy warm-up. In practice, it sets the direction of the whole conversation, because the interviewer often picks their next question from what you say here.</p>

<p>Most freshers make one of two mistakes. They either read out their resume line by line, starting from their school, or they talk for three minutes without a clear point. Both waste the best chance you get to steer the interview.</p>

<h2>What the interviewer is really asking</h2>

<p>The question is not "Tell me your life story". It is closer to: "In a minute or so, help me understand who you are, what you can do and why you are sitting here for this role." They are also quietly checking your communication: are you clear, calm and organised?</p>

<p>Aim for <strong>60 to 90 seconds</strong>. That is roughly 150 to 220 spoken words.</p>

<h2>A simple four-part structure</h2>

<table>
  <thead>
    <tr><th>Part</th><th>What to say</th><th>Rough length</th></tr>
  </thead>
  <tbody>
    <tr><td>1. Present</td><td>Your name, degree, branch, college and year</td><td>1 to 2 sentences</td></tr>
    <tr><td>2. Proof</td><td>One or two things you have built, done or learned that relate to the role</td><td>2 to 3 sentences</td></tr>
    <tr><td>3. Strength</td><td>A skill or habit, shown through a quick example</td><td>1 to 2 sentences</td></tr>
    <tr><td>4. Fit</td><td>Why this role or company makes sense for you now</td><td>1 to 2 sentences</td></tr>
  </tbody>
</table>

<p>Leave out your hometown, your parents' jobs, and your 10th and 12th marks unless they are asked for or directly relevant. You can mention a hobby only if it shows something useful, like discipline or teamwork, and only in one line.</p>

<h2>Sample answer 1: Computer science graduate</h2>

<blockquote>
<p>"I'm Arjun, a final-year B.Tech Computer Science student at a college in Coimbatore, graduating this year.</p>
<p>Over the last two years I've focused on backend development. For my final-year project, my team of three built a complaint-tracking web app for our hostel using Spring Boot and MySQL. I handled the REST APIs and the login system, and the hostel office used it for the last semester. I also practise data structures regularly on coding platforms, which helped me a lot in my placement tests.</p>
<p>One thing I'm good at is breaking a problem into small steps. When our app kept timing out, I traced it to a slow query, added an index, and the page started loading normally.</p>
<p>I'm applying for this developer role because I want to keep working on backend systems in a team where I can learn good engineering practices from experienced people."</p>
</blockquote>

<p><strong>Why it works:</strong> it gives one clear project, his exact part in it, a small real problem he solved, and a believable reason for applying. It invites a follow-up question about the project, which he is ready for.</p>

<h2>Sample answer 2: Non-CS graduate applying to an IT or analyst role</h2>

<blockquote>
<p>"My name is Sneha. I completed my B.Com from a college in Pune this year.</p>
<p>During my second year I realised I enjoyed working with numbers in Excel more than the theory, so I took an online course in data analysis and learned SQL and Power BI. As practice, I took a public sales dataset, cleaned it, and built a dashboard showing monthly sales by region. I've shared the project on my LinkedIn and GitHub.</p>
<p>I'm careful with details, which comes from my commerce background, where small errors in accounts can change the whole result.</p>
<p>I'm interested in this analyst role because it combines business understanding with data work, and it's exactly the direction I've been preparing for."</p>
</blockquote>

<p><strong>Why it works:</strong> she does not apologise for being non-CS. She explains the switch in one line, shows proof of effort, and links her background to a useful strength.</p>

<h2>Sample answer 3: Fresher with a career gap</h2>

<blockquote>
<p>"I'm Rahul. I completed my B.E. in Mechanical Engineering in 2024.</p>
<p>After graduation I spent about a year preparing for a government exam. It didn't work out, and I decided to move towards software testing, which I had enjoyed during a college workshop. In the past several months I've completed a manual and automation testing course, learned Selenium with Java, and written test cases for a demo e-commerce site, which are on my GitHub.</p>
<p>The exam preparation taught me to keep a fixed daily schedule, and I've used that same discipline to learn testing.</p>
<p>I'm applying for this QA role because I want to start my career properly now, and testing is where my interest and my recent work both point."</p>
</blockquote>

<p><strong>Why it works:</strong> he names the gap briefly and honestly, does not over-explain, and quickly moves to what he has done since. The interviewer is left with recent proof, not the gap.</p>

<h2>How to make it your own</h2>

<ol>
  <li><strong>Write it down first.</strong> Fill in the four parts in bullet points, not full sentences.</li>
  <li><strong>Say it aloud and record yourself</strong> on your phone. Check the time and listen for filler words.</li>
  <li><strong>Do not memorise word for word.</strong> Memorised answers sound flat and fall apart if you lose one line. Remember the points instead.</li>
  <li><strong>Adjust part 4 for every company.</strong> Read the job description and the company's careers page before the interview.</li>
  <li><strong>Prepare for the follow-up.</strong> Whatever you mention, the interviewer may ask about. Know your project well.</li>
</ol>

<h2>Mistakes to avoid</h2>

<ul>
  <li>Starting with "As you can see in my resume..."</li>
  <li>Listing adjectives without proof: "I am hardworking, honest, dedicated and passionate."</li>
  <li>Talking about salary, location preferences or other offers here.</li>
  <li>Speaking too fast because you are nervous. Pause between parts.</li>
  <li>Using a sample answer exactly as written. Interviewers hear the popular templates often.</li>
</ul>

<h2>Variations of the same question</h2>

<p>Interviewers do not always use the exact words. You may hear "Walk me through your background", "Introduce yourself", "Describe yourself in a few lines" or "Why don't you start by telling us a bit about you?" The same structure works for all of them.</p>

<p>Adjust the focus slightly by round. In a technical round, spend a little more time on your project and the tools you used. In an HR round, give a bit more weight to your strengths, how you work with others and why you want this company. In a video interview, keep it closer to 60 seconds, look at the camera rather than the screen, and check your audio beforehand.</p>

<h2>Quick checklist</h2>

<ul>
  <li>Under 90 seconds</li>
  <li>Present, proof, strength, fit, in that order</li>
  <li>At least one real project, internship or course mentioned</li>
  <li>One honest strength shown with a short example</li>
  <li>A reason for applying that is specific to the role</li>
  <li>Practised aloud at least five times</li>
</ul>

<h2>Practise with real questions</h2>

<p>The best way to improve this answer is to say it to someone who will ask follow-up questions. A friend or senior works well. If you want extra practice on your own, you can try the <a href="/mock-interview">AI mock interview</a> on PrimoBoost and listen back to how your introduction sounds. The aim is not a perfect script. It is being able to talk about yourself clearly and calmly, which gets easier every time you do it.</p>
$body$,
 NULL, '0387d80f-83e8-426c-96cd-cb654656bf15', 'Primoboost AI', 'published', '2026-11-26 10:00:00+05:30',
 $t$Tell Me About Yourself: Fresher Structure + 3 Samples$t$,
 $t$Answer "Tell me about yourself" as a fresher with a simple 4-part structure and 3 sample answers for CS, non-CS and career-gap candidates. Practise tips too.$t$),

-- 4 ---------------------------------------------------------------------------
($t$Projects That Get Freshers Shortlisted (and How to Describe Them Honestly)$t$,
 'projects-that-get-freshers-shortlisted',
 $t$For a fresher, projects are often the strongest proof on a resume. Here is how to choose the right ones, describe them with honest numbers and present them on GitHub or a simple portfolio.$t$,
$body$
<p>When you have no full-time experience, recruiters and interviewers look for other proof that you can do the work. Projects are usually the best proof you have. A well-chosen project, explained clearly, can carry more weight than a long list of skills.</p>

<p>But not every project helps equally. A copy of a tutorial that thousands of students have built says less than a small project that solves a real problem you understand. This guide covers how to pick, describe and present projects so they work for you.</p>

<h2>What makes a project "shortlist-worthy"</h2>

<p>There is no official list, but projects that tend to get attention share a few traits:</p>

<ul>
  <li><strong>Relevant:</strong> the skills used match the role you are applying for.</li>
  <li><strong>Real:</strong> it solves an actual problem, even a small one, or uses real data.</li>
  <li><strong>Yours:</strong> you can explain every part you claim, including why you made certain choices.</li>
  <li><strong>Visible:</strong> there is a link, demo, screenshots or report someone can check.</li>
  <li><strong>Finished:</strong> it works, even if it is simple. A complete small project beats an unfinished big one.</li>
</ul>

<h2>Choosing projects by role</h2>

<table>
  <thead>
    <tr><th>Target role</th><th>Project ideas that show relevant skills</th></tr>
  </thead>
  <tbody>
    <tr><td>Software developer</td><td>A web app with login, database and deployment, such as an event registration system for your college fest</td></tr>
    <tr><td>Data analyst</td><td>A cleaned public dataset (for example from data.gov.in) with SQL queries and a dashboard that answers clear questions</td></tr>
    <tr><td>QA / testing</td><td>A test plan, test cases and an automation suite for a demo website, with a bug report document</td></tr>
    <tr><td>Embedded / IoT</td><td>A sensor-based prototype with a short video and a circuit diagram</td></tr>
    <tr><td>Digital marketing</td><td>Running the social media or SEO for a small local business or club, with before and after reach figures from the platform's own insights</td></tr>
    <tr><td>Business / operations</td><td>A process study during an internship, with a simple Excel model and recommendations</td></tr>
  </tbody>
</table>

<p>Two or three good projects are enough. If you have five, put the most relevant ones first and drop the weakest.</p>

<h2>Upgrade a tutorial project instead of hiding it</h2>

<p>Many students start with tutorial projects: a to-do app, a weather app, a movie recommender. That is fine for learning. To make one resume-worthy, add something the tutorial did not have:</p>

<ul>
  <li>A feature that solves a real need (reminders by email, a filter your friends asked for)</li>
  <li>Deployment so anyone can open it</li>
  <li>Tests, error handling or a cleaner database design</li>
  <li>Real users, even if it is just your classmates</li>
</ul>

<p>Then describe what you added. Be honest that the base came from a course if asked; interviewers respect that more than pretending.</p>

<h2>How to describe a project on your resume</h2>

<p>Each project needs a title, the tech stack, and two to four bullets. A useful pattern for each bullet: <strong>what you built or did, how, and what happened as a result</strong>.</p>

<h3>Weak version</h3>
<blockquote>
<p><strong>Attendance System</strong> | Python<br>
Made an attendance system using face recognition. It was a group project.</p>
</blockquote>

<h3>Stronger version</h3>
<blockquote>
<p><strong>Face-Recognition Attendance System</strong> | Python, OpenCV, SQLite, Tkinter | <em>github link</em><br>
- Built the face-detection and matching module using OpenCV for a 4-member final-year project.<br>
- Tested on 30 volunteer classmates; documented where it failed (low light, side angles) and added a manual override.<br>
- Stored attendance in SQLite and exported weekly reports as CSV for faculty.</p>
</blockquote>

<p>The stronger version says exactly what <em>you</em> did, gives real numbers (30 classmates, 4 members), and even admits a limitation. Admitting limits is a good sign: it shows you actually tested the work.</p>

<h2>Team projects: make your part clear</h2>

<p>Most college projects are done in teams of three or four. That is normal, and interviewers know it. The problem is when a resume says "Built an e-commerce website" and, in the interview, it turns out you only made the slides. Start bullets with what you personally did: "Designed the database schema", "Wrote the payment module", "Tested the app on three devices". If you coordinated the team, say that too, with something specific, such as running weekly check-ins or splitting tasks on a shared board. Being clear about your part is more convincing than claiming the whole project.</p>

<h2>Using numbers honestly</h2>

<p>Numbers make bullets concrete, but only if they are true. Good sources of honest numbers:</p>

<ul>
  <li>Size of the data: rows, files, images</li>
  <li>Number of users, testers or people who saw it</li>
  <li>Time: built in six weeks, used for one semester</li>
  <li>Measured results: page load before and after, model accuracy on a test set you can explain</li>
  <li>Scope: number of screens, APIs, test cases</li>
</ul>

<p>Avoid invented percentages like "increased efficiency by 60%". If an interviewer asks "How did you measure that?" and you have no answer, it damages trust in the rest of your resume.</p>

<h2>GitHub tips that make a difference</h2>

<p>Many interviewers will at least glance at a GitHub link if you provide one. Make that glance count:</p>

<ul>
  <li><strong>Pin your best two to four repositories</strong> on your profile.</li>
  <li><strong>Write a README</strong> for each: what it does, screenshots, how to run it, tech stack and your role.</li>
  <li><strong>Use clear repository names</strong>, like <em>hostel-complaint-tracker</em>, not <em>project1</em>.</li>
  <li><strong>Commit regularly</strong> with meaningful messages. One giant upload the night before applying looks rushed.</li>
  <li><strong>Remove secrets.</strong> Never push passwords, API keys or a .env file. If you did, change the key and clean it up.</li>
  <li><strong>Add a live link</strong> if it is deployed. Free hosting options exist for static sites and small apps.</li>
</ul>

<h2>For non-coding roles: a simple portfolio</h2>

<p>If your work is not code, a short portfolio still helps. A single Google Drive folder, a Notion page or a simple website with:</p>

<ul>
  <li>A one-paragraph summary of each project</li>
  <li>Screenshots, reports, designs or a short video</li>
  <li>What you did, the tools you used and the outcome</li>
</ul>

<p>Check sharing settings so anyone with the link can view it, and test it in a private browser window.</p>

<h2>Prepare to talk about every project</h2>

<p>Interviewers often ask:</p>

<ul>
  <li>Why did you choose this project?</li>
  <li>What was your exact role?</li>
  <li>What was the hardest problem, and how did you solve it?</li>
  <li>What would you do differently now?</li>
  <li>How would you scale it or improve it?</li>
</ul>

<p>Write short answers to these for each project before your interviews.</p>

<h2>Project checklist</h2>

<ul>
  <li>Two or three projects, most relevant first</li>
  <li>Each has a clear title, stack and link</li>
  <li>Bullets say what you did, not just what the project was</li>
  <li>Every number is real and explainable</li>
  <li>README with screenshots for each pinned repository</li>
  <li>No secrets in your code</li>
  <li>Answers ready for the five common follow-up questions</li>
</ul>

<h2>Match your projects to the job</h2>

<p>Different jobs value different projects, so it is worth reordering and rewording your project section for each role. If you want help aligning your project bullets with a specific job description, the <a href="/optimizer">PrimoBoost resume optimizer</a> can suggest wording based on that JD. Keep the facts yours: the tool can help with phrasing, but the work and the numbers should come from what you actually did.</p>
$body$,
 NULL, '0387d80f-83e8-426c-96cd-cb654656bf15', 'Primoboost AI', 'published', '2026-11-27 10:00:00+05:30',
 $t$Resume Projects That Get Freshers Shortlisted$t$,
 $t$Which projects help freshers get shortlisted, how to describe them on your resume with honest numbers, and simple GitHub and portfolio tips recruiters notice.$t$),

-- 5 ---------------------------------------------------------------------------
($t$LinkedIn Profile Checklist for Students and Freshers$t$,
 'linkedin-profile-checklist-for-students',
 $t$Recruiters often look at your LinkedIn profile after your resume. This checklist covers photo, headline formulas, an About template, skills, Open to Work and simple habits that help students get noticed.$t$,
$body$
<p>For many students, LinkedIn is a profile they made in first year and never touched again. That is a missed chance. Recruiters and hiring managers commonly check LinkedIn when a resume interests them, and some search LinkedIn directly for candidates. A clear, complete profile helps in both cases.</p>

<p>You do not need hundreds of connections or viral posts. You need a profile that quickly answers: who is this person, what can they do, and what are they looking for? Work through this checklist section by section.</p>

<h2>1. Profile photo and banner</h2>

<ul>
  <li>Use a clear, recent photo where your face takes up most of the frame. Plain background, good light, simple clothes.</li>
  <li>No group photos, sunglasses or heavy filters.</li>
  <li>The banner (background image) is optional, but a simple one related to your field looks better than the default. A plain colour with your field written on it is fine.</li>
</ul>

<h2>2. Headline: the most important line</h2>

<p>Your headline appears next to your name in search results, comments and connection requests. By default, LinkedIn may fill it with something like "Student at XYZ College". That tells a recruiter almost nothing. Use the limited characters to say what you do and what you want.</p>

<h3>Headline formulas you can adapt</h3>

<table>
  <thead>
    <tr><th>Formula</th><th>Example</th></tr>
  </thead>
  <tbody>
    <tr><td>Target role | Key skills | Status</td><td>Aspiring Data Analyst | SQL, Excel, Power BI | Final-year B.Com, 2026</td></tr>
    <tr><td>Degree + focus | What you build</td><td>B.Tech CSE student | Building web apps with React and Node.js</td></tr>
    <tr><td>Role + proof</td><td>Java Developer (Fresher) | Built a hostel complaint tracker used by 200+ students</td></tr>
    <tr><td>Switcher format</td><td>Mechanical Engineer moving into QA | Selenium, Java, manual testing</td></tr>
  </tbody>
</table>

<p>Include the words a recruiter might search, such as the job title and main skills. Only add claims like "used by 200+ students" if they are true and you can show them.</p>

<h2>3. About section: a simple template</h2>

<p>The About section is your short story in your own voice. Write in first person, keep paragraphs short, and aim for roughly 150 to 300 words. Here is a template:</p>

<blockquote>
<p><strong>Line 1, who you are:</strong> I'm a final-year [degree] student at [college], interested in [field].</p>
<p><strong>Lines 2-3, what you have done:</strong> I've built [project] using [tools], and during my internship at [company type] I [task and outcome].</p>
<p><strong>Line 4, what you are good at:</strong> I enjoy [type of work] and I'm comfortable with [3 to 5 key skills].</p>
<p><strong>Line 5, what you are looking for:</strong> I'm looking for entry-level roles in [role] starting [month/year].</p>
<p><strong>Line 6, contact:</strong> Feel free to message me here or email me at [professional email].</p>
</blockquote>

<p>After the paragraph, you can add a short line listing your main skills. Avoid copying your resume summary word for word; LinkedIn allows a slightly warmer tone.</p>

<h2>4. Experience, projects and education</h2>

<ul>
  <li><strong>Experience:</strong> add internships, part-time work, freelance tasks and volunteering. For each, write two or three lines about what you did and any result.</li>
  <li><strong>Projects:</strong> LinkedIn has a Projects section. Add your best two or three with a short description and a link to GitHub, a demo or a report.</li>
  <li><strong>Education:</strong> degree, college, years, and relevant coursework or activities. Add your CGPA only if you are comfortable sharing it.</li>
  <li><strong>Licences and certifications:</strong> add courses with the issuing organisation and a credential link where available.</li>
</ul>

<h2>5. Skills section</h2>

<p>Add skills that match the roles you want, and order them so the most relevant appear at the top. A focused list of real skills is more useful than every word you have ever heard. Link skills to the experience or project where you used them, which LinkedIn lets you do when adding a skill.</p>

<p>Ask a few classmates, teammates or an internship mentor to endorse the skills they have seen you use. A short written recommendation from a mentor or project guide carries even more weight than endorsements.</p>

<h2>6. Open to Work</h2>

<p>LinkedIn's Open to Work feature lets you tell recruiters you are looking. You can choose job titles, locations, workplace types (on-site, hybrid, remote) and start date. You can also choose whether to show it to <strong>recruiters only</strong> or to <strong>all LinkedIn members</strong>, which adds the green photo frame.</p>

<p>For students and freshers, turning it on is usually sensible, because you have no current employer to worry about. Pick specific job titles rather than very broad ones, and keep locations realistic.</p>

<h2>7. Custom profile URL and contact info</h2>

<ul>
  <li>Edit your public profile URL to something like <em>linkedin.com/in/priya-sharma-analyst</em> instead of a string of random characters. Put it on your resume.</li>
  <li>Add a professional email in Contact Info.</li>
</ul>

<h2>8. Simple activity habits</h2>

<p>You do not have to post daily. A few small habits make your profile look active and real:</p>

<ul>
  <li>Share a short post when you finish a project or certification: what you built, what you learned, one screenshot.</li>
  <li>Comment thoughtfully on posts from people in your field. One useful comment is better than ten "Congrats!" replies.</li>
  <li>Connect with classmates, seniors, faculty, internship colleagues and people you meet at events. Add a short personal note when connecting with someone you do not know.</li>
  <li>Follow companies you want to work for so you see their updates and openings.</li>
</ul>

<h2>9. Keep it in step with your resume</h2>

<p>Your LinkedIn profile and resume should tell the same story. Job titles, internship dates, college names and project names should match. Recruiters who notice different dates in two places may wonder which one is correct. Each time you update your resume after a new project, internship or certification, spend five minutes updating LinkedIn too. A simple routine is to review your profile once a month during placement season: refresh the headline if your target role has changed, add new skills you have actually used, and remove anything that is no longer true or relevant.</p>

<h2>10. What to avoid</h2>

<ul>
  <li>Copy-pasted headlines like "Seeking opportunities" with nothing else.</li>
  <li>Spelling mistakes in your headline or About section.</li>
  <li>Claiming skills or roles you cannot back up. Recruiters may compare your profile with your resume.</li>
  <li>Sending the same sales-like message to many strangers asking for a job or referral.</li>
</ul>

<h2>The full checklist</h2>

<ul>
  <li>Clear, recent profile photo</li>
  <li>Simple banner related to your field</li>
  <li>Headline with target role, key skills and status</li>
  <li>About section in first person, 150 to 300 words, ending with what you want</li>
  <li>Internships and volunteering in Experience</li>
  <li>Two or three projects with links</li>
  <li>Certifications with credential links</li>
  <li>Focused, relevant skills, linked to experience</li>
  <li>At least one recommendation from a mentor or guide</li>
  <li>Open to Work with specific titles and locations</li>
  <li>Custom profile URL on your resume</li>
  <li>One post per project or certification you complete</li>
</ul>

<h2>Get a second opinion on your profile</h2>

<p>It is hard to judge your own profile objectively. If you would like suggestions on your headline and About section for a particular role, the <a href="/linkedin-optimizer">PrimoBoost LinkedIn profile optimizer</a> can draft options you can edit. Whatever you use, read the final text aloud and make sure it sounds like you, because the people who read your profile may soon be talking to you in an interview.</p>
$body$,
 NULL, '0387d80f-83e8-426c-96cd-cb654656bf15', 'Primoboost AI', 'published', '2026-11-28 10:00:00+05:30',
 $t$LinkedIn Profile Checklist for Students and Freshers$t$,
 $t$A LinkedIn checklist for students: photo, headline formulas, an About template, skills, recommendations and Open to Work, so recruiters understand you quickly.$t$),

-- 6 ---------------------------------------------------------------------------
($t$How to Read a Job Description and Tailor Your Resume in 15 Minutes$t$,
 'tailor-resume-to-job-description-in-15-minutes',
 $t$Sending the same resume everywhere is one of the most common reasons freshers hear nothing back. This 15-minute routine shows you how to read a job description and adjust your resume for it without rewriting everything.$t$,
$body$
<p>Most freshers apply to many jobs with one resume. It feels efficient, but it often backfires. A recruiter hiring a data analyst wants to see SQL and Excel near the top. A recruiter hiring a front-end developer wants to see JavaScript and a live project. One generic resume cannot put the right things first for both.</p>

<p>Tailoring does not mean writing a new resume for every job. It means spending about 15 minutes adjusting the parts that matter most. Here is a routine you can follow with a timer.</p>

<h2>Before you start: keep a master resume</h2>

<p>A master resume is a longer document (it can be two or three pages) that lists everything: all projects, all skills, every internship, certifications, activities and achievements, each with good bullets already written.</p>

<p>When you tailor, you are not writing from scratch. You are choosing from the master resume and adjusting wording. This one habit makes the 15-minute routine possible.</p>

<h2>Minutes 0 to 4: Read the job description properly</h2>

<p>Read the full job description (JD) once without taking notes. Then read it again and sort what you find into three groups:</p>

<table>
  <thead>
    <tr><th>Group</th><th>Where to find it</th><th>Example</th></tr>
  </thead>
  <tbody>
    <tr><td><strong>Must-haves</strong></td><td>"Requirements", "Qualifications", "You must have"</td><td>B.Tech/B.E., SQL, Python, 2025 or 2026 pass-out</td></tr>
    <tr><td><strong>Nice-to-haves</strong></td><td>"Preferred", "Good to have", "Bonus"</td><td>Power BI, cloud basics, internship experience</td></tr>
    <tr><td><strong>The actual work</strong></td><td>"Responsibilities", "What you'll do"</td><td>Build reports, clean data, work with the sales team</td></tr>
  </tbody>
</table>

<p>Also note the exact job title and any repeated words. If "stakeholder communication" appears three times, it matters to them.</p>

<h3>Reading between the lines</h3>

<ul>
  <li>Words mentioned in both the title and the requirements are usually the most important.</li>
  <li>"Freshers welcome" or "0 to 1 years" means internships and projects count as experience.</li>
  <li>A very long list of tools often describes the whole team's stack. You rarely need all of them, but you should honestly have the must-haves.</li>
</ul>

<h2>Minutes 4 to 6: Check your fit honestly</h2>

<p>Compare the must-haves with your master resume. If you clearly match most of them, continue. If you are missing several core requirements, such as the required degree or a main skill you have never used, this job may not be worth tailoring for. Save the time for a better match.</p>

<p>Never add a skill to your resume just because the JD asks for it. Interviewers check, and a false skill can cost you the offer even after you clear other rounds.</p>

<h2>Minutes 6 to 9: Adjust the top third</h2>

<p>Recruiters spend most of their first look on the top of the page. Change these three things:</p>

<ol>
  <li><strong>Title line or summary:</strong> use the job title from the JD if it honestly fits. "Aspiring Data Analyst" for a data analyst job, not "Software Engineer".</li>
  <li><strong>Summary sentence:</strong> mention two or three must-have skills you actually have, plus your most relevant project.</li>
  <li><strong>Skills section order:</strong> move the JD's must-have skills to the front of each group. Use the JD's spelling ("MS Excel", "Node.js").</li>
</ol>

<h2>Minutes 9 to 13: Reorder and reword projects and experience</h2>

<p>Pick the two or three projects or internships that best match the "actual work" group. Put them first. Then adjust one or two bullets in each so they use the JD's language for things you really did.</p>

<h3>Example</h3>

<p>JD line: <em>"Clean and analyse sales data and build dashboards for business teams."</em></p>

<blockquote>
<p><strong>Generic bullet:</strong> Worked on a Python project with data visualisation.</p>
<p><strong>Tailored bullet:</strong> Cleaned and analysed a 12,000-row retail sales dataset in Python (pandas) and built a Power BI dashboard showing monthly sales by region for a mock business review.</p>
</blockquote>

<p>Same project, same facts. The tailored version simply describes it in the terms the employer uses. Remove or shorten bullets that have nothing to do with this role to keep the page to one side.</p>

<h2>Minutes 13 to 15: Final checks</h2>

<ul>
  <li>Are the must-have keywords present where they are true, especially in Skills and in at least one bullet?</li>
  <li>Is the resume still one page?</li>
  <li>Do the dates, CGPA and contact details match your other documents?</li>
  <li>Is the file name specific: <em>Name_Resume_DataAnalyst.pdf</em>?</li>
  <li>Did you read it once for spelling?</li>
</ul>

<p>If you have time, running the tailored resume and the JD through a checker is a quick way to catch missed keywords or formatting problems before you hit submit.</p>

<h2>What not to do</h2>

<ul>
  <li><strong>Keyword stuffing:</strong> repeating "Python" ten times or pasting the JD in hidden text. Recruiters read the result, and it looks dishonest.</li>
  <li><strong>Copying JD sentences word for word</strong> as your bullets. Use their terms, but describe your own work.</li>
  <li><strong>Changing facts</strong> such as dates or titles to fit better.</li>
  <li><strong>Tailoring for jobs you clearly do not qualify for</strong> instead of finding better matches.</li>
</ul>

<h2>The 15-minute tailoring checklist</h2>

<table>
  <thead>
    <tr><th>Time</th><th>Task</th></tr>
  </thead>
  <tbody>
    <tr><td>0-4 min</td><td>Read JD twice; list must-haves, nice-to-haves and actual work</td></tr>
    <tr><td>4-6 min</td><td>Check honest fit; skip if core requirements are missing</td></tr>
    <tr><td>6-9 min</td><td>Update title, summary and skills order</td></tr>
    <tr><td>9-13 min</td><td>Reorder projects and experience; reword 1 to 2 bullets each</td></tr>
    <tr><td>13-15 min</td><td>Keyword, length, facts, file name and spelling check</td></tr>
  </tbody>
</table>

<h2>Tailoring for common fresher JD types</h2>

<p>Different kinds of job descriptions reward different parts of your resume. A few patterns come up again and again for freshers:</p>

<h3>Mass IT services roles (for example "Graduate Engineer Trainee")</h3>

<p>These JDs often list general requirements: any engineering branch, a pass-out year, basic programming and good communication. Here, tailoring is light. Make sure eligibility details (degree, year, scores) are easy to find, and show at least one programming language with a project.</p>

<h3>Product company or startup developer roles</h3>

<p>These usually name a specific stack, such as React, Node.js or Django. Lead with the project that uses that stack, link to a live demo or GitHub, and move unrelated skills lower.</p>

<h3>Analyst roles</h3>

<p>Look for tools (SQL, Excel, Power BI, Tableau, Python) and the business area (sales, finance, operations). Put your data project first and describe what question your analysis answered, not just which charts you made.</p>

<h3>Non-technical roles (sales, operations, HR, marketing)</h3>

<p>These JDs care about communication, targets, coordination and tools like Excel or a CRM. Internships, college club roles, event management and part-time work become your main proof. Reword them to show responsibility and results, such as the number of participants you coordinated or the outreach you handled.</p>

<h2>Make it faster over time</h2>

<p>The first few times, this may take longer than 15 minutes. After a week of practice, you will notice the same kinds of JDs repeating, and you can keep two or three ready versions (for example, developer, analyst and tester) as starting points.</p>

<p>If you want to see how closely your resume matches a particular JD, you can paste both into the <a href="/score-checker">PrimoBoost score checker</a>. For help rewording bullets against that JD, the <a href="/optimizer">resume optimizer</a> can suggest changes you review and edit. Either way, the habit matters most: read carefully, stay truthful, and put the most relevant proof first.</p>
$body$,
 NULL, '0387d80f-83e8-426c-96cd-cb654656bf15', 'Primoboost AI', 'published', '2026-11-29 10:00:00+05:30',
 $t$Tailor Your Resume to a Job Description in 15 Minutes$t$,
 $t$Read a job description and tailor your fresher resume in 15 minutes: spot must-have skills, reorder projects, reword bullets and avoid keyword stuffing.$t$)

ON CONFLICT (slug) DO NOTHING;

-- Category links (existing categories: resume-tips, job-search, interview-preparation, career-advice).
INSERT INTO public.blog_post_categories (blog_post_id, blog_category_id)
SELECT p.id, c.id
FROM (VALUES
  ('ats-friendly-resume-for-freshers-step-by-step', 'resume-tips'),
  ('ats-friendly-resume-for-freshers-step-by-step', 'career-advice'),
  ('resume-tips-for-mass-fresher-hiring-drives', 'resume-tips'),
  ('resume-tips-for-mass-fresher-hiring-drives', 'job-search'),
  ('tell-me-about-yourself-for-freshers-sample-answers', 'interview-preparation'),
  ('tell-me-about-yourself-for-freshers-sample-answers', 'career-advice'),
  ('projects-that-get-freshers-shortlisted', 'resume-tips'),
  ('projects-that-get-freshers-shortlisted', 'career-advice'),
  ('linkedin-profile-checklist-for-students', 'job-search'),
  ('linkedin-profile-checklist-for-students', 'career-advice'),
  ('tailor-resume-to-job-description-in-15-minutes', 'resume-tips'),
  ('tailor-resume-to-job-description-in-15-minutes', 'job-search')
) AS v(post_slug, cat_slug)
JOIN public.blog_posts p ON p.slug = v.post_slug
JOIN public.blog_categories c ON c.slug = v.cat_slug
ON CONFLICT (blog_post_id, blog_category_id) DO NOTHING;

COMMIT;
