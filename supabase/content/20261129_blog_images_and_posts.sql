-- Blog images + 4 new posts (follow-up to 20261128_blog_posts.sql).
-- (a) featured_image_url for the 6 posts from 20261128 -> /blog/<slug>/cover.png (PNG, 1200x630,
--     because featured_image_url is also the og:image / twitter:image and JSON-LD image, and PNG
--     is the safest format for social link previews). cover.webp sits next to it, unused for now.
-- (b) body_content for those 6 posts = the exact 20261128 body with <figure> blocks inserted.
--     Guarded by md5(body_content) of the original body, so a post edited since then is NOT
--     overwritten (that UPDATE reports 0 rows) and a re-run is a no-op.
-- (c) 4 new posts with images + category links. ON CONFLICT (slug) DO NOTHING.
-- Images live in public/blog/<slug>/ and are served by Cloudflare Pages at /blog/<slug>/...,
-- so they must be deployed BEFORE this SQL runs, or the posts show broken images.
-- DO NOT RUN without review.

BEGIN;

-- 1. ats-friendly-resume-for-freshers-step-by-step
UPDATE public.blog_posts
SET featured_image_url = 'https://primoboostai.in/blog/ats-friendly-resume-for-freshers-step-by-step/cover.png',
    body_content = $body$
<p>If you have applied to a few jobs online and heard nothing back, it is easy to blame "the ATS". An ATS (Applicant Tracking System) is the software many companies use to collect applications, store resumes and help recruiters search and filter them. It is not a robot that hates freshers. But it does read your resume differently from a person, and a resume that looks nice in a PDF viewer can come out jumbled when the software tries to read it.</p>

<p>The good news: making a resume ATS-friendly is mostly about simple, boring choices. This guide walks you through them in order.</p>

<h2>What "ATS-friendly" actually means</h2>

<p>When you upload a resume, the system tries to pull out your name, contact details, education, skills and experience into fields. Recruiters then search those fields, for example "Java" or "B.Com" or "Hyderabad". Two things matter:</p>

<ul>
  <li><strong>Can the software read it?</strong> If your text sits inside images, text boxes or complex tables, some systems may skip it or mix up the order.</li>
  <li><strong>Does it contain the words a recruiter would search for?</strong> If the job asks for "SQL" and your resume says "databases" only, a keyword search may not find you.</li>
</ul>

<p>Everything below serves those two goals.</p>

<figure>
  <img src="/blog/ats-friendly-resume-for-freshers-step-by-step/figure-1.webp" alt="Side-by-side comparison of a two-column resume with a photo, icons and skill bars, marked hard for software to read, and a single-column resume with standard headings, marked easier for an ATS to read" width="1200" height="720" loading="lazy">
  <figcaption>Same content, two layouts. A single column with standard headings and contact details in the body is easier for applicant tracking software to read.</figcaption>
</figure>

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

<figure>
  <img src="/blog/ats-friendly-resume-for-freshers-step-by-step/figure-2.webp" alt="Bullet formula diagram: action verb, what you did, tool or method, and result or scale, applied to a library management project bullet" width="1200" height="670" loading="lazy">
  <figcaption>The bullet pattern from Step 5, applied to the library project example: a vague duty becomes a specific, honest result.</figcaption>
</figure>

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
    updated_at = now()
WHERE slug = 'ats-friendly-resume-for-freshers-step-by-step' AND md5(body_content) = 'f2f500c1e50444a7322bc97adacb9c0c';

-- 2. resume-tips-for-mass-fresher-hiring-drives
UPDATE public.blog_posts
SET featured_image_url = 'https://primoboostai.in/blog/resume-tips-for-mass-fresher-hiring-drives/cover.png',
    body_content = $body$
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

<figure>
  <img src="/blog/resume-tips-for-mass-fresher-hiring-drives/figure-1.webp" alt="Four-step flow of a mass hiring drive: online application with eligibility check, online assessment, interviews based on your resume, and document verification" width="1200" height="600" loading="lazy">
  <figcaption>In a high-volume drive, your resume and form details are checked at several points, so accuracy matters as much as presentation.</figcaption>
</figure>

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

<figure>
  <img src="/blog/resume-tips-for-mass-fresher-hiring-drives/figure-2.webp" alt="Warning signs of a fake job offer: requests for money, free or look-alike email domains, not through official channels, and details that do not match the official site" width="1200" height="560" loading="lazy">
  <figcaption>Four warning signs from this article. If you see any of them, stop and check the company's official careers page.</figcaption>
</figure>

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
    updated_at = now()
WHERE slug = 'resume-tips-for-mass-fresher-hiring-drives' AND md5(body_content) = 'ffa42f07761e35beb6d9467f51cc6c22';

-- 3. tell-me-about-yourself-for-freshers-sample-answers
UPDATE public.blog_posts
SET featured_image_url = 'https://primoboostai.in/blog/tell-me-about-yourself-for-freshers-sample-answers/cover.png',
    body_content = $body$
<p>Almost every interview, whether it is HR, technical or a managerial round, opens with some version of "Tell me about yourself" or "Introduce yourself". It feels like an easy warm-up. In practice, it sets the direction of the whole conversation, because the interviewer often picks their next question from what you say here.</p>

<p>Most freshers make one of two mistakes. They either read out their resume line by line, starting from their school, or they talk for three minutes without a clear point. Both waste the best chance you get to steer the interview.</p>

<h2>What the interviewer is really asking</h2>

<p>The question is not "Tell me your life story". It is closer to: "In a minute or so, help me understand who you are, what you can do and why you are sitting here for this role." They are also quietly checking your communication: are you clear, calm and organised?</p>

<p>Aim for <strong>60 to 90 seconds</strong>. That is roughly 150 to 220 spoken words.</p>

<h2>A simple four-part structure</h2>

<figure>
  <img src="/blog/tell-me-about-yourself-for-freshers-sample-answers/figure-1.webp" alt="Four-part structure for Tell me about yourself: Present, Proof, Strength and Fit, in 60 to 90 seconds" width="1200" height="580" loading="lazy">
  <figcaption>Present, proof, strength, fit: four short parts that fit into 60 to 90 seconds, roughly 150 to 220 spoken words.</figcaption>
