// Content for milestones, withdrawal stages and sources.
// Timings are drawn from health-agency guidance (see SOURCES). Most long-term
// data comes from smoking cessation; where that matters, the text says so.

const MIN = 60 * 1000;
const HR = 60 * MIN;
const DAY = 24 * HR;

const SOURCES = {
  hse: { name: "HSE Ireland: Health benefits of quitting", url: "https://www2.hse.ie/living-well/quit-smoking/reasons-to-quit/health-benefits/" },
  hseCrave: { name: "HSE Ireland: Cravings and withdrawal", url: "https://www2.hse.ie/living-well/quit-smoking/get-help-to-quit/cravings-withdrawal/" },
  lung: { name: "American Lung Association: Benefits of quitting", url: "https://www.lung.org/quit-smoking/i-want-to-quit/benefits-of-quitting" },
  cc: { name: "Cleveland Clinic: Nicotine withdrawal", url: "https://my.clevelandclinic.org/health/diseases/21587-nicotine-withdrawal" },
  cdc: { name: "CDC: 7 common withdrawal symptoms", url: "https://www.cdc.gov/tobacco/campaign/tips/quit-smoking/7-common-withdrawal-symptoms/" },
  aus: { name: "Australian Government: What quitting feels like", url: "https://www.health.gov.au/topics/smoking-vaping-and-tobacco/how-to-quit/what-it-feels-like" },
  nida: { name: "NIDA: Nicotinic receptors take more than a month to normalize", url: "https://archives.drugabuse.gov/news-events/nida-notes/2009/10/abstinent-smokers-nicotinic-receptors-take-more-than-a-month-to-normalize" },
  dopa: { name: "Biological Psychiatry (2016): Dopamine function recovers ~3 months after quitting", url: "https://neurosciencenews.com/dopamine-smoking-neuroscience-4751/" },
  bmj: { name: "BMJ (2014): Mental health improves after quitting", url: "https://pubmed.ncbi.nlm.nih.gov/24524926/" },
  quitnow: { name: "QuitNow (Canada): Nicotine cravings & the 4 Ds", url: "https://quitnow.ca/how-quit/ready-quit/nicotine-cravings" },
  nhs: { name: "NHS: Managing withdrawal symptoms", url: "https://www.nhs.uk/better-health/quit-smoking/staying-smoke-free/managing-nicotine-withdrawal-symptoms" },
  slips: { name: "Smokefree.gov (NCI): Slips & relapses", url: "https://smokefree.gov/stay-smokefree-good/slips-relapses" },
};

const MILESTONES = [
  { t: 20 * MIN, title: "Heart rate settling",
    body: "Nicotine spikes your heart rate and blood pressure. About 20 minutes after your last hit, both start drifting back toward normal.",
    src: ["hse", "lung"] },
  { t: 8 * HR, title: "Most nicotine out of your blood",
    body: "Nicotine has a half-life of about 2 hours, so by now blood levels are a small fraction of what they were. This is also when cravings start building, which is normal.",
    src: ["hse"] },
  { t: 1 * DAY, title: "Day one done",
    body: "Your first full day. Blood pressure and circulation are already steadier. Withdrawal usually kicks in somewhere in the first 4–24 hours. Getting through it is the first real win.",
    src: ["cc", "lung"] },
  { t: 2 * DAY, title: "Taste & smell waking up",
    body: "Damaged nerve endings begin to recover and many people notice food tasting and smelling better around now.",
    src: ["hse", "lung"] },
  { t: 3 * DAY, title: "Nicotine cleared",
    body: "Nicotine is essentially gone from your body. Withdrawal typically peaks around days 2–3. Getting past this point means the worst of the physical part is usually behind you.",
    src: ["cc", "hse"] },
  { t: 7 * DAY, title: "One week",
    body: "Acute withdrawal is easing. Week one carries the highest relapse risk of the whole quit, and you've cleared it.",
    src: ["cc"] },
  { t: 14 * DAY, title: "Two weeks: circulation improving",
    body: "Anxiety, restlessness, headaches and sleep problems are usually improving. Circulation keeps improving and exercise starts to feel easier.",
    src: ["hse", "lung"] },
  { t: 21 * DAY, title: "Three weeks: sleep back on track",
    body: "Sleep problems and constipation from withdrawal usually settle within 2–3 weeks.",
    src: ["hseCrave", "cdc"] },
  { t: 30 * DAY, title: "One month",
    body: "For most people the physical withdrawal is done (days to 3–4 weeks). Cravings get less frequent and weaker over the first 4–6 weeks. Lungs keep clearing and coughing tends to ease.",
    src: ["cc", "hseCrave", "hse"] },
  { t: 42 * DAY, title: "Six weeks: brain receptors resetting",
    body: "Nicotine makes your brain grow extra nicotine receptors. Imaging studies show they return toward normal over roughly 6–12 weeks, which is why cravings fade more and more from here.",
    src: ["nida"] },
  { t: 90 * DAY, title: "Three months: dopamine back to normal",
    body: "Research found the brain's dopamine (reward) system recovers about 3 months after quitting. Things feel rewarding again without nicotine, and the most vulnerable relapse window is behind you.",
    src: ["dopa", "lung"] },
  { t: 180 * DAY, title: "Six months: calmer baseline",
    body: "People who quit show lower anxiety, depression and stress, and better mood, than people who keep using. Nicotine was relieving its own withdrawal, not your stress. Coughing and shortness of breath keep improving (1–9 months).",
    src: ["bmj", "hse"] },
  { t: 365 * DAY, title: "One year",
    body: "A full year free. For people who quit smoking, the extra risk of heart disease drops to about half by this point. Long-term vaping data is still emerging, but your heart and lungs are no longer taking a daily nicotine load.",
    src: ["lung", "hse"] },
  { t: 730 * DAY, title: "Two years",
    body: "Cravings are rare and fleeting by now, mostly set off by old cues. You're a non-vaper.",
    src: [] },
];

