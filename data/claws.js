/* The five Paws (the file and the 'claw' field keep their old internal name). Each one is a principle, not a fixed set of questions.
   outcome and discuss are for instructors; reflect runs after each conversation and is never graded. */
PC.claw({
  id: 'purpose', n: 1, name: 'Purpose', emoji: '🧭', motto: 'Know where you’re going.',
  principle: 'A plan you’ve checked with the right people beats a guess. A good plan also has a backup.',
  outcome: 'Name where to check program requirements, and explain why a plan needs a backup.',
  discuss: 'Where did you get the information you used to choose your classes? How sure are you it was right?',
  reflect: { q: 'What’s one thing you’d want to check about your own plan?', opts: [
    { t: 'Which of my classes count toward my goal', g: 'An advisor can check that with you. Bring the question written down so you get a straight answer.' },
    { t: 'What jobs in my field are really like', g: 'The Occupational Outlook Handbook and PBSC’s career center are good places to start.' },
    { t: 'What my backup would be', g: 'Good. A backup isn’t giving up. It’s how you keep moving if plan A stalls.' }] }
});
PC.claw({
  id: 'learning', n: 2, name: 'Learning', emoji: '🧠', motto: 'Learn how to learn.',
  principle: 'Feeling familiar isn’t the same as knowing it. Test yourself, and spread your practice out.',
  outcome: 'Explain why testing yourself and spacing out practice beat rereading and cramming.',
  discuss: 'What’s your go-to way to study? How would you know if it’s actually working?',
  reflect: { q: 'Where could you test yourself instead of rereading?', opts: [
    { t: 'A class I’m taking now', g: 'Try it before your next quiz: close the notes, answer from memory, then check.' },
    { t: 'A test for work or a license', g: 'Same idea. Practice questions you answer cold will tell you more than rereading the manual.' },
    { t: 'Something I explain to other people', g: 'Teaching is a strong way to learn, because you have to pull the ideas from memory.' }] }
});
PC.claw({
  id: 'persistence', n: 3, name: 'Persistence', emoji: '🛤️', motto: 'Protect your progress.',
  principle: 'Problems are easier to fix early. Talk to someone before you disappear.',
  outcome: 'Name who to contact before stopping out, and explain why acting early matters.',
  discuss: 'If you fell behind in a class, who would you tell first? What would make that hard?',
  reflect: { q: 'If you got behind, who would you tell first?', opts: [
    { t: 'My professor', g: 'A short, honest email early beats silence. Say what happened and what you plan to do.' },
    { t: 'An advisor', g: 'Advisors can lay out your options and what each one means for your plan.' },
    { t: 'Financial Aid', g: 'Smart. Changes to your classes can affect your aid, so it’s worth asking first.' }] }
});
PC.claw({
  id: 'connection', n: 4, name: 'Connection', emoji: '🤝', motto: 'Build your support network.',
  principle: 'Strong students use help. Asking early is a skill, not a weakness.',
  outcome: 'Describe office hours, tutoring and clubs as normal tools that strong students use.',
  discuss: 'What keeps people from asking for help in college? What would make it easier?',
  reflect: { q: 'Who’s one person you could connect with this week?', opts: [
    { t: 'A professor', g: 'Bring one real question to office hours. That’s all it takes to start.' },
    { t: 'A classmate or study group', g: 'Ask someone to compare notes after class. Small starts count.' },
    { t: 'Someone at a campus office', g: 'They’re there for exactly that. You don’t need a big problem to stop by.' }] }
});
PC.claw({
  id: 'opportunity', n: 5, name: 'Opportunity', emoji: '🚪', motto: 'Prepare for what comes next.',
  principle: 'You have more experience than you think. Say it in plain words, and talk to people.',
  outcome: 'Turn a job or service experience into plain-language skills, and plan a networking conversation.',
  discuss: 'What’s something you’ve done, at work or at home, that shows a skill an employer would want?',
  reflect: { q: 'What experience of yours might count more than you think?', opts: [
    { t: 'A job I’ve had', g: 'Jobs build the skills employers ask for, like communication, teamwork and solving problems.' },
    { t: 'Taking care of family', g: 'That takes planning, patience and problem solving. Those are real skills.' },
    { t: 'Something I do for fun', g: 'Hobbies can show skills too. Fixing, organizing, creating and leading all count.' }] }
});