</figure>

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
    updated_at = now()
WHERE slug = 'tell-me-about-yourself-for-freshers-sample-answers' AND md5(body_content) = '77d42cf1d96f03dc7bf0b32de4018a93';

-- 4. projects-that-get-freshers-shortlisted
UPDATE public.blog_posts
SET featured_image_url = 'https://primoboostai.in/blog/projects-that-get-freshers-shortlisted/cover.png',
    body_content = $body$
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

<figure>
  <img src="/blog/projects-that-get-freshers-shortlisted/figure-1.webp" alt="Five checks for a shortlist-worthy project: relevant, real, yours, visible and finished" width="1200" height="520" loading="lazy">
  <figcaption>Five quick checks before a project goes on your resume.</figcaption>
</figure>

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

<figure>
  <img src="/blog/projects-that-get-freshers-shortlisted/figure-2.webp" alt="Annotated project entry for a face-recognition attendance system showing title, stack and link, the candidate's exact part, real numbers with a limitation, and a concrete output" width="1200" height="700" loading="lazy">
  <figcaption>The stronger version from this article, annotated: each line answers a question an interviewer would otherwise have to ask.</figcaption>
</figure>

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
    updated_at = now()
WHERE slug = 'projects-that-get-freshers-shortlisted' AND md5(body_content) = 'e3428a728664393f88122ac006c7ce75';

-- 5. linkedin-profile-checklist-for-students
UPDATE public.blog_posts
SET featured_image_url = 'https://primoboostai.in/blog/linkedin-profile-checklist-for-students/cover.png',
    body_content = $body$
<p>For many students, LinkedIn is a profile they made in first year and never touched again. That is a missed chance. Recruiters and hiring managers commonly check LinkedIn when a resume interests them, and some search LinkedIn directly for candidates. A clear, complete profile helps in both cases.</p>

<p>You do not need hundreds of connections or viral posts. You need a profile that quickly answers: who is this person, what can they do, and what are they looking for? Work through this checklist section by section.</p>

<figure>
  <img src="/blog/linkedin-profile-checklist-for-students/figure-1.webp" alt="Generic profile card annotated with five parts: photo, headline formula, Open to Work, custom profile URL and About section" width="1200" height="720" loading="lazy">
  <figcaption>The five parts recruiters usually notice first. The headline example uses the formula from section 2.</figcaption>
</figure>

<h2>1. Profile photo and banner</h2>

<ul>
  <li>Use a clear, recent photo where your face takes up most of the frame. Plain background, good light, simple clothes.</li>
  <li>No group photos, sunglasses or heavy filters.</li>
  <li>The banner (background image) is optional, but a simple one related to your field looks better than the default. A plain colour with your field written on it is fine.</li>
</ul>

<h2>2. Headline: the most important line</h2>

<p>Your headline appears next to your name in search results, comments and connection requests. By default, LinkedIn may fill it with something like "Student at XYZ College". That tells a recruiter almost nothing. Use the limited characters to say what you do and what you want.</p>

<h3>Headline formulas you can adapt</h3>

<figure>
  <img src="/blog/linkedin-profile-checklist-for-students/figure-2.webp" alt="Headline formula: target role, key skills and status, combined into the example Aspiring Data Analyst, SQL, Excel, Power BI, Final-year B.Com 2026" width="1200" height="470" loading="lazy">
  <figcaption>The first formula from the table below, built up piece by piece.</figcaption>
</figure>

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
    updated_at = now()
WHERE slug = 'linkedin-profile-checklist-for-students' AND md5(body_content) = '56e8ba8d72b74971ed3c583a8da93d7e';

-- 6. tailor-resume-to-job-description-in-15-minutes
UPDATE public.blog_posts
SET featured_image_url = 'https://primoboostai.in/blog/tailor-resume-to-job-description-in-15-minutes/cover.png',
    body_content = $body$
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

<figure>
  <img src="/blog/tailor-resume-to-job-description-in-15-minutes/figure-1.webp" alt="Three-step flow: read the job description twice and highlight it, sort what you find into must-haves, nice-to-haves and actual work, then tailor the top third of your resume" width="1200" height="660" loading="lazy">
  <figcaption>Read, sort, tailor. Colour-coding the JD as you read makes the sorting step almost automatic.</figcaption>
</figure>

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

<figure>
  <img src="/blog/tailor-resume-to-job-description-in-15-minutes/figure-2.webp" alt="Timeline of the 15-minute tailoring routine: 0 to 4 minutes read the JD, 4 to 6 check fit, 6 to 9 update the top third, 9 to 13 reorder projects and reword bullets, 13 to 15 final checks" width="1200" height="470" loading="lazy">
  <figcaption>The same routine as the table below, drawn to scale.</figcaption>
</figure>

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
    updated_at = now()
WHERE slug = 'tailor-resume-to-job-description-in-15-minutes' AND md5(body_content) = 'c854d699f5e3fe1712fc963eeb448f35';

INSERT INTO public.blog_posts
  (title, slug, excerpt, body_content, featured_image_url, author_id, author_name, status, published_at, meta_title, meta_description)
VALUES

