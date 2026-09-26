/**
 * Preset exam templates — Comprehensive list of all major & popular exams in India.
 *
 * Includes Engineering, Medical, Civil Services, Government/Defence, Management,
 * Law, University, and Board Examinations with NCERT/Standard aligned chapter baselines.
 */

export interface PresetTopic {
  chapter: string;
  baselineEstimatedHours: number;
  importanceWeight?: number;
}

export interface PresetSubject {
  name: string;
  weightage: number; // relative share of marks/importance in this exam
  topics: PresetTopic[];
}

export interface ExamPreset {
  key: string;
  label: string;
  category:
    | "engineering"
    | "medical"
    | "civil_services"
    | "government"
    | "management"
    | "law"
    | "university"
    | "board";
  subjects: PresetSubject[];
}

const hrs = (n: number) => n;

export const EXAM_PRESETS: ExamPreset[] = [
  // ---------------------------------------------------------------------------
  // 1. ENGINEERING ENTRANCE EXAMS
  // ---------------------------------------------------------------------------
  {
    key: "JEE_MAIN",
    label: "JEE Main",
    category: "engineering",
    subjects: [
      {
        name: "Physics",
        weightage: 1.0,
        topics: [
          { chapter: "Kinematics", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Laws of Motion", baselineEstimatedHours: hrs(6), importanceWeight: 1.0 },
          { chapter: "Work, Energy and Power", baselineEstimatedHours: hrs(5), importanceWeight: 1.0 },
          { chapter: "Rotational Motion", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Gravitation", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
          { chapter: "Thermodynamics", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Electrostatics", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Current Electricity", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Magnetic Effects of Current", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Electromagnetic Induction", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Optics (Ray & Wave)", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Modern Physics & Semiconductors", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
        ],
      },
      {
        name: "Chemistry",
        weightage: 1.0,
        topics: [
          { chapter: "Atomic Structure", baselineEstimatedHours: hrs(5), importanceWeight: 1.0 },
          { chapter: "Chemical Bonding", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Chemical Thermodynamics", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Equilibrium (Ionic & Chemical)", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "GOC & Hydrocarbons", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Coordination Compounds", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "p-Block & d/f-Block Elements", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Electrochemistry & Kinetics", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Biomolecules & Polymers", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
        ],
      },
      {
        name: "Mathematics",
        weightage: 1.1,
        topics: [
          { chapter: "Sets, Relations and Functions", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
          { chapter: "Quadratic Equations & Complex Numbers", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Matrices and Determinants", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Limits, Continuity and Differentiability", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Integral Calculus & Differential Equations", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Coordinate Geometry (Conics & Lines)", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Vectors and 3D Geometry", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Probability & Statistics", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Permutations, Combinations & Binomial", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
        ],
      },
    ],
  },
  {
    key: "JEE_ADVANCED",
    label: "JEE Advanced",
    category: "engineering",
    subjects: [
      {
        name: "Physics",
        weightage: 1.0,
        topics: [
          { chapter: "Mechanics (Advanced)", baselineEstimatedHours: hrs(10), importanceWeight: 1.5 },
          { chapter: "Electrodynamics (Advanced)", baselineEstimatedHours: hrs(9), importanceWeight: 1.5 },
          { chapter: "Optics (Advanced)", baselineEstimatedHours: hrs(7), importanceWeight: 1.2 },
          { chapter: "Modern Physics (Advanced)", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Thermal Physics & Fluids", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Chemistry",
        weightage: 1.0,
        topics: [
          { chapter: "Physical Chemistry (Advanced)", baselineEstimatedHours: hrs(9), importanceWeight: 1.5 },
          { chapter: "Organic Chemistry Mechanisms", baselineEstimatedHours: hrs(9), importanceWeight: 1.5 },
          { chapter: "Inorganic Metallurgy & Coordination", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
        ],
      },
      {
        name: "Mathematics",
        weightage: 1.1,
        topics: [
          { chapter: "Advanced Algebra & Matrices", baselineEstimatedHours: hrs(9), importanceWeight: 1.5 },
          { chapter: "Calculus (Advanced)", baselineEstimatedHours: hrs(10), importanceWeight: 1.5 },
          { chapter: "Coordinate Geometry (Advanced)", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Vectors and 3D (Advanced)", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
        ],
      },
    ],
  },
  {
    key: "BITSAT",
    label: "BITSAT",
    category: "engineering",
    subjects: [
      {
        name: "Physics",
        weightage: 1.0,
        topics: [
          { chapter: "Kinematics & Dynamics", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Electricity & Magnetism", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Optics & Waves", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Modern Physics", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Chemistry",
        weightage: 1.0,
        topics: [
          { chapter: "Physical Chemistry Concepts", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Organic Chemistry Basics", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Inorganic Chemistry & Bonding", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Mathematics",
        weightage: 1.2,
        topics: [
          { chapter: "Algebra & Trigonometry", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Calculus & Vectors", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Coordinate Geometry", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
      {
        name: "English & Logical Reasoning",
        weightage: 0.8,
        topics: [
          { chapter: "Grammar, Vocabulary & Comprehension", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
          { chapter: "Logical & Non-Verbal Reasoning", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
        ],
      },
    ],
  },
  {
    key: "VITEEE",
    label: "VITEEE",
    category: "engineering",
    subjects: [
      {
        name: "Physics",
        weightage: 1.0,
        topics: [
          { chapter: "Laws of Motion & Work Energy", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Electrostatics & Current", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Optics & Modern Physics", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Chemistry",
        weightage: 1.0,
        topics: [
          { chapter: "Atomic Structure & Bonding", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
          { chapter: "Organic Chemistry", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Electrochemistry", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
        ],
      },
      {
        name: "Mathematics",
        weightage: 1.1,
        topics: [
          { chapter: "Matrices & Calculus", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Vectors & Probability", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Aptitude & English",
        weightage: 0.5,
        topics: [
          { chapter: "English Comprehension & Reasoning", baselineEstimatedHours: hrs(3), importanceWeight: 1.0 },
        ],
      },
    ],
  },
  {
    key: "MHT_CET",
    label: "MHT-CET",
    category: "engineering",
    subjects: [
      {
        name: "Physics",
        weightage: 1.0,
        topics: [
          { chapter: "Rotational Dynamics & Oscillations", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Current Electricity & Electrostatics", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Wave Optics & Modern Physics", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Chemistry",
        weightage: 1.0,
        topics: [
          { chapter: "Chemical Thermodynamics & Kinetics", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
          { chapter: "Halogen Derivatives & Organic Compounds", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Coordination Compounds", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Mathematics",
        weightage: 2.0, // Math carries double weightage in MHT-CET
        topics: [
          { chapter: "Trigonometric Functions & Vectors", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Differentiation & Integration", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "3D Geometry & Lines", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
        ],
      },
    ],
  },
  {
    key: "EAMCET",
    label: "EAMCET (TS/AP)",
    category: "engineering",
    subjects: [
      {
        name: "Physics",
        weightage: 1.0,
        topics: [
          { chapter: "Kinematics & Laws of Motion", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Electrostatics & Current Electricity", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Optics & Modern Physics", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Chemistry",
        weightage: 1.0,
        topics: [
          { chapter: "Atomic Structure & Chemical Bonding", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Organic Chemistry Basics", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Equilibrium & Solutions", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Mathematics",
        weightage: 2.0, // Math carries 80 out of 160 marks
        topics: [
          { chapter: "Algebra & Matrices", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Calculus (Limits to Differential Eq)", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Coordinate Geometry", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Trigonometry & Vectors", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
    ],
  },
  {
    key: "KCET",
    label: "KCET (Karnataka)",
    category: "engineering",
    subjects: [
      {
        name: "Physics",
        weightage: 1.0,
        topics: [
          { chapter: "Electric Charges & Current Electricity", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Ray & Wave Optics", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Modern Physics & Atoms", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Chemistry",
        weightage: 1.0,
        topics: [
          { chapter: "Solutions & Electrochemistry", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
          { chapter: "Organic Reagents & Biomolecules", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Coordination Chemistry", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Mathematics",
        weightage: 1.0,
        topics: [
          { chapter: "Matrices & Determinants", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Calculus & Integrals", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Vectors & 3D Geometry", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
    ],
  },
  {
    key: "GATE_CS",
    label: "GATE (CS / IT)",
    category: "engineering",
    subjects: [
      {
        name: "Core Computer Science",
        weightage: 2.0,
        topics: [
          { chapter: "Data Structures & Algorithms", baselineEstimatedHours: hrs(10), importanceWeight: 1.5 },
          { chapter: "Operating Systems", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Database Management Systems (DBMS)", baselineEstimatedHours: hrs(7), importanceWeight: 1.2 },
          { chapter: "Computer Networks", baselineEstimatedHours: hrs(7), importanceWeight: 1.2 },
          { chapter: "Theory of Computation & Compiler Design", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Computer Organization & Architecture", baselineEstimatedHours: hrs(7), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Engineering Mathematics",
        weightage: 1.0,
        topics: [
          { chapter: "Discrete Mathematics & Graph Theory", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Linear Algebra & Probability", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Calculus", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
        ],
      },
      {
        name: "General Aptitude",
        weightage: 0.8,
        topics: [
          { chapter: "Verbal & Quantitative Aptitude", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 2. MEDICAL ENTRANCE EXAMS
  // ---------------------------------------------------------------------------
  {
    key: "NEET",
    label: "NEET (UG)",
    category: "medical",
    subjects: [
      {
        name: "Biology",
        weightage: 2.0, // Biology carries 360 out of 720 marks in NEET
        topics: [
          { chapter: "Diversity in Living World", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Cell Structure and Function", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Plant Physiology", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Human Physiology", baselineEstimatedHours: hrs(9), importanceWeight: 1.5 },
          { chapter: "Genetics and Evolution", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Biology and Human Welfare", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
          { chapter: "Biotechnology & Applications", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Ecology and Environment", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Human Reproduction & Health", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
        ],
      },
      {
        name: "Physics",
        weightage: 1.0,
        topics: [
          { chapter: "Kinematics & NLM", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Work, Energy & Gravitation", baselineEstimatedHours: hrs(5), importanceWeight: 1.0 },
          { chapter: "Thermodynamics & Thermal Properties", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Electrostatics & Current Electricity", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Optics & Wave Motion", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Modern Physics & Semiconductors", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
        ],
      },
      {
        name: "Chemistry",
        weightage: 1.0,
        topics: [
          { chapter: "Atomic Structure & Periodicity", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
          { chapter: "Chemical Bonding", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Organic Chemistry Principles & Biomolecules", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Equilibrium & Electrochemistry", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Coordination Compounds", baselineEstimatedHours: hrs(4), importanceWeight: 1.5 },
        ],
      },
    ],
  },
  {
    key: "NEET_PG",
    label: "NEET PG / INI-CET",
    category: "medical",
    subjects: [
      {
        name: "Clinical Subjects",
        weightage: 2.0,
        topics: [
          { chapter: "General Medicine & Therapeutics", baselineEstimatedHours: hrs(10), importanceWeight: 1.5 },
          { chapter: "General Surgery & Allied", baselineEstimatedHours: hrs(9), importanceWeight: 1.5 },
          { chapter: "Obstetrics & Gynaecology", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Paediatrics & Preventive Medicine", baselineEstimatedHours: hrs(7), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Para-Clinical & Pre-Clinical",
        weightage: 1.5,
        topics: [
          { chapter: "Pathology & Pharmacology", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Microbiology & Parasitology", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Anatomy & Physiology", baselineEstimatedHours: hrs(7), importanceWeight: 1.2 },
          { chapter: "Biochemistry", baselineEstimatedHours: hrs(5), importanceWeight: 1.0 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 3. CIVIL SERVICES & DEFENCE EXAMS
  // ---------------------------------------------------------------------------
  {
    key: "UPSC_CSE",
    label: "UPSC Civil Services (IAS/IPS)",
    category: "civil_services",
    subjects: [
      {
        name: "General Studies Paper I",
        weightage: 2.0,
        topics: [
          { chapter: "Indian Polity & Governance (Constitution)", baselineEstimatedHours: hrs(12), importanceWeight: 1.5 },
          { chapter: "Modern Indian History & Freedom Struggle", baselineEstimatedHours: hrs(10), importanceWeight: 1.5 },
          { chapter: "Indian Economy & Macroeconomics", baselineEstimatedHours: hrs(10), importanceWeight: 1.5 },
          { chapter: "Environment, Ecology & Biodiversity", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Geography (Physical, Indian & World)", baselineEstimatedHours: hrs(9), importanceWeight: 1.2 },
          { chapter: "Ancient & Medieval History / Art & Culture", baselineEstimatedHours: hrs(7), importanceWeight: 1.2 },
          { chapter: "Science & Technology / Current Affairs", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
        ],
      },
      {
        name: "CSAT (Paper II - Aptitude)",
        weightage: 1.0,
        topics: [
          { chapter: "Reading Comprehension & Interpersonal Skills", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Quantitative Aptitude & Basic Numeracy", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Logical Reasoning & Analytical Ability", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
    ],
  },
  {
    key: "NDA_NA",
    label: "UPSC NDA & NA",
    category: "civil_services",
    subjects: [
      {
        name: "Mathematics",
        weightage: 1.5, // Math carries 300 out of 900 marks
        topics: [
          { chapter: "Algebra & Matrices", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Trigonometry", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Calculus (Differential & Integral)", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Analytical Geometry & Vectors", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Statistics & Probability", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
      {
        name: "General Ability Test (GAT)",
        weightage: 2.0, // GAT carries 600 out of 900 marks
        topics: [
          { chapter: "English Grammar & Vocabulary", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Physics & Chemistry Basics", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Indian History & Freedom Movement", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Geography & General Science", baselineEstimatedHours: hrs(5), importanceWeight: 1.0 },
          { chapter: "Current Events & Defence Awareness", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 4. MANAGEMENT & COMMERCE EXAMS
  // ---------------------------------------------------------------------------
  {
    key: "CAT",
    label: "CAT (IIMs MBA)",
    category: "management",
    subjects: [
      {
        name: "VARC (Verbal Ability & Reading Comprehension)",
        weightage: 1.0,
        topics: [
          { chapter: "Reading Comprehension Passages", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Para Jumbles & Summary Completion", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Odd One Out & Sentence Placement", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
        ],
      },
      {
        name: "DILR (Data Interpretation & Logical Reasoning)",
        weightage: 1.0,
        topics: [
          { chapter: "Bar Charts, Tables & Caselets", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Seating Arrangements & Puzzle Sets", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Venn Diagrams & Matrix Grids", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
      {
        name: "QA (Quantitative Ability)",
        weightage: 1.1,
        topics: [
          { chapter: "Arithmetic (Percentages, Profit & Loss, TSD)", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Algebra (Equations, Functions, Logs)", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Geometry & Mensuration", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Number System & Modern Math", baselineEstimatedHours: hrs(5), importanceWeight: 1.0 },
        ],
      },
    ],
  },
  {
    key: "CA_FOUNDATION",
    label: "CA Foundation (ICAI)",
    category: "management",
    subjects: [
      {
        name: "Accounting & Law",
        weightage: 1.5,
        topics: [
          { chapter: "Accounting Process & Trial Balance", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Partnership & Company Accounts", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Indian Contract Act & Sale of Goods", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
        ],
      },
      {
        name: "Quantitative Aptitude & Economics",
        weightage: 1.2,
        topics: [
          { chapter: "Business Mathematics & Statistics", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Micro & Macro Economics", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "Logical Reasoning", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 5. LAW & GENERAL UNIVERSITY EXAMS
  // ---------------------------------------------------------------------------
  {
    key: "CLAT_UG",
    label: "CLAT (UG Law)",
    category: "law",
    subjects: [
      {
        name: "Legal Reasoning",
        weightage: 1.5,
        topics: [
          { chapter: "Constitutional Law & Criminal Law Passages", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Torts & Contract Law Concepts", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
        ],
      },
      {
        name: "English & Current Affairs",
        weightage: 1.2,
        topics: [
          { chapter: "Reading Comprehension & Vocabulary", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "National & International Current Affairs", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
        ],
      },
      {
        name: "Logical Reasoning & Math",
        weightage: 1.0,
        topics: [
          { chapter: "Critical Reasoning Passages", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Data Interpretation & Basic Math", baselineEstimatedHours: hrs(5), importanceWeight: 1.0 },
        ],
      },
    ],
  },
  {
    key: "CUET_UG",
    label: "CUET (UG Central Universities)",
    category: "university",
    subjects: [
      {
        name: "Section I - Language Test",
        weightage: 1.0,
        topics: [
          { chapter: "Reading Comprehension & Literary Aptitude", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Vocabulary & Grammar", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
        ],
      },
      {
        name: "Section II - Domain Science / Commerce",
        weightage: 1.5,
        topics: [
          { chapter: "Class 12 Core NCERT Syllabus Units", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "NCERT Concept Application & MCQs", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
        ],
      },
      {
        name: "Section III - General Test",
        weightage: 1.0,
        topics: [
          { chapter: "General Knowledge & Current Affairs", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "General Mental Ability & Quantitative Reasoning", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 6. GOVERNMENT RECRUITMENT EXAMS
  // ---------------------------------------------------------------------------
  {
    key: "SSC_CGL",
    label: "SSC CGL (Combined Graduate Level)",
    category: "government",
    subjects: [
      {
        name: "Quantitative Aptitude",
        weightage: 1.2,
        topics: [
          { chapter: "Arithmetic (Percentages, Profit/Loss, Ratio)", baselineEstimatedHours: hrs(7), importanceWeight: 1.5 },
          { chapter: "Algebra & Geometry", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Trigonometry & Mensuration", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
      {
        name: "General Intelligence & English",
        weightage: 1.2,
        topics: [
          { chapter: "Analogies, Coding-Decoding & Puzzles", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "English Grammar, Error Spotting & Cloze Test", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
        ],
      },
      {
        name: "General Awareness",
        weightage: 1.0,
        topics: [
          { chapter: "History, Geography & Indian Polity", baselineEstimatedHours: hrs(6), importanceWeight: 1.2 },
          { chapter: "General Science & Current Affairs", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 7. BOARD EXAMINATIONS
  // ---------------------------------------------------------------------------
  {
    key: "CBSE_BOARDS_12",
    label: "CBSE Class 12 Boards",
    category: "board",
    subjects: [
      {
        name: "Physics",
        weightage: 1.0,
        topics: [
          { chapter: "Electrostatics", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Current Electricity", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
          { chapter: "Magnetic Effects & EMI", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Optics (Ray & Wave)", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Modern Physics & Atoms", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Chemistry",
        weightage: 1.0,
        topics: [
          { chapter: "Solutions & Electrochemistry", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Chemical Kinetics", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
          { chapter: "Organic Haloalkanes & Alcohols", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Aldehydes, Ketones & Biomolecules", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
        ],
      },
      {
        name: "Mathematics",
        weightage: 1.0,
        topics: [
          { chapter: "Relations and Functions & Matrices", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Calculus (Differentiation & Integration)", baselineEstimatedHours: hrs(8), importanceWeight: 1.5 },
          { chapter: "Vectors and 3D Geometry", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Probability", baselineEstimatedHours: hrs(4), importanceWeight: 1.0 },
        ],
      },
    ],
  },
  {
    key: "ICSE_BOARDS_10",
    label: "ICSE Class 10 Boards",
    category: "board",
    subjects: [
      {
        name: "Physics",
        weightage: 1.0,
        topics: [
          { chapter: "Force, Work, Power and Energy", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Light & Refraction", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
          { chapter: "Sound", baselineEstimatedHours: hrs(3), importanceWeight: 1.0 },
          { chapter: "Electricity and Magnetism", baselineEstimatedHours: hrs(5), importanceWeight: 1.5 },
        ],
      },
      {
        name: "Chemistry",
        weightage: 1.0,
        topics: [
          { chapter: "Periodic Properties & Bonding", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
          { chapter: "Mole Concept & Stoichiometry", baselineEstimatedHours: hrs(4), importanceWeight: 1.5 },
          { chapter: "Organic Chemistry Basics", baselineEstimatedHours: hrs(4), importanceWeight: 1.2 },
        ],
      },
      {
        name: "Mathematics",
        weightage: 1.0,
        topics: [
          { chapter: "Commercial Math & Algebra", baselineEstimatedHours: hrs(6), importanceWeight: 1.5 },
          { chapter: "Geometry & Circles", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
          { chapter: "Trigonometry & Mensuration", baselineEstimatedHours: hrs(5), importanceWeight: 1.2 },
        ],
      },
    ],
  },
];

export function getPreset(key: string): ExamPreset | undefined {
  return EXAM_PRESETS.find((p) => p.key === key);
}
