/* Institutional resource directory. Kept apart from game logic so staff can maintain it.
   Rules: only status 'verified' entries appear in play. Blurbs say only what the official page says.
   Never put hours, deadlines, eligibility rules, staff names or phone numbers here; link the page instead.
   reviewBy marks a link that goes stale on a known date (e.g. a term calendar). */
(function () {
const V = '2026-12-09';
const PBSC = 'Palm Beach State College';
PC.resource({ id: 'slc', name: 'Student Learning Center', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/slc/index.php', needs: ['tutoring', 'math', 'science', 'writing'],
  blurb: 'Tutoring for PBSC students in subjects like math, science and writing, online or in person on five campuses. The page explains how to book.',
  review: 'Check that the page still covers online and in-person tutoring.' });
PC.resource({ id: 'advising', name: 'Academic Advising', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/academics/academic-advising.php', needs: ['planning', 'program requirements', 'transfer', 'withdrawal options'],
  blurb: 'Advisors are assigned by career pathway. They help you plan your classes, understand program requirements, check financial aid fit and make sure credits will transfer.',
  review: 'Confirm the pathway-based advisor model and how students contact advisors.' });
PC.resource({ id: 'financial-aid', name: 'Financial Aid', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/financial-aid/index.php', needs: ['FAFSA', 'grants', 'aid questions'],
  blurb: 'How to file the FAFSA, keep your aid from year to year and get help, including FAFSA workshops.',
  review: 'Confirm the page still says a new FAFSA is needed each year and mentions workshops.' });
PC.resource({ id: 'scholarships', name: 'Foundation Scholarships', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/financial-aid/foundation-scholarships.php', needs: ['scholarships'],
  blurb: 'More than 200 scholarships with all kinds of criteria. Many also ask for a completed FAFSA.',
  review: 'Confirm the scholarship count wording.' });
PC.resource({ id: 'calendar', name: 'Academic Calendar: Spring 2027', unit: PBSC, status: 'verified', verified: V, reviewBy: '2027-05-04',
  url: 'https://www.pbsc.edu/academic-calendar/spring-2027.php', needs: ['deadlines', 'withdrawal dates'],
  blurb: 'Term dates and deadlines, including the last day to withdraw. Each term has its own calendar page.',
  review: 'Term-specific link. Replace with the current term’s calendar each term.' });
PC.resource({ id: 'career', name: 'Center for Career and Transfer Success', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/career-center/index.php', needs: ['internships', 'résumés', 'networking', 'interviews', 'transfer'],
  blurb: 'Career, internship, job search and transfer advising, in person or online, including help with résumés, networking and interview prep.',
  review: 'Confirm the list of career advising services.' });
PC.resource({ id: 'career-assess', name: 'Career Services and Resources', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/career-center/career-services-and-resources.php', needs: ['choosing a major', 'career exploration'],
  blurb: 'Career assessments and exploration tools, plus how to book a meeting with a career advisor.',
  review: 'Confirm the assessments are still listed.' });
PC.resource({ id: 'veterans', name: 'Military and Veterans Services', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/military-veterans-services/index.php', needs: ['veterans', 'military benefits'],
  blurb: 'Advisors for military-affiliated students, Veterans Success Centers, and help turning the skills you already have into a path forward.',
  review: 'Confirm services listed for student veterans.' });
PC.resource({ id: 'veterans-life', name: 'Military-Affiliated Student Life', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/military-veterans-services/veterans-student-life.php', needs: ['veterans', 'mentors', 'networking'],
  blurb: 'Student Veterans Clubs, a peer mentor program for new student veterans, and a mentorship program with veteran leaders in business and the community.',
  review: 'Confirm both mentor programs are still offered.' });
PC.resource({ id: 'nursing-rn', name: 'Nursing (Registered Nurse, A.S.)', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/programs/registered-nursing-as.php', needs: ['nursing', 'program requirements'],
  blurb: 'The official program page: admission requirements, prerequisites and the steps to apply, starting with an information session.',
  review: 'Confirm the steps to apply still begin with an information session.' });
PC.resource({ id: 'limited-access', name: 'Limited and Controlled Access Program Applications', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/admissions/limited-controlled-access-program-applications.php', needs: ['program applications', 'deadlines'],
  blurb: 'Application periods and deadlines for programs with their own admission, such as nursing.',
  review: 'Confirm nursing is still listed.' });
PC.resource({ id: 'student-life', name: 'Student Life and Activities', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/student-life/index.php', needs: ['clubs', 'belonging', 'student government'],
  blurb: 'More than 100 clubs and organizations, sports and student government on every campus. Online students can join too.',
  review: 'Confirm the club count wording and that online students are welcome.' });
PC.resource({ id: 'trio-sss', name: 'TRIO Student Support Services', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/trio/student-support-services.php', needs: ['first-generation students', 'advising', 'tutoring'],
  blurb: 'A federally funded program offering advising, tutoring and other support to eligible students, including first-generation college students. The page lists who qualifies.',
  review: 'Confirm eligibility categories are still listed on the page.' });
PC.resource({ id: 'accessibility', name: 'Center for Student Accessibility', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/student-accessibility/index.php', needs: ['accommodations', 'disability'],
  blurb: 'Support and accommodations for students with medical, physical, psychological or temporary disabilities.',
  review: 'Accessibility-related scenarios need review by this office before publication.' });
PC.resource({ id: 'counseling', name: 'Student Counseling', unit: PBSC, status: 'verified', verified: V,
  url: 'https://www.pbsc.edu/wellbeing/student-counseling.php', needs: ['stress', 'mental health'],
  blurb: 'Counseling on all five campuses and online, in person or virtual, plus support groups.',
  review: 'Not used in standard scenarios yet. Sensitive scenarios need counseling review.' });
PC.resource({ id: 'studentaid-elig', name: 'Federal Student Aid Eligibility', unit: 'U.S. Department of Education', status: 'verified', verified: V,
  url: 'https://studentaid.gov/understand-aid/eligibility', needs: ['FAFSA', 'eligibility'],
  blurb: 'The federal list of who can get federal student aid. It covers things like financial need, citizenship and enrollment in an eligible program.',
  review: 'Confirm the eligibility list still does not include an age limit.' });
PC.resource({ id: 'bls', name: 'Occupational Outlook Handbook', unit: 'U.S. Bureau of Labor Statistics', status: 'verified', verified: V,
  url: 'https://www.bls.gov/ooh/', needs: ['career research'],
  blurb: 'A free federal guide to hundreds of jobs: what workers do, what they earn, the job outlook and the education needed.',
  review: 'Stable federal source.' });
})();
