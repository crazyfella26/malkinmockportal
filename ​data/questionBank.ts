import { SubjectKey, slugifyChapter } from "./syllabus";

export type QuestionType = "mcq" | "assertion-reason" | "statement" | "match";

export interface NeetQuestion {
  id: string;
  type: QuestionType;
  stem: string;
  assertion?: string;
  reason?: string;
  statements?: [string, string];
  matchRows?: { left: string; right: string }[];
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

const SEED_BANK: Record<SubjectKey, NeetQuestion[]> = {
  biology: [
    {
      id: "bio-ar-1",
      type: "assertion-reason",
      stem: "Choose the correct option for the following Assertion and Reason:",
      assertion: "In Drosophila, tightly linked genes on the X chromosome show low recombination frequency.",
      reason: "Physical proximity reduces the probability of crossing over between the two loci.",
      options: [
        "Both A and R are true, and R is the correct explanation of A.",
        "Both A and R are true, but R is not the correct explanation of A.",
        "A is true, but R is false.",
        "A is false, but R is true.",
      ],
      correctIndex: 0,
      explanation: "Morgan's linkage studies established that recombination percentage correlates directly with inter-gene distance.",
    },
    {
      id: "bio-st-1",
      type: "statement",
      stem: "Evaluate Statement I and Statement II based on NCERT Biology:",
      statements: [
        "Statement I: A test cross crosses an F1 progeny with a homozygous recessive parent.",
        "Statement II: Incomplete dominance in Snapdragon alters the F2 phenotypic ratio from 3:1 to 1:2:1.",
      ],
      options: [
        "Both Statement I and Statement II are correct.",
        "Both Statement I and Statement II are incorrect.",
        "Statement I is correct, but Statement II is incorrect.",
        "Statement I is incorrect, but Statement II is correct.",
      ],
      correctIndex: 0,
      explanation: "Test cross identifies zygosity (1:1 in monohybrid), while incomplete dominance makes phenotype equal genotype (1:2:1) in F2.",
    },
    {
      id: "bio-m-1",
      type: "match",
      stem: "Match List I with List II:",
      matchRows: [
        { left: "A. Plasmid", right: "I. Restriction endonuclease" },
        { left: "B. EcoRI", right: "II. Extrachromosomal DNA" },
        { left: "C. PCR", right: "III. Taq polymerase" },
      ],
      options: [
        "A-II, B-I, C-III",
        "A-I, B-II, C-III",
        "A-III, B-I, C-II",
        "A-II, B-III, C-I",
      ],
      correctIndex: 0,
      explanation: "Plasmids act as vectors, EcoRI cleaves palindromic DNA (GAATTC), and thermostable Taq polymerase drives PCR amplification.",
    },
  ],
  physics: [
    {
      id: "phy-ar-1",
      type: "assertion-reason",
      stem: "Choose the correct option:",
      assertion: "Equipotential surfaces are always perpendicular to electric field lines.",
      reason: "No work is done in moving a test charge along an equipotential surface.",
      options: [
        "Both A and R are true, and R is the correct explanation of A.",
        "Both A and R are true, but R is not the correct explanation of A.",
        "A is true, but R is false.",
        "A is false, but R is true.",
      ],
      correctIndex: 0,
      explanation: "Since dV = -E · dl = 0 along an equipotential surface, E must be normal to dl.",
    },
    {
      id: "phy-mcq-1",
      type: "mcq",
      stem: "In a series LCR circuit at resonance, the phase difference between applied voltage and current is:",
      options: ["0", "π/2", "π", "π/4"],
      correctIndex: 0,
      explanation: "At resonance, XL = XC, so impedance Z = R (purely resistive) and phase angle φ = 0.",
    },
  ],
  chemistry: [
    {
      id: "chem-st-1",
      type: "statement",
      stem: "Evaluate Statement I and Statement II:",
      statements: [
        "Statement I: For a first-order reaction, half-life (t1/2) is independent of initial concentration.",
        "Statement II: Plotting ln[R] vs. time gives a straight line with slope -k.",
      ],
      options: [
        "Both Statement I and Statement II are correct.",
        "Both Statement I and Statement II are incorrect.",
        "Statement I is correct, but Statement II is incorrect.",
        "Statement I is incorrect, but Statement II is correct.",
      ],
      correctIndex: 0,
      explanation: "t1/2 = 0.693/k for first-order kinetics, and ln[R] = ln[R]0 - kt is linear with slope -k.",
    },
    {
      id: "chem-mcq-1",
      type: "mcq",
      stem: "Which ligand forms a chelate complex with Co(III)?",
      options: ["NH3", "Cl-", "en (ethane-1,2-diamine)", "CN-"],
      correctIndex: 2,
      explanation: "Ethane-1,2-diamine (en) is a bidentate ligand that binds at two donor sites, forming a stabilized chelate ring.",
    },
  ],
};

function seededIndex(seed: string, mod: number) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % mod;
}

export async function loadChapterMock(
  subject: SubjectKey,
  chapter: string,
  testNumber: number,
  seenIds: Set<string>,
  count = 10
): Promise<NeetQuestion[]> {
  const slug = slugifyChapter(chapter);
  const padded = String(testNumber).padStart(2, "0");

  try {
    const res = await fetch(`/data/${subject}/${slug}/test-${padded}.json`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.questions) && json.questions.length > 0) {
        return json.questions;
      }
    }
  } catch {
    // Silent fallback to built-in bank so Vercel static deploys never fail
  }

  const pool = SEED_BANK[subject];
  const unseenFirst = [...pool].sort((a, b) => {
    const aSeen = seenIds.has(a.id) ? 1 : 0;
    const bSeen = seenIds.has(b.id) ? 1 : 0;
    if (aSeen !== bSeen) return aSeen - bSeen;
    return seededIndex(`${chapter}-${testNumber}-${a.id}`, 997) - seededIndex(`${chapter}-${testNumber}-${b.id}`, 997);
  });

  return Array.from({ length: count }, (_, idx) => {
    const base = unseenFirst[idx % unseenFirst.length];
    return {
      ...base,
      id: `${slug}-t${testNumber}-${base.id}-${idx + 1}`,
      stem: `${chapter} — ${base.stem}`,
    };
  });
}
