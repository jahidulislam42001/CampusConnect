/**
 * Sample students. Shape mirrors the planned Student model:
 * { id, name, gender (see GENDERS), studentId, email, university, department, academicYear, bio, about,
 *   skills[], portfolio[], experience[], achievements[], collaborations[], availability,
 *   links{}, interests[], completedProjects, lastActive, avatar }
 * `password` exists only for the front-end login simulation.
 * Used by the demo, and to fill an empty database (server/db.js), where these accounts get no password.
 */
(function (CC) {
  'use strict';
  const ago = CC.utils.minutesAgo;

  CC.data.students = [
    {
      id: 'stu-uiu-01', name: 'Tasmia Binte Sogir', studentId: 'UIU-SAMPLE-1', email: 'tasmia@cse.uiu.ac.bd', password: 'campus123',
      university: 'United International University', department: 'Computer Science & Engineering', academicYear: 'Masters',
      bio: 'MSc in CSE student and Lecturer at UIU. NLP researcher: sarcasm, mental health and LLM reasoning.',
      about: 'I am a Lecturer in the Department of Computer Science and Engineering at United International University (since July 2025), and I am doing my MSc in CSE at UIU at the same time. Before that I was a Lecturer at Bangladesh University of Business and Technology (BUBT) from August 2023 to July 2025. I completed my B.Sc. in Computer Science and Engineering at the Islamic University of Technology (IUT) in 2023. My research is in natural language processing: computational sarcasm, mental-health signals on social media, and when large language models should abstain from answering. My work has appeared at ACL 2023, NLDB 2024 and ICPR 2026. You can find me in Room 822 B at UIU.',
      skills: ['NLP', 'Machine Learning', 'Python', 'PyTorch', 'Data Analysis', 'Academic Writing', 'LaTeX', 'Literature Review'],
      interests: ['ai', 'research', 'data'], availability: 'limited',
      links: { website: 'https://scholar.google.com/citations?user=iNJCpW4AAAAJ&hl=en&oi=ao' },
      completedProjects: 10, experienceScore: 9, lastActive: ago(1), avatar: 'assets/students/tasmia-binte-sogir.jpg',
      portfolio: [
        { id: 'pf-uiu-01', title: 'When Not to Answer', description: 'Evaluating prompts on reasoning models for effective abstention in unanswerable math word problems. ICPR 2026.', tech: ['LLMs', 'Prompting', 'Evaluation'], category: 'ai', github: '', demo: 'https://arxiv.org/abs/2410.13029' },
        { id: 'pf-uiu-02', title: 'Unveiling Depression on Social Media', description: 'Active learning with human-in-the-loop labelling for mental-health data annotation and analysis. NLDB 2024.', tech: ['NLP', 'Active Learning'], category: 'research', github: '', demo: '' },
        { id: 'pf-uiu-04', title: 'When Words Fail, Emojis Prevail', description: 'Generating sarcastic utterances with emoji using valence reversal and semantic incongruity. ACL 2023.', tech: ['NLP', 'Text Generation'], category: 'ai', github: '', demo: '' },
        { id: 'pf-uiu-05', title: 'Computational sarcasm analysis on social media', description: 'A systematic review of sarcasm detection and generation research.', tech: ['Literature Review'], category: 'research', github: '', demo: 'https://arxiv.org/abs/2209.06170' }
      ],
      experience: [
        { id: 'ex-uiu-01', role: 'Lecturer, Dept. of CSE', org: 'United International University', period: 'Jul 2025 – present', description: 'Teaches undergraduate Computer Science and Engineering courses while doing the MSc in CSE.' },
        { id: 'ex-uiu-02', role: 'Lecturer', org: 'Bangladesh University of Business and Technology (BUBT)', period: 'Aug 2023 – Jul 2025', description: 'Taught undergraduate Computer Science and Engineering courses.' }
      ],
      achievements: [
        { id: 'ac-uiu-01', title: 'Paper at ICPR 2026', year: '2026', detail: 'When Not to Answer: abstention in unanswerable math word problems.' },
        { id: 'ac-uiu-02', title: 'Paper at NLDB 2024', year: '2024', detail: 'Unveiling Depression on Social Media.' },
        { id: 'ac-uiu-03', title: 'Paper at ACL 2023', year: '2023', detail: 'When Words Fail, Emojis Prevail (61st Annual Meeting of the ACL).' },
        { id: 'ac-uiu-04', title: 'B.Sc. in Computer Science and Engineering', year: '2019 – 2023', detail: 'Islamic University of Technology (IUT).' }
      ],
      collaborations: []
    },
    {
      id: 'stu-uiu-02', name: 'Jahidul Islam', studentId: 'UIU-SAMPLE-2', email: 'jahidulislam42001@gmail.com', password: 'campus123',
      university: 'United International University', department: 'Computer Science & Engineering', academicYear: '4th year',
      bio: 'Frontend developer and AI learner from Bangladesh. Creator of CampusConnect.',
      about: 'I am doing my BSc in Computer Science & Engineering at United International University. I am a frontend developer and AI learner, and I enjoy figuring out how things really work. In 2025 I completed Complete Legal Aid, and I am learning React, Node.js, Express.js and SQL. Ask me about GitHub, Linux and APIs. I built CampusConnect so students can find teammates by what they can do, not by who they already know, and I am looking for collaborators on full-stack and AI projects.',
      skills: ['JavaScript', 'HTML', 'CSS', 'React', 'Node.js', 'Express', 'SQL', 'Python', 'C', 'C++', 'PHP', 'TensorFlow', 'Arduino', 'Git'],
      interests: ['web', 'ai', 'app'], availability: 'available',
      links: { github: 'https://github.com/jahidulislam42001', linkedin: 'https://www.linkedin.com/in/jahidul-islam-097949378' },
      completedProjects: 8, experienceScore: 7, lastActive: ago(2), avatar: 'assets/students/jahidul-islam.jpg',
      portfolio: [
        { id: 'pf-uiu-03', title: 'CampusConnect', description: 'Student freelancing, project collaboration and talent discovery platform with light and dark themes.', tech: ['HTML', 'CSS', 'JavaScript'], category: 'web', github: 'https://github.com/jahidulislam42001/CampusConnect', demo: 'https://campusconnect-rho-eight.vercel.app' },
        { id: 'pf-uiu-06', title: 'Complete Legal Aid', description: 'A legal aid platform. Completed in 2025.', tech: ['React', 'Node.js', 'Express', 'SQL'], category: 'web', github: '', demo: '' }
      ],
      experience: [],
      achievements: [
        { id: 'ac-uiu-05', title: 'Champion, System Analysis & Design Lab', year: 'Summer 2025', detail: 'UIU CSE Project Show. Won after three earlier attempts in different trimesters.',
          photos: ['assets/achievements/sad-champion-certificate.jpg', 'assets/achievements/sad-champion-crest.jpg', 'assets/achievements/sad-champion-campus.jpg'],
          link: 'https://www.linkedin.com/posts/jahidul-islam-097949378_after-three-consecutive-failures-in-different-activity-7434459774513061889-YJma' }
      ],
      collaborations: [
        { title: 'CampusConnect', role: 'Founder and developer', year: '2026', status: 'active' },
        { title: 'Complete Legal Aid', role: 'Developer', year: '2025', status: 'completed' }
      ]
    },
    {
      id: 'stu-01', name: 'Nafisa Rahman', gender: 'Female', studentId: '21101347', email: 'nafisa.rahman@g.bracu.ac.bd', password: 'campus123',
      university: 'BRAC University', department: 'Computer Science & Engineering', academicYear: '4th year',
      bio: 'Full-stack developer who likes turning messy campus problems into tidy web apps.',
      about: 'I build web products end to end, from database design to the last hover state. Most of my work starts as a fix for something annoying on campus: club sign-ups, lab booking, thesis supervisor matching. I am looking for teammates who care about finishing things and for research groups working on applied ML for education.',
      skills: ['JavaScript', 'React', 'Node.js', 'Python', 'PostgreSQL', 'Figma', 'Git', 'Machine Learning'],
      interests: ['web', 'ai', 'uiux'], availability: 'available',
      links: { github: 'https://github.com/', linkedin: 'https://linkedin.com/', website: 'https://example.com' },
      completedProjects: 7, experienceScore: 8, lastActive: ago(4), avatar: null,
      portfolio: [
        { id: 'pf-01', title: 'LabSlot', description: 'Lab and equipment booking for the CSE department, now used by three labs.', tech: ['React', 'Node.js', 'PostgreSQL'], category: 'web', github: 'https://github.com/', demo: 'https://example.com' },
        { id: 'pf-02', title: 'Thesis Match', description: 'Matches students to supervisors by research interest using TF-IDF similarity.', tech: ['Python', 'Flask', 'scikit-learn'], category: 'ai', github: 'https://github.com/', demo: '' },
        { id: 'pf-03', title: 'Club Hub redesign', description: 'Research-led redesign of the student clubs portal with a new design system.', tech: ['Figma', 'User Research'], category: 'uiux', github: '', demo: 'https://example.com' }
      ],
      experience: [
        { id: 'ex-01', role: 'Frontend Intern', org: 'Shikho', period: 'Jun – Aug 2026', description: 'Built lesson-player components and cut bundle size by 31%.' },
        { id: 'ex-02', role: 'Teaching Assistant, CSE220', org: 'BRAC University', period: '2025 – present', description: 'Run weekly data-structures labs for 40 students.' }
      ],
      achievements: [
        { id: 'ac-01', title: 'Champion, BracU Hackathon', year: '2026', detail: 'LabSlot prototype, team of four.' },
        { id: 'ac-02', title: "Dean's List", year: '2024 – 2026', detail: 'Five consecutive semesters.' }
      ],
      collaborations: [
        { title: 'Smart Attendance with Face Recognition', role: 'Backend developer', year: '2026', status: 'completed' },
        { title: 'Dhaka Air Quality Dashboard', role: 'Frontend developer', year: '2025', status: 'completed' }
      ]
    },
    {
      id: 'stu-02', name: 'Arif Hossain', gender: 'Male', studentId: '1905088', email: 'arif.hossain@buet.ac.bd', password: 'campus123',
      university: 'BUET', department: 'Computer Science & Engineering', academicYear: 'Masters',
      bio: 'ML researcher working on low-resource Bangla NLP.',
      about: 'My thesis is about Bangla speech recognition with limited labelled data. I enjoy mentoring juniors who want to get into research and I am always looking for people who can help with data collection and annotation tooling.',
      skills: ['Python', 'PyTorch', 'NLP', 'Machine Learning', 'LaTeX', 'Academic Writing'],
      interests: ['ai', 'research'], availability: 'limited', links: { github: 'https://github.com/', linkedin: 'https://linkedin.com/' },
      completedProjects: 12, experienceScore: 10, lastActive: ago(55), avatar: null,
      portfolio: [
        { id: 'pf-04', title: 'BanglaASR-lite', description: 'A 40M-parameter speech model for Bangla that runs on a mid-range phone.', tech: ['PyTorch', 'ONNX'], category: 'ai', github: 'https://github.com/', demo: '' },
        { id: 'pf-05', title: 'Sentiment of Bangla news comments', description: 'Dataset of 22k annotated comments and baseline models.', tech: ['Python', 'Transformers'], category: 'research', github: 'https://github.com/', demo: '' }
      ],
      experience: [{ id: 'ex-03', role: 'Research Assistant', org: 'BUET NLP Lab', period: '2024 – present', description: 'Speech and text models for Bangla.' }],
      achievements: [{ id: 'ac-03', title: 'Paper accepted at BLP Workshop', year: '2025', detail: 'Low-resource ASR with self-training.' }],
      collaborations: [{ title: 'Bangla Sign Language Dataset', role: 'Research lead', year: '2025', status: 'completed' }]
    },
    {
      id: 'stu-03', name: 'Tasnim Chowdhury', gender: 'Female', studentId: '2012453', email: 'tasnim.c@northsouth.edu', password: 'campus123',
      university: 'North South University', department: 'Architecture', academicYear: '3rd year',
      bio: 'Product designer with an architect’s eye for space and flow.',
      about: 'Architecture taught me to think about how people move through a space; I apply the same thinking to screens. I design mobile flows, run usability tests and build design systems in Figma.',
      skills: ['Figma', 'UI/UX', 'User Research', 'Illustrator', 'Motion Design', 'Branding'],
      interests: ['uiux', 'graphic'], availability: 'available', links: { dribbble: 'https://dribbble.com/', linkedin: 'https://linkedin.com/' },
      completedProjects: 9, experienceScore: 7, lastActive: ago(12), avatar: null,
      portfolio: [
        { id: 'pf-06', title: 'Rickshaw fare app', description: 'Fare estimation app tested with 30 riders in Mirpur.', tech: ['Figma', 'Protopie'], category: 'uiux', github: '', demo: 'https://example.com' },
        { id: 'pf-07', title: 'NSU Design Week identity', description: 'Visual identity and signage for a three-day festival.', tech: ['Illustrator', 'Branding'], category: 'graphic', github: '', demo: '' }
      ],
      experience: [{ id: 'ex-04', role: 'Product Design Intern', org: 'Pathao', period: 'Jan – Apr 2026', description: 'Redesigned the parcel tracking flow.' }],
      achievements: [{ id: 'ac-04', title: 'Runner-up, UX Bangladesh challenge', year: '2025', detail: 'Accessible banking flows.' }],
      collaborations: [{ title: 'Campus Lost & Found', role: 'Product designer', year: '2026', status: 'completed' }]
    },
    {
      id: 'stu-04', name: 'Rafsan Jani', gender: 'Male', studentId: '20-43118-2', email: 'rafsan.jani@student.aiub.edu', password: 'campus123',
      university: 'AIUB', department: 'Computer Science & Engineering', academicYear: '4th year',
      bio: 'Flutter developer. Shipped four apps to the Play Store.',
      about: 'I build cross-platform mobile apps and care about offline-first behaviour, because a lot of our users are on patchy connections.',
      skills: ['Flutter', 'Dart', 'Firebase', 'Kotlin', 'Android', 'Git'],
      interests: ['app', 'business'], availability: 'limited', links: { github: 'https://github.com/' },
      completedProjects: 6, experienceScore: 6, lastActive: ago(240), avatar: null,
      portfolio: [{ id: 'pf-08', title: 'Tutorly', description: 'Home-tutor matching app with 3k installs.', tech: ['Flutter', 'Firebase'], category: 'app', github: 'https://github.com/', demo: 'https://example.com' }],
      experience: [{ id: 'ex-05', role: 'Freelance mobile developer', org: 'Self-employed', period: '2024 – present', description: 'Apps for local businesses.' }],
      achievements: [], collaborations: [{ title: 'Blood Donor Finder', role: 'Mobile developer', year: '2025', status: 'completed' }]
    },
    {
      id: 'stu-05', name: 'Mehjabin Akter', gender: 'Female', studentId: '2019-1-60-112', email: 'mehjabin@std.ewubd.edu', password: 'campus123',
      university: 'East West University', department: 'Economics', academicYear: '4th year',
      bio: 'Economist who codes. Data stories about labour and climate.',
      about: 'I use Python and Power BI to answer questions about the informal economy. Happy to join research projects that need careful survey design and analysis.',
      skills: ['Data Analysis', 'Python', 'Statistics', 'Power BI', 'Survey Design', 'SPSS'],
      interests: ['data', 'research', 'business'], availability: 'available', links: { linkedin: 'https://linkedin.com/' },
      completedProjects: 5, experienceScore: 5, lastActive: ago(30), avatar: null,
      portfolio: [{ id: 'pf-09', title: 'Garment worker wages, 2015–2025', description: 'Interactive report on real wage trends.', tech: ['Python', 'Power BI'], category: 'data', github: '', demo: 'https://example.com' }],
      experience: [{ id: 'ex-06', role: 'Research Intern', org: 'BIDS', period: 'Summer 2026', description: 'Cleaned and analysed household survey data.' }],
      achievements: [{ id: 'ac-05', title: 'Best Undergraduate Paper, Econ Fest', year: '2026', detail: '' }],
      collaborations: []
    },
    {
      id: 'stu-06', name: 'Sadman Sakib', gender: 'Male', studentId: '180041122', email: 'sadman@iut-dhaka.edu', password: 'campus123',
      university: 'Islamic University of Technology', department: 'Electrical & Electronic Engineering', academicYear: 'Graduated',
      bio: 'Embedded systems and IoT. I make hardware talk to the web.',
      about: 'Microcontrollers, sensors and dashboards. I like projects where the physical and digital meet: smart farming, air quality, energy metering.',
      skills: ['Arduino', 'IoT', 'Embedded C', 'Python', 'MATLAB', 'Node.js'],
      interests: ['research', 'data'], availability: 'busy', links: { github: 'https://github.com/' },
      completedProjects: 11, experienceScore: 9, lastActive: ago(2880), avatar: null,
      portfolio: [{ id: 'pf-10', title: 'Soil moisture mesh', description: 'LoRa sensor network for irrigation scheduling.', tech: ['Arduino', 'LoRa', 'Node.js'], category: 'research', github: 'https://github.com/', demo: '' }],
      experience: [{ id: 'ex-07', role: 'Firmware Engineer', org: 'Walton R&D', period: '2026 – present', description: '' }],
      achievements: [{ id: 'ac-06', title: 'IEEE Region 10 project grant', year: '2025', detail: '' }],
      collaborations: [{ title: 'Dhaka Air Quality Dashboard', role: 'Hardware lead', year: '2025', status: 'completed' }]
    },
    {
      id: 'stu-07', name: 'Ishrat Jahan', gender: 'Female', studentId: '2021331045', email: 'ishrat@student.sust.edu', password: 'campus123',
      university: 'SUST', department: 'Computer Science & Engineering', academicYear: '3rd year',
      bio: 'Competitive programmer, learning backend systems.',
      about: 'ICPC regional finalist. I write fast, careful code and want to apply it to real products with real users.',
      skills: ['C++', 'Java', 'Go', 'PostgreSQL', 'Docker', 'Express'],
      interests: ['web'], availability: 'available', links: { github: 'https://github.com/' },
      completedProjects: 3, experienceScore: 4, lastActive: ago(90), avatar: null,
      portfolio: [{ id: 'pf-11', title: 'Judge-lite', description: 'A small online judge for club contests.', tech: ['Go', 'Docker'], category: 'web', github: 'https://github.com/', demo: '' }],
      experience: [], achievements: [{ id: 'ac-07', title: 'ICPC Dhaka Regional finalist', year: '2025', detail: '' }], collaborations: []
    },
    {
      id: 'stu-08', name: 'Zarif Ahmed', gender: 'Male', studentId: '2210456', email: 'zarif.ahmed@iub.edu.bd', password: 'campus123',
      university: 'Independent University, Bangladesh', department: 'Business Administration', academicYear: '2nd year',
      bio: 'Founder of a campus thrift startup. I need builders.',
      about: 'I run Second Shelf, a used-textbook marketplace across three campuses. I handle growth, ops and pitching, and I team up with developers and designers.',
      skills: ['Marketing', 'Pitching', 'Financial Modelling', 'Project Management', 'Public Speaking'],
      interests: ['business'], availability: 'available', links: { linkedin: 'https://linkedin.com/' },
      completedProjects: 4, experienceScore: 4, lastActive: ago(15), avatar: null,
      portfolio: [{ id: 'pf-12', title: 'Second Shelf', description: '1,200 books resold between students in six months.', tech: ['Marketing', 'Ops'], category: 'business', github: '', demo: 'https://example.com' }],
      experience: [{ id: 'ex-08', role: 'Co-founder', org: 'Second Shelf', period: '2025 – present', description: '' }],
      achievements: [{ id: 'ac-08', title: 'Finalist, Hult Prize on campus', year: '2026', detail: '' }], collaborations: []
    },
    {
      id: 'stu-09', name: 'Priyanka Das', gender: 'Female', studentId: '1712044', email: 'priyanka.das@du.ac.bd', password: 'campus123',
      university: 'University of Dhaka', department: 'Fine Arts', academicYear: '4th year',
      bio: 'Illustrator and motion designer. Folk patterns, modern screens.',
      about: 'I draw from nakshi kantha and rickshaw art to make illustrations and animations for apps, campaigns and books.',
      skills: ['Illustrator', 'Motion Design', 'Graphic Design', 'Photoshop', 'Branding'],
      interests: ['graphic', 'uiux'], availability: 'limited', links: { dribbble: 'https://dribbble.com/', instagram: 'https://instagram.com/' },
      completedProjects: 14, experienceScore: 8, lastActive: ago(600), avatar: null,
      portfolio: [{ id: 'pf-13', title: 'Pohela Boishakh campaign', description: 'Illustrated campaign for a fintech brand.', tech: ['Illustrator', 'After Effects'], category: 'graphic', github: '', demo: 'https://example.com' }],
      experience: [{ id: 'ex-09', role: 'Freelance illustrator', org: 'Self-employed', period: '2023 – present', description: '' }],
      achievements: [{ id: 'ac-09', title: 'Group exhibition, Zainul Gallery', year: '2025', detail: '' }],
      collaborations: [{ title: 'Children’s science picture book', role: 'Illustrator', year: '2026', status: 'completed' }]
    },
    {
      id: 'stu-10', name: 'Tanvir Hasan', gender: 'Male', studentId: '1807033', email: 'tanvir@stud.kuet.ac.bd', password: 'campus123',
      university: 'KUET', department: 'Civil Engineering', academicYear: '4th year',
      bio: 'Civil engineer modelling floods with Python and GIS.',
      about: 'My research is on urban flooding in Khulna. I need help with web mapping and would love to work with data people on early-warning systems.',
      skills: ['Python', 'AutoCAD', 'MATLAB', 'Data Analysis', 'Academic Writing'],
      interests: ['research', 'data'], availability: 'available', links: { linkedin: 'https://linkedin.com/' },
      completedProjects: 2, experienceScore: 3, lastActive: ago(1500), avatar: null,
      portfolio: [], experience: [], achievements: [], collaborations: []
    },
    {
      id: 'stu-11', name: 'Labiba Noor', gender: 'Female', studentId: '21201876', email: 'labiba.noor@g.bracu.ac.bd', password: 'campus123',
      university: 'BRAC University', department: 'Computer Science & Engineering', academicYear: '3rd year',
      bio: 'Frontend developer who obsesses over accessibility.',
      about: 'I build accessible interfaces with React and plain CSS. I test with screen readers and keyboard-only navigation, and I write the docs nobody else wants to.',
      skills: ['HTML', 'CSS', 'JavaScript', 'React', 'TypeScript', 'Figma'],
      interests: ['web', 'uiux'], availability: 'available', links: { github: 'https://github.com/', website: 'https://example.com' },
      completedProjects: 5, experienceScore: 5, lastActive: ago(8), avatar: null,
      portfolio: [{ id: 'pf-14', title: 'a11y checklist for BD gov sites', description: 'Audit of 20 public service sites with fixes.', tech: ['HTML', 'axe'], category: 'web', github: 'https://github.com/', demo: '' }],
      experience: [], achievements: [], collaborations: [{ title: 'LabSlot', role: 'Frontend developer', year: '2026', status: 'completed' }]
    },
    {
      id: 'stu-12', name: 'Mahin Kabir', gender: 'Male', studentId: '2023-2-60-018', email: 'mahin.kabir@std.ewubd.edu', password: 'campus123',
      university: 'East West University', department: 'Computer Science & Engineering', academicYear: '2nd year',
      bio: 'Learning Django and data engineering. Eager to join a team.',
      about: 'I have done the courses and the tutorials; now I want a real project with code review and deadlines.',
      skills: ['Python', 'Django', 'SQL', 'HTML', 'CSS'],
      interests: ['web', 'data'], availability: 'available', links: { github: 'https://github.com/' },
      completedProjects: 1, experienceScore: 1, lastActive: ago(45), avatar: null,
      portfolio: [], experience: [], achievements: [], collaborations: []
    },
    {
      id: 'stu-13', name: 'Sumaiya Islam', gender: 'Female', studentId: '1931245642', email: 'sumaiya.islam@northsouth.edu', password: 'campus123',
      university: 'North South University', department: 'Pharmacy', academicYear: '4th year',
      bio: 'Pharmacy student researching medication adherence apps.',
      about: 'I am looking for developers and designers to build a reminder app we can test in a small clinical study.',
      skills: ['Academic Writing', 'Literature Review', 'Data Collection', 'SPSS'],
      interests: ['research', 'app'], availability: 'limited', links: {},
      completedProjects: 3, experienceScore: 4, lastActive: ago(300), avatar: null,
      portfolio: [], experience: [], achievements: [{ id: 'ac-10', title: 'Poster, Asian Pharmacy Congress', year: '2026', detail: '' }], collaborations: []
    },
    {
      id: 'stu-14', name: 'Fahim Morshed', gender: 'Male', studentId: '201-15-3302', email: 'fahim.morshed@diu.edu.bd', password: 'campus123',
      university: 'Daffodil International University', department: 'Media & Communication', academicYear: '3rd year',
      bio: 'Video editor and content writer for student brands.',
      about: 'Short-form video, scripts and social strategy. I have grown two club pages past 20k followers.',
      skills: ['Content Writing', 'Marketing', 'Motion Design', 'Photoshop'],
      interests: ['business', 'graphic'], availability: 'available', links: { instagram: 'https://instagram.com/' },
      completedProjects: 8, experienceScore: 6, lastActive: ago(20), avatar: null,
      portfolio: [], experience: [], achievements: [], collaborations: []
    },
    {
      id: 'stu-15', name: 'Nusrat Jahan Mim', gender: 'Female', studentId: '1909012', email: 'nusrat.mim@cu.ac.bd', password: 'campus123',
      university: 'Chittagong University', department: 'Biotechnology', academicYear: 'Masters',
      bio: 'Bioinformatics with Python. Genomes, not just pipettes.',
      about: 'I analyse sequencing data and want to collaborate with ML folks on protein structure tasks.',
      skills: ['Python', 'Data Analysis', 'Machine Learning', 'Academic Writing', 'LaTeX'],
      interests: ['research', 'ai', 'data'], availability: 'limited', links: { github: 'https://github.com/' },
      completedProjects: 6, experienceScore: 7, lastActive: ago(720), avatar: null,
      portfolio: [], experience: [], achievements: [{ id: 'ac-11', title: 'Co-author, journal article on dengue serotypes', year: '2026', detail: '' }], collaborations: []
    },
    {
      id: 'stu-16', name: 'Ayon Barua', gender: 'Male', studentId: '22301190', email: 'ayon.barua@g.bracu.ac.bd', password: 'campus123',
      university: 'BRAC University', department: 'Mathematics', academicYear: '2nd year',
      bio: 'Math major into optimisation and game theory.',
      about: 'I like modelling problems: routing, scheduling, auctions. Looking for a project that needs someone to do the maths properly.',
      skills: ['Python', 'Statistics', 'MATLAB', 'LaTeX'],
      interests: ['research', 'data'], availability: 'available', links: {},
      completedProjects: 1, experienceScore: 2, lastActive: ago(180), avatar: null,
      portfolio: [], experience: [], achievements: [], collaborations: []
    }
  ];
})(window.CC = window.CC || {});
