export const teachingKits=[
 {
  id:'office-hours',title:'Office Hours',place:'Advising office',host:'Amara',guest:'Luis',
  lead:'Clarify a student’s question, review an example, and agree on a next step.',
  phases:[
   {name:'Office Hours · Open a question',description:'Invite the learner to show where they got stuck.',art:'Question',speaker:'Right',
    line:'I can summarize the article, but I’m stuck on how to connect it to my claim.',
    action:'Listen and nod',reaction:'Ask',board:'Start with a question',labels:['What did you try?','Where is the gap?','What do you need?']},
   {name:'Office Hours · Work through an example',description:'Use the draft to connect evidence to a claim.',art:'Book',speaker:'Left',
    line:'Pick one claim in your draft. Underline the evidence and explain how it supports that claim.',
    action:'Point to board',reaction:'Listen and nod',board:'Connect the evidence',labels:['Choose a claim','Mark the evidence','Explain the link']},
   {name:'Office Hours · Confirm next steps',description:'Have the learner say what they will do after the meeting.',art:'Check',speaker:'Right',
    line:'I’ll revise that paragraph today. I’ll bring the original and revised versions to our next meeting.',
    action:'Listen and nod',reaction:'Agree',board:'Before we meet again',labels:['Revise a paragraph','Keep both versions','Bring one question']}
  ]
 },
 {
  id:'coaching',title:'Coaching Conversation',place:'Coaching room',host:'Farah',guest:'Theo',
  lead:'Discuss what happened, agree on one improvement, and schedule a follow-up.',
  phases:[
   {name:'Coaching · Invite a reflection',description:'Ask a neutral question about a specific moment.',art:'Feedback',speaker:'Left',
    line:'When the plan changed halfway through the meeting, what did you notice about how the group responded?',
    action:'Ask',reaction:'Listen and nod',board:'Start with observation',labels:['Name the moment','Ask what changed','Listen first']},
   {name:'Coaching · Choose one improvement',description:'Let the person being coached propose a concrete change.',art:'Target',speaker:'Right',
    line:'People left with different ideas about the deadline. Next time I’ll pause and ask everyone to confirm it aloud.',
    action:'Listen and nod',reaction:'Present',board:'Try one change',labels:['Pause the meeting','Confirm the date','Check agreement']},
   {name:'Coaching · Set a follow-up',description:'Agree when you will check whether the change helped.',art:'Calendar',speaker:'Left',
    line:'Let’s try that at Thursday’s meeting. We’ll spend five minutes afterward checking what people understood.',
    action:'Agree',reaction:'Listen and nod',board:'Follow up Thursday',labels:['Try it Thursday','Check clarity','Adjust together']}
  ]
 },
 {
  id:'skills-practice',title:'Skills Practice',place:'Practice studio',host:'Simone',guest:'Arjun',
  lead:'Model a skill, let a learner practice it, and give specific feedback.',
  phases:[
   {name:'Skills Practice · Model the task',description:'Demonstrate the three parts of a clear handoff.',art:'Steps',speaker:'Left',
    line:'A clear handoff names the task, says who owns it, and gives a deadline. I’ll model all three.',
    action:'Point to board',reaction:'Listen and nod',board:'Three parts of a handoff',labels:['Name the task','Say who owns it','Give a deadline']},
   {name:'Skills Practice · Rehearse the handoff',description:'Give the learner a turn while a partner listens.',art:'Conversation',speaker:'Right',
    line:'I’ll send the revised outline to the team by three tomorrow. Could you review it before I send it?',
    action:'Listen and nod',reaction:'Present',board:'Your turn',labels:['Name the task','Confirm ownership','Set a time']},
   {name:'Skills Practice · Give feedback',description:'Name one thing the learner did well and one action to try again.',art:'Check',speaker:'Left',
    line:'You named the deliverable and the time. Now try the handoff again and say who will review the outline.',
    action:'Present',reaction:'Listen and nod',board:'Try it again',labels:['Keep the deadline','Name the reviewer','Repeat the handoff']}
  ]
 }
];
