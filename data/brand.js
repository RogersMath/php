/* PBSC review brand pack for Panthers Help Panthers.
   NOT FOR DISTRIBUTION. Palmer and the Palm Beach State College name and marks belong to the college.
   This pack is for college reviewers only until PBSC approves the branding. It is not covered by the
   project's MIT or CC BY licenses. For the open edition, replace this whole file with: PC.brand(null); */
PC.brand({
  id: 'pbsc-review',
  notice: 'This version is not cleared for distribution. PBSC brand approval pending.',
  fine: 'Review copy for Palm Beach State College. Not cleared for distribution. PBSC brand approval pending.',
  credits: [
    'This review copy uses Palmer, the PBSC panther, and the college’s America 250 logo, with the college’s name and marks. They belong to Palm Beach State College, appear here only for review while brand approval is pending, and are not covered by this project’s open licenses.'
  ],
  // the college's America 250 logo, as published at pbsc.edu/_resources/images/pbsc-logo-usa-250-v2.png
  logo: { src: 'brand/pbsc/pbsc_logo_250.webp', alt: 'Palm Beach State College' },
  guide: { name: 'Palmer', emoji: '🐾', role: 'PBSC’s panther · your guide', placeholder: false,
    avatar: 'brand/pbsc/palmer_face.webp', figure: 'brand/pbsc/palmer_wave.webp' },
  texts: {
    guideIntro: [
      { s: 'guide', t: 'Hi, I’m Palmer! You don’t need to know everything about college to help a friend. You need to care, ask good questions and know where to look.' },
      { s: 'guide', t: 'I’ll step in before any advice goes wrong. And when the real answer depends on PBSC’s rules, we’ll find the official source together.' }
    ],
    instructorsIntro: 'Panthers Help Panthers is a free, five-part story game. Students help classmates with real college problems, and Palmer, the PBSC panther, points them to official PBSC pages. Each Paw also works on its own.'
  }
});
// About page: the review copy explains its status instead of the open edition's placeholder note.
(function (about) {
  PC.db.text.about = Object.assign({}, about, {
    what: about.what.filter(p => !/placeholder/.test(p)).concat([
      'This is a review copy with Palmer and PBSC branding, made so college leaders can see what an official version would look like. It is not cleared for distribution. PBSC brand approval is pending.'
    ])
  });
})(PC.db.text.about);