-- 1 ---------------------------------------------------------------------------
($t$Common Resume Mistakes Freshers Make (and How to Fix Each One)$t$,
 'common-resume-mistakes-freshers-make',
 $t$Most weak fresher resumes are not about the person but about a few repeat mistakes. Here are 11 common ones, each with a simple fix you can apply tonight.$t$,
$body$
<p>When a fresher applies to many jobs and hears back from very few, the usual guess is "there are too many applicants" or "they only want experience". Both can be true. But very often the resume itself is quietly working against the person. The same student, with the same marks and the same projects, can look average or impressive depending on how the page is written.</p>

<p>The mistakes below show up again and again on fresher resumes in India. None of them needs a new course or a new certificate to fix. Most can be corrected in a single evening.</p>

<figure>
  <img src="/blog/common-resume-mistakes-freshers-make/figure-1.webp" alt="Five common fresher resume mistakes and their fixes: generic objective, duty-only bullets, rated skill bars, unnecessary personal details, and a vague file name" width="1200" height="790" loading="lazy">
  <figcaption>Five of the mistakes covered below, with the fix for each.</figcaption>
</figure>

<h2>1. An objective that could belong to anyone</h2>

<p>"To obtain a challenging position in a reputed organisation where I can utilise my skills for the growth of the company." Recruiters have read this sentence thousands of times. It says nothing about you, and it takes the most valuable space on the page.</p>

<p><strong>Fix:</strong> replace it with a two or three line summary that names your degree, two or three real skills, one piece of proof and the kind of role you want.</p>

<blockquote>B.Sc Computer Science graduate with working knowledge of Python, SQL and Excel. Built a sales dashboard from a public dataset as a course project. Looking for an entry-level data analyst role.</blockquote>

<p>If you cannot write a specific summary yet, it is better to leave the section out than to fill it with a generic line.</p>

<h2>2. Duties instead of what you actually did</h2>

<p>"Responsible for testing." "Part of the team that made a website." These lines describe a job title, not your work. The reader cannot tell whether you did a lot or very little.</p>

<p><strong>Fix:</strong> start each bullet with an action verb and say what you did, with which tool, and what came of it.</p>

<table>
  <thead>
    <tr><th>Weak</th><th>Better</th></tr>
  </thead>
  <tbody>
    <tr>
      <td>Responsible for testing in internship.</td>
      <td>Wrote and ran manual test cases for the login and checkout pages of a client web app; logged defects with clear steps to reproduce.</td>
    </tr>
    <tr>
      <td>Part of team that made college fest website.</td>
      <td>Built the registration form and payment confirmation page for our college fest website using HTML, CSS and JavaScript.</td>
    </tr>
  </tbody>
</table>

<p>Use numbers only when they are true and you can explain where they came from. An honest "used by our department for one semester" is far safer than an invented "improved efficiency by 50%".</p>

<h2>3. Skills you cannot defend in an interview</h2>

<p>A long skills list looks impressive for a few seconds. Then the interviewer picks one, say "Docker" or "Machine Learning", and asks a basic question. If you cannot answer, they start doubting the rest of the page as well.</p>

<p><strong>Fix:</strong> list only what you have actually used and could discuss for a few minutes. Group skills so they are easy to scan (Languages, Tools, Concepts) and drop rating bars or stars. "Python: 4 out of 5" means nothing to a reader. A project that used Python means a lot.</p>

<h2>4. Designs that look good but read badly</h2>

<p>Two-column templates, icons, coloured sidebars, text inside shapes and skill charts are popular on template websites. Many companies use an applicant tracking system (ATS), which is software that stores and searches resumes, and some of these systems struggle with complex layouts. Text can come out in the wrong order or go missing altogether.</p>

<p><strong>Fix:</strong> use a single column, standard headings (Education, Skills, Projects, Internships, Certifications) and a common font such as Calibri or Arial. Then run this quick test before you send the file.</p>

<figure>
  <img src="/blog/common-resume-mistakes-freshers-make/figure-2.webp" alt="The copy-paste test: open your resume PDF, select all and copy, paste into Notepad, then check that all text is there in the right order. Shows a jumbled result and a clean result" width="1200" height="640" loading="lazy">
  <figcaption>The one-minute copy-paste test. If your pasted text looks like the left box, software may see the same mess.</figcaption>
</figure>

<p>If the pasted text is jumbled, incomplete or out of order, simplify the layout until it reads cleanly from top to bottom.</p>

<h2>5. Personal details nobody asked for</h2>

<p>Many fresher resumes still include a photo, date of birth, father's name, religion, marital status, a signature and a full home address with PIN code. For most private-sector jobs, none of this helps the recruiter judge your skills, and it uses space you need for projects.</p>

<p><strong>Fix:</strong> keep your name, phone number, professional email, city and state, and LinkedIn or GitHub links. If an application form, a government job notification or your placement cell asks for other details, provide them there exactly as requested.</p>

<h2>6. Education details that are unclear or do not match</h2>

<p>Freshers are often screened first on education, especially in campus and mass hiring drives. Missing years, a CGPA with no scale, or numbers that differ from your mark sheets can cause problems later during document verification.</p>

<p><strong>Fix:</strong> write degree, branch, college, university, start and end years, and your CGPA with its scale (for example 7.8/10) or your percentage. Add 12th and 10th details if the roles you apply for usually ask for them. Check every number against your documents before you send anything.</p>

<h2>7. An unprofessional email address or file name</h2>

<p>An email like <em>rockstar_rahul007@...</em> or a file called <em>resume_final_new_2.pdf</em> is a small thing, but it is one of the first things a recruiter sees.</p>

<p><strong>Fix:</strong> create a simple name-based email address and name the file like <em>Rahul_Verma_Resume_Java_Developer.pdf</em>. Use the same email everywhere and check it daily, including the spam folder, so you do not miss a test link.</p>

<h2>8. Typos and inconsistent formatting</h2>

<p>Spelling errors, "Jun 2025" in one place and "06/2025" in another, random bold words and three different bullet styles all make a resume look rushed. Recruiters reasonably assume that care on the page reflects care in the work.</p>

<p><strong>Fix:</strong> choose one date format, one bullet style and one font size for body text. Read the resume aloud once, slowly. Then ask a friend to read it, because it is hard to spot your own errors.</p>

<h2>9. One resume for every job</h2>

<p>The same resume sent to a testing role, a data role and a sales role cannot put the right proof first for all three. Each recruiter has to dig for what matters to them, and often they will not.</p>

<p><strong>Fix:</strong> keep a master resume with everything you have done, then make a shorter version for each type of role. Move the most relevant project to the top, reorder the skills and adjust the summary. Once the master resume exists, this takes about 15 minutes per role type.</p>

<h2>10. Too long, or too thin</h2>

<p>Three-page fresher resumes usually contain school-level prizes, every workshop ever attended and long paragraphs. Half-page resumes leave out projects and coursework that would have helped.</p>

<p><strong>Fix:</strong> aim for one full page. If you are short of content, add a course project with proper bullets, relevant coursework or a certification you have completed. If you are over, remove anything from before college that is not a strong achievement.</p>

<h2>11. Links that do not work</h2>

<p>A GitHub link to an empty profile, a portfolio that says "access denied", or a LinkedIn URL with a typo is worse than no link at all.</p>

<p><strong>Fix:</strong> click every link in the final PDF. Open shared Google Drive folders in a private browser window to check that anyone with the link can view them. Pin your best repositories and make sure each one has a short README explaining what it does.</p>

<h2>A 20-minute review before you apply</h2>

<ol>
  <li>Read the summary: is it specific to one type of role?</li>
  <li>Read each bullet: does it start with a verb and say what you did?</li>
  <li>Read the skills: could you answer a basic question on every one?</li>
  <li>Do the copy-paste test shown above.</li>
  <li>Check education numbers against your mark sheets.</li>
  <li>Check email, phone number, links and file name.</li>
  <li>Read it aloud once for spelling and flow.</li>
</ol>

<h2>Get a second opinion</h2>

<p>It is hard to see problems in a document you have looked at a hundred times. After your own review, you can upload your resume to the free <a href="/score-checker">PrimoBoost resume score checker</a> to catch missing sections, formatting issues and keywords you may have skipped for a particular role. Use the feedback as a checklist, not a verdict, and keep every fact on the page true.</p>
$body$,
 'https://primoboostai.in/blog/common-resume-mistakes-freshers-make/cover.png', '0387d80f-83e8-426c-96cd-cb654656bf15', 'Primoboost AI', 'published', '2026-11-25 14:00:00+05:30',
 $t$Common Fresher Resume Mistakes and How to Fix Them$t$,
 $t$11 resume mistakes freshers make, from generic objectives to broken links, with a clear fix for each and a 20-minute review routine before you apply.$t$),

