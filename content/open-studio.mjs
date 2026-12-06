// Shared Open Studio week template. Every course uses the same module shape for Weeks 10–15 in every course:
// one Start-here page and the "Open Studio progress report" assignment. Each course passes its own weekly focus.

export const progressPrompts = [
  'What changed or moved forward since the last report?',
  'What is your next concrete production step?',
  'What adjustment, blocker, or question should I know about?',
];

export function openStudio({n, planName, planHref, focus}) {
  const week = 9 + n;
  return {
    week,
    emoji: '🛠️',
    module: `Final Project — Open Studio ${n}`,
    canvas: {startPage: `Week ${week}: Final Project — Open Studio ${n}`},
    kind: 'open-studio',
    lede: `Protected studio time for your final. This week, aim to ${focus.aim}`,
    goals: focus.goals,
    firstPass: {title: focus.title, see: focus.see, try: focus.try, check: focus.check, links: focus.links},
    steps: [
      {id: 'step-bring', icon: 'folder', title: 'Bring your plan and files', canvasPage: `Week ${week}: Final Project — Open Studio ${n}`,
        body: `Bring your ${planName}, your current working files, and one question that is slowing you down.`,
        links: [[planHref, 'Week 9 · Concept and Storyboard']]},
      {id: 'step-build', icon: 'build', title: focus.stepTitle, canvasPage: null, body: focus.stepBody, links: focus.stepLinks},
      {id: 'step-report', icon: 'note', title: 'Write your progress report', canvasPage: null,
        body: 'Write 3–6 sentences in your own words and attach evidence of the current work: a screenshot, a draft page, or a short clip. Report the real state of the work. A setback or a smaller fallback is useful information.',
        links: [['#progress-note', 'Copy the report prompts']]},
    ],
    progressNote: true,
    handIn: {
      assignment: 'Open Studio progress report',
      summary: 'Required every Open Studio week. It is graded complete or incomplete.',
      items: progressPrompts.concat(['Evidence of the current work']),
    },
    deeper: [
      {summary: 'Running out of time?', body: 'Cut scope, not quality. A complete, working smaller version is better than an ambitious unfinished one. Ask during class which part to drop.', links: []},
    ],
    catchUp: {
      practiced: 'Building the final from the Week 9 plan.',
      try: 'Open your plan and finish the smallest piece you can show today.',
      check: 'Submit this week’s progress report with honest evidence, even if the work moved less than you hoped.',
    },
  };
}
