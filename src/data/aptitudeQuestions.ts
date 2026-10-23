export type AptitudeCategory = "Quantitative Aptitude" | "Logical Reasoning" | "Verbal Ability";

export interface AptitudeQuestion {
  id: string;
  category: AptitudeCategory;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export const aptitudeQuestions: AptitudeQuestion[] = [
  {
    id: "quant-1",
    category: "Quantitative Aptitude",
    prompt: "A product marked at ₹1,500 is sold at a 20% discount. What is its selling price?",
    options: ["₹1,100", "₹1,200", "₹1,250", "₹1,300"],
    correctIndex: 1,
    explanation: "20% of ₹1,500 is ₹300, so the selling price is ₹1,500 − ₹300 = ₹1,200.",
  },
  {
    id: "quant-2",
    category: "Quantitative Aptitude",
    prompt: "A car travels 180 km in 3 hours. What is its average speed?",
    options: ["50 km/h", "55 km/h", "60 km/h", "65 km/h"],
    correctIndex: 2,
    explanation: "Average speed = distance ÷ time = 180 ÷ 3 = 60 km/h.",
  },
  {
    id: "quant-3",
    category: "Quantitative Aptitude",
    prompt: "The ratio of boys to girls in a class is 3:5. If there are 40 students, how many are girls?",
    options: ["15", "20", "24", "25"],
    correctIndex: 3,
    explanation: "There are 8 total parts. Each part is 40 ÷ 8 = 5, so girls = 5 × 5 = 25.",
  },
  {
    id: "quant-4",
    category: "Quantitative Aptitude",
    prompt: "What is the simple interest on ₹5,000 at 8% per year for 2 years?",
    options: ["₹600", "₹800", "₹900", "₹1,000"],
    correctIndex: 1,
    explanation: "Simple interest = principal × rate × time ÷ 100 = 5,000 × 8 × 2 ÷ 100 = ₹800.",
  },
  {
    id: "logic-1",
    category: "Logical Reasoning",
    prompt: "Find the next number in the sequence: 2, 6, 12, 20, 30, __",
    options: ["36", "40", "42", "44"],
    correctIndex: 2,
    explanation: "The differences are 4, 6, 8, and 10. The next difference is 12, so the answer is 42.",
  },
  {
    id: "logic-2",
    category: "Logical Reasoning",
    prompt: "All analysts are graduates. Some graduates are designers. Which statement must be true?",
    options: [
      "All designers are analysts.",
      "Some analysts are designers.",
      "All analysts are graduates.",
      "No graduates are analysts.",
    ],
    correctIndex: 2,
    explanation: "The first statement directly says that every analyst is a graduate.",
  },
  {
    id: "logic-3",
    category: "Logical Reasoning",
    prompt: "If each letter is replaced by the next letter in the alphabet, how is TEAM coded?",
    options: ["UFBN", "UFBM", "SDZL", "VGCO"],
    correctIndex: 0,
    explanation: "Move each letter forward by one: T→U, E→F, A→B, and M→N.",
  },
  {
    id: "logic-4",
    category: "Logical Reasoning",
    prompt: "Riya is taller than Meera. Meera is taller than Kavya. Who is the shortest?",
    options: ["Riya", "Meera", "Kavya", "Cannot be determined"],
    correctIndex: 2,
    explanation: "The order is Riya > Meera > Kavya, so Kavya is the shortest.",
  },
  {
    id: "verbal-1",
    category: "Verbal Ability",
    prompt: "Choose the word closest in meaning to “concise.”",
    options: ["Brief", "Unclear", "Detailed", "Careless"],
    correctIndex: 0,
    explanation: "Concise means brief and expressed in few words.",
  },
  {
    id: "verbal-2",
    category: "Verbal Ability",
    prompt: "Choose the grammatically correct sentence.",
    options: [
      "Each of the students have submitted their form.",
      "Each of the students has submitted a form.",
      "Each of the student have submitted a form.",
      "Each students has submitted a form.",
    ],
    correctIndex: 1,
    explanation: "“Each” is singular, so it takes “has”; “students” follows “of the.”",
  },
];

export function shuffleAptitudeQuestions(questions: AptitudeQuestion[]) {
  const shuffled = [...questions];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}
