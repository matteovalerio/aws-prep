import type { CertificationFileInput } from "../schema";

/** A small valid certification: two domains, one with a task, and an Italian translation. */
export const demoFile = {
  id: "demo-01",
  code: "DEMO-01",
  vendor: "Demo",
  locale: "en",
  name: "Demo certification",
  passMark: 70,
  exam: {
    questions: 40,
    minutes: 60,
    mockLengths: [10, 40],
    scoringNote: "Scored in percent",
    facts: "40 questions",
  },
  domains: [
    { key: "net", label: "Network", fullName: "Network fundamentals", weight: 60, tint: "#F2CE8A" },
    { key: "sec", label: "Security", fullName: "Security basics", weight: 40, tint: "#96682A" },
  ],
  tasks: [{ code: "N-R", domain: "net", label: "Routing" }],
  concepts: [
    { id: "layers", label: "Layers", keywords: ["layer"] },
    { id: "ports", label: "Ports", keywords: ["port"] },
  ],
  flashcards: [{ id: "c0", category: "Ports", front: "HTTPS", back: "443" }],
  questions: [
    {
      id: "q1",
      domain: "net",
      task: "N-R",
      level: 1,
      type: "single-choice",
      prompt: "Which layer routes packets?",
      content: {
        options: [
          { id: "a", text: "Network" },
          { id: "b", text: "Transport" },
        ],
      },
      solution: { correct: ["a"] },
      explanation: "Routers work at layer 3.",
      takeaway: "Routing is layer 3.",
      concepts: ["layers"],
      translations: {
        it: {
          explanation: "I router lavorano al livello 3.",
          takeaway: "Il routing è al livello 3.",
        },
      },
    },
    {
      id: "q2",
      domain: "sec",
      level: 2,
      type: "multiple-choice",
      prompt: "Which two are encrypted?",
      content: {
        options: [
          { id: "a", text: "SSH" },
          { id: "b", text: "HTTPS" },
          { id: "c", text: "Telnet" },
        ],
        pick: 2,
      },
      solution: { correct: ["a", "b"] },
      explanation: "Telnet sends plain text.",
      takeaway: "Telnet is never encrypted.",
    },
  ],
} satisfies CertificationFileInput;
