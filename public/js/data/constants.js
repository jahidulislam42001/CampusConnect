/**
 * Reference data: categories, project types, skills, universities, departments.
 * The server reads these lists from this file too (server/reference.js).
 */
(function (CC) {
  'use strict';
  CC.data = CC.data || {};

  CC.data.CATEGORIES = [
    { id: 'web', name: 'Web Development', icon: 'code-xml', blurb: 'Sites, web apps, APIs and the people who ship them.' },
    { id: 'ai', name: 'Artificial Intelligence', icon: 'brain', blurb: 'Models, agents, NLP and computer vision.' },
    { id: 'data', name: 'Data Science', icon: 'chart-column', blurb: 'Analysis, dashboards, statistics and pipelines.' },
    { id: 'app', name: 'App Development', icon: 'smartphone', blurb: 'Android, iOS and cross-platform apps.' },
    { id: 'uiux', name: 'UI/UX Design', icon: 'pen-tool', blurb: 'Research, flows, prototypes and design systems.' },
    { id: 'research', name: 'Research & Innovation', icon: 'flask-conical', blurb: 'Papers, experiments and thesis groups.' },
    { id: 'graphic', name: 'Graphic Design', icon: 'palette', blurb: 'Brand identity, posters, motion and print.' },
    { id: 'business', name: 'Business & Entrepreneurship', icon: 'rocket', blurb: 'Startups, pitch decks, marketing and ops.' }
  ];

  CC.data.PROJECT_TYPES = [
    { id: 'freelance', name: 'Freelance Gig' },
    { id: 'personal', name: 'Personal Project' },
    { id: 'academic', name: 'Academic Project' },
    { id: 'research', name: 'Research Collaboration' }
  ];

  CC.data.SKILL_GROUPS = {
    'Programming': ['C', 'C++', 'Java', 'Python', 'JavaScript', 'TypeScript', 'Go', 'Kotlin', 'Swift', 'Dart'],
    'Web Development': ['HTML', 'CSS', 'React', 'Next.js', 'Vue', 'Node.js', 'Express', 'Django', 'Laravel', 'Tailwind CSS'],
    'Data Science': ['SQL', 'Machine Learning', 'Data Analysis', 'Pandas', 'TensorFlow', 'PyTorch', 'Power BI', 'Statistics', 'NLP', 'Computer Vision'],
    'Mobile': ['Flutter', 'React Native', 'Android', 'iOS'],
    'Design': ['Figma', 'UI/UX', 'Graphic Design', 'Illustrator', 'Photoshop', 'Motion Design', 'User Research', 'Branding'],
    'Research': ['Academic Writing', 'Data Collection', 'Literature Review', 'SPSS', 'LaTeX', 'Survey Design'],
    'Business': ['Marketing', 'Pitching', 'Financial Modelling', 'Content Writing', 'Project Management', 'Public Speaking'],
    'Engineering': ['Arduino', 'IoT', 'AutoCAD', 'MATLAB', 'Embedded C', 'Firebase', 'MongoDB', 'PostgreSQL', 'Docker', 'Git']
  };
  CC.data.ALL_SKILLS = Object.values(CC.data.SKILL_GROUPS).flat();

  CC.data.UNIVERSITIES = [
    'BRAC University', 'University of Dhaka', 'BUET', 'North South University',
    'Independent University, Bangladesh', 'East West University', 'SUST',
    'KUET', 'AIUB', 'Islamic University of Technology', 'Daffodil International University', 'Chittagong University',
    'United International University'
  ];

  CC.data.DEPARTMENTS = [
    'Computer Science & Engineering', 'Electrical & Electronic Engineering', 'Business Administration',
    'Architecture', 'Economics', 'Pharmacy', 'English', 'Mathematics', 'Fine Arts', 'Civil Engineering',
    'Media & Communication', 'Biotechnology'
  ];

  CC.data.ACADEMIC_YEARS = ['1st year', '2nd year', '3rd year', '4th year', 'Masters', 'Graduated'];

  /** What people agree to at sign-up; also on the terms page. */
  CC.data.RULES = [
    'Use your real name and a university email you control.',
    'Describe projects honestly, including whether they are paid.',
    'Give everyone on a team credit for their work.',
    'Be respectful in messages. Harassment, hate and threats lead to a ban.',
    'Don’t post spam, scams or work that isn’t yours.',
    'Don’t ask others to do your exams or graded work for you.'
  ];

  /** Asked at sign-up to draw a fitting avatar; never shown as text to other students. */
  CC.data.GENDERS = ['Male', 'Female', 'Prefer not to say'];

  CC.data.AVAILABILITY = [
    { id: 'available', name: 'Open to projects' },
    { id: 'limited', name: 'A few hours a week' },
    { id: 'busy', name: 'Not available now' }
  ];

  CC.data.EXPERIENCE_LEVELS = ['Beginner friendly', 'Intermediate', 'Advanced'];
  CC.data.COLLAB_METHODS = ['Remote', 'On campus', 'Hybrid'];

  CC.data.findCategory = (id) => CC.data.CATEGORIES.find((c) => c.id === id) || { id: id, name: id, icon: 'layers' };
  CC.data.findType = (id) => CC.data.PROJECT_TYPES.find((t) => t.id === id) || { id: id, name: id };
  CC.data.findAvailability = (id) => CC.data.AVAILABILITY.find((a) => a.id === id) || CC.data.AVAILABILITY[0];
})(window.CC = window.CC || {});
