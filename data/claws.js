/* The five Paws (the file and the 'claw' field keep their old internal name). Each one is a principle, not a fixed set of questions.
   outcome and discuss are for instructors; reflect runs after each conversation and is never graded. */
PC.claw({
  id: 'purpose', n: 1, name: 'Purpose', emoji: '🧭', motto: 'Know where you’re going.',
  principle: 'A plan you’ve checked with the right people beats a guess. A good plan also has a backup.',
  outcome: 'Name where to check program requirements, and explain why a plan needs a backup.',
  discuss: 'Where did you get the information you used to choose your classes? How sure are you it was right?',
  reflect: { q: 'What’s one thing you’d want to check about your own plan?', opts: [
    { t: 'Which of my classes count toward my goal', g: 'An advisor can check that with you. Bring your question written down so you get a clear answer.' },
    { t: 'What jobs in my field are really like', g: 'The U.S. government’s free job guide and PBSC’s career center are good places to start.' },
    { t: 'What my backup would be', g: 'Good. A backup isn’t giving up. It’s how you keep going if plan A gets stuck.' }] }
});
PC.claw({
  id: 'learning', n: 2, name: 'Learning', emoji: '🧠', motto: 'Learn how to learn.',
  principle: 'Notes that look easy aren’t the same as knowing it. Test yourself, and study a little at a time.',
  outcome: 'Explain why testing yourself and spacing out practice beat rereading and cramming.',
  discuss: 'What’s your go-to way to study? How would you know if it’s actually working?',
  reflect: { q: 'Where could you quiz yourself instead of rereading?', opts: [
    { t: 'A class I’m taking now', g: 'Try it before your next quiz: close your notes, answer from memory, then check.' },
    { t: 'A test for work or a license', g: 'Same idea. Practice questions you answer on your own tell you more than reading the book again.' },
    { t: 'Something I explain to other people', g: 'Teaching is a great way to learn, because you have to pull the ideas from memory.' }] }
});
PC.claw({
  id: 'persistence', n: 3, name: 'Persistence', emoji: '🛤️', motto: 'Protect your progress.',
  principle: 'Problems are easier to fix early. Talk to someone before you disappear.',
  outcome: 'Name who to contact before stopping out, and explain why acting early matters.',
  discuss: 'If you fell behind in a class, who would you tell first? What would make that hard?',
  reflect: { q: 'If you got behind, who would you tell first?', opts: [
    { t: 'My professor', g: 'A short, honest email early beats saying nothing. Say what happened and what you plan to do.' },
    { t: 'An advisor', g: 'Advisors can lay out your choices and what each one means for your plan.' },
    { t: 'Financial Aid', g: 'Smart. Changing your classes can change your aid, so it’s worth asking first.' }] }
});
PC.claw({
  id: 'connection', n: 4, name: 'Connection', emoji: '🤝', motto: 'Find your people.',
  principle: 'Strong students use help. Asking early is a skill, not a weakness.',
  outcome: 'Describe office hours, tutoring and clubs as normal tools that strong students use.',
  discuss: 'What keeps people from asking for help in college? What would make it easier?',
  reflect: { q: 'Who’s one person you could get to know this week?', opts: [
    { t: 'A professor', g: 'Bring one real question to office hours. That’s all it takes to start.' },
    { t: 'A classmate or study group', g: 'Ask someone to compare notes after class. Small starts count.' },
    { t: 'Someone at a campus office', g: 'Helping students is their job. You don’t need a big problem to stop by.' }] }
});
PC.claw({
  id: 'opportunity', n: 5, name: 'Opportunity', emoji: '🚪', motto: 'Get ready for what’s next.',
  principle: 'You have more experience than you think. Say it in plain words, and talk to people.',
  outcome: 'Turn a job or service experience into plain-language skills, and plan a networking conversation.',
  discuss: 'What’s something you’ve done, at work or at home, that shows a skill an employer would want?',
  reflect: { q: 'What have you done that might count more than you think?', opts: [
    { t: 'A job I’ve had', g: 'Jobs teach the skills bosses look for, like talking with people, teamwork and solving problems.' },
    { t: 'Taking care of family', g: 'That takes planning, patience and solving problems. Those are real skills.' },
    { t: 'Something I do for fun', g: 'Hobbies can show skills too. Fixing, planning, making things and leading all count.' }] }
});