-- 2 ---------------------------------------------------------------------------
($t$How to Write a Resume Summary as a Fresher (With Examples by Branch)$t$,
 'resume-summary-for-freshers-examples-by-branch',
 $t$A good fresher summary is two or three specific lines, not a generic objective. Use this four-part formula and adapt examples for CSE, ECE, Mechanical, Civil, Commerce, BCA and Arts.$t$,
$body$
<p>The summary is the first block of text a recruiter reads on your resume, right below your name. For an experienced professional it is easy: "Five years in X, known for Y." For a fresher it feels harder, because you are not sure what to say. So most freshers either copy a generic objective from the internet or skip the section completely.</p>

<p>There is a better middle path. A short, specific summary of two or three lines can tell the reader exactly what you are aiming for and why you are worth reading further. This guide gives you a simple formula and ready examples for common branches and degrees.</p>

<h2>Summary or objective: which one should a fresher write?</h2>

<p>Traditionally, an <strong>objective</strong> says what you want ("Seeking an entry-level role in...") and a <strong>summary</strong> says what you offer ("Graduate with skills in..."). The problem with most fresher objectives is that they only talk about what the candidate wants, and in very vague words.</p>

<p>For freshers, the version that works best is a blend: a short summary of what you can do, with your target role in the last line. Recruiters get both pieces of information in one glance. In this article we simply call it the summary.</p>

<h2>The four-part formula</h2>

<p>A good fresher summary answers four questions in two or three lines, usually 35 to 60 words:</p>

<figure>
  <img src="/blog/resume-summary-for-freshers-examples-by-branch/figure-1.webp" alt="Fresher resume summary formula: who you are, what you can do, proof, and what you want, combined into an example summary for a B.Tech IT graduate" width="1200" height="640" loading="lazy">
  <figcaption>The four-part formula, using the &quot;after&quot; example from this article.</figcaption>
</figure>

<ol>
  <li><strong>Who you are:</strong> degree, branch and graduation year or status.</li>
  <li><strong>What you can do:</strong> two or three skills that match the role and that you can discuss.</li>
  <li><strong>Proof:</strong> one project, internship or achievement that shows those skills in use.</li>
  <li><strong>What you want:</strong> the type of role you are applying for.</li>
</ol>

<p>Leave out adjectives such as "hardworking", "passionate" or "dynamic". They take space and prove nothing. Your proof line does that job far better.</p>

<h2>Before and after</h2>

<table>
  <thead>
    <tr><th>Before</th><th>After</th></tr>
  </thead>
  <tbody>
    <tr>
      <td>Hardworking and passionate fresher seeking a challenging role in a reputed organisation to utilise my skills and grow with the company.</td>
      <td>B.Tech (IT) graduate, 2025, with hands-on experience in Java, Spring Boot and MySQL. Built a hostel complaint-tracking web app used by our hostel office for a semester. Looking for an entry-level backend developer role.</td>
    </tr>
  </tbody>
</table>

<p>The second version is not longer by much, but every word in it gives the recruiter useful information.</p>

<h2>Examples by branch and degree</h2>

<p>Use these as starting points. Replace the skills and proof with your own. If you copy a line about a project you did not do, an interviewer will find out within two questions.</p>

<h3>Computer Science / IT</h3>
<blockquote>Final-year B.Tech CSE student with strong basics in data structures, Python and SQL. Built and deployed a college event registration site using Django, used for our annual fest. Looking for a software developer or graduate engineer trainee role.</blockquote>

<h3>Electronics / Electrical (ECE, EEE)</h3>
<blockquote>B.E. ECE graduate, 2025, with working knowledge of embedded C, Arduino and ESP32, and basic PCB design. Built a soil-moisture alert system for a final-year project and tested it on a campus garden plot. Seeking an entry-level embedded systems or IoT role.</blockquote>
<p>ECE and EEE students applying to IT services roles can swap in programming skills and a coding project instead. Write a separate version for each direction rather than mixing both into one summary.</p>

<h3>Mechanical</h3>
<blockquote>B.Tech Mechanical graduate with skills in AutoCAD, SolidWorks and GD&amp;T basics. Completed a four-week in-plant training at a component manufacturing unit, studying machining processes and quality checks. Looking for a graduate engineer trainee role in design or production.</blockquote>

<h3>Civil</h3>
<blockquote>B.E. Civil Engineering student, graduating 2026, trained in AutoCAD, STAAD.Pro and quantity estimation in Excel. Worked on a site internship assisting with daily progress reports and material checks for a residential building. Seeking a site engineer or junior planning engineer role.</blockquote>

<h3>Commerce (B.Com, BBA)</h3>
<blockquote>B.Com graduate with working knowledge of Tally, GST basics and advanced Excel (pivot tables, VLOOKUP). Handled invoice entry and bank reconciliation during a two-month internship at a chartered accountant's office. Looking for an accounts executive or finance operations role.</blockquote>

<h3>Science and computer applications (B.Sc, BCA)</h3>
<blockquote>BCA graduate, 2025, skilled in SQL, Excel and Power BI. Analysed a public sales dataset and built a dashboard showing monthly trends by region, shared on GitHub. Looking for an entry-level data analyst or MIS executive role.</blockquote>

<h3>Arts and humanities (BA, BMM, English)</h3>
<blockquote>BA English graduate with experience writing blog posts and social media captions for a college club and a local NGO. Comfortable with Canva, Google Docs and basic SEO. Looking for a content writer or social media executive role.</blockquote>

<h3>Career switcher or gap year</h3>
<blockquote>B.E. Mechanical graduate (2024) moving into software testing. Completed a manual and automation testing course and wrote Selenium test scripts in Java for a demo e-commerce site. Looking for a QA or test engineer role.</blockquote>

<h2>Tailor one line for each application</h2>

<p>You do not need a new summary for every job. Keep the first two parts mostly stable and adjust these two things:</p>

<ul>
  <li><strong>Skills:</strong> put the two or three skills the job description stresses first, written the way the job writes them ("MS Excel", "Node.js").</li>
  <li><strong>Target role:</strong> use the job title from the posting if it honestly fits, such as "Graduate Engineer Trainee" or "Associate Software Engineer".</li>
</ul>

<p>If the proof project is not relevant to a particular role, swap it for one that is. This is a two-minute change that makes the top of your resume match what the recruiter is scanning for.</p>

<h2>Words and phrases to avoid</h2>

<ul>
  <li>"Seeking a challenging role in a reputed organisation"</li>
  <li>"Hardworking, honest, dedicated and passionate"</li>
  <li>"Quick learner and team player" without any example</li>
  <li>"Utilise my skills for the growth of the organisation"</li>
  <li>Writing in the third person ("Priya is a motivated...")</li>
  <li>Claims you cannot back up, such as "expert in machine learning"</li>
</ul>

<p>A useful test: if a classmate from a different branch could put your summary on their resume without changing anything, it is too generic.</p>

<h2>Where it goes and how it should look</h2>

<p>Place the summary right below your name and contact details, under a plain heading such as "Summary" or "Profile". Keep it as two or three lines of normal text, not bullets, in the same font as the rest of the resume. Do not put it in a coloured box or a text box, because some resume software may not read text inside boxes correctly.</p>

<h2>When to skip the summary</h2>

<p>A summary is optional. If your resume is already a full page of relevant projects and internships, or if a placement cell format does not include one, it is fine to leave it out. A missing summary costs you less than a generic one.</p>

<h2>Quick checklist</h2>

<ul>
  <li>Two or three lines, roughly 35 to 60 words</li>
  <li>States degree, branch and year or status</li>
  <li>Names two or three real, relevant skills</li>
  <li>Includes one concrete piece of proof</li>
  <li>Ends with the role you want</li>
  <li>No generic adjectives or clichés</li>
  <li>Adjusted for the job you are applying to</li>
</ul>

<h2>Make it fit the job</h2>

<p>Once you have a strong base summary, the remaining work is matching it to each job description. If you want suggestions on how to phrase your summary and bullets for a specific JD, the <a href="/optimizer">PrimoBoost resume optimizer</a> can propose wording that you can review and edit. Keep the facts your own: the skills, the projects and the role you want should all be true.</p>
$body$,
 'https://primoboostai.in/blog/resume-summary-for-freshers-examples-by-branch/cover.png', '0387d80f-83e8-426c-96cd-cb654656bf15', 'Primoboost AI', 'published', '2026-11-26 14:00:00+05:30',
 $t$Resume Summary for Freshers: Formula and Examples by Branch$t$,
 $t$Write a 2-3 line fresher resume summary with a simple four-part formula, a before and after, and examples for CSE, ECE, Mechanical, Civil, B.Com, BCA and BA.$t$),

