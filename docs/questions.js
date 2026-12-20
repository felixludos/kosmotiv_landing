'use strict';

// Each entry under questions adds one selectable spark to that study.
const studies = [
  {
    title: 'Causality',
    subtitle: 'What changes when we intervene?',
    questions: [
      {
        name: 'Counterfactuals',
        question: 'What would have happened without us?'
      },
      {
        name: 'Shortcuts',
        question: 'Can the right answer hide the wrong reason?'
      },
      {
        name: 'Feedback',
        question: 'Can a prediction make itself true?'
      }
    ]
  },
  {
    title: 'Representation',
    subtitle: 'What can a model afford to forget?',
    questions: [
      {
        name: 'Similarity',
        question: 'Do two models see the same resemblance?'
      },
      {
        name: 'Hidden assumptions',
        question: 'What did the model take for granted?'
      },
      {
        name: 'Abstraction',
        question: 'When is a sketch enough?'
      }
    ]
  },
  {
    title: 'Collective intelligence',
    subtitle: 'How do many voices shape one decision?',
    questions: [
      {
        name: 'Changing minds',
        question: 'Does your vote survive an amendment?'
      },
      {
        name: 'Delegation',
        question: 'Where does influence accumulate?'
      },
      {
        name: 'Disagreement',
        question: 'What gets lost in an average?'
      }
    ]
  }
];
