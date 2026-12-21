'use strict';

// Each entry under questions adds one selectable spark to that study.
const studies = [
  {
    title: 'Structure',
    subtitle: 'How does the world become intelligible?',
    questions: [
      {
        name: 'Meaning',
        question: 'What makes a pattern meaningful?'
      },
      {
        name: 'Invariance',
        question: 'What remains invariant across perspectives?'
      },
      {
        name: 'Convergence',
        question: 'In what sense do representations converge?'
      }
    ]
  },
  {
    title: 'Reasoning',
    subtitle: 'How do we know what we know?',
    questions: [
      {
        name: 'Inference',
        question: 'How do we reach beyond what we observe?'
      },
      {
        name: 'Assumptions',
        question: 'Which assumptions go unseen?'
      },
      {
        name: 'Evidence',
        question: 'When should evidence change our minds?'
      }
    ]
  },
  {
    title: 'Agency',
    subtitle: 'Who makes things happen?',
    questions: [
      {
        name: 'Collective intelligence',
        question: 'How does collective intelligence emerge?'
      },
      {
        name: 'Attribution',
        question: 'Is agency discovered or bestowed?'
      },
      {
        name: 'Power',
        question: 'What gives intelligence the power to act?'
      }
    ]
  }
];
