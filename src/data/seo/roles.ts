export interface RoleFaq {
  question: string;
  answer: string;
}

export interface ResumeRole {
  slug: string;
  title: string;
  category: string;
  experienceLevels: string;
  /** Hand-curated, most SEO-valuable field — what actually differentiates one role page from another. */
  skills: string[];
  keywords: string[];
  altTitles: string[];
  faqs: RoleFaq[];
}

// 62 programmatic "resume for <role>" pages, grouped by category, targeting long-tail
// "resume for X" / "X resume format" / "ATS resume for X" search intent in the Indian job market.
export const RESUME_ROLES: ResumeRole[] = [
  // ---------------- Engineering ----------------
  {
    slug: 'software-engineer',
    title: 'Software Engineer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Data Structures & Algorithms', 'System Design', 'Git', 'REST APIs', 'SQL', 'Object-Oriented Programming', 'CI/CD', 'Unit Testing'],
    keywords: ['software development lifecycle', 'scalable systems', 'code review', 'debugging', 'agile', 'microservices'],
    altTitles: ['SDE', 'Software Development Engineer', 'Application Developer'],
    faqs: [
      { question: 'What should a Software Engineer resume highlight?', answer: 'Lead with measurable impact — systems you built or scaled, latency/throughput improvements, and the languages, frameworks and infra you used in production, not just a skills list.' },
      { question: 'How many projects should I list?', answer: 'Two to three strong, detailed projects with metrics beat five shallow ones. For freshers, one solid capstone or internship project plus one personal project is enough.' },
    ],
  },
  {
    slug: 'java-developer',
    title: 'Java Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Core Java', 'Spring Boot', 'Hibernate', 'Microservices', 'Multithreading', 'REST APIs', 'SQL', 'Maven/Gradle'],
    keywords: ['J2EE', 'Spring MVC', 'JPA', 'Kafka', 'JUnit', 'design patterns'],
    altTitles: ['Java Backend Developer', 'J2EE Developer', 'Spring Boot Developer'],
    faqs: [
      { question: 'Do I need Spring Boot experience for a Java Developer role?', answer: 'For most product companies, yes — Spring Boot is the de-facto standard. Service-based companies (TCS, Infosys, Wipro) are more flexible but still value it.' },
      { question: 'Should I mention JDK version and frameworks?', answer: 'Yes — recruiters and ATS parsers scan for specific versions (Java 8/11/17) and framework names, so list them explicitly rather than just "Java".' },
    ],
  },
  {
    slug: 'python-developer',
    title: 'Python Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Python', 'Django', 'Flask', 'FastAPI', 'REST APIs', 'PostgreSQL', 'Pandas', 'Unit Testing'],
    keywords: ['object-oriented Python', 'asyncio', 'Celery', 'ORM', 'automation scripting', 'API development'],
    altTitles: ['Python Backend Developer', 'Django Developer', 'Python Software Engineer'],
    faqs: [
      { question: 'Django or Flask — which should my resume emphasize?', answer: 'Match it to the job description. Django suits full-featured product companies; Flask/FastAPI suits API-first, microservice-heavy stacks. List both if you have real project experience.' },
      { question: 'Should I include data-related Python skills?', answer: 'Only if relevant to the role — pure backend roles should stay focused on web frameworks and APIs, not Pandas/NumPy, unless the JD explicitly asks for data work too.' },
    ],
  },
  {
    slug: 'frontend-developer',
    title: 'Frontend Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['JavaScript', 'TypeScript', 'React', 'HTML5 & CSS3', 'Responsive Design', 'Webpack/Vite', 'REST/GraphQL APIs', 'Web Performance'],
    keywords: ['component architecture', 'accessibility (a11y)', 'cross-browser compatibility', 'state management', 'Core Web Vitals'],
    altTitles: ['UI Developer', 'React Developer', 'Web Developer'],
    faqs: [
      { question: 'Should I list every JS framework I have touched?', answer: 'No — list the one or two you actually ship production code in (usually React) and go deep, rather than listing Angular, Vue and React shallowly.' },
      { question: 'Is a portfolio link necessary?', answer: 'Strongly recommended. Frontend is visual — a live portfolio or deployed project link converts far better than a bullet point.' },
    ],
  },
  {
    slug: 'backend-developer',
    title: 'Backend Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Node.js / Java / Python (pick your stack)', 'REST & GraphQL APIs', 'SQL & NoSQL Databases', 'Caching (Redis)', 'Message Queues', 'System Design', 'Docker', 'Authentication & Security'],
    keywords: ['API design', 'database optimization', 'scalability', 'microservices architecture', 'load balancing'],
    altTitles: ['Server-Side Developer', 'API Developer', 'Backend Engineer'],
    faqs: [
      { question: 'How technical should backend resume bullets be?', answer: 'Very — include real numbers: requests/second handled, latency reduced, queries optimized, uptime achieved. Backend resumes reward specificity.' },
    ],
  },
  {
    slug: 'full-stack-developer',
    title: 'Full Stack Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['React/Angular', 'Node.js/Java/Python', 'REST APIs', 'SQL & NoSQL', 'Git', 'Cloud Deployment (AWS/Azure)', 'Docker', 'CI/CD'],
    keywords: ['MERN stack', 'MEAN stack', 'end-to-end development', 'DevOps basics', 'agile delivery'],
    altTitles: ['MERN Stack Developer', 'MEAN Stack Developer', 'Full Stack Engineer'],
    faqs: [
      { question: 'Should I list both frontend and backend skills equally?', answer: 'Weight them toward the JD. If the role skews backend-heavy, lead with server-side skills and list frontend second, and vice versa.' },
    ],
  },
  {
    slug: 'react-developer',
    title: 'React Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['React', 'Redux/Zustand', 'TypeScript', 'React Hooks', 'REST/GraphQL Integration', 'Jest/RTL Testing', 'Performance Optimization', 'Next.js'],
    keywords: ['component reusability', 'hooks patterns', 'SSR/SSG', 'state management', 'bundle optimization'],
    altTitles: ['React.js Developer', 'React Native Developer', 'Frontend Engineer (React)'],
    faqs: [
      { question: 'Do I need Next.js for a React Developer resume?', answer: 'Not mandatory, but increasingly expected for product roles. If you have SSR/SSG experience, call it out explicitly since many JDs specifically ask for it.' },
    ],
  },
  {
    slug: 'nodejs-developer',
    title: 'Node.js Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['Node.js', 'Express.js', 'REST APIs', 'MongoDB', 'Authentication (JWT/OAuth)', 'WebSockets', 'Docker', 'Unit Testing'],
    keywords: ['event-driven architecture', 'asynchronous programming', 'middleware', 'API rate limiting'],
    altTitles: ['Backend Developer (Node.js)', 'JavaScript Backend Developer', 'Express Developer'],
    faqs: [
      { question: 'What Node.js project works best on a fresher resume?', answer: 'Build one backend you can explain line by line: an Express API with JWT login, a MongoDB or PostgreSQL database, input validation and proper error handling. Add one real-time feature using WebSockets, such as chat or live notifications, because that shows you understand the event loop rather than just routing. Deploy it, put the GitHub link next to the project title, and write a README that lists the endpoints. In the bullet, name what you handled yourself, for example rate limiting or file uploads, instead of only writing \'built a REST API\'.' },
      { question: 'Should I list JavaScript and Node.js as separate skills?', answer: 'Yes. ATS filters often search for both terms, and recruiters read \'JavaScript\' as the language and \'Node.js\' as the runtime you build servers on. Group them sensibly: Languages (JavaScript, TypeScript), Backend (Node.js, Express.js), Databases (MongoDB, MySQL), Tools (Docker, Postman, Git). If you know async/await, Promises and streams well, mention them inside project bullets rather than in the skills list, where they look like padding. TypeScript is worth adding only if you have actually written a project in it.' },
    ],
  },
  {
    slug: 'android-developer',
    title: 'Android Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['Kotlin', 'Java', 'Android SDK', 'Jetpack Compose', 'MVVM Architecture', 'REST APIs', 'Room Database', 'Play Store Deployment'],
    keywords: ['mobile app architecture', 'Firebase', 'app performance', 'material design'],
    altTitles: ['Mobile App Developer', 'Kotlin Developer'],
    faqs: [
      { question: 'Is a Play Store link necessary on an Android Developer resume?', answer: 'It is not required, but a published app is one of the strongest proofs you can give as a fresher. Even a small utility, expense tracker or college event app shows you went through signing, release builds and store review. If you have not published, link the GitHub repository and add a short screen recording or APK in the README. Mention the architecture you used, such as MVVM with Room and Retrofit, so the reviewer can see you structured the code rather than writing everything inside one Activity.' },
      { question: 'Kotlin or Java: which should I lead with for Android roles?', answer: 'Lead with Kotlin. Google has called Android development Kotlin-first for years, and Jetpack Compose is Kotlin-only, so newer job descriptions usually ask for it. Keep Java on the resume if you know it, because many existing codebases still contain Java and some service-company roles test it. If your college projects were in Java, consider rewriting one in Kotlin with Compose; that single project lets you claim both honestly and gives you something concrete to discuss in the technical round.' },
    ],
  },
  {
    slug: 'ios-developer',
    title: 'iOS Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['Swift', 'SwiftUI', 'UIKit', 'Xcode', 'REST APIs', 'Core Data', 'MVVM Architecture', 'App Store Deployment'],
    keywords: ['mobile UI/UX', 'memory management', 'Combine framework', 'push notifications'],
    altTitles: ['Swift Developer', 'Mobile App Developer (iOS)'],
    faqs: [
      { question: 'Can I apply for iOS Developer roles without owning a Mac?', answer: 'Building iOS apps needs Xcode, which only runs on macOS, so you will need access to one somehow: a college lab, a friend\'s machine, or a cloud Mac service. Recruiters will not ask what you own, but they will expect real Swift projects. If access is limited, focus on one well-built SwiftUI app instead of several half-finished ones. On the resume, name the frameworks you used, such as SwiftUI, Core Data or URLSession, and link the code. A TestFlight or App Store link is a bonus, not a requirement.' },
      { question: 'Should I mention UIKit if I only learned SwiftUI?', answer: 'Only list what you have actually used. Many production apps still contain large amounts of UIKit, so interviewers may ask about view controllers, Auto Layout or the app lifecycle. If you have only SwiftUI experience, say so clearly and consider building one small screen in UIKit to understand how the two work together. In your project bullets, mention concrete topics like state management with @State and @ObservedObject, async networking, or offline storage, since these show depth better than a long list of framework names.' },
    ],
  },
  {
    slug: 'dotnet-developer',
    title: '.NET Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['C#', '.NET Core/ASP.NET', 'Entity Framework', 'SQL Server', 'REST APIs', 'Azure', 'Microservices', 'Unit Testing'],
    keywords: ['MVC architecture', 'LINQ', 'Web API', 'Blazor'],
    altTitles: ['C# Developer', 'ASP.NET Developer', '.NET Full Stack Developer'],
    faqs: [
      { question: 'Which .NET version should I write on my resume?', answer: 'Write the versions you actually worked with, for example \'.NET 6/8\' or \'ASP.NET Core\', instead of just \'.NET\'. Recruiters separate the older .NET Framework (common in maintenance projects) from modern cross-platform .NET, and some roles want one or the other. If you have worked on both, say so, because migration experience is useful. Pair it with the data layer you used, such as Entity Framework Core with SQL Server, and mention Web API if you built endpoints. Precise version names also help ATS keyword matching.' },
      { question: 'Do Azure certifications help a .NET fresher?', answer: 'They can help you stand out, because many .NET teams deploy on Azure. AZ-900 (Azure Fundamentals) is a reasonable starting point and AZ-204 (Developing Solutions for Azure) is more relevant to developers, though harder. A certificate does not replace a project, so pair it with something you deployed: an ASP.NET Core API on Azure App Service with a SQL database, for example. List certifications in their own section with the month earned, and only add ones you have actually passed.' },
    ],
  },
  {
    slug: 'php-developer',
    title: 'PHP Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['PHP', 'Laravel', 'MySQL', 'REST APIs', 'WordPress', 'Composer', 'MVC Architecture', 'Git'],
    keywords: ['CMS development', 'e-commerce platforms', 'API integration'],
    altTitles: ['Laravel Developer', 'WordPress Developer'],
    faqs: [
      { question: 'Should I list WordPress experience on a PHP Developer resume?', answer: 'Yes, but describe what you built, not just that you used it. Writing custom themes, plugins or WooCommerce changes in PHP is development work; installing a theme and adding pages is not. Many agencies and small businesses in India hire for WordPress, so it is useful experience, but keep Laravel or core PHP projects alongside it if you are targeting product or backend roles. A bullet such as \'built a custom plugin for booking forms with a MySQL table and admin page\' says far more than \'WordPress\'.' },
      { question: 'What Laravel skills do recruiters usually check?', answer: 'Expect questions on routing, controllers, Eloquent relationships, migrations, Blade templates, middleware and authentication. Queues, events and REST API resources come up for more backend-heavy roles. On the resume, show these through a project: for example, an inventory or e-commerce app with role-based login, migrations, seeded data and an API used by a frontend. Mention the PHP version and Composer, and link the repository. Avoid listing every package you have installed; mention only the ones you configured and can explain.' },
    ],
  },
  {
    slug: 'cpp-developer',
    title: 'C++ Developer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['C++', 'Data Structures & Algorithms', 'Multithreading', 'Memory Management', 'STL', 'Object-Oriented Design', 'Linux', 'Debugging (gdb)'],
    keywords: ['performance optimization', 'low-latency systems', 'embedded C++', 'design patterns'],
    altTitles: ['C/C++ Developer', 'Systems Programmer'],
    faqs: [
      { question: 'How do I show C++ skill beyond competitive programming?', answer: 'Competitive programming proves algorithm skill, and you should list it with your handle and rating if it is decent. But many C++ roles also want to see larger code: a small game engine, a file compressor, a multithreaded web server, a database index or a simulator. Projects like these let you discuss memory management, RAII, smart pointers, STL containers and debugging with gdb or Valgrind. Mention the C++ standard you used (C++17 or C++20) and the build system, such as CMake.' },
      { question: 'Which C++ topics should a fresher be ready to discuss?', answer: 'Interviewers commonly go deep on pointers and references, the difference between stack and heap, constructors and destructors, the rule of three/five, virtual functions and vtables, templates, and STL complexity. Systems-oriented roles add multithreading, mutexes, race conditions and Linux basics. Your resume should mention only what you can defend at this depth, because C++ interviews tend to follow up on every listed keyword. A short \'Core concepts\' line under skills, backed by a project that uses them, works better than a long list.' },
    ],
  },
  {
    slug: 'embedded-systems-engineer',
    title: 'Embedded Systems Engineer',
    category: 'Engineering',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['C/C++', 'Microcontrollers (ARM/AVR)', 'RTOS', 'Embedded Linux', 'I2C/SPI/UART', 'PCB Debugging', 'Firmware Development', 'IoT Protocols'],
    keywords: ['bare-metal programming', 'low-power design', 'device drivers'],
    altTitles: ['Firmware Engineer', 'IoT Engineer'],
    faqs: [
      { question: 'What should an ECE or EEE fresher put on an Embedded Systems resume?', answer: 'List the boards and microcontrollers you have actually programmed, such as STM32, ESP32, AVR or Arduino, and the protocols you implemented: I2C, SPI, UART, CAN. Describe each project by the problem it solved and the hardware involved, for example \'temperature logger on STM32 reading a sensor over I2C and storing data to SD card\'. Mention whether you wrote register-level code or used HAL libraries, and which tools you used for debugging, such as a logic analyser, oscilloscope or JTAG debugger.' },
      { question: 'Does Arduino experience count for embedded jobs?', answer: 'It counts as a start, and many engineers began there, but recruiters know Arduino hides much of the low-level work. To strengthen your profile, take one Arduino project further: move it to bare-metal C on the same AVR chip, add an RTOS such as FreeRTOS on an ESP32 or STM32, or write your own driver for a sensor. Be honest about which layer you worked at. A clear photo or video of the working hardware, linked from GitHub, also helps reviewers trust the project.' },
    ],
  },

  // ---------------- Data & AI ----------------
  {
    slug: 'data-analyst',
    title: 'Data Analyst',
    category: 'Data & AI',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['SQL', 'Excel', 'Python/R', 'Power BI/Tableau', 'Statistics', 'Data Cleaning', 'A/B Testing', 'Dashboarding'],
    keywords: ['data visualization', 'business insights', 'ETL basics', 'KPI reporting', 'data storytelling'],
    altTitles: ['Business Data Analyst', 'Reporting Analyst', 'Analytics Associate'],
    faqs: [
      { question: 'Is a Data Analyst resume different from a Data Scientist resume?', answer: 'Yes — Data Analyst resumes should emphasize SQL, dashboards and business insight delivery over machine learning; keep ML off it unless the JD explicitly blends the two roles.' },
    ],
  },
  {
    slug: 'data-scientist',
    title: 'Data Scientist',
    category: 'Data & AI',
    experienceLevels: '1 to 10+ years',
    skills: ['Python', 'Machine Learning', 'Statistics', 'SQL', 'Scikit-learn/TensorFlow', 'Feature Engineering', 'A/B Testing', 'Data Visualization'],
    keywords: ['predictive modeling', 'model deployment', 'deep learning', 'MLOps', 'experiment design'],
    altTitles: ['ML Data Scientist', 'Applied Scientist'],
    faqs: [
      { question: 'Should I list every ML algorithm I know?', answer: 'No — pick the 4-6 you have actually deployed or used on real datasets, and back each with a project outcome (accuracy gain, business metric moved), not a bare list.' },
    ],
  },
  {
    slug: 'data-engineer',
    title: 'Data Engineer',
    category: 'Data & AI',
    experienceLevels: '1 to 10+ years',
    skills: ['Python/Scala', 'SQL', 'Apache Spark', 'Airflow', 'ETL Pipelines', 'Data Warehousing', 'AWS/GCP', 'Kafka'],
    keywords: ['data pipeline architecture', 'batch and streaming processing', 'data modeling', 'Snowflake/Redshift'],
    altTitles: ['ETL Developer', 'Big Data Engineer'],
    faqs: [
      { question: 'How can a fresher show data engineering experience?', answer: 'Build an end-to-end pipeline on a public dataset: pull data from an API or files, clean and transform it with Python or Spark, load it into a warehouse such as PostgreSQL, BigQuery or Snowflake, and schedule it with Airflow. Add data quality checks and document the schema. On the resume, describe the flow in one bullet and the hardest problem in another, such as handling late or duplicate records. Many people move into this role from data analyst or backend roles, so related experience is worth describing.' },
      { question: 'Which data engineering tools should I list first?', answer: 'Put SQL and Python at the top, because nearly every data engineering role tests them. Then list the processing engine (Spark), orchestration (Airflow), the cloud you used (AWS, GCP or Azure) and any streaming tool such as Kafka. Group them so the reviewer can scan quickly. Do not list tools you only watched a tutorial on; interviewers often ask how a pipeline behaved when something failed. Data modelling terms like star schema, partitioning and incremental loads are worth mentioning inside project bullets.' },
    ],
  },
  {
    slug: 'machine-learning-engineer',
    title: 'Machine Learning Engineer',
    category: 'Data & AI',
    experienceLevels: '1 to 10+ years',
    skills: ['Python', 'TensorFlow/PyTorch', 'MLOps', 'Model Deployment', 'Docker/Kubernetes', 'Feature Stores', 'CI/CD for ML', 'Cloud ML Platforms'],
    keywords: ['model serving', 'model monitoring', 'scalable inference', 'ML pipelines'],
    altTitles: ['ML Engineer', 'Applied ML Engineer'],
    faqs: [
      { question: 'How is an ML Engineer resume different from a Data Scientist resume?', answer: 'An ML Engineer resume should focus on getting models into use: packaging a model behind an API, containerising it with Docker, setting up training pipelines, tracking experiments, monitoring predictions and retraining. A Data Scientist resume leans more toward analysis, experiments and modelling choices. If you are switching between the two, rewrite your project bullets to describe the engineering side, such as latency, reproducibility and deployment, rather than only model accuracy. Software engineering basics like testing and Git matter more here.' },
      { question: 'What ML project should I build to show deployment skills?', answer: 'Pick a simple model and spend your effort on the system around it. For example, train an image or text classifier, serve it with FastAPI, containerise it, deploy it to a cloud service, log requests, and add a basic drift or performance check. Track runs with MLflow or a similar tool and write a README explaining the architecture. On the resume, the bullet should mention the serving setup and tools, because that is what separates an ML Engineer project from a notebook.' },
    ],
  },
  {
    slug: 'ai-engineer',
    title: 'AI Engineer',
    category: 'Data & AI',
    experienceLevels: '1 to 10+ years',
    skills: ['Python', 'LLMs & Prompt Engineering', 'RAG Pipelines', 'Vector Databases', 'PyTorch/TensorFlow', 'API Integration', 'LangChain', 'Model Fine-tuning'],
    keywords: ['generative AI', 'agentic workflows', 'embeddings', 'AI application development'],
    altTitles: ['Generative AI Engineer', 'LLM Engineer'],
    faqs: [
      { question: 'How do I show GenAI experience without production deployment?', answer: 'List concrete built projects (RAG apps, agents, fine-tuned models) with the stack used and a measurable outcome — recruiters value hands-on GenAI projects highly right now even without enterprise-scale deployment.' },
    ],
  },
  {
    slug: 'business-intelligence-analyst',
    title: 'Business Intelligence Analyst',
    category: 'Data & AI',
    experienceLevels: '1 to 8+ years',
    skills: ['Power BI', 'SQL', 'DAX', 'Data Warehousing', 'Excel', 'Dashboard Design', 'ETL Tools', 'Stakeholder Reporting'],
    keywords: ['business reporting', 'self-service BI', 'data governance'],
    altTitles: ['BI Developer', 'Reporting Analyst'],
    faqs: [
      { question: 'How do I show Power BI dashboards on my resume?', answer: 'Resumes cannot show visuals, so link them. Publish one or two dashboards with Power BI\'s publish-to-web option for public data, or share screenshots in a portfolio or GitHub README. In the bullet, describe the business question the dashboard answered, the data sources, and the techniques used, such as DAX measures, data modelling with relationships, row-level security or scheduled refresh. Use a public dataset such as sales, cricket or government data rather than anything confidential from a past employer.' },
      { question: 'Is the Microsoft PL-300 certification useful for BI roles?', answer: 'PL-300 (Power BI Data Analyst) is directly related to the tool many BI job posts ask for, so it can help a fresher get noticed, particularly for roles that list Power BI by name. It shows you have covered data preparation, modelling, DAX and report building in a structured way. It works best alongside a published dashboard you can walk through in the interview. Strong SQL still matters, because most BI work begins with writing queries against a database or warehouse.' },
    ],
  },
  {
    slug: 'big-data-engineer',
    title: 'Big Data Engineer',
    category: 'Data & AI',
    experienceLevels: '2 to 10+ years',
    skills: ['Hadoop', 'Apache Spark', 'Hive', 'Kafka', 'Scala/Python', 'Data Lake Architecture', 'AWS EMR', 'NoSQL Databases'],
    keywords: ['distributed computing', 'batch processing', 'stream processing'],
    altTitles: ['Hadoop Developer', 'Spark Developer'],
    faqs: [
      { question: 'Can a fresher get a Big Data Engineer role?', answer: 'It is possible but less common, since this role often expects some experience with production data. Freshers usually enter through data engineer, ETL developer or analyst roles and grow into it. You can still prepare by learning Spark properly, including partitions, shuffles and joins, running it on a cloud cluster or locally with Docker, and processing a dataset large enough to need it. On the resume, describe the data volume honestly and explain what you tuned, rather than claiming \'big data\' for a small CSV.' },
      { question: 'Is Hadoop still worth listing on a resume?', answer: 'List it if you have used it, because some organisations still run Hadoop clusters and Hive tables, and the concepts behind HDFS and MapReduce help in interviews. Many newer stacks rely more on Spark, cloud object storage and table formats such as Delta Lake or Apache Iceberg, so do not make Hadoop the only thing on your profile. A good approach is to list Spark first, then Hive and HDFS, and mention the cloud service you ran it on, such as AWS EMR, Databricks or Dataproc.' },
    ],
  },
  {
    slug: 'nlp-engineer',
    title: 'NLP Engineer',
    category: 'Data & AI',
    experienceLevels: '1 to 8+ years',
    skills: ['Python', 'NLTK/spaCy', 'Transformers (BERT/GPT)', 'Text Classification', 'Named Entity Recognition', 'Hugging Face', 'Deep Learning', 'PyTorch'],
    keywords: ['language models', 'tokenization', 'sentiment analysis', 'text mining'],
    altTitles: ['Natural Language Processing Engineer', 'Computational Linguist'],
    faqs: [
      { question: 'What NLP projects stand out on a resume?', answer: 'Projects that go beyond a tutorial notebook. Fine-tune a transformer from Hugging Face on a specific task, compare it with a simple baseline like TF-IDF plus logistic regression, and explain the result. Indian-language work is a good differentiator: classification, transliteration or named entity recognition for Hindi, Tamil, Telugu or other languages using public datasets. Mention the evaluation metric you used, such as F1 score, and include error analysis in the README. Serving the model through a small API shows extra engineering depth.' },
      { question: 'Should I put LLM and prompt engineering skills on an NLP resume?', answer: 'Yes, if you have built something with them, because many NLP roles now include work with large language models. Be specific: retrieval-augmented generation, embeddings and vector search, fine-tuning with LoRA, or evaluation of model outputs. Keep classical NLP fundamentals as well, such as tokenisation, sequence labelling and text classification, because interviewers still test them. Avoid listing \'ChatGPT\' as a skill; describe instead what you built with an LLM API and how you measured whether it worked.' },
    ],
  },

  // ---------------- DevOps, Cloud & Infra ----------------
  {
    slug: 'devops-engineer',
    title: 'DevOps Engineer',
    category: 'DevOps & Cloud',
    experienceLevels: '1 to 10+ years',
    skills: ['CI/CD (Jenkins/GitHub Actions)', 'Docker & Kubernetes', 'Terraform', 'AWS/Azure/GCP', 'Linux Administration', 'Monitoring (Prometheus/Grafana)', 'Ansible', 'Shell Scripting'],
    keywords: ['infrastructure as code', 'container orchestration', 'automated deployments', 'incident response'],
    altTitles: ['Site Reliability Engineer', 'Cloud DevOps Engineer', 'Infrastructure Engineer'],
    faqs: [
      { question: 'What metrics matter most on a DevOps resume?', answer: 'Deployment frequency, reduction in deployment time/failures, uptime/SLA numbers, and infrastructure cost savings — DevOps resumes are judged on operational impact, not tool lists.' },
    ],
  },
  {
    slug: 'cloud-engineer-aws',
    title: 'Cloud Engineer (AWS)',
    category: 'DevOps & Cloud',
    experienceLevels: '1 to 10+ years',
    skills: ['AWS (EC2, S3, Lambda, VPC)', 'Terraform/CloudFormation', 'Docker & Kubernetes', 'CI/CD', 'IAM & Security', 'Networking', 'Cost Optimization', 'Monitoring & Logging'],
    keywords: ['cloud migration', 'serverless architecture', 'high availability design', 'AWS certification'],
    altTitles: ['AWS Cloud Engineer', 'Cloud Infrastructure Engineer'],
    faqs: [
      { question: 'Which AWS certification should a fresher start with?', answer: 'AWS Certified Cloud Practitioner covers the basics and is a gentle start. AWS Certified Solutions Architect Associate is the one more often mentioned in cloud job descriptions, because it covers networking, compute, storage and security design in more depth. Many freshers go straight to the Associate level with good preparation. Whichever you take, pair it with hands-on work, since interviewers ask practical questions. List the certification with its full name and date, and remember that AWS certifications expire after three years.' },
      { question: 'How do I describe AWS projects without job experience?', answer: 'Build something on the AWS Free Tier and describe the architecture. For example, host a web app on EC2 behind a load balancer in a custom VPC with public and private subnets, store files in S3, and write the whole setup in Terraform or CloudFormation. Or build a serverless API with Lambda, API Gateway and DynamoDB. In the bullet, name the services and one design decision, such as IAM least-privilege roles or cost controls. Remember to delete resources afterwards to avoid surprise bills.' },
    ],
  },
  {
    slug: 'site-reliability-engineer',
    title: 'Site Reliability Engineer',
    category: 'DevOps & Cloud',
    experienceLevels: '2 to 10+ years',
    skills: ['Kubernetes', 'Monitoring & Alerting', 'Incident Management', 'Terraform', 'On-call Practices', 'Load Balancing', 'Chaos Engineering', 'Python/Go Scripting'],
    keywords: ['SLIs/SLOs/error budgets', 'postmortems', 'system reliability', 'capacity planning'],
    altTitles: ['SRE', 'Production Engineer'],
    faqs: [
      { question: 'How do I move into SRE from development or support?', answer: 'SRE roles usually expect some experience, so most people arrive from software development, system administration, DevOps or production support. Rewrite your existing work in reliability terms: incidents you helped resolve, alerts you set up, scripts that removed manual toil, or performance problems you diagnosed. Learn the vocabulary of SLIs, SLOs and error budgets from Google\'s freely available SRE book. A home project with Kubernetes, Prometheus and Grafana, including alert rules and a written postmortem for a simulated outage, can fill gaps.' },
      { question: 'What does an SRE resume need that a DevOps resume might not?', answer: 'SRE resumes should show ownership of reliability, not just automation. Mention on-call participation, incident handling, root cause analysis, postmortems, capacity planning and defining service level objectives. Coding matters too, since many SRE teams expect you to write tools in Python or Go. If your current role mixes DevOps and SRE work, lead with the reliability parts. Describe incidents carefully: what broke, how you found it and what you changed to stop it happening again, without sharing confidential details.' },
    ],
  },
  {
    slug: 'kubernetes-engineer',
    title: 'Kubernetes Engineer',
    category: 'DevOps & Cloud',
    experienceLevels: '2 to 10+ years',
    skills: ['Kubernetes', 'Helm', 'Docker', 'Service Mesh (Istio)', 'CI/CD Pipelines', 'Cloud Platforms', 'Monitoring', 'GitOps (ArgoCD)'],
    keywords: ['container orchestration', 'cluster administration', 'autoscaling'],
    altTitles: ['Platform Engineer', 'Container Platform Engineer'],
    faqs: [
      { question: 'Are CKA or CKAD certifications worth it for Kubernetes roles?', answer: 'They are well recognised because they are hands-on exams taken in a live terminal, not multiple choice. CKA (Certified Kubernetes Administrator) suits platform and operations roles; CKAD (Certified Kubernetes Application Developer) suits developers deploying to clusters. CKS focuses on security and requires a valid CKA. If you hold one, list it near the top. If not, preparing for CKA is still a structured way to learn cluster setup, networking, storage and troubleshooting, which interviews cover.' },
      { question: 'How can I show Kubernetes experience without a production cluster?', answer: 'Run a cluster locally with kind, minikube or k3s, or use a free-credit managed cluster on a cloud provider. Deploy a multi-service app with Helm charts, set up ingress, configure resource limits and autoscaling, and manage it with GitOps using Argo CD. Add Prometheus monitoring and practise debugging failures, such as a CrashLoopBackOff pod. Describe the setup honestly on the resume as a personal or lab project, and keep the manifests on GitHub so reviewers can see real configuration.' },
    ],
  },
  {
    slug: 'system-administrator',
    title: 'System Administrator',
    category: 'DevOps & Cloud',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Linux/Windows Server Administration', 'Networking', 'Active Directory', 'Backup & Recovery', 'Shell Scripting', 'Virtualization (VMware)', 'Security Patching', 'Ticketing Systems'],
    keywords: ['server maintenance', 'uptime management', 'IT infrastructure support'],
    altTitles: ['IT System Administrator', 'Server Administrator'],
    faqs: [
      { question: 'Which certifications help a System Administrator fresher?', answer: 'Choose based on the environment you want to work in. For Linux, RHCSA (Red Hat Certified System Administrator) is practical and widely known. For Windows environments, Microsoft\'s administrator certifications or Active Directory experience matter more. CompTIA A+ or Network+ cover broad fundamentals. List certifications with their full names. Recruiters also value home-lab work: setting up a domain controller in VirtualBox, configuring DNS and DHCP, writing backup scripts or managing users and permissions on a Linux server.' },
      { question: 'How do I write System Administrator bullets that are not generic?', answer: 'Replace phrases like \'handled servers\' with the exact task and environment. For example: \'Maintained 20 Linux servers, applying monthly security patches and automating log rotation with Bash and cron\', or \'Created and managed Active Directory users and group policies for a 50-person office\'. Use your real numbers, not invented ones. Mention the ticketing tool you used, such as ServiceNow or Freshservice, and any reduction in repeated tickets after you fixed a root cause. Internship or college lab work counts if described honestly.' },
    ],
  },
  {
    slug: 'network-engineer',
    title: 'Network Engineer',
    category: 'DevOps & Cloud',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Routing & Switching', 'Cisco/Juniper', 'Firewalls', 'VPN', 'TCP/IP', 'Network Security', 'LAN/WAN Administration', 'Network Monitoring Tools'],
    keywords: ['CCNA/CCNP', 'network troubleshooting', 'network architecture'],
    altTitles: ['Network Administrator', 'Network Support Engineer'],
    faqs: [
      { question: 'Is CCNA required for Network Engineer jobs in India?', answer: 'It is not legally required, but CCNA is one of the most commonly requested certifications in network job postings, especially for freshers and support-level roles. It shows you understand IP addressing, subnetting, routing, switching, VLANs and basic security. If you have not passed it yet, you can write \'CCNA (preparing, expected Month Year)\', but only if that is true. Practical labs in Cisco Packet Tracer or GNS3 are worth mentioning, and you should be ready to subnet quickly in an interview.' },
      { question: 'What should a networking fresher list under projects?', answer: 'Lab topologies count as projects when described clearly. For example: \'Designed a three-branch office network in Packet Tracer with OSPF routing, VLANs, inter-VLAN routing and ACLs\', or \'Configured a site-to-site VPN between two virtual routers in GNS3\'. Mention the protocols and devices involved and what you tested. If you did an internship at an ISP or IT support company, list the equipment brands you worked on and the tasks you handled, such as cabling, switch configuration or monitoring with tools like PRTG or Zabbix.' },
    ],
  },

  // ---------------- QA & Security ----------------
  {
    slug: 'qa-engineer',
    title: 'QA Engineer',
    category: 'QA & Testing',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Manual Testing', 'Test Case Design', 'Selenium', 'API Testing (Postman)', 'Bug Tracking (JIRA)', 'Regression Testing', 'SQL', 'Agile/Scrum'],
    keywords: ['test planning', 'defect lifecycle', 'quality assurance process', 'test documentation'],
    altTitles: ['Software Tester', 'Quality Assurance Engineer'],
    faqs: [
      { question: 'Should QA resumes mention automation even for manual testing roles?', answer: 'A little exposure helps even in manual-heavy roles — mention any Selenium/Postman scripting you have done, since most companies are shifting toward hybrid manual+automation QA.' },
    ],
  },
  {
    slug: 'automation-test-engineer',
    title: 'Automation Test Engineer',
    category: 'QA & Testing',
    experienceLevels: '1 to 10+ years',
    skills: ['Selenium WebDriver', 'Java/Python', 'TestNG/JUnit', 'API Automation (RestAssured)', 'CI/CD Integration', 'Cucumber/BDD', 'Framework Design', 'Git'],
    keywords: ['test automation framework', 'continuous testing', 'cross-browser automation'],
    altTitles: ['SDET', 'Test Automation Engineer'],
    faqs: [
      { question: 'Which automation framework should I mention on my resume?', answer: 'Mention the stack you have actually built tests with, for example Selenium WebDriver with Java and TestNG, or Python with pytest. Playwright and Cypress appear more often in newer job descriptions, so learning one is useful. More important than the tool name is showing that you designed a framework: page object model, data-driven tests, reporting, and running the suite in a CI pipeline such as Jenkins or GitHub Actions. Link a public repository that tests a demo site so reviewers can see your code structure.' },
      { question: 'How do I move from manual testing to automation testing?', answer: 'Start by automating the regression cases you already run manually, since you know them well. Learn one programming language properly, usually Java or Python, before the tool. Then build a small framework and add API automation with RestAssured or Postman collections run through Newman. On the resume, keep your manual testing experience, because test design skill still matters, and add an \'Automation\' section describing what you automated and how often it runs. Avoid claiming coverage numbers you cannot back up.' },
    ],
  },
  {
    slug: 'manual-tester',
    title: 'Manual Tester',
    category: 'QA & Testing',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['Test Case Design', 'Functional Testing', 'Regression Testing', 'Bug Reporting', 'JIRA', 'Exploratory Testing', 'UAT Support', 'Test Documentation'],
    keywords: ['black-box testing', 'test cycles', 'defect tracking'],
    altTitles: ['QA Tester', 'Software Test Engineer'],
    faqs: [
      { question: 'Is ISTQB certification useful for a manual tester fresher?', answer: 'ISTQB Foundation Level is widely recognised in testing and gives you the standard vocabulary: test levels, test design techniques, defect lifecycle and test management. It can help a fresher\'s resume get noticed, especially for service-company and QA-specific roles. It does not prove practical skill on its own, so pair it with examples. Write test cases for a real public website or app, log defects with clear steps to reproduce, and include a sample in a portfolio or GitHub repository.' },
      { question: 'How can I show manual testing work without job experience?', answer: 'Pick a real app or website and test it properly. Write a short test plan, design test cases using boundary value analysis and equivalence partitioning, run them, and record bugs in a JIRA-style format with severity, priority, steps and screenshots. Crowdtesting platforms that pay for valid bugs can also give you real experience to describe. On the resume, mention the types of testing you did, such as functional, regression, exploratory or cross-browser, and the tools used. Clear writing in your bug reports matters a lot.' },
    ],
  },
  {
    slug: 'cybersecurity-analyst',
    title: 'Cybersecurity Analyst',
    category: 'QA & Testing',
    experienceLevels: '1 to 10+ years',
    skills: ['Vulnerability Assessment', 'SIEM Tools', 'Penetration Testing Basics', 'Network Security', 'Incident Response', 'Security Compliance', 'Firewalls/IDS/IPS', 'Risk Assessment'],
    keywords: ['threat detection', 'security auditing', 'CEH/Security+ certification'],
    altTitles: ['Information Security Analyst', 'SOC Analyst'],
    faqs: [
      { question: 'Which security certification should a fresher target?', answer: 'CompTIA Security+ is a common entry-level choice covering broad security fundamentals. CEH is well known among Indian recruiters and often appears in job posts. For hands-on credibility, practical certifications that involve labs, or a strong record on TryHackMe or Hack The Box, are worth showing. For SOC roles, learning a SIEM such as Splunk or Microsoft Sentinel matters. List only certifications you have earned, with the date, and add links to public profiles or write-ups that show your practical work.' },
      { question: 'How do I show SOC analyst skills without experience?', answer: 'Build a home lab: set up a SIEM such as Splunk Free, Wazuh or Elastic, send logs from a Windows and a Linux virtual machine, and write detection rules for things like brute-force logins or suspicious PowerShell. Document an investigation from alert to conclusion. Blue-team practice rooms on TryHackMe and CyberDefenders also give you material. On the resume, describe what you detected and how, and mention frameworks such as MITRE ATT&CK. Never test systems you do not have permission to test.' },
    ],
  },

  // ---------------- Design & Product ----------------
  {
    slug: 'ui-ux-designer',
    title: 'UI/UX Designer',
    category: 'Design & Product',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Figma', 'User Research', 'Wireframing & Prototyping', 'Design Systems', 'Usability Testing', 'Interaction Design', 'Adobe XD', 'Accessibility'],
    keywords: ['user-centered design', 'information architecture', 'visual design', 'design handoff'],
    altTitles: ['Product Designer', 'UX Researcher', 'Interaction Designer'],
    faqs: [
      { question: 'How important is a portfolio for a UI/UX resume?', answer: 'Essential — the resume should exist mainly to get recruiters to click through to your portfolio, which is where actual hiring decisions get made.' },
    ],
  },
  {
    slug: 'product-manager',
    title: 'Product Manager',
    category: 'Design & Product',
    experienceLevels: '2 to 12+ years',
    skills: ['Product Strategy', 'Roadmapping', 'User Research', 'A/B Testing', 'Stakeholder Management', 'Agile/Scrum', 'Data-Driven Decision Making', 'SQL Basics'],
    keywords: ['go-to-market strategy', 'product-market fit', 'feature prioritization', 'metrics ownership'],
    altTitles: ['Associate Product Manager', 'Technical Product Manager'],
    faqs: [
      { question: 'Can a fresher apply for Product Manager roles?', answer: 'Full Product Manager roles usually expect experience, but Associate Product Manager (APM) and product analyst roles are open to freshers and MBA graduates. To show product thinking without the title, describe moments where you decided what to build and why: a college app you shipped, a feature you pushed for in an internship, or user interviews you ran. Product case studies help too, such as a teardown of an app you use, with a problem statement, user research, proposed solution and success metrics.' },
      { question: 'What should Product Manager resume bullets focus on?', answer: 'Outcomes and decisions, not tasks. Instead of \'wrote PRDs and coordinated with engineering\', describe the problem, what you prioritised, and what changed for users or the business, using your real numbers. Mention how you used data, for example running an A/B test or analysing a funnel with SQL. Engineers and designers did the building, so use \'led\', \'drove\' or \'defined\' honestly and credit the team. For technical PM roles, add a line showing you understand the system, such as APIs or data pipelines.' },
    ],
  },
  {
    slug: 'product-designer',
    title: 'Product Designer',
    category: 'Design & Product',
    experienceLevels: '1 to 10+ years',
    skills: ['Figma', 'Design Systems', 'User Flows', 'Prototyping', 'Cross-functional Collaboration', 'Visual Design', 'Usability Testing', 'Motion Design'],
    keywords: ['end-to-end product design', 'design thinking', 'design critique'],
    altTitles: ['Senior Product Designer', 'UX/UI Product Designer'],
    faqs: [
      { question: 'What should a product design case study include?', answer: 'Show your thinking, not just final screens. A good case study covers the problem and who it affects, your research (interviews, surveys or competitor review), the options you explored, why you chose one, the final design, and what you learned or measured afterwards. Keep each case study short enough to read in a few minutes, with clear headings and annotated images. Two or three deep case studies in your portfolio are more convincing than many polished visuals with no explanation of the reasoning behind them.' },
      { question: 'Product Designer or UI/UX Designer: which title should I use?', answer: 'Match the title in the job description you are applying to, because recruiters and ATS filters search for it. In practice the titles overlap, but \'Product Designer\' posts often expect you to own a feature end to end and work closely with product managers and engineers, while some \'UI/UX\' posts focus more on screens and visuals. If your experience includes research, flows and shipping with developers, Product Designer fits. Keep a short summary line at the top that names both if you are open to either.' },
    ],
  },
  {
    slug: 'graphic-designer',
    title: 'Graphic Designer',
    category: 'Design & Product',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['Adobe Photoshop', 'Adobe Illustrator', 'Typography', 'Branding', 'Layout Design', 'Canva', 'Print & Digital Design', 'Color Theory'],
    keywords: ['visual identity', 'brand guidelines', 'marketing collateral design'],
    altTitles: ['Visual Designer', 'Creative Designer'],
    faqs: [
      { question: 'Should a Graphic Designer resume be creative or plain?', answer: 'Keep the resume itself clean and readable, because many companies run resumes through ATS software, which can struggle with heavy graphics, columns and text inside images. Show your creativity in the portfolio instead, and put the portfolio link at the top. A simple layout with good typography and spacing already signals design skill. If you want a visually rich resume for agencies, keep a plain text-based version for online job portals and use the designed one when emailing a person directly.' },
      { question: 'What should I include in a graphic design portfolio as a fresher?', answer: 'Include 8 to 12 of your best pieces across the types of work you want to be hired for: brand identity, social media creatives, posters, packaging or print layouts. Self-initiated work is fine; redesign a local business logo or create a campaign for a cause, and label it as a concept. For each piece, add one line about the brief and your approach. Behance, Dribbble or a simple personal site all work. Mention your tools, such as Illustrator, Photoshop, InDesign, Figma or Canva, on the resume.' },
    ],
  },

  // ---------------- Business & Management ----------------
  {
    slug: 'business-analyst',
    title: 'Business Analyst',
    category: 'Business & Management',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Requirement Gathering', 'SQL', 'Process Modeling (BPMN)', 'Stakeholder Management', 'Excel', 'Documentation (BRD/FRD)', 'Agile/Scrum', 'Data Analysis'],
    keywords: ['gap analysis', 'business process improvement', 'user stories', 'UAT coordination'],
    altTitles: ['IT Business Analyst', 'Functional Analyst'],
    faqs: [
      { question: 'How can a fresher show business analysis skills?', answer: 'Use projects that involve understanding a process and proposing a change. For example, map how your college handles admissions or a local shop manages inventory, document the current process in a BPMN diagram, identify problems, and write a short requirements document with user stories and acceptance criteria. Add SQL or Excel analysis to back up your recommendations. On the resume, name the documents you produced, such as BRD, FRD or user stories, and the tools you used, such as JIRA, Visio or Lucidchart.' },
      { question: 'Does a Business Analyst need technical skills like SQL?', answer: 'For IT business analyst roles, basic SQL is commonly expected, because you will often check data, validate requirements or support testing. You do not need to code like a developer, but you should be able to write joins, filters and aggregations. Excel skills such as pivot tables and lookups are useful in almost every BA role. Certifications like IIBA\'s ECBA can help freshers show structured knowledge. On your resume, connect technical skills to outcomes, for example a report that changed a decision.' },
    ],
  },
  {
    slug: 'project-manager',
    title: 'Project Manager',
    category: 'Business & Management',
    experienceLevels: '3 to 15+ years',
    skills: ['Project Planning', 'Agile/Scrum', 'Risk Management', 'Budget Management', 'Stakeholder Communication', 'JIRA/MS Project', 'Team Leadership', 'Vendor Management'],
    keywords: ['project delivery', 'PMP methodology', 'cross-functional coordination', 'timeline management'],
    altTitles: ['IT Project Manager', 'Technical Project Manager'],
    faqs: [
      { question: 'Should I get PMP before applying for Project Manager roles?', answer: 'PMP has an experience requirement, usually around three years of leading projects with a four-year degree, so it is not an option for most freshers. CAPM (Certified Associate in Project Management) from PMI has no experience requirement and is a reasonable early step. Agile certifications such as CSM or PSM are also common in IT. Remember that Project Manager roles are rarely entry-level; many people start as project coordinators, analysts or engineers and move up. Certifications support experience rather than replace it.' },
      { question: 'How should a Project Manager describe projects on a resume?', answer: 'For each project, give the scope in a few words, the team size, the methodology (Agile, Waterfall or hybrid) and the result: delivered on schedule, within budget, or what changed for the client. Mention how you handled a specific risk or conflict, because that is what interviewers probe. Name the tools you used for planning and tracking, such as JIRA, MS Project or Smartsheet. Use your real figures and avoid confidential client details; describe the client\'s industry instead of naming them.' },
    ],
  },
  {
    slug: 'operations-manager',
    title: 'Operations Manager',
    category: 'Business & Management',
    experienceLevels: '4 to 15+ years',
    skills: ['Process Optimization', 'Team Management', 'Vendor Management', 'Budgeting', 'KPI Tracking', 'SOP Development', 'Cross-functional Coordination', 'Data-Driven Reporting'],
    keywords: ['operational efficiency', 'process improvement', 'resource planning'],
    altTitles: ['Business Operations Manager', 'Operations Lead'],
    faqs: [
      { question: 'What achievements should an Operations Manager resume highlight?', answer: 'Improvements you led to how work gets done: shorter turnaround times, fewer errors, lower costs, better on-time delivery, or less rework. State the before and after with your own real figures, and explain what you changed, such as a new SOP, a scheduling system or a vendor switch. Team leadership matters too, so mention the size of the team you managed and how you trained or retained people. Name the systems you worked with, such as an ERP, warehouse system or Excel-based MIS reports.' },
      { question: 'Is Lean Six Sigma certification useful for operations roles?', answer: 'It is commonly mentioned in operations, manufacturing, logistics and shared-services job descriptions, so a Green Belt can strengthen your profile. It shows you know structured problem solving such as DMAIC, root cause analysis and process mapping. The certificate carries more weight when you can describe a project where you used it, ideally with a measured result. Check that the certifying body is recognised before paying for a course. List it with the issuing organisation and year, along with any project completed.' },
    ],
  },
  {
    slug: 'program-manager',
    title: 'Program Manager',
    category: 'Business & Management',
    experienceLevels: '5 to 15+ years',
    skills: ['Program Strategy', 'Cross-team Coordination', 'Risk & Dependency Management', 'Roadmap Planning', 'Executive Communication', 'Budget Oversight', 'Agile at Scale', 'Stakeholder Alignment'],
    keywords: ['multi-team delivery', 'portfolio management', 'program governance'],
    altTitles: ['Technical Program Manager', 'Senior Program Manager'],
    faqs: [
      { question: 'How is a Program Manager resume different from a Project Manager resume?', answer: 'A program manager coordinates several related projects toward a larger goal, so the resume should show breadth: multiple teams, dependencies between them, roadmaps over longer periods, and communication with senior leadership. Project manager resumes usually focus on delivering one project to scope, time and budget. Describe how you aligned teams with different priorities, managed cross-team risks and reported progress to leadership. Technical Program Manager roles also expect you to understand system architecture well enough to discuss trade-offs with engineers.' },
      { question: 'What does \'stakeholder alignment\' look like as a resume bullet?', answer: 'Make it concrete. Instead of \'aligned stakeholders\', describe the situation: \'Brought product, engineering and compliance teams to agreement on a revised launch plan after a regulatory change, keeping the release within the quarter\'. Name who was involved by function, what the disagreement or dependency was, and what the result was. Interviewers often ask for an example of influencing without authority, so choose bullets you can expand into a story with clear actions and a clear outcome.' },
    ],
  },
  {
    slug: 'scrum-master',
    title: 'Scrum Master',
    category: 'Business & Management',
    experienceLevels: '2 to 10+ years',
    skills: ['Scrum Framework', 'Sprint Planning', 'Agile Coaching', 'JIRA/Confluence', 'Impediment Removal', 'Stakeholder Facilitation', 'Team Velocity Tracking', 'Retrospectives'],
    keywords: ['agile transformation', 'servant leadership', 'ceremony facilitation'],
    altTitles: ['Agile Coach', 'Delivery Lead'],
    faqs: [
      { question: 'Should I get CSM or PSM certification as a Scrum Master?', answer: 'Both are widely recognised. CSM (Certified ScrumMaster, from Scrum Alliance) includes a mandatory course and requires renewal. PSM I (Professional Scrum Master, from Scrum.org) is an online assessment without a mandatory course, and the certificate does not expire. Recruiters in India generally accept either, and many job posts list them together. The certificate alone rarely gets someone hired as a Scrum Master without team experience, so many people take on the role inside their current team before applying elsewhere.' },
      { question: 'What should Scrum Master resume bullets show?', answer: 'Show how the team improved because of your work, not just which ceremonies you ran. Examples: removing a recurring blocker between two teams, introducing a definition of done that reduced work returning from testing, or helping a new team settle into a steady sprint rhythm. Use your real numbers where you have them, such as more predictable velocity or fewer carried-over stories. Mention the tools you used, such as JIRA and Confluence, and any experience with scaled frameworks such as SAFe.' },
    ],
  },
  {
    slug: 'management-trainee',
    title: 'Management Trainee',
    category: 'Business & Management',
    experienceLevels: 'Fresher / MBA Graduate',
    skills: ['Business Communication', 'Data Analysis (Excel)', 'Project Coordination', 'Problem Solving', 'MS Office', 'Presentation Skills', 'Teamwork', 'Time Management'],
    keywords: ['cross-functional rotation', 'leadership potential', 'analytical thinking'],
    altTitles: ['Graduate Trainee', 'MT Program Associate'],
    faqs: [
      { question: 'What do companies look for in a Management Trainee resume?', answer: 'Management trainee programmes rotate you through departments, so recruiters look for adaptability, communication and evidence that you can take responsibility. Show leadership in college clubs, fests or societies with what you actually organised or managed. Add internships and live projects with a clear result. Basic analytical skill matters too, such as Excel analysis or a market survey you ran. Keep it to one page, put your degree and institution near the top, and mention languages you speak if the role involves field work.' },
      { question: 'Is a Management Trainee role only for MBA graduates?', answer: 'No. Many companies run management trainee or graduate trainee programmes for BBA, B.Com, B.Tech and other graduates, while some programmes are specifically for MBA or PGDM graduates. Read each posting\'s eligibility carefully, including any CGPA cut-off or year-of-passing rule. If you are a non-MBA graduate, emphasise internships, leadership roles and any business-related coursework or certifications. Tailor your summary line to the function the programme leans toward, such as sales, operations, HR or finance.' },
    ],
  },

  // ---------------- Sales & Marketing ----------------
  {
    slug: 'digital-marketing-executive',
    title: 'Digital Marketing Executive',
    category: 'Sales & Marketing',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['SEO', 'Google Ads', 'Social Media Marketing', 'Google Analytics', 'Content Marketing', 'Email Marketing', 'Meta Ads Manager', 'A/B Testing'],
    keywords: ['campaign management', 'lead generation', 'conversion rate optimization', 'performance marketing'],
    altTitles: ['Digital Marketing Specialist', 'Performance Marketing Executive'],
    faqs: [
      { question: 'Which digital marketing certifications are worth adding?', answer: 'Free certifications from Google Skillshop (Google Ads, Google Analytics), Meta Blueprint and HubSpot Academy are commonly listed by freshers and cost nothing, so they are worth doing. They show baseline knowledge, but recruiters care more about whether you have run something. List certifications in a separate section with the month earned, keep only relevant ones, and do not let them push your projects or internship results lower on the page. Paid courses are optional; practical results matter more.' },
      { question: 'How can I show digital marketing results without a job?', answer: 'Run a small real campaign. Grow an Instagram page for a hobby or local business, run a small Google or Meta ad with your own budget, set up Google Analytics on a blog, or help a friend\'s shop with SEO. Track the numbers and write down what you tested and what changed. On the resume, describe the channel, your action and the real result, such as followers gained, enquiries received or cost per lead. Small, honest numbers are better than vague claims about \'managing campaigns\'.' },
    ],
  },
  {
    slug: 'seo-specialist',
    title: 'SEO Specialist',
    category: 'Sales & Marketing',
    experienceLevels: '1 to 8+ years',
    skills: ['On-page & Off-page SEO', 'Keyword Research', 'Google Search Console', 'Technical SEO', 'Link Building', 'Content Strategy', 'SEMrush/Ahrefs', 'Google Analytics'],
    keywords: ['organic traffic growth', 'search rankings', 'site audits', 'core web vitals'],
    altTitles: ['SEO Analyst', 'SEO Executive'],
    faqs: [
      { question: 'How do I prove SEO skills as a beginner?', answer: 'Start your own website or blog on a niche topic and grow it. That lets you show keyword research, on-page optimisation, internal linking, technical fixes and content planning on a site you control. Share Google Search Console screenshots of impressions and clicks over time in a portfolio. You can also offer a free audit to a local business and document the issues you found and fixed. On the resume, name the tools you used, such as Search Console, GA4, Screaming Frog, Ahrefs or SEMrush.' },
      { question: 'Should an SEO resume include technical SEO skills?', answer: 'Yes, because many SEO roles expect more than content and backlinks. Technical SEO covers crawling and indexing, sitemaps, robots.txt, canonical tags, structured data, site speed and Core Web Vitals, and mobile usability. You do not need to be a developer, but understanding basic HTML and how JavaScript-heavy sites are rendered helps. Mention specific technical issues you diagnosed and fixed, and how you checked the result, for example by confirming pages moved from \'excluded\' to \'indexed\' in Search Console.' },
    ],
  },
  {
    slug: 'content-writer',
    title: 'Content Writer',
    category: 'Sales & Marketing',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['Content Writing', 'SEO Writing', 'Editing & Proofreading', 'Research', 'Content Strategy', 'CMS (WordPress)', 'Copywriting', 'Storytelling'],
    keywords: ['blog writing', 'brand voice', 'content calendar', 'audience engagement'],
    altTitles: ['SEO Content Writer', 'Copywriter'],
    faqs: [
      { question: 'How many writing samples should a Content Writer share?', answer: 'Three to six strong samples are usually enough, chosen to match the job: blog posts for content marketing roles, product descriptions for e-commerce, or technical articles for SaaS companies. Put them in one place, such as a Google Drive folder, a personal website or a platform like Medium, and add the link at the top of your resume. If you have no published work, write samples on topics in the industry you are applying to. Proofread carefully, because errors in samples cost more than having fewer samples.' },
      { question: 'Should a Content Writer resume mention SEO?', answer: 'Yes, if you understand it, because many content writing jobs in India involve writing for search. Mention practical skills: researching keywords, writing titles and meta descriptions, structuring articles with headings, and linking internally. Name tools you have used, such as Google Search Console, Ahrefs, SEMrush or Surfer. If an article you wrote ranked or drew traffic, say so using real figures. Also mention the content management systems you have published in, such as WordPress, and any editing or style guides you followed.' },
    ],
  },
  {
    slug: 'social-media-manager',
    title: 'Social Media Manager',
    category: 'Sales & Marketing',
    experienceLevels: '1 to 8+ years',
    skills: ['Content Calendar Planning', 'Instagram/LinkedIn/X Strategy', 'Analytics & Reporting', 'Community Management', 'Paid Social Ads', 'Canva/CapCut', 'Influencer Collaboration', 'Brand Voice'],
    keywords: ['engagement growth', 'social listening', 'campaign performance'],
    altTitles: ['Social Media Executive', 'Community Manager'],
    faqs: [
      { question: 'What should a Social Media Manager include besides a resume?', answer: 'Links to accounts you have managed or grown, with your role made clear. If that work belongs to a client, prepare screenshots of content and analytics with any private details hidden, and get permission where needed. A short portfolio deck showing a content calendar, a few posts or reels, and the reasoning behind a campaign is useful in interviews. On the resume, mention which platforms you know well, such as Instagram, LinkedIn, X or YouTube, and tools like Meta Business Suite, Buffer, Canva or CapCut.' },
      { question: 'Which social media metrics should I mention on my resume?', answer: 'Choose metrics that match the goal of the account. For brand awareness, use reach and follower growth; for engagement, use engagement rate, saves and shares; for performance campaigns, use clicks, leads or sales from social. Always give context, such as the time period and starting point, and use your own real figures. Explain what you did to cause the change, such as switching to reels, posting at different times or working with creators. Vanity numbers without context are easy for interviewers to question.' },
    ],
  },
  {
    slug: 'sales-executive',
    title: 'Sales Executive',
    category: 'Sales & Marketing',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Lead Generation', 'CRM (Salesforce/Zoho)', 'Client Relationship Management', 'Negotiation', 'Sales Pipeline Management', 'Cold Calling', 'Target Achievement', 'Product Demos'],
    keywords: ['revenue growth', 'B2B/B2C sales', 'quota attainment', 'account management'],
    altTitles: ['Business Development Executive', 'Inside Sales Executive'],
    faqs: [
      { question: 'How can a fresher with no sales experience apply for sales roles?', answer: 'Highlight anything that involved persuading people or hitting a target. Examples include raising sponsorship for a college fest, selling tickets, running a small online business, part-time retail work, or volunteering for fundraising. Describe what you did and what you achieved, using real figures. Mention languages you speak, because regional language ability matters in many field and inside sales roles. Show comfort with phone calls and basic CRM or Excel use. A short summary line saying which kind of sales you are targeting helps recruiters.' },
      { question: 'Should I show targets and quota achievement on a sales resume?', answer: 'Yes, because sales hiring managers look for evidence that you meet targets. Write it clearly: the target, what you achieved and over what period, for example \'achieved 110% of quarterly revenue target\', but only with your real figures. If you won an award or ranked in the top group of your team, add it. Mention the type of selling (B2B or B2C, field or inside sales), the product, and the CRM you used, such as Salesforce, Zoho or LeadSquared. Avoid sharing confidential client names.' },
    ],
  },
  {
    slug: 'marketing-manager',
    title: 'Marketing Manager',
    category: 'Sales & Marketing',
    experienceLevels: '4 to 15+ years',
    skills: ['Marketing Strategy', 'Brand Management', 'Budget Planning', 'Campaign Management', 'Team Leadership', 'Market Research', 'Digital & Offline Marketing', 'P&L Ownership'],
    keywords: ['go-to-market planning', 'brand growth', 'ROI-driven marketing'],
    altTitles: ['Brand Manager', 'Growth Marketing Manager'],
    faqs: [
      { question: 'What should a Marketing Manager resume prove?', answer: 'That you can plan and run marketing that moves business results, and lead people while doing it. Show campaigns or launches you owned, the budget you handled, the channels you used and the outcome, such as leads, revenue, market share or brand awareness, using real figures. Mention the size of the team or agencies you managed. Senior hiring managers also look for strategic thinking: how you chose a target segment, positioned a product, or shifted budget between channels based on data.' },
      { question: 'How do I move from a marketing executive role to manager?', answer: 'Start taking ownership of outcomes in your current role, not just tasks: lead a campaign end to end, manage a budget, brief an agency or mentor a junior colleague. Then describe those experiences on your resume with the decisions you made and the results. Broaden beyond one channel, since manager roles expect you to plan across digital and offline marketing. Learning to read a P&L and to explain marketing return in business terms helps you move into conversations about strategy and budgets.' },
    ],
  },

  // ---------------- Finance & Accounting ----------------
  {
    slug: 'financial-analyst',
    title: 'Financial Analyst',
    category: 'Finance & Accounting',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Financial Modeling', 'Excel (Advanced)', 'Variance Analysis', 'Budgeting & Forecasting', 'Valuation', 'Financial Reporting', 'SAP/Oracle', 'PowerPoint'],
    keywords: ['P&L analysis', 'financial planning', 'investment analysis'],
    altTitles: ['FP&A Analyst', 'Finance Associate'],
    faqs: [
      { question: 'Which certifications help a fresher become a Financial Analyst?', answer: 'The CFA programme is well respected for investment and analysis roles, and passing CFA Level I already helps a fresher\'s profile. FRM suits risk roles. Shorter courses in financial modelling and valuation can add practical skill, but check that the provider is credible. Strong Excel skill matters in almost every financial analyst role, including lookups, pivot tables, scenario analysis and clear model structure. List exam levels passed with the date, and write \'Level II candidate\' only if you are registered.' },
      { question: 'How can I show financial modelling skills on my resume?', answer: 'Build a three-statement model of a listed Indian company from its annual report: income statement, balance sheet and cash flow, linked together, with a DCF valuation and sensitivity table. Keep it clean, with inputs separated from calculations and clearly labelled assumptions. Mention it as a project on your resume and be ready to walk an interviewer through it. Equity research reports from college clubs or case competitions are also good evidence. Add the tools you know, such as Excel, Bloomberg, Capitaline or Power BI.' },
    ],
  },
  {
    slug: 'chartered-accountant',
    title: 'Chartered Accountant',
    category: 'Finance & Accounting',
    experienceLevels: 'Fresher (Newly Qualified) to 15+ years',
    skills: ['Financial Reporting', 'Taxation (GST/Income Tax)', 'Auditing', 'IND AS/IFRS', 'Statutory Compliance', 'Tally/SAP', 'Financial Analysis', 'Regulatory Filings'],
    keywords: ['statutory audit', 'tax planning', 'compliance management', 'CA qualification'],
    altTitles: ['CA', 'Finance Manager (CA)'],
    faqs: [
      { question: 'How should a newly qualified CA present articleship on a resume?', answer: 'Treat articleship as real work experience, because it is. List the firm, the period, and the types of assignments: statutory audit, internal audit, tax audit, GST compliance, income tax returns or company law work. Mention the industries of the clients you audited, such as manufacturing, banking or NBFCs, without naming confidential clients if the firm prefers. Add a bullet on something specific you handled, such as preparing audit working papers or reconciliations. Mention your CA final attempt and exam ranks only if they help.' },
      { question: 'What skills do employers look for in a CA resume beyond qualification?', answer: 'Practical knowledge of Ind AS, GST, income tax and the Companies Act, along with accounting software such as Tally or SAP. Industry roles often value Excel modelling, MIS reporting and data tools such as Power BI. Communication matters because CAs often explain numbers to non-finance colleagues. If you are moving from audit to industry, rewrite bullets to show business understanding, such as cost analysis or process improvements you recommended, rather than only compliance work.' },
    ],
  },
  {
    slug: 'accountant',
    title: 'Accountant',
    category: 'Finance & Accounting',
    experienceLevels: 'Fresher to 10+ years',
    skills: ['Bookkeeping', 'Tally/QuickBooks', 'GST Filing', 'Accounts Payable/Receivable', 'Bank Reconciliation', 'MS Excel', 'Financial Statements', 'Payroll Processing'],
    keywords: ['general ledger management', 'invoice processing', 'month-end closing'],
    altTitles: ['Accounts Executive', 'Senior Accountant'],
    faqs: [
      { question: 'Is a Tally certificate useful for an Accountant resume?', answer: 'It helps, especially for small and mid-sized businesses where Tally Prime is widely used. Recruiters care most that you can actually record entries, manage ledgers, do bank reconciliation and prepare GST returns in the software. List the software you know, including Tally Prime, Zoho Books, QuickBooks or SAP, and the tasks you performed in each. If you completed a GST practitioner course or have hands-on experience filing GSTR-1 and GSTR-3B, mention it separately, since it is often a key part of the job.' },
      { question: 'How can a B.Com fresher get an Accountant job?', answer: 'Get practical experience early. Work with a local CA firm, even part-time, to learn bookkeeping, GST filing and TDS entries. On the resume, list the exact tasks you did, such as voucher entry, invoice processing, bank reconciliation or preparing trial balances. Strong Excel skills such as VLOOKUP or XLOOKUP and pivot tables stand out. Mention if you are pursuing CA, CMA or another qualification, with the level cleared. Keep the resume to one page and mention languages known if the role involves dealing with local vendors.' },
    ],
  },
  {
    slug: 'investment-banking-analyst',
    title: 'Investment Banking Analyst',
    category: 'Finance & Accounting',
    experienceLevels: 'Fresher to 5+ years',
    skills: ['Financial Modeling', 'Valuation (DCF, Comps)', 'Pitch Book Preparation', 'Excel & PowerPoint', 'M&A Analysis', 'Due Diligence', 'Market Research', 'Deal Structuring'],
    keywords: ['equity research', 'mergers & acquisitions', 'capital markets'],
    altTitles: ['IB Analyst', 'Equity Research Analyst'],
    faqs: [
      { question: 'What do investment banking recruiters look for in a fresher resume?', answer: 'Academic strength, analytical skill and genuine interest in finance. Show financial modelling and valuation through projects: a DCF and comparable companies analysis of a listed company, or a mock M&A pitch. Finance club roles, case competition results and internships in finance count. CFA Level I or similar exam progress helps. Keep the resume to one page, tightly formatted, with achievements in clear bullets. Attention to detail is tested from the resume itself, so any typo or alignment error can hurt.' },
      { question: 'Should I include deal experience from an internship?', answer: 'Yes, but respect confidentiality. Describe deals by type, sector and your role rather than by client name, for example \'supported a sell-side process for a mid-sized Indian pharma company: built trading comparables and drafted sections of the information memorandum\'. Mention the analysis you did yourself, such as building parts of a model or doing industry research. Be prepared to explain every number and assumption in detail, because interviewers often pick one bullet and go deep into it.' },
    ],
  },
  {
    slug: 'finance-manager',
    title: 'Finance Manager',
    category: 'Finance & Accounting',
    experienceLevels: '5 to 15+ years',
    skills: ['Financial Planning & Analysis', 'Budgeting', 'Team Leadership', 'Regulatory Compliance', 'Cash Flow Management', 'ERP Systems', 'Stakeholder Reporting', 'Risk Management'],
    keywords: ['P&L ownership', 'cost control', 'financial strategy'],
    altTitles: ['Senior Finance Manager', 'Finance Controller'],
    faqs: [
      { question: 'What should a Finance Manager resume highlight?', answer: 'Leadership of the finance function and impact on the business. Mention the scope you owned, such as budgeting, monthly closing, audits, treasury or compliance, and the size of the team. Show results using real figures: faster month-end close, better cash flow, cost savings, or a clean audit. Name ERP systems you have worked in, such as SAP, Oracle or Microsoft Dynamics. Senior hiring managers also look for partnership with business heads, so describe a decision where your analysis made a difference.' },
      { question: 'Do I need CA or MBA to become a Finance Manager?', answer: 'Many Finance Manager roles in India ask for a CA, CMA, or an MBA in Finance, but requirements vary by company and industry. Experience often matters as much as the qualification, particularly in areas like budgeting, compliance and team management. If you do not have one of these qualifications, show depth of experience and consider certifications in areas like financial planning or ERP systems. Read each job posting carefully, since some roles state the qualification as essential and others only prefer it.' },
    ],
  },

  // ---------------- HR ----------------
  {
    slug: 'hr-executive',
    title: 'HR Executive',
    category: 'Human Resources',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['Recruitment Coordination', 'Onboarding', 'HRMS Tools', 'Employee Engagement', 'Payroll Coordination', 'HR Policies', 'Exit Formalities', 'MS Excel'],
    keywords: ['employee lifecycle management', 'HR operations', 'compliance documentation'],
    altTitles: ['HR Generalist', 'HR Coordinator'],
    faqs: [
      { question: 'What should an HR fresher write on their resume?', answer: 'Focus on your HR internship or live project and the specific tasks you did: screening resumes, scheduling interviews, preparing offer letters, onboarding new joiners, maintaining employee records or organising engagement activities. Mention HR software you have used, such as Keka, Darwinbox, Zoho People or an ATS. Show awareness of basic labour law topics such as PF, ESI and gratuity if you have studied them. College roles involving event coordination or people management also show useful skills for HR work.' },
      { question: 'Which skills help an HR Executive resume stand out?', answer: 'Excel skill is often underestimated in HR: maintaining trackers, attendance data, headcount reports and basic HR analytics. Clear written communication matters for policies, offer letters and emails. Knowledge of payroll processes and statutory compliance is useful in many roles. If you have handled recruitment, mention the roles you hired for and the sources you used, such as Naukri, LinkedIn or referrals. Keep bullets factual and mention confidentiality where relevant, since HR handles sensitive employee data.' },
    ],
  },
  {
    slug: 'talent-acquisition-specialist',
    title: 'Talent Acquisition Specialist',
    category: 'Human Resources',
    experienceLevels: '1 to 10+ years',
    skills: ['Sourcing (LinkedIn/Naukri)', 'ATS Tools', 'Interview Coordination', 'Employer Branding', 'Stakeholder Management', 'Offer Negotiation', 'Bulk/Volume Hiring', 'Diversity Hiring'],
    keywords: ['candidate pipeline management', 'end-to-end recruitment', 'talent sourcing strategy'],
    altTitles: ['Technical Recruiter', 'Talent Acquisition Partner'],
    faqs: [
      { question: 'What metrics should a recruiter resume include?', answer: 'Recruiting work is measurable, so use your real figures: number of roles closed in a period, time-to-fill, offer acceptance rate, or how many hires came from a sourcing channel you built. Mention the type of hiring you did, such as tech, non-tech, campus, lateral or volume hiring, because these are different skills. Name the tools you used, including job portals like Naukri and LinkedIn Recruiter and ATS platforms. Avoid confidential candidate or client details.' },
      { question: 'How can I move into technical recruiting without a tech background?', answer: 'Learn enough to understand the roles you hire for: the difference between frontend and backend, what common languages and frameworks are used for, and how to read a GitHub profile at a basic level. Practise Boolean search strings on LinkedIn and job portals. On the resume, highlight any tech roles you have helped fill and the skills you screened for. Mention how you worked with hiring managers to define requirements, since a good intake conversation is a big part of technical recruiting.' },
    ],
  },
  {
    slug: 'hr-manager',
    title: 'HR Manager',
    category: 'Human Resources',
    experienceLevels: '5 to 15+ years',
    skills: ['HR Strategy', 'Performance Management', 'Employee Relations', 'Compensation & Benefits', 'Policy Development', 'HR Analytics', 'Compliance', 'Team Leadership'],
    keywords: ['talent management', 'organizational development', 'HR business partnering'],
    altTitles: ['HR Business Partner', 'Senior HR Manager'],
    faqs: [
      { question: 'What should an HR Manager resume show beyond HR operations?', answer: 'Strategic impact on the organisation. Describe policies or programmes you designed and their results: improved retention, a new performance management system, a compensation review, or a culture initiative, using real figures. Mention the employee population you supported and the size of your HR team. Show experience with employee relations cases, compliance and audits. HR business partner roles also look for evidence that you understood business goals and advised leadership on people decisions, such as restructuring or hiring plans.' },
      { question: 'Does HR analytics experience matter for HR Manager roles?', answer: 'It increasingly does. HR managers are often expected to use data on attrition, hiring, engagement and performance to support decisions. You do not need to be a data scientist, but you should be comfortable with Excel, HRMS reports and dashboards, and able to explain what the numbers mean. If you built an attrition analysis or headcount dashboard, mention it and the decision it supported. Certifications in HR analytics or courses from recognised institutes can help if you are building this skill.' },
    ],
  },

  // ---------------- Operations & Support ----------------
  {
    slug: 'customer-support-executive',
    title: 'Customer Support Executive',
    category: 'Operations & Support',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['Customer Communication', 'CRM Tools (Zendesk/Freshdesk)', 'Problem Resolution', 'Ticket Management', 'Product Knowledge', 'Multitasking', 'Email/Chat Support', 'SLA Adherence'],
    keywords: ['customer satisfaction (CSAT)', 'first response time', 'escalation handling'],
    altTitles: ['Customer Service Associate', 'Support Specialist'],
    faqs: [
      { question: 'How do I write a Customer Support resume with no experience?', answer: 'Highlight communication skills and any experience helping people. Part-time retail, call centre work, college help desks, tutoring or volunteering all count. List the languages you speak and write, since many support roles need English plus regional languages such as Hindi, Tamil, Telugu or Kannada. Mention typing speed if it is good, and comfort with tools like email, chat and basic computer use. If you know a helpdesk tool such as Zendesk or Freshdesk from a course or internship, add it.' },
      { question: 'Which customer support metrics should I mention?', answer: 'Use the metrics your team measured you on, with your real figures: CSAT (customer satisfaction score), first response time, average handling time, resolution rate, or tickets handled per day. Explain anything you did that improved them, such as writing help articles or suggesting a process change that reduced repeat queries. Mention whether you handled voice, chat or email support, and the type of customers. Recognition such as \'Employee of the Month\' is worth a line if you received it.' },
    ],
  },
  {
    slug: 'technical-support-engineer',
    title: 'Technical Support Engineer',
    category: 'Operations & Support',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['Troubleshooting', 'Ticketing Systems (JIRA/ServiceNow)', 'Networking Basics', 'SQL Basics', 'Remote Support Tools', 'Documentation', 'Customer Communication', 'Linux/Windows Basics'],
    keywords: ['incident resolution', 'root cause analysis', 'L1/L2/L3 support'],
    altTitles: ['IT Support Engineer', 'Application Support Engineer'],
    faqs: [
      { question: 'What technical skills matter for a Technical Support Engineer resume?', answer: 'Troubleshooting is the core skill, so show how you diagnose problems: reading logs, reproducing issues, checking network connectivity, or querying a database with basic SQL. Mention the operating systems you know, such as Windows and Linux, networking basics like DNS, DHCP and TCP/IP, and ticketing tools like ServiceNow, JIRA or Freshdesk. Certifications such as CompTIA A+, Network+ or vendor-specific courses can help freshers. Clear communication with non-technical users is equally important.' },
      { question: 'Can technical support lead to other IT roles?', answer: 'Yes. Many people move from support into roles such as system administration, DevOps, QA, cloud engineering or software development, because support gives broad exposure to real systems and problems. To make the move easier, build skills alongside your job: scripting in Python or PowerShell, cloud basics, or automation of repetitive support tasks. On your resume, highlight support work that overlaps with your target role, such as root cause analysis for QA or server troubleshooting for system administration.' },
    ],
  },
  {
    slug: 'operations-executive',
    title: 'Operations Executive',
    category: 'Operations & Support',
    experienceLevels: 'Fresher to 8+ years',
    skills: ['Process Coordination', 'MS Excel', 'Vendor Coordination', 'Data Entry & Reporting', 'Quality Checks', 'SOP Adherence', 'Inventory Coordination', 'Cross-team Communication'],
    keywords: ['operational support', 'process compliance', 'workflow management'],
    altTitles: ['Operations Associate', 'Business Operations Executive'],
    faqs: [
      { question: 'What should an Operations Executive fresher highlight?', answer: 'Organisation, accuracy and Excel skill. Mention any internship or project where you coordinated tasks, tracked data or managed schedules, such as organising a college fest, handling inventory for a club or supporting a small business. Show Excel ability with specific functions like pivot tables, VLOOKUP or XLOOKUP, and conditional formatting. If you have used any ERP, CRM or logistics software, name it. Operations roles vary widely by industry, so tailor the summary to the type of operations in the job posting.' },
      { question: 'How can an Operations Executive show process improvement?', answer: 'Describe a specific problem you noticed and what you changed. For example: \'Created a shared Excel tracker for vendor deliveries, reducing missed follow-ups\' or \'Updated the SOP for order verification after recurring errors\'. Add your real before-and-after figures if you have them. Even small improvements show initiative. Mention coordination with other teams, such as finance, warehouse or customer support, since operations roles depend on keeping work moving between departments smoothly.' },
    ],
  },
  {
    slug: 'supply-chain-analyst',
    title: 'Supply Chain Analyst',
    category: 'Operations & Support',
    experienceLevels: '1 to 10+ years',
    skills: ['Demand Planning', 'Inventory Management', 'Excel & SQL', 'ERP Systems (SAP)', 'Logistics Coordination', 'Data Analysis', 'Vendor Management', 'Process Improvement'],
    keywords: ['supply chain optimization', 'procurement analysis', 'logistics planning'],
    altTitles: ['Logistics Analyst', 'Supply Chain Coordinator'],
    faqs: [
      { question: 'Which tools should a Supply Chain Analyst resume include?', answer: 'Excel is essential, often at an advanced level, along with SQL for pulling data. ERP experience, particularly SAP modules like MM or SD, is commonly asked for. Visualisation tools such as Power BI or Tableau help for reporting roles. Some roles also mention demand planning or forecasting software. Certifications such as APICS CPIM or CSCP are recognised in supply chain, though they suit people with some experience. List tools in groups and show their use through projects or work examples.' },
      { question: 'How can a fresher show supply chain analysis skills?', answer: 'Work on a project with real or public data: analyse inventory levels and suggest reorder points, build a simple demand forecast in Excel or Python, or compare transport options for cost and delivery time. Internships in logistics, procurement or manufacturing companies are very helpful. On the resume, describe the business question, the method and the recommendation. Mention concepts you understand, such as safety stock, EOQ, lead time and ABC analysis, inside the project bullets rather than as a bare list.' },
    ],
  },

  // ---------------- Freshers / General ----------------
  {
    slug: 'fresher',
    title: 'Fresher (Entry-Level)',
    category: 'Freshers',
    experienceLevels: '0 years (recent graduate)',
    skills: ['Core Subject Fundamentals', 'MS Office/Google Workspace', 'Communication Skills', 'Problem Solving', 'Academic Projects', 'Internships', 'Basic Programming (if technical)', 'Teamwork'],
    keywords: ['entry-level resume', 'campus placement resume', 'academic achievements', 'internship experience'],
    altTitles: ['Entry-Level Candidate', 'Recent Graduate'],
    faqs: [
      { question: 'What goes on a resume with no work experience?', answer: 'Lead with your strongest academic projects, internships, and relevant coursework, then add certifications and extracurricular leadership — structure matters more than years of experience at this stage.' },
      { question: 'Should freshers use a one-page resume?', answer: 'Yes, almost always. Recruiters screening campus and entry-level applications expect a single page — cut down to your most relevant, quantified achievements.' },
    ],
  },
  {
    slug: 'mba-fresher',
    title: 'MBA Fresher',
    category: 'Freshers',
    experienceLevels: '0 years (MBA graduate)',
    skills: ['Business Analysis', 'Financial Modeling Basics', 'Case Study Analysis', 'MS Excel & PowerPoint', 'Market Research', 'Leadership Projects', 'Internship (Summer/Live Project)', 'Communication & Presentation'],
    keywords: ['MBA placement resume', 'management trainee resume', 'business case competitions'],
    altTitles: ['MBA Graduate', 'PGDM Fresher'],
    faqs: [
      { question: 'How should an MBA fresher present their summer internship?', answer: 'Treat the summer internship as your main work experience. Give the company, function and duration, then two or three bullets describing the problem you worked on, what you did and the result or recommendation, using real figures where you have them. If you received a pre-placement offer or interview, mention it. If the work is confidential, describe the industry and type of analysis instead of specific numbers. Live projects and case competition results can follow in separate sections.' },
      { question: 'Should an MBA fresher include work experience from before the MBA?', answer: 'Yes, include it, even if it is in a different field, because it shows maturity and transferable skills. Keep it brief and focused on achievements relevant to your target role. For example, an engineer moving into product management can highlight technical projects and teamwork, while someone moving into finance can highlight analytical work. If you have no prior experience, your MBA projects, internships and leadership roles become the focus, and that is normal for many MBA freshers.' },
    ],
  },
];

export function getRoleBySlug(slug: string): ResumeRole | undefined {
  return RESUME_ROLES.find((role) => role.slug === slug);
}

export function getRolesByCategory(category: string): ResumeRole[] {
  return RESUME_ROLES.filter((role) => role.category === category);
}

export function getRelatedRoles(role: ResumeRole, limit = 4): ResumeRole[] {
  return RESUME_ROLES.filter((r) => r.category === role.category && r.slug !== role.slug).slice(0, limit);
}