-- 3 ---------------------------------------------------------------------------
($t$How to Show Internships and Certifications on a Fresher Resume$t$,
 'how-to-show-internships-and-certifications-on-resume',
 $t$Internships and certifications are often a fresher's only experience. Here is how to format each entry, write strong bullets, handle short or virtual internships honestly and pick certificates that count.$t$,
$body$
<p>For a fresher, internships and certifications are often the only "experience" on the page. Done well, they show that you have already worked in a real setting, met deadlines and learned beyond the syllabus. Done badly, they become a list of company names and certificate titles that tell the recruiter very little.</p>

<p>This guide covers where to place them, how to write each entry, how to handle short or virtual internships honestly, and which certifications are worth listing.</p>

<h2>Where internships and certifications go</h2>

<p>For most freshers, this order works:</p>

<ol>
  <li>Name and contact</li>
  <li>Summary (optional)</li>
  <li>Education</li>
  <li>Skills</li>
  <li>Internships / Experience</li>
  <li>Projects</li>
  <li>Certifications</li>
  <li>Achievements and Activities</li>
</ol>

<p>If your internship is more relevant to the job than your projects, keep it above Projects, as shown. If your projects are stronger, swap the two. Use the heading "Internships" or "Experience". Both are standard and easy for resume software to recognise.</p>

<h2>How to write an internship entry</h2>

<p>Each internship needs a header line and two to four bullets. The header tells the recruiter the basic facts at a glance. The bullets show what you actually did.</p>

<figure>
  <img src="/blog/how-to-show-internships-and-certifications-on-resume/figure-1.webp" alt="Annotated internship entry showing role, organisation and city, month and year dates with duration, and bullets that describe what the intern did" width="1200" height="640" loading="lazy">
  <figcaption>A complete internship entry: the header gives the facts at a glance, the bullets show your actual work.</figcaption>
</figure>

<h3>The header line</h3>

<ul>
  <li><strong>Your role:</strong> the title you were given, such as "Data Analyst Intern" or "Marketing Intern". If you had no official title, use an accurate description like "Intern, Accounts".</li>
  <li><strong>Organisation and city:</strong> the company's correct name, plus city or "Remote".</li>
  <li><strong>Dates:</strong> month and year for start and end, such as "Jun 2025 – Aug 2025". Adding the duration in brackets helps for short internships.</li>
</ul>

<h3>The bullets</h3>

<p>Write what <em>you</em> did, not what the team or company does. A simple pattern: <strong>action verb + task + tool or method + result or scale</strong>.</p>

<table>
  <thead>
    <tr><th>Weak bullet</th><th>Stronger bullet</th></tr>
  </thead>
  <tbody>
    <tr>
      <td>Learned about data analysis.</td>
      <td>Cleaned weekly sales data in Excel and built a pivot-table summary that the team lead used in Monday review meetings.</td>
    </tr>
    <tr>
      <td>Worked in the marketing team.</td>
      <td>Drafted 12 social media posts and two email newsletters; tracked open and click rates in the email tool and shared a short weekly report.</td>
    </tr>
    <tr>
      <td>Did industrial training at a plant.</td>
      <td>Observed CNC machining and final inspection on the shop floor; documented three common causes of rejected parts in my training report.</td>
    </tr>
  </tbody>
</table>

<p>If your internship involved a lot of learning and less output, that is normal. Describe what you learned through a task: "Wrote basic SQL queries to pull customer records for the support team" shows learning and contribution at the same time.</p>

<h2>Short, virtual and unpaid internships</h2>

<p>Many students do internships that last a few weeks, happen online or are unpaid. All of these can go on your resume, as long as you describe them truthfully.</p>

<ul>
  <li><strong>Short internships:</strong> add the duration, for example "(4 weeks)". A clear, honest duration is better than vague dates that make an interviewer ask.</li>
  <li><strong>Virtual or remote internships:</strong> write "Remote" or "Virtual" in place of the city.</li>
  <li><strong>Unpaid internships:</strong> there is no need to mention pay at all. Treat them like any other internship.</li>
  <li><strong>Freelance work or helping a family business:</strong> this can count if you did real work. Use a title like "Freelance Web Developer" or "Accounts Assistant (Family Business)" and describe your tasks.</li>
</ul>

<h3>A word of caution on "certificate internships"</h3>

<p>Some programmes are sold as internships but are really paid online courses with a certificate at the end. If you watched videos and completed quizzes but did no work for an organisation, list it under Certifications or Training, not Internships. Interviewers often ask, "Who was your manager and what did you deliver?" If the honest answer is "There was no manager," it should not be listed as an internship.</p>

<h2>Industrial and in-plant training (core branches)</h2>

<p>Mechanical, civil, electrical and chemical students often do industrial training as part of the curriculum. List it under Internships with the organisation, department and dates. Focus your bullets on processes you observed or helped with, any report or presentation you made, and specific tools or standards you were introduced to. Even observation-heavy training becomes valuable when you can explain what you saw clearly.</p>

<h2>How to list certifications</h2>

<p>Certifications help most when they are relevant to the role and come from an organisation a recruiter can verify. Each entry should include four things:</p>

<figure>
  <img src="/blog/how-to-show-internships-and-certifications-on-resume/figure-2.webp" alt="How to write a certification line: a weak entry that only says Python certificate, compared with a complete entry showing course name, issuer, month and year, and credential link" width="1200" height="560" loading="lazy">
  <figcaption>Four parts make a certification easy to verify: name, issuer, date and a credential link.</figcaption>
</figure>

<ul>
  <li><strong>Course or certification name</strong>, written exactly as it appears on the certificate</li>
  <li><strong>Issuing organisation</strong> or platform, and the institution that offered it if different</li>
  <li><strong>Month and year</strong> of completion</li>
  <li><strong>Credential ID or verification link</strong>, if one is provided</li>
</ul>

<h3>Which certifications to include</h3>

<ul>
  <li><strong>Relevant ones first.</strong> A SQL course matters for a data role; a photography course usually does not.</li>
  <li><strong>Completed ones only.</strong> Do not list a course you have only started. If you are close to finishing, you can write "In progress, expected" followed by the month and year, and be ready to show progress.</li>
  <li><strong>Courses with proctored exams or graded assignments</strong>, such as NPTEL courses, carry more weight than attendance certificates, because they show you were assessed.</li>
  <li><strong>Three to six is usually enough.</strong> Fifteen certificates from one-day webinars suggest collecting rather than learning.</li>
</ul>

<p>One-day workshops, webinars and seminars can be grouped into a single line under Activities if they are relevant, such as "Attended workshops on cloud basics and cybersecurity (college technical fest)".</p>

<h2>Connect certifications to your work</h2>

<p>A certification is most convincing when your resume shows you used what you learned. If you completed a Power BI course, mention the dashboard you built in your Projects section. If you completed a testing course, show the test cases you wrote. This turns "I watched the course" into "I can do the work".</p>

<h2>Prepare for interview questions</h2>

<p>Expect questions like these about every internship and certification you list:</p>

<ul>
  <li>What exactly did you do during the internship, day to day?</li>
  <li>What was the hardest task, and how did you handle it?</li>
  <li>What tools did you use, and what would you do differently now?</li>
  <li>What did you learn in this course that you have actually applied?</li>
</ul>

<p>Write two or three lines in answer to each before your interviews. If you struggle to answer for a particular entry, reconsider whether it belongs on your resume.</p>

<h2>Keep LinkedIn and documents consistent</h2>

<p>Your internship titles, dates and certificate names should match across your resume, LinkedIn and the certificates themselves. Some employers check internship letters and certificates during document verification, so keep scanned copies ready in one folder.</p>

<h2>Checklist</h2>

<ul>
  <li>Internships listed with role, organisation, city or "Remote", and month-year dates</li>
  <li>Duration added for short internships</li>
  <li>Two to four bullets each, starting with what you did</li>
  <li>Course-only programmes listed under Certifications, not Internships</li>
  <li>Certifications with name, issuer, date and verification link</li>
  <li>Only relevant, completed certifications, three to six in total</li>
  <li>Each important certification backed by a project or task</li>
  <li>Dates and titles match your LinkedIn and documents</li>
</ul>

<h2>Build it step by step</h2>

<p>If you are putting your resume together from scratch, the <a href="/guided-builder">PrimoBoost guided resume builder</a> walks you through each section, including internships and certifications, so nothing important is missed. Whatever tool you use, the rule stays the same: describe what you really did, clearly and specifically, and let that speak for you.</p>
$body$,
 'https://primoboostai.in/blog/how-to-show-internships-and-certifications-on-resume/cover.png', '0387d80f-83e8-426c-96cd-cb654656bf15', 'Primoboost AI', 'published', '2026-11-27 14:00:00+05:30',
 $t$Internships and Certifications on a Fresher Resume$t$,
 $t$How to list internships and certifications on a fresher resume: entry format, strong bullets, short or virtual internships, and which certificates to include.$t$),

