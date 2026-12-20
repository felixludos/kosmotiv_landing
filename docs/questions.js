'use strict';

// Each entry under questions adds one selectable spark to that study.
const studies = [
  {
    title: 'Causality',
    subtitle: 'What changes when we intervene?',
    questions: [
      {
        name: 'Counterfactuals',
        question: 'What would have happened without us?',
        example: 'A robot nudges a ball just as the train starts to brake. How much of the ball’s motion belongs to the push?'
      },
      {
        name: 'Shortcuts',
        question: 'Can the right answer hide the wrong reason?',
        example: 'A student who learned the rule and one who memorized the answers might ace the same exam. What would you change on the next test to tell them apart?'
      },
      {
        name: 'Feedback',
        question: 'Can a prediction make itself true?',
        example: 'A recommendation puts one song in front of a million listeners. Tomorrow’s chart calls it a hit. How much of that popularity did the system create?'
      }
    ]
  },
  {
    title: 'Representation',
    subtitle: 'What can a model afford to forget?',
    questions: [
      {
        name: 'Similarity',
        question: 'Do two models see the same resemblance?',
        example: 'Both put two dogs next to each other in a collection of photos. Would they still agree if we swapped the backgrounds?'
      },
      {
        name: 'Hidden assumptions',
        question: 'What did the model take for granted?',
        example: 'You ask an assistant to prepare a message. It assumes you want it sent. Could you spot and correct that assumption before it acts?'
      },
      {
        name: 'Abstraction',
        question: 'When is a sketch enough?',
        example: 'A subway map distorts the city to make a journey easier to plan. Which details would it need to put back if you decided to walk?'
      }
    ]
  },
  {
    title: 'Collective intelligence',
    subtitle: 'How do many voices shape one decision?',
    questions: [
      {
        name: 'Changing minds',
        question: 'Does your vote survive an amendment?',
        example: 'You backed a proposal before its budget doubled. Which edits should trigger a request to confirm your vote?'
      },
      {
        name: 'Delegation',
        question: 'Where does influence accumulate?',
        example: 'You pass your vote to a friend who passes it on again. How much power can end up with someone you never chose?'
      },
      {
        name: 'Disagreement',
        question: 'What gets lost in an average?',
        example: 'Two films have the same rating. One divides the audience and the other leaves everyone indifferent. How could a ranking show the difference?'
      }
    ]
  }
];
