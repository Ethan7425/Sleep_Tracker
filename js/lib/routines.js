// Default routine content plus the pure helpers for editing it. Everything
// here can be changed from Settings → Routines; these are only the
// starting values and what "Reset to defaults" restores.

export const DEFAULT_PROMPTS = [
  // Looking back on the day
  "What took most of your energy today, and was it worth it?",
  "Describe one moment from today you'd want to remember a year from now.",
  "When did you feel most like yourself today? What were you doing?",
  "What surprised you today, and why did it catch you off guard?",
  "What did you do today that your past self would be proud of?",
  "What did you avoid today? What would it take to face it tomorrow?",
  // Feelings
  "What emotion showed up most today? What set it off, and where did you feel it?",
  "What's still on your mind right now? Write it all out so you don't carry it to bed.",
  "Name one worry you can set down tonight, and the first small step you'll take on it.",
  "What drained you today, and what refilled you?",
  "If today had a weather forecast, what would it be? Explain why.",
  // Gratitude, but specific
  "Who made your day a little better, and how exactly?",
  "Name three small things you're grateful for today and why each one mattered.",
  "What ordinary thing from today would you miss if it disappeared?",
  // People
  "How did you show up for someone today, or how did someone show up for you?",
  "Is there a conversation from today you'd replay differently? What would you say?",
  "Who have you been thinking about lately? What would you want them to know?",
  // Growth
  "What did you learn today, about the world or about yourself?",
  "If you could redo one part of today, what would you change and why?",
  "Which habit helped you today, and which one got in your way?",
  "What decision are you putting off? What's the real reason?",
  "Where were you a little braver, more patient, or more honest today?",
  // Tomorrow
  "What one thing would make tomorrow a good day? What's the very first step?",
  "How do you want to feel tomorrow evening, and what will get you there?",
  "Write a short note to yourself to read tomorrow morning.",
  // You
  "What do you need more of right now: rest, connection, challenge, or quiet? Why?",
  "What are you proud of this week that nobody else noticed?",
  "What did your body tell you today? Did you listen?",
  "What small joy do you want to make more room for?",
  // Japanese ideas
  "Ikigai: what did you do today that felt meaningful, not just productive?",
  "Kaizen: what's one 1% improvement you could make tomorrow?",
  "Wabi-sabi: what imperfect thing from today can you accept exactly as it is?",
  "Mono no aware: what passing moment today was beautiful because it won't last?",
  "Ichi-go ichi-e: which moment today will never happen quite the same way again?",
  "Hansei: honestly, where did today fall short of what you intended? What's the lesson?"
];

export const DEFAULT_ROUTINES = {
  night: {
    enabled: true,
    mood: true,
    reflection: true,
    minWords: 12,
    prompts: DEFAULT_PROMPTS,
    stretches: [
      "Forward fold: 6 slow breaths.",
      "Child's pose: 8 slow breaths.",
      "Legs up the wall: 1 quiet minute.",
      "Neck release: 4 slow breaths each side.",
      "Seated twist: 5 breaths each side.",
      "Chest opener: clasp hands behind back for 6 breaths.",
      "Happy baby pose: 6 slow breaths.",
      "Butterfly stretch: 8 slow breaths."
    ],
    checklist: ["Phone off and away from bed."]
  },
  morning: {
    enabled: true,
    heading: "No screen until breakfast and skincare.",
    tasks: ["Drink a glass of water.", "Open the window or step into natural light."],
    exercises: [
      "Neck rolls: 5 slow circles each direction.",
      "Shoulder rolls: 10 backward, 10 forward.",
      "Cat-cow stretch: 6 slow breaths.",
      "Standing forward fold: 5 relaxed breaths.",
      "Calf raises: 15 slow reps.",
      "Hip circles: 8 each direction.",
      "Bodyweight squats: 8 easy reps.",
      "Chest opener: clasp hands behind back for 5 breaths.",
      "Ankle circles: 8 each direction.",
      "One minute of quiet breathing before leaving the room."
    ],
    exerciseCount: 2
  }
};

function cleanList(value, fallback) {
  if (!Array.isArray(value)) return [...fallback];
  return value.map((item) => String(item ?? "").trim()).filter(Boolean).slice(0, 200);
}

function clampInt(value, min, max, fallback) {
  const number = Math.round(Number(value));
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

// Fills gaps from the defaults so partial or older saved configs still work.
export function normalizeRoutines(raw = {}) {
  const night = raw.night || {};
  const morning = raw.morning || {};
  const defaults = DEFAULT_ROUTINES;

  return {
    night: {
      enabled: night.enabled !== false,
      mood: night.mood !== false,
      reflection: night.reflection !== false,
      minWords: clampInt(night.minWords, 0, 100, defaults.night.minWords),
      prompts: cleanList(night.prompts, defaults.night.prompts),
      stretches: cleanList(night.stretches, defaults.night.stretches),
      checklist: cleanList(night.checklist, defaults.night.checklist)
    },
    morning: {
      enabled: morning.enabled !== false,
      heading: String(morning.heading ?? defaults.morning.heading).trim(),
      tasks: cleanList(morning.tasks, defaults.morning.tasks),
      exercises: cleanList(morning.exercises, defaults.morning.exercises),
      exerciseCount: clampInt(morning.exerciseCount, 0, 10, defaults.morning.exerciseCount)
    }
  };
}

export function linesToList(text) {
  return String(text || "").split("\n").map((line) => line.trim()).filter(Boolean);
}

export function countWords(text) {
  return (String(text || "").trim().match(/\S+/g) || []).length;
}

// Random item that isn't among the recently used ones, so prompts don't
// repeat until most of the list has been seen. Falls back to any item.
export function pickFresh(items, recent = [], random = Math.random) {
  if (!items.length) return "";
  const fresh = items.filter((item) => !recent.includes(item));
  const pool = fresh.length ? fresh : items;
  return pool[Math.floor(random() * pool.length)];
}

// How many recent picks to remember: most of the list, but always leave
// a few options so the pick stays random.
export function recentLimit(count) {
  return Math.max(0, Math.min(count - 3, 40));
}

export function pickSome(items, count, random = Math.random) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy.slice(0, count);
}