// Withdrawal stages: what's hard + what helps. `from`/`to` are elapsed ms on the current streak.
const PHASES = [
  { from: 0, to: 1 * DAY, label: "Day 1", title: "The first 24 hours",
    hard: [
      "Cravings start within hours as nicotine levels drop, often strongest at your usual vape times.",
      "Restlessness and irritability, and your hands and mouth wanting the habit.",
      "Habit triggers everywhere: waking up, coffee, after meals, driving, breaks, stress.",
    ],
    helps: [
      "Get rid of every vape, pod and charger. Don't keep a “just in case”.",
      "Plan a replacement for each trigger: gum, a walk, water, a call.",
      "Tell someone you're quitting today.",
    ] },
  { from: 1 * DAY, to: 3 * DAY, label: "Days 2–3", title: "The peak",
    hard: [
      "Withdrawal usually peaks here: the strongest and most frequent cravings.",
      "Headaches, irritability, anger, anxiety and feeling on edge.",
      "Trouble concentrating, poor sleep, feeling hungrier than usual.",
    ],
    helps: [
      "Remember: this is the peak. It gets easier after day 3.",
      "Use the craving timer. Each one passes in a few minutes.",
      "Go easy on caffeine (it can hit harder now) and get outside or move.",
      "Ask your doctor or pharmacist about nicotine patches or gum if it's too much.",
    ] },
  { from: 3 * DAY, to: 7 * DAY, label: "Days 4–7", title: "Still rough, getting easier",
    hard: [
      "Nicotine is gone, but your brain is still adjusting: brain fog, tiredness, low mood.",
      "This week has the highest relapse risk overall. “Just one hit” thoughts show up.",
      "Sleep can still be disrupted; some people get vivid dreams.",
    ],
    helps: [
      "Keep your days structured and avoid the places/people you vaped with most.",
      "Sleep and eat on a schedule; snack on something crunchy instead of vaping.",
      "Every craving you outlast weakens the habit loop.",
    ] },
  { from: 7 * DAY, to: 14 * DAY, label: "Week 2", title: "Physical symptoms easing",
    hard: [
      "Cravings are now more about habit and boredom than chemistry.",
      "Some people get a cough or sore throat as airways clear; this usually settles.",
      "Overconfidence: “I've got this, one won't hurt.” This is a classic slip point.",
    ],
    helps: [
      "Notice which triggers still get you and plan for them specifically.",
      "Start exercising if you can. Breathing is already getting easier.",
      "Celebrate the week with what you've saved.",
    ] },
  { from: 14 * DAY, to: 30 * DAY, label: "Weeks 3–4", title: "Getting used to life without it",
    hard: [
      "Cravings are less frequent, but a trigger (stress, a party, drinking) can bring a strong one out of nowhere.",
      "Increased appetite and some weight gain are common.",
      "Constipation and sleep issues, if you had them, usually clear in 2–3 weeks.",
    ],
    helps: [
      "Be extra careful around alcohol. It's one of the biggest relapse triggers.",
      "Keep healthy snacks around, drink water, add fibre.",
      "Have a script for when someone offers you a hit.",
    ] },
  { from: 30 * DAY, to: 90 * DAY, label: "Months 2–3", title: "Your brain is recalibrating",
    hard: [
      "Nicotine receptors take ~6–12 weeks and dopamine ~3 months to fully normalize, so things can feel a bit flat or less rewarding.",
      "Cravings are mostly emotional or situational now: stress, boredom, celebrations.",
      "Researchers call the first 3 months a particularly vulnerable window for relapse.",
    ],
    helps: [
      "That flatness is temporary and a sign your reward system is healing.",
      "Build new rewards: exercise, hobbies, something bought with the money saved.",
      "If low mood lingers or worries you, talk to a doctor.",
    ] },
  { from: 90 * DAY, to: Infinity, label: "3 months +", title: "Staying quit",
    hard: [
      "Occasional surprise cravings from old cues, which can feel strong but are short and rare.",
      "Complacency: thinking you can have “just one” now that it's under control.",
    ],
    helps: [
      "A craving now is a memory, not a need. Let it pass.",
      "Stay alert during stressful life events and nights out.",
      "Keep checking in here; your streak is worth protecting.",
    ] },
];

const TRIGGERS = ["Stress", "Boredom", "Social / friends", "Alcohol", "After eating", "Morning", "Craving too strong", "Other"];