-- 4 ---------------------------------------------------------------------------
($t$How to Prepare for the Online Assessment in Campus and Off-Campus Drives (2-Week Plan)$t$,
 'online-assessment-preparation-2-week-plan',
 $t$The online assessment is where most candidates are filtered out in placement drives. Learn what it usually tests and follow a day-by-day two-week plan for aptitude, coding and communication.$t$,
$body$
<p>In most campus placements and off-campus drives in India, the online assessment (OA) comes before any interview. It is usually the stage where the largest number of candidates are filtered out. A good resume gets you the test link; your score on the test decides whether anyone reads that resume closely.</p>

<p>The good news is that online assessments reward preparation more than talent. The topics repeat, the question styles repeat, and timed practice makes a real difference. This guide explains what OAs usually test and gives you a two-week plan you can start today.</p>

<h2>What an online assessment usually tests</h2>

<p>Every company designs its own test, and patterns change from year to year. Still, most fresher assessments are built from some combination of the following sections.</p>

<figure>
  <img src="/blog/online-assessment-preparation-2-week-plan/figure-1.webp" alt="Three common sections of an online assessment: aptitude (quantitative, logical, verbal), coding (problems with hidden test cases, sometimes technical MCQs) and communication (written or spoken English, sometimes game-based tasks)" width="1200" height="640" loading="lazy">
  <figcaption>The sections most fresher assessments draw from. Each company picks its own mix, so check the official pattern.</figcaption>
</figure>

<h3>Aptitude</h3>

<ul>
  <li><strong>Quantitative:</strong> percentages, ratios, averages, profit and loss, simple and compound interest, time and work, time-speed-distance, number series, and basic probability and permutations.</li>
  <li><strong>Logical reasoning:</strong> series, coding-decoding, blood relations, directions, seating arrangements, syllogisms and puzzles.</li>
  <li><strong>Verbal ability:</strong> reading comprehension, sentence correction, fill in the blanks, synonyms and para jumbles.</li>
</ul>

<h3>Coding</h3>

<p>Technical roles usually include one or more programming problems, solved in a language you choose from a list. Your code is run against test cases, some of which are hidden. Fresher-level problems commonly involve arrays, strings, basic maths, sorting and searching, with harder problems in some tests for higher-paying roles. Some tests also include multiple-choice questions on programming output, data structures, DBMS, operating systems or networking basics.</p>

<h3>Communication</h3>

<p>Some drives include a written English task, such as an email or a short essay, and some use an automated spoken English test where you read sentences aloud, repeat what you hear or answer short questions. A few also include game-based or psychometric sections that look at attention, memory or working style.</p>

<p>Always read the official test pattern if the company or your placement cell shares it. It tells you which sections exist, how long each one is, whether there is negative marking and whether sections have separate timers.</p>

<h2>Before you start: take a baseline test</h2>

<p>Do not start by reading theory. Start by taking one full timed mock test, even if you expect to score badly. It shows you which topics cost you the most marks and how your time runs out. Write down every topic where you got questions wrong or skipped them. This becomes your error log, and the rest of the plan is built around it.</p>

<h2>The two-week plan</h2>

<p>This plan assumes about three hours a day. If you have less time, keep the order and stretch it over three or four weeks. If a company has shared its exact pattern, give more time to the sections it uses.</p>

<figure>
  <img src="/blog/online-assessment-preparation-2-week-plan/figure-2.webp" alt="Fourteen-day online assessment plan grid: baseline mock, quant, logical and verbal practice, coding, two full mocks, error-log review and a rest day with system check" width="1200" height="660" loading="lazy">
  <figcaption>The two-week plan at a glance. The table below has the details for each day.</figcaption>
</figure>

<table>
  <thead>
    <tr><th>Day</th><th>Focus</th><th>What to do</th></tr>
  </thead>
  <tbody>
    <tr><td>1</td><td>Baseline</td><td>Read the official pattern if available; take one full timed mock; start your error log</td></tr>
    <tr><td>2</td><td>Quant basics</td><td>Percentages, ratios, averages; one timed set of 20 to 30 questions</td></tr>
    <tr><td>3</td><td>Quant applications</td><td>Profit and loss, time and work, time-speed-distance; timed set</td></tr>
    <tr><td>4</td><td>Logical 1</td><td>Series, coding-decoding, blood relations, directions</td></tr>
    <tr><td>5</td><td>Logical 2 + verbal</td><td>Seating arrangements, syllogisms, puzzles; two reading comprehension passages</td></tr>
    <tr><td>6</td><td>Coding basics</td><td>Input and output in your language; three or four easy array and string problems</td></tr>
    <tr><td>7</td><td>Mock 1</td><td>Full timed mock; review every wrong or skipped question and update the error log</td></tr>
    <tr><td>8</td><td>Verbal</td><td>Sentence correction, fill in the blanks, para jumbles; write one email in 10 minutes</td></tr>
    <tr><td>9</td><td>Weak quant topics</td><td>The three weakest topics from your error log; timed sets only</td></tr>
    <tr><td>10</td><td>Coding under time</td><td>Two problems with a timer; test edge cases like empty input and large values</td></tr>
    <tr><td>11</td><td>Communication</td><td>One email and one short essay; read a passage aloud and record yourself</td></tr>
    <tr><td>12</td><td>Mock 2</td><td>Full mock under real conditions: one sitting, no phone, webcam on if possible</td></tr>
    <tr><td>13</td><td>Review</td><td>Redo every question from the error log; one or two light coding problems</td></tr>
    <tr><td>14</td><td>Rest and setup</td><td>Light revision of formulas; system check; documents ready; sleep early</td></tr>
  </tbody>
</table>

<h2>How to practise aptitude well</h2>

<ul>
  <li><strong>Learn the method, then time yourself.</strong> Understand one clean approach for each topic, then practise in timed sets. Untimed practice feels productive but does not prepare you for the real pressure.</li>
  <li><strong>Keep the error log honest.</strong> For each mistake, write why it happened: concept gap, calculation slip, misread question or ran out of time. Each cause has a different fix.</li>
  <li><strong>Practise skipping.</strong> In a timed test, a question that takes four minutes may cost you three easier ones. Decide in about 30 seconds whether to attempt or move on, then come back if time allows.</li>
  <li><strong>Check negative marking.</strong> If wrong answers lose marks, guess only when you can eliminate options. If there is no negative marking, do not leave questions blank at the end.</li>
</ul>

<h2>How to approach coding questions</h2>

<ul>
  <li><strong>Read the whole problem twice</strong>, including constraints and the input and output format. Many wrong answers come from misreading the format.</li>
  <li><strong>Get a simple working solution first.</strong> In many tests, passing some test cases earns partial marks. A correct slower solution is better than an unfinished fast one.</li>
  <li><strong>Test with the sample input</strong>, then think of edge cases: empty input, a single element, duplicates, negative numbers, very large values.</li>
  <li><strong>Know your language's basics cold:</strong> reading input, string handling and common library functions. Searching for syntax wastes minutes you do not have.</li>
</ul>

<h2>How to handle the communication section</h2>

<p>For written tasks, use a simple structure: greeting, purpose in the first line, details in two or three short paragraphs, a clear closing. Check spelling and grammar before submitting. For spoken tests, speak at a steady pace, pronounce each word clearly and do not rush to finish early. Practising by reading newspaper paragraphs aloud and recording yourself is simple and effective.</p>

<h2>Test-day setup for online, proctored tests</h2>

<p>Many OAs are taken from home with webcam proctoring, which means the platform watches for suspicious behaviour during the test. Technical problems can cost you the attempt, so prepare the day before:</p>

<ul>
  <li>Complete any system compatibility check the company sends, on the same laptop and network you will use.</li>
  <li>Install the required browser or app in advance and close other applications.</li>
  <li>Keep your laptop charged and plugged in, with a backup internet option such as a phone hotspot.</li>
  <li>Sit in a quiet, well-lit room with your face clearly visible. Keep your phone and notes out of reach unless rough paper is allowed.</li>
  <li>Keep your ID card ready if the instructions mention identity verification.</li>
  <li>Read every instruction on the test screen. Rules about tab switching, calculators and section timers differ between tests.</li>
</ul>

<h2>Things to avoid</h2>

<ul>
  <li><strong>Paying for "leaked questions" or guaranteed-selection services.</strong> These are often scams, and using them can break the test rules.</li>
  <li><strong>Getting help during the test.</strong> Proctoring software and plagiarism checks can flag it, and companies may disqualify candidates for it.</li>
  <li><strong>Sharing test questions afterwards</strong> when the rules say they are confidential.</li>
  <li><strong>Only solving easy questions you already know.</strong> Practice should feel slightly uncomfortable.</li>
</ul>

<h2>After the test</h2>

<p>Results can take anywhere from a few days to a few weeks. While you wait, add any new questions you remember to your error log as topics, not exact questions, and keep practising for the next drive. Most freshers sit for several assessments before they clear one, and each attempt makes the next easier.</p>

<h2>Practise in short bursts</h2>

<p>Some drives now include game-based or cognitive tasks alongside traditional aptitude questions. If you want to get familiar with that style, you can try the free <a href="/gaming">PrimoBoost aptitude games</a> in short sessions between your regular practice. Treat them as one part of your preparation, alongside timed mocks and coding practice, not a replacement for them.</p>
$body$,
 'https://primoboostai.in/blog/online-assessment-preparation-2-week-plan/cover.png', '0387d80f-83e8-426c-96cd-cb654656bf15', 'Primoboost AI', 'published', '2026-11-28 14:00:00+05:30',
 $t$Online Assessment Preparation: A 2-Week Plan for Freshers$t$,
 $t$What campus and off-campus online assessments usually test (aptitude, coding, communication) and a day-by-day two-week plan, plus test-day setup tips.$t$)

ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.blog_post_categories (blog_post_id, blog_category_id)
SELECT p.id, c.id
FROM (VALUES
  ('common-resume-mistakes-freshers-make', 'resume-tips'),
  ('common-resume-mistakes-freshers-make', 'career-advice'),
  ('resume-summary-for-freshers-examples-by-branch', 'resume-tips'),
  ('resume-summary-for-freshers-examples-by-branch', 'career-advice'),
  ('how-to-show-internships-and-certifications-on-resume', 'resume-tips'),
  ('how-to-show-internships-and-certifications-on-resume', 'job-search'),
  ('online-assessment-preparation-2-week-plan', 'interview-preparation'),
  ('online-assessment-preparation-2-week-plan', 'job-search')
) AS v(post_slug, cat_slug)
JOIN public.blog_posts p ON p.slug = v.post_slug
JOIN public.blog_categories c ON c.slug = v.cat_slug
ON CONFLICT (blog_post_id, blog_category_id) DO NOTHING;

COMMIT;
