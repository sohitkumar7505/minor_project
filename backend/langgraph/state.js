/**
 * LangGraph Interview State Schema
 *
 * This is the single shared state object that flows through all nodes
 * in the interview graph. Every agent reads from and writes to this.
 */

/**
 * @typedef {Object} InterviewState
 *
 * ── Pre-interview context ──
 * @property {string}   candidateId
 * @property {string}   jobId
 * @property {string}   sessionId         - unique interview session UUID
 * @property {Object}   resumeProfile     - parsed resume data from Resume Agent
 * @property {Object}   githubReport      - GitHub analysis from GitHub Agent
 * @property {Object}   codingProfile     - coding profile from Coding Agent
 * @property {Object}   jobProfile        - job description analysis from JD Agent
 * @property {Object}   interviewStrategy - roadmap from Strategy Agent
 *
 * ── Live interview state ──
 * @property {Array}    questions         - all generated questions [{id, text, category, difficulty, focusConcepts}]
 * @property {Array}    askedQuestions    - question ids already asked (prevents repetition)
 * @property {Array}    conversationHistory - [{role, content, timestamp}]
 * @property {Object}   currentQuestion   - currently active question
 * @property {string}   currentAnswer     - candidate's current answer text
 * @property {Object}   lastEvaluation    - evaluation of the last answer
 * @property {Array}    evaluations       - all evaluations so far
 * @property {Array}    weaknesses        - detected weak areas across answers
 * @property {Array}    strengths         - detected strong areas
 *
 * ── Interviewer control ──
 * @property {string}   interviewerInstruction - latest human-in-the-loop instruction
 * @property {Array}    instructionHistory     - all past instructions
 * @property {string}   focusTopic             - current AI focus area
 * @property {string}   difficultyLevel        - easy | medium | hard
 *
 * ── Flow control ──
 * @property {string}   nextAction        - what the graph should do next
 *                                         generate_questions | evaluate_answer |
 *                                         follow_up | update_strategy | end_interview
 * @property {number}   turnsCompleted
 * @property {number}   maxTurns
 * @property {string}   status            - active | completed | abandoned
 * @property {string}   finalReport       - AI-generated final report
 * @property {string[]} errors            - non-fatal errors accumulated
 */

/**
 * Create a fresh interview state with defaults.
 * @param {Partial<InterviewState>} overrides
 * @returns {InterviewState}
 */
export function createInitialState(overrides = {}) {
  return {
    // context
    candidateId: "",
    jobId: "",
    sessionId: "",
    resumeProfile: null,
    githubReport: null,
    codingProfile: null,
    jobProfile: null,
    interviewStrategy: null,

    // live state
    questions: [],
    askedQuestions: [],
    conversationHistory: [],
    currentQuestion: null,
    currentAnswer: "",
    lastEvaluation: null,
    evaluations: [],
    weaknesses: [],
    strengths: [],

    // control
    interviewerInstruction: "",
    instructionHistory: [],
    focusTopic: "",
    difficultyLevel: "medium",

    // flow
    nextAction: "generate_questions",
    turnsCompleted: 0,
    maxTurns: 5,
    status: "active",
    finalReport: "",
    errors: [],

    ...overrides,
  };
}

/**
 * State reducer — merges partial state updates safely.
 * LangGraph calls this on every node return.
 * @param {InterviewState} current
 * @param {Partial<InterviewState>} update
 * @returns {InterviewState}
 */
export function mergeState(current, update) {
  const next = { ...current };

  for (const [key, value] of Object.entries(update)) {
    if (Array.isArray(current[key]) && Array.isArray(value)) {
      // Append arrays (history, evaluations, etc.)
      next[key] = [...current[key], ...value];
    } else {
      next[key] = value;
    }
  }

  return next;
}
