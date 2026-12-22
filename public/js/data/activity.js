/**
 * Sample applications, notifications and conversations.
 *
 * Application  { id, projectId, applicantId, introduction, relevantSkills[], experience,
 *                contribution, motivation, role, status, createdAt }
 * Notification { id, userId, title, description, type, read, createdAt, link }
 * Message      { id, senderId, receiverId, content, timestamp }
 *
 * Used by the demo; the server also fills an empty database with the applications and team activity.
 */
(function (CC) {
  'use strict';
  const ago = CC.utils.minutesAgo;
  const H = 60, D = 60 * 24;

  CC.data.applications = [
    /* Sent by the demo user */
    { id: 'a-01', projectId: 'p-02', applicantId: 'stu-01', role: 'Annotation tool developer', introduction: 'Full-stack developer at BracU, I have built two internal tools with React and Node.', relevantSkills: ['React', 'Node.js', 'Python'], experience: 'Built LabSlot, a booking system used by three labs.', contribution: 'A fast keyboard-driven annotation tool with review queues.', motivation: 'I want to work on accessibility research that ships.', status: 'accepted', createdAt: ago(9 * D) },
    { id: 'a-02', projectId: 'p-14', applicantId: 'stu-01', role: 'Backend developer', introduction: 'I have written several Express APIs with PostgreSQL.', relevantSkills: ['Node.js', 'PostgreSQL', 'Git'], experience: 'LabSlot API, 40 endpoints, role-based access.', contribution: 'Clean REST API with tests and Docker deployment.', motivation: 'Hall meal tokens are a problem I live with.', status: 'pending', createdAt: ago(2 * D) },
    { id: 'a-03', projectId: 'p-03', applicantId: 'stu-01', role: 'Frontend developer', introduction: 'I build fast static sites.', relevantSkills: ['HTML', 'CSS', 'JavaScript'], experience: 'Portfolio sites for two clubs.', contribution: 'A site scoring 95+ on Lighthouse mobile.', motivation: 'I like photography.', status: 'rejected', createdAt: ago(3 * D) },
    { id: 'a-04', projectId: 'p-11', applicantId: 'stu-01', role: 'ML engineer', introduction: 'Comfortable with PyTorch basics.', relevantSkills: ['Python', 'Machine Learning'], experience: 'Course projects in ML.', contribution: 'Evaluation scripts and experiment tracking.', motivation: 'Curious about bioinformatics.', status: 'withdrawn', createdAt: ago(10 * D) },
    { id: 'a-05', projectId: 'p-13', applicantId: 'stu-01', role: 'Dashboard developer', introduction: 'I make dashboards people actually read.', relevantSkills: ['JavaScript', 'React', 'PostgreSQL'], experience: 'Dhaka Air Quality Dashboard frontend.', contribution: 'Route comparison dashboard with maps.', motivation: 'I ride the shuttle every day.', status: 'pending', createdAt: ago(20 * H) },

    /* Received on the demo user's project p-01 */
    { id: 'a-06', projectId: 'p-01', applicantId: 'stu-12', role: 'Backend developer', introduction: 'Second-year CSE student at EWU learning Django.', relevantSkills: ['Python', 'Django', 'SQL'], experience: 'Course projects and a library management system.', contribution: 'API endpoints for practice sessions and progress tracking.', motivation: 'I want code review from people who ship.', status: 'pending', createdAt: ago(3 * H) },
    { id: 'a-07', projectId: 'p-01', applicantId: 'stu-15', role: 'ML enthusiast', introduction: 'Bioinformatics masters student; I do a lot of applied ML.', relevantSkills: ['Python', 'Machine Learning', 'Data Analysis'], experience: 'Sequence classification models, published work.', contribution: 'Improve the recommendation model with knowledge tracing.', motivation: 'Education is where ML can help most people.', status: 'pending', createdAt: ago(26 * H) },
    { id: 'a-08', projectId: 'p-01', applicantId: 'stu-03', role: 'Product designer', introduction: 'Product designer, interned at Pathao.', relevantSkills: ['Figma', 'UI/UX', 'User Research'], experience: 'Rickshaw fare app, Campus Lost & Found.', contribution: 'Practice flow and teacher dashboard design, tested with students.', motivation: 'We worked well together on Lost & Found.', status: 'pending', createdAt: ago(2 * D) },
    { id: 'a-09', projectId: 'p-01', applicantId: 'stu-07', role: 'Backend developer', introduction: 'Competitive programmer, Go and Postgres.', relevantSkills: ['Go', 'PostgreSQL'], experience: 'Judge-lite.', contribution: 'Backend services.', motivation: 'Want a real product.', status: 'rejected', createdAt: ago(4 * D) },
    { id: 'a-10', projectId: 'p-15', applicantId: 'stu-12', role: 'Frontend developer', introduction: 'Keen to learn.', relevantSkills: ['HTML', 'CSS'], experience: 'Coursework.', contribution: 'Frontend pages.', motivation: 'First real project.', status: 'accepted', createdAt: ago(130 * D) }
  ];

  CC.data.notifications = [
    { id: 'n-01', userId: 'stu-01', type: 'application', title: 'New application on Pathshala AI', description: 'Mahin Kabir applied as Backend developer.', read: false, createdAt: ago(3 * H), link: 'my-projects.html?project=p-01' },
    { id: 'n-02', userId: 'stu-01', type: 'profile', title: 'Your profile was viewed 14 times', description: 'Most views came from people searching for React.', read: false, createdAt: ago(5 * H), link: 'profile.html' },
    { id: 'n-03', userId: 'stu-01', type: 'deadline', title: 'Milestone due in 5 days', description: 'Practice flow prototype for Pathshala AI.', read: false, createdAt: ago(8 * H), link: 'team.html?project=p-01' },
    { id: 'n-04', userId: 'stu-01', type: 'application', title: 'New application on Pathshala AI', description: 'Nusrat Jahan Mim applied as ML enthusiast.', read: true, createdAt: ago(26 * H), link: 'my-projects.html?project=p-01' },
    { id: 'n-05', userId: 'stu-01', type: 'invitation', title: 'Team invitation', description: 'Zarif Ahmed invited you to join Second Shelf as Mobile developer.', read: false, createdAt: ago(30 * H), link: 'project.html?id=p-04' },
    { id: 'n-06', userId: 'stu-01', type: 'rejected', title: 'Proposal not selected', description: 'Tasnim Chowdhury chose another applicant for the photography club site.', read: true, createdAt: ago(3 * D), link: 'applications.html' },
    { id: 'n-07', userId: 'stu-01', type: 'match', title: 'A new project matches your skills', description: 'Backend for a hostel meal management system needs Node.js and PostgreSQL.', read: true, createdAt: ago(4 * D), link: 'project.html?id=p-14' },
    { id: 'n-08', userId: 'stu-01', type: 'accepted', title: 'Proposal accepted', description: 'Arif Hossain accepted you onto the Bangla Sign Language dataset team.', read: true, createdAt: ago(8 * D), link: 'team.html?project=p-02' }
  ];

  /* Conversations are derived from messages between the demo user and others. */
  CC.data.messages = [
    { id: 'm-01', senderId: 'stu-11', receiverId: 'stu-01', content: 'Pushed the question card. Can you check the Bangla font rendering on Android?', timestamp: ago(52) },
    { id: 'm-02', senderId: 'stu-01', receiverId: 'stu-11', content: 'On it. Hind Siliguri looked fine on my phone, I will test on the lab tablets too.', timestamp: ago(48) },
    { id: 'm-03', senderId: 'stu-11', receiverId: 'stu-01', content: 'Perfect. Also, should the hint button show after the first wrong answer or always?', timestamp: ago(41) },

    { id: 'm-04', senderId: 'stu-02', receiverId: 'stu-01', content: 'Welcome to the team! First recording session is this Saturday at 10am.', timestamp: ago(8 * D) },
    { id: 'm-05', senderId: 'stu-01', receiverId: 'stu-02', content: 'Thanks Arif bhai. I will bring a draft of the annotation tool.', timestamp: ago(8 * D - 30) },
    { id: 'm-06', senderId: 'stu-02', receiverId: 'stu-01', content: 'Great. Keyboard shortcuts would make annotators much faster.', timestamp: ago(2 * D) },

    { id: 'm-07', senderId: 'stu-03', receiverId: 'stu-01', content: 'I applied to Pathshala AI as designer, would love to work together again.', timestamp: ago(2 * D) },

    { id: 'm-08', senderId: 'stu-08', receiverId: 'stu-01', content: 'Saw your LabSlot project. Any chance you would consider Second Shelf?', timestamp: ago(31 * H) },
    { id: 'm-09', senderId: 'stu-01', receiverId: 'stu-08', content: 'Maybe after the Pathshala pilot in March. Send me the scope?', timestamp: ago(29 * H) }
  ];
})(window.CC = window.CC || {});
