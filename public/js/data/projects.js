/**
 * Sample projects. Shape mirrors the planned Project model:
 * { id, title, summary, description, category, projectType, ownerId, requiredSkills[],
 *   requiredRoles[{id,title,count}], budget{amount,unit}|null, deadline, duration,
 *   experienceLevel, collabMethod, deliverables[], requirements[], status,
 *   teamMembers[{studentId, role, isLeader}], milestones[], createdAt, featured }
 * Dates are relative to "today" so the demo never goes stale.
 * Used by the demo, and to fill an empty database (server/db.js).
 */
(function (CC) {
  'use strict';
  const d = CC.utils.daysFromNow;

  CC.data.projects = [
    {
      id: 'p-01', title: 'Pathshala AI: adaptive practice for SSC maths',
      summary: 'An AI tutor that picks the next maths problem based on what a student got wrong.',
      description: 'Most SSC students practise from the same guidebook in the same order, whatever they already know. Pathshala AI is a web platform that tracks which concepts each student struggles with and serves the next problem accordingly, with Bangla explanations.\n\nWe already have a question bank of 1,800 tagged problems and a working prototype of the recommendation logic in Python. The next step is a real product we can pilot with two coaching centres in Mohammadpur in March.',
      category: 'ai', projectType: 'personal', ownerId: 'stu-01',
      requiredSkills: ['React', 'Python', 'Machine Learning', 'UI/UX', 'Node.js'],
      requiredRoles: [{ id: 'r1', title: 'Frontend developer', count: 1 }, { id: 'r2', title: 'Backend developer', count: 1 }, { id: 'r3', title: 'ML enthusiast', count: 1 }, { id: 'r4', title: 'Product designer', count: 1 }],
      budget: null, deadline: d(34), duration: '3 months', experienceLevel: 'Intermediate', collabMethod: 'Hybrid',
      deliverables: ['Student practice web app', 'Teacher progress dashboard', 'Pilot report'],
      requirements: ['6–8 hours a week until the pilot', 'One in-person sprint day per month at BracU', 'Comfortable reviewing each other’s pull requests'],
      status: 'active', featured: true, createdAt: d(-6),
      teamMembers: [{ studentId: 'stu-01', role: 'Project lead & full-stack', isLeader: true }, { studentId: 'stu-11', role: 'Frontend developer', isLeader: false }],
      milestones: [{ title: 'Question bank import', date: d(-2), done: true }, { title: 'Practice flow prototype', date: d(5), done: false }, { title: 'Teacher dashboard', date: d(19), done: false }, { title: 'Pilot launch', date: d(34), done: false }]
    },
    {
      id: 'p-02', title: 'Bangla Sign Language recognition dataset',
      summary: 'Collect and annotate 10,000 short videos of BdSL signs for an open research dataset.',
      description: 'We are building the largest open dataset of Bangla Sign Language words, in partnership with a school for deaf students in Dhaka. You will help design the recording protocol, build the annotation tool and train baseline recognition models.\n\nAuthors who contribute substantially will be listed on the dataset paper.',
      category: 'research', projectType: 'research', ownerId: 'stu-02',
      requiredSkills: ['Python', 'Computer Vision', 'Data Collection', 'Academic Writing', 'React'],
      requiredRoles: [{ id: 'r1', title: 'Annotation tool developer', count: 1 }, { id: 'r2', title: 'Computer vision researcher', count: 2 }, { id: 'r3', title: 'Field data collector', count: 2 }],
      budget: null, deadline: d(21), duration: '6 months', experienceLevel: 'Advanced', collabMethod: 'Hybrid',
      deliverables: ['Annotated dataset', 'Baseline models', 'Workshop paper'],
      requirements: ['Weekend availability for recording sessions', 'Basic knowledge of research ethics'],
      status: 'active', featured: true, createdAt: d(-12),
      teamMembers: [{ studentId: 'stu-02', role: 'Research lead', isLeader: true }, { studentId: 'stu-15', role: 'Computer vision researcher', isLeader: false }, { studentId: 'stu-01', role: 'Annotation tool developer', isLeader: false }],
      milestones: [{ title: 'Ethics approval', date: d(-10), done: true }, { title: 'Recording protocol', date: d(7), done: false }, { title: 'First 2,000 clips', date: d(21), done: false }]
    },
    {
      id: 'p-03', title: 'Responsive portfolio site for a photography club',
      summary: 'A fast, image-heavy site for NSU Photography Club with an events page and gallery.',
      description: 'The NSU Photography Club needs a portfolio website that shows off members’ work and lists upcoming photowalks. Designs are ready in Figma. We need someone to build it as a static site that loads quickly on mobile data.',
      category: 'web', projectType: 'freelance', ownerId: 'stu-03',
      requiredSkills: ['HTML', 'CSS', 'JavaScript', 'Figma'],
      requiredRoles: [{ id: 'r1', title: 'Frontend developer', count: 1 }],
      budget: { amount: 12000, unit: 'fixed' }, deadline: d(9), duration: '2 weeks', experienceLevel: 'Beginner friendly', collabMethod: 'Remote',
      deliverables: ['Responsive static site', 'Gallery with lazy-loaded images', 'Handover notes'],
      requirements: ['Show one previous site you built', 'Lighthouse performance score above 90 on mobile'],
      status: 'active', featured: true, createdAt: d(-3),
      teamMembers: [{ studentId: 'stu-03', role: 'Client & designer', isLeader: true }],
      milestones: [{ title: 'Homepage build', date: d(4), done: false }, { title: 'Launch', date: d(9), done: false }]
    },
    {
      id: 'p-04', title: 'Second Shelf: textbook marketplace app',
      summary: 'Turn our WhatsApp-run used textbook exchange into a proper mobile app.',
      description: 'Second Shelf has resold 1,200 textbooks between students using WhatsApp groups and a spreadsheet. It does not scale. We want a Flutter app with listings, campus pickup points and a simple reputation system.',
      category: 'app', projectType: 'personal', ownerId: 'stu-08',
      requiredSkills: ['Flutter', 'Firebase', 'UI/UX', 'Marketing'],
      requiredRoles: [{ id: 'r1', title: 'Mobile developer', count: 2 }, { id: 'r2', title: 'Product designer', count: 1 }],
      budget: { amount: 8000, unit: 'month' }, deadline: d(14), duration: '4 months', experienceLevel: 'Intermediate', collabMethod: 'On campus',
      deliverables: ['Android app on Play Store', 'Admin panel'],
      requirements: ['Based in Dhaka', 'Interest in startups'],
      status: 'active', featured: true, createdAt: d(-9),
      teamMembers: [{ studentId: 'stu-08', role: 'Founder & PM', isLeader: true }, { studentId: 'stu-04', role: 'Mobile developer', isLeader: false }],
      milestones: [{ title: 'MVP scope', date: d(-1), done: true }, { title: 'Listing flow', date: d(14), done: false }]
    },
    {
      id: 'p-05', title: 'Dhaka flood early-warning dashboard',
      summary: 'Combine rainfall forecasts and drainage data into a ward-level flood risk map.',
      description: 'An academic project for CE 4100. We have hydrological models; we need a web map that city volunteers can read on their phones, and someone to help validate predictions against past flood reports.',
      category: 'data', projectType: 'academic', ownerId: 'stu-10',
      requiredSkills: ['Python', 'Data Analysis', 'JavaScript', 'PostgreSQL'],
      requiredRoles: [{ id: 'r1', title: 'Web map developer', count: 1 }, { id: 'r2', title: 'Data analyst', count: 1 }],
      budget: null, deadline: d(26), duration: '2 months', experienceLevel: 'Intermediate', collabMethod: 'Remote',
      deliverables: ['Interactive risk map', 'Validation report'],
      requirements: ['Comfortable with geospatial data, or keen to learn'],
      status: 'active', featured: false, createdAt: d(-15),
      teamMembers: [{ studentId: 'stu-10', role: 'Project lead', isLeader: true }],
      milestones: [{ title: 'Data cleaning', date: d(6), done: false }, { title: 'Map prototype', date: d(16), done: false }]
    },
    {
      id: 'p-06', title: 'Brand identity for a campus coffee cart',
      summary: 'Logo, cup sleeve, menu board and Instagram templates for a student-run coffee cart.',
      description: 'Brew & Byte is opening outside the IUB library in February. We need a playful, local identity that works on a tiny budget: one-colour print for sleeves, a chalkboard-style menu and social templates.',
      category: 'graphic', projectType: 'freelance', ownerId: 'stu-08',
      requiredSkills: ['Branding', 'Illustrator', 'Graphic Design'],
      requiredRoles: [{ id: 'r1', title: 'Brand designer', count: 1 }],
      budget: { amount: 6000, unit: 'fixed' }, deadline: d(6), duration: '10 days', experienceLevel: 'Beginner friendly', collabMethod: 'Remote',
      deliverables: ['Logo suite', 'Cup sleeve artwork', 'Menu board', '6 social templates'],
      requirements: ['Share a portfolio link'],
      status: 'active', featured: false, createdAt: d(-2),
      teamMembers: [{ studentId: 'stu-08', role: 'Client', isLeader: true }], milestones: []
    },
    {
      id: 'p-07', title: 'Medication reminder app for a clinical pilot',
      summary: 'A simple Bangla reminder app for elderly patients, tested in a 60-person study.',
      description: 'Our pharmacy research group is studying whether voice reminders in Bangla improve adherence for hypertension patients over 60. We need an Android app that is extremely simple to use, plus someone to help analyse the results.',
      category: 'research', projectType: 'research', ownerId: 'stu-13',
      requiredSkills: ['Android', 'Kotlin', 'UI/UX', 'Statistics'],
      requiredRoles: [{ id: 'r1', title: 'Android developer', count: 1 }, { id: 'r2', title: 'UX researcher', count: 1 }, { id: 'r3', title: 'Statistician', count: 1 }],
      budget: null, deadline: d(40), duration: '5 months', experienceLevel: 'Intermediate', collabMethod: 'Hybrid',
      deliverables: ['Android app', 'Usability study', 'Co-authored paper'],
      requirements: ['Patience with older users', 'Respect for patient data privacy'],
      status: 'active', featured: true, createdAt: d(-20),
      teamMembers: [{ studentId: 'stu-13', role: 'Principal investigator', isLeader: true }], milestones: []
    },
    {
      id: 'p-08', title: 'Club event check-in with QR codes',
      summary: 'A small web tool that lets volunteers scan tickets at club events.',
      description: 'Our robotics club runs workshops for 300+ people and checks names on paper. We want a lightweight web app: generate QR tickets from a Google Form, scan with any phone, export attendance.',
      category: 'web', projectType: 'freelance', ownerId: 'stu-06',
      requiredSkills: ['JavaScript', 'Node.js', 'Firebase'],
      requiredRoles: [{ id: 'r1', title: 'Full-stack developer', count: 1 }],
      budget: { amount: 5000, unit: 'fixed' }, deadline: d(3), duration: '1 week', experienceLevel: 'Beginner friendly', collabMethod: 'Remote',
      deliverables: ['Web app', 'Volunteer guide'], requirements: [],
      status: 'active', featured: false, createdAt: d(-1),
      teamMembers: [{ studentId: 'stu-06', role: 'Client', isLeader: true }], milestones: []
    },
    {
      id: 'p-09', title: 'Informal economy survey of Dhaka street vendors',
      summary: 'Design a survey, collect 400 responses and publish an open data report.',
      description: 'We want to understand how mobile payments changed income for street vendors since 2022. Looking for enumerators who speak to people well and analysts who can clean and model survey data.',
      category: 'research', projectType: 'academic', ownerId: 'stu-05',
      requiredSkills: ['Survey Design', 'Data Collection', 'Statistics', 'Python'],
      requiredRoles: [{ id: 'r1', title: 'Field enumerator', count: 3 }, { id: 'r2', title: 'Data analyst', count: 1 }],
      budget: { amount: 3000, unit: 'month' }, deadline: d(18), duration: '3 months', experienceLevel: 'Beginner friendly', collabMethod: 'On campus',
      deliverables: ['Clean dataset', 'Public report'], requirements: ['Available on two weekends a month'],
      status: 'active', featured: false, createdAt: d(-8),
      teamMembers: [{ studentId: 'stu-05', role: 'Lead researcher', isLeader: true }], milestones: []
    },
    {
      id: 'p-10', title: 'Redesign the AIUB course registration flow',
      summary: 'A student-led UX study and redesign proposal for course registration day.',
      description: 'Registration day is chaos. We will interview 30 students, map the current flow, and present a redesigned prototype to the registrar’s office.',
      category: 'uiux', projectType: 'personal', ownerId: 'stu-04',
      requiredSkills: ['UI/UX', 'User Research', 'Figma'],
      requiredRoles: [{ id: 'r1', title: 'UX researcher', count: 2 }, { id: 'r2', title: 'UI designer', count: 1 }],
      budget: null, deadline: d(12), duration: '6 weeks', experienceLevel: 'Beginner friendly', collabMethod: 'On campus',
      deliverables: ['Research findings', 'Clickable prototype'], requirements: [],
      status: 'active', featured: false, createdAt: d(-4),
      teamMembers: [{ studentId: 'stu-04', role: 'Organiser', isLeader: true }], milestones: []
    },
    {
      id: 'p-11', title: 'Protein function prediction from sequence',
      summary: 'Fine-tune a protein language model on local pathogen data.',
      description: 'A research collaboration between CU Biotechnology and anyone with deep learning experience. We have curated sequences; we need help with model training and evaluation.',
      category: 'ai', projectType: 'research', ownerId: 'stu-15',
      requiredSkills: ['PyTorch', 'Machine Learning', 'Python', 'Academic Writing'],
      requiredRoles: [{ id: 'r1', title: 'ML engineer', count: 2 }],
      budget: null, deadline: d(45), duration: '4 months', experienceLevel: 'Advanced', collabMethod: 'Remote',
      deliverables: ['Trained model', 'Paper draft'], requirements: ['Access to a GPU or comfortable with Colab'],
      status: 'active', featured: false, createdAt: d(-11),
      teamMembers: [{ studentId: 'stu-15', role: 'Lead researcher', isLeader: true }], milestones: []
    },
    {
      id: 'p-12', title: 'Explainer animations for a physics YouTube channel',
      summary: 'Six 60-second motion pieces explaining HSC physics concepts.',
      description: 'A student-run channel with 40k subscribers needs short, clean animations for topics like projectile motion and electromagnetic induction.',
      category: 'graphic', projectType: 'freelance', ownerId: 'stu-14',
      requiredSkills: ['Motion Design', 'Illustrator'],
      requiredRoles: [{ id: 'r1', title: 'Motion designer', count: 1 }],
      budget: { amount: 9000, unit: 'fixed' }, deadline: d(16), duration: '3 weeks', experienceLevel: 'Intermediate', collabMethod: 'Remote',
      deliverables: ['Six animations', 'Source files'], requirements: [],
      status: 'active', featured: false, createdAt: d(-5),
      teamMembers: [{ studentId: 'stu-14', role: 'Channel owner', isLeader: true }], milestones: []
    },
    {
      id: 'p-13', title: 'Optimising bus routes for university shuttles',
      summary: 'Model shuttle demand and propose routes that cut average wait time.',
      description: 'We have six months of GPS and ticket data from a private university’s shuttle service. Help us build an optimisation model and a simple dashboard to compare route plans.',
      category: 'data', projectType: 'academic', ownerId: 'stu-16',
      requiredSkills: ['Python', 'Statistics', 'Data Analysis', 'SQL'],
      requiredRoles: [{ id: 'r1', title: 'Data engineer', count: 1 }, { id: 'r2', title: 'Dashboard developer', count: 1 }],
      budget: null, deadline: d(30), duration: '2 months', experienceLevel: 'Intermediate', collabMethod: 'Remote',
      deliverables: ['Route model', 'Comparison dashboard'], requirements: [],
      status: 'active', featured: false, createdAt: d(-7),
      teamMembers: [{ studentId: 'stu-16', role: 'Modeller', isLeader: true }], milestones: []
    },
    {
      id: 'p-14', title: 'Backend for a hostel meal management system',
      summary: 'REST API for meal tokens, monthly billing and menu voting in a residential hall.',
      description: 'The hall committee wants to stop using paper meal tokens. Frontend is in progress; we need a backend developer to build a clean API with role-based access.',
      category: 'web', projectType: 'freelance', ownerId: 'stu-07',
      requiredSkills: ['Express', 'PostgreSQL', 'Node.js', 'Docker'],
      requiredRoles: [{ id: 'r1', title: 'Backend developer', count: 1 }],
      budget: { amount: 15000, unit: 'fixed' }, deadline: d(22), duration: '1 month', experienceLevel: 'Intermediate', collabMethod: 'Remote',
      deliverables: ['REST API', 'API docs', 'Deployment script'], requirements: [],
      status: 'active', featured: false, createdAt: d(-2),
      teamMembers: [{ studentId: 'stu-07', role: 'Frontend & client', isLeader: true }], milestones: []
    },
    /* --- Demo user's own projects in other states --- */
    {
      id: 'p-15', title: 'Campus Lost & Found',
      summary: 'Report and claim lost items across campus with photo matching.',
      description: 'A web app where students post found items with photos and owners claim them after answering a verification question. Piloted in the BracU library for one semester.',
      category: 'web', projectType: 'personal', ownerId: 'stu-01',
      requiredSkills: ['React', 'Node.js', 'Figma'],
      requiredRoles: [{ id: 'r1', title: 'Product designer', count: 1 }, { id: 'r2', title: 'Frontend developer', count: 1 }],
      budget: null, deadline: d(-30), duration: '2 months', experienceLevel: 'Beginner friendly', collabMethod: 'On campus',
      deliverables: ['Web app', 'Pilot report'], requirements: [],
      status: 'completed', featured: false, createdAt: d(-120),
      teamMembers: [{ studentId: 'stu-01', role: 'Project lead', isLeader: true }, { studentId: 'stu-03', role: 'Product designer', isLeader: false }, { studentId: 'stu-12', role: 'Frontend developer', isLeader: false }],
      milestones: [{ title: 'Pilot complete', date: d(-30), done: true }]
    },
    {
      id: 'p-16', title: 'Peer code review circles',
      summary: 'Weekly small-group code reviews for first-year CSE students.',
      description: 'A draft idea: match first-years into groups of four, each led by a senior, to review each other’s lab code every week.',
      category: 'web', projectType: 'academic', ownerId: 'stu-01',
      requiredSkills: ['Java', 'Python', 'Git'],
      requiredRoles: [{ id: 'r1', title: 'Senior mentor', count: 4 }],
      budget: null, deadline: d(60), duration: 'One semester', experienceLevel: 'Intermediate', collabMethod: 'On campus',
      deliverables: ['Pilot with 32 students'], requirements: [],
      status: 'draft', featured: false, createdAt: d(-1),
      teamMembers: [{ studentId: 'stu-01', role: 'Organiser', isLeader: true }], milestones: []
    }
  ];

  /** Team activity feed per project (used on My Team). */
  CC.data.teamActivity = [
    { id: 'ta-1', projectId: 'p-01', actorId: 'stu-11', text: 'pushed the practice-question card component', createdAt: CC.utils.minutesAgo(50) },
    { id: 'ta-2', projectId: 'p-01', actorId: 'stu-01', text: 'marked “Question bank import” as done', createdAt: CC.utils.minutesAgo(60 * 26) },
    { id: 'ta-3', projectId: 'p-01', actorId: 'stu-01', text: 'added Labiba Noor as Frontend developer', createdAt: CC.utils.minutesAgo(60 * 72) },
    { id: 'ta-4', projectId: 'p-15', actorId: 'stu-03', text: 'shared the final pilot report', createdAt: CC.utils.minutesAgo(60 * 24 * 31) },
    { id: 'ta-5', projectId: 'p-04', actorId: 'stu-04', text: 'opened the listing-flow branch', createdAt: CC.utils.minutesAgo(60 * 5) }
  ];
})(window.CC = window.CC || {});
