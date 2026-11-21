import { 
  UserProfile, 
  ResearchPaper, 
  CommunityPost, 
  Collection, 
  TopicTrend, 
  FlaggedItem, 
  PlatformNotification, 
  AssistantConversation,
  UniversitySchool
} from '../types';

export const UNIVERSITY_SCHOOLS: UniversitySchool[] = [
  'School of Engineering',
  'School of Biosciences',
  'School of Management Sciences',
  'School of Mathematics and Natural Sciences',
  'School of Law, Governance and Public Policy',
  'School of Arts, Humanities and Social Sciences'
];

export const DEMO_USERS: Record<string, UserProfile> = {
  student: {
    id: 'user-student-1',
    name: 'Aarav Sharma',
    email: 'student@demo.edu',
    role: 'student',
    school: 'School of Engineering',
    department: 'Computer Science & AI',
    designationOrProgram: 'B.Tech Computer Science (Sem VI)',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    bio: 'Undergraduate student researcher exploring Data Mining, Graph Neural Networks for Drug Repurposing, and Scalable Vector Retrieval.',
    joinedDate: 'August 2024',
    researchInterests: ['Graph Neural Networks', 'Drug Discovery', 'Data Warehousing', 'Vector Search', 'NLP for Indic Languages'],
    publicationCount: 2,
    citationCount: 14,
    hIndex: 1,
    studentId: 'CU2024-BTECH-089',
    semester: '6th Semester',
    personalWebsite: 'https://aaravsharma.dev',
    followersCount: 48,
    followingCount: 35,
    isFollowing: false,
  },
  faculty: {
    id: 'user-faculty-1',
    name: 'Dr. Meenakshi Sundaram',
    email: 'faculty@demo.edu',
    role: 'faculty',
    school: 'School of Biosciences',
    department: 'Computational Genomics & Bioinformatics',
    designationOrProgram: 'Associate Professor & Lab Director',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=250',
    bio: 'Lead of Chanakya Omics AI Lab. Specializing in single-cell transcriptomics, CRISPR targeted editing predictions, and deep learning for macromolecular structures.',
    joinedDate: 'July 2022',
    researchInterests: ['Computational Biology', 'Single-Cell RNA-seq', 'Protein Language Models', 'AlphaFold Workflows', 'Precision Medicine'],
    publicationCount: 38,
    citationCount: 1420,
    hIndex: 19,
    facultyId: 'FAC-BIO-2022-014',
    personalWebsite: 'https://chanakyauniversity.edu.in/faculty/dr-meenakshi',
    followersCount: 320,
    followingCount: 64,
    isFollowing: false,
  },
  researcher: {
    id: 'user-researcher-1',
    name: 'Dr. Vikramaditya Roy',
    email: 'researcher@demo.edu',
    role: 'researcher',
    school: 'School of Mathematics and Natural Sciences',
    department: 'Quantum Information & Applied Mathematics',
    designationOrProgram: 'Senior Postdoctoral Research Fellow',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
    bio: 'Investigating topological quantum memory, noise-resilient variational quantum eigensolvers, and high-dimensional manifolds in data mining.',
    joinedDate: 'January 2023',
    researchInterests: ['Quantum Algorithms', 'Topological Data Analysis', 'High-Performance Computing', 'Optimization', 'Quantum Machine Learning'],
    publicationCount: 16,
    citationCount: 480,
    hIndex: 11,
    personalWebsite: 'https://vroy-quantum.github.io',
    followersCount: 192,
    followingCount: 88,
    isFollowing: false,
  },
  admin: {
    id: 'user-admin-1',
    name: 'Prof. K. R. Chanakya Murthy',
    email: 'admin@demo.edu',
    role: 'admin',
    school: 'School of Law, Governance and Public Policy',
    department: 'University Research Directorate & Governance',
    designationOrProgram: 'Dean of Research & Sponsored Projects',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=250',
    bio: 'Overseeing university-wide research infrastructure, data repository compliance, grant disbursements, and cross-institutional academic partnerships.',
    joinedDate: 'November 2021',
    researchInterests: ['Institutional Research Policy', 'IPR in Open Science', 'Data Governance', 'Ethical AI Regulations'],
    publicationCount: 52,
    citationCount: 3100,
    hIndex: 27,
    facultyId: 'DIR-RES-001',
    followersCount: 680,
    followingCount: 22,
    isFollowing: false,
  }
};

export const MOCK_MEMBERS: UserProfile[] = [
  DEMO_USERS.faculty,
  DEMO_USERS.researcher,
  DEMO_USERS.student,
  DEMO_USERS.admin,
  {
    id: 'user-mem-2',
    name: 'Dr. Ananya Deshmukh',
    email: 'ananya.d@chanakyauniversity.edu.in',
    role: 'faculty',
    school: 'School of Engineering',
    department: 'Computer Science & AI',
    designationOrProgram: 'Assistant Professor',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=250',
    bio: 'Researching decentralized federated learning, differential privacy in healthcare records, and distributed consensus mechanisms.',
    joinedDate: 'September 2023',
    researchInterests: ['Federated Learning', 'Differential Privacy', 'Distributed Systems', 'IoT Edge Computing'],
    publicationCount: 14,
    citationCount: 310,
    hIndex: 8,
    facultyId: 'FAC-ENG-042',
    followersCount: 145,
    followingCount: 52,
    isFollowing: true,
  },
  {
    id: 'user-mem-3',
    name: 'Prof. Rajeshwar Shastri',
    email: 'r.shastri@chanakyauniversity.edu.in',
    role: 'faculty',
    school: 'School of Arts, Humanities and Social Sciences',
    department: 'Indian Knowledge Systems & Philosophy',
    designationOrProgram: 'Professor & Chair',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
    bio: 'Exploring computational hermeneutics, digital humanities, and classical Sanskrit epistemology integrated with modern formal ontologies.',
    joinedDate: 'August 2022',
    researchInterests: ['Digital Humanities', 'Sanskrit NLP', 'Indian Knowledge Systems', 'Philosophy of Science', 'Ancient Epistemology'],
    publicationCount: 44,
    citationCount: 920,
    hIndex: 16,
    facultyId: 'FAC-ART-002',
    followersCount: 290,
    followingCount: 40,
    isFollowing: false,
  },
  {
    id: 'user-mem-4',
    name: 'Pooja Venkatesh',
    email: 'pooja.v@chanakyauniversity.edu.in',
    role: 'student',
    school: 'School of Management Sciences',
    department: 'Economics & Public Policy',
    designationOrProgram: 'Ph.D. Research Scholar',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=250',
    bio: 'Doctoral candidate analyzing empirical econometric models, micro-credit impact on rural agrarian economies, and green supply chain finance.',
    joinedDate: 'January 2023',
    researchInterests: ['Econometrics', 'Development Economics', 'Sustainable Supply Chains', 'Microfinance', 'Carbon Markets'],
    publicationCount: 4,
    citationCount: 28,
    hIndex: 3,
    studentId: 'CU2023-PHD-MGMT-09',
    semester: 'Thesis Year II',
    followersCount: 88,
    followingCount: 71,
    isFollowing: true,
  },
  {
    id: 'user-mem-5',
    name: 'Dr. Siddharth Nambiar',
    email: 'siddharth.n@chanakyauniversity.edu.in',
    role: 'researcher',
    school: 'School of Law, Governance and Public Policy',
    department: 'Cyber Law & Tech Governance',
    designationOrProgram: 'Postdoctoral Fellow in AI Ethics',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=250',
    bio: 'Interrogating legal liabilities in autonomous agentic frameworks, biometric copyright frameworks, and cross-border digital sovereignty.',
    joinedDate: 'July 2023',
    researchInterests: ['Cyber Jurisprudence', 'AI Accountability', 'Digital Privacy Rights', 'Algorithmic Auditing', 'Tech Policy'],
    publicationCount: 11,
    citationCount: 185,
    hIndex: 7,
    followersCount: 110,
    followingCount: 44,
    isFollowing: false,
  },
  {
    id: 'user-mem-6',
    name: 'Kavya Ranganathan',
    email: 'kavya.r@chanakyauniversity.edu.in',
    role: 'student',
    school: 'School of Biosciences',
    department: 'Biotechnology & Bioengineering',
    designationOrProgram: 'M.Sc. Bioinformatics (Sem IV)',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
    bio: 'Master’s student focused on protein docking algorithms, molecular dynamics simulations of enzyme active sites, and Python cheminformatics.',
    joinedDate: 'August 2023',
    researchInterests: ['Molecular Dynamics', 'CADD', 'Protein-Ligand Interactions', 'AutoDock Vina', 'RDKit'],
    publicationCount: 1,
    citationCount: 8,
    hIndex: 1,
    studentId: 'CU2023-MSC-BIO-04',
    semester: '4th Semester',
    followersCount: 62,
    followingCount: 54,
    isFollowing: false,
  },
  {
    id: 'user-mem-7',
    name: 'Prof. Harish K. Bhat',
    email: 'harish.bhat@chanakyauniversity.edu.in',
    role: 'faculty',
    school: 'School of Mathematics and Natural Sciences',
    department: 'Applied Statistics & Data Science',
    designationOrProgram: 'Professor of Data Sciences',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=250',
    bio: 'Bayesian non-parametrics, Markov Chain Monte Carlo scalability, and stochastic modeling in epidemiological data mining.',
    joinedDate: 'May 2022',
    researchInterests: ['Bayesian Inference', 'MCMC', 'Time Series Forecasting', 'Stochastic Processes', 'Epidemiological Modeling'],
    publicationCount: 41,
    citationCount: 1890,
    hIndex: 22,
    facultyId: 'FAC-MTH-008',
    followersCount: 310,
    followingCount: 49,
    isFollowing: false,
  }
];

export const MOCK_PAPERS: ResearchPaper[] = [
  {
    id: 'paper-101',
    title: 'Self-Supervised Graph Transformers for Polypharmacological Side-Effect Prediction in Drug Repurposing',
    authors: ['Dr. Meenakshi Sundaram', 'Aarav Sharma', 'Dr. Vikramaditya Roy', 'Prof. Harish K. Bhat'],
    publicationYear: 2025,
    journalOrConference: 'IEEE Transactions on Knowledge and Data Engineering (TKDE)',
    abstract: 'Drug repurposing presents a cost-effective paradigm for identifying new therapeutic indications. However, secondary target interactions frequently induce unexpected adverse events. Here, we propose Chanakya-MolGraph, a hierarchical self-supervised graph transformer architecture designed to preserve multi-scale atomic and molecular scaffold representations. By benchmarking against STITCH and DrugBank datasets, our approach achieves an AUROC of 0.942 and reduces false-positive off-target interactions by 28%. We validate retrieved candidates using molecular dynamics simulations.',
    doi: '10.1109/TKDE.2025.1049281',
    arxivId: '2501.08942',
    source: 'arXiv',
    sources: ['arXiv', 'Semantic Scholar', 'University Repository'],
    keywords: ['Graph Neural Networks', 'Drug Repurposing', 'Self-Supervised Learning', 'Polypharmacology', 'Data Mining'],
    citationCount: 42,
    savedByCount: 138,
    isSaved: true,
    school: 'School of Engineering',
    department: 'Computer Science & AI',
    primaryTopic: 'Graph Neural Networks in Bioinformatics',
    url: 'https://arxiv.org/abs/2501.08942',
    addedDate: '2025-02-14',
    notes: 'Key architectural insight: multi-hop attention pooling drastically outperforms standard virtual node embedding when dealing with macrocyclic structures.'
  },
  {
    id: 'paper-102',
    title: 'Topological Data Analysis for Noise-Resilient Quantum Kernel Ridge Regression',
    authors: ['Dr. Vikramaditya Roy', 'Dr. Meenakshi Sundaram'],
    publicationYear: 2025,
    journalOrConference: 'Quantum Science and Technology, IOP',
    abstract: 'Quantum machine learning holds promise for high-dimensional classification, but NISQ-era quantum hardware suffers from decoherence and gate infidelities. This paper demonstrates the integration of persistent homology and Vietoris-Rips filtration with quantum kernel matrices to filter out spurious geometric artifacts induced by depolarizing noise channels. Numerical benchmarks on 20-qubit synthetic and genomic benchmark manifolds show a 19% accuracy gain over standard state-of-the-art quantum kernels.',
    doi: '10.1088/2058-9565/ad2109',
    arxivId: '2502.01238',
    source: 'OpenAlex',
    sources: ['OpenAlex', 'Semantic Scholar'],
    keywords: ['Quantum Machine Learning', 'Topological Data Analysis', 'Quantum Kernels', 'Persistent Homology', 'NISQ'],
    citationCount: 18,
    savedByCount: 64,
    isSaved: false,
    school: 'School of Mathematics and Natural Sciences',
    department: 'Quantum Information & Applied Mathematics',
    primaryTopic: 'Quantum Computing and TDA',
    url: 'https://openalex.org/W43829104',
    addedDate: '2025-02-28'
  },
  {
    id: 'paper-103',
    title: 'Decentralized Differential Privacy in Multicentric University Health Warehouses',
    authors: ['Dr. Ananya Deshmukh', 'Prof. Harish K. Bhat'],
    publicationYear: 2024,
    journalOrConference: 'ACM Transactions on Database Systems (TODS)',
    abstract: 'Collaborative data mining across tertiary care research universities requires strict patient confidentiality guarantees. We present a scalable architecture combining Rényi differential privacy with zero-knowledge verifiable federated averaging. Tested across three institutional cohorts comprising 140,000 anonymized Electronic Health Records, our system maintains statistical query utility within 3.5% of centralized baselines while satisfying ε=0.8 strict privacy budgets.',
    doi: '10.1145/3628109',
    source: 'Semantic Scholar',
    sources: ['Semantic Scholar', 'OpenAlex'],
    keywords: ['Differential Privacy', 'Healthcare Informatics', 'Data Warehousing', 'Federated Learning', 'Distributed Databases'],
    citationCount: 89,
    savedByCount: 215,
    isSaved: true,
    school: 'School of Engineering',
    department: 'Computer Science & AI',
    primaryTopic: 'Privacy Preserving Data Warehousing',
    url: 'https://semanticscholar.org/paper/3628109',
    addedDate: '2024-11-10',
    notes: 'Referred by Dr. Ananya during Data Mining lab. Crucial for privacy bounds in our project proposal.'
  },
  {
    id: 'paper-104',
    title: 'Computational Hermeneutics: Semantic Graph Extraction from Ancient Indic Treatises on Epistemology',
    authors: ['Prof. Rajeshwar Shastri', 'Aarav Sharma', 'Dr. Siddharth Nambiar'],
    publicationYear: 2024,
    journalOrConference: 'Journal of Digital Humanities & Cultural Heritage Informatics',
    abstract: 'Ancient Indian philosophical systems, specifically Nyaya and Vaisheshika, encode rigorous formal ontologies of inference and causality. We introduce an automated extraction pipeline utilizing low-resource Sanskrit transformer tokenizers and syntactic dependency parsers to construct knowledge graphs from classical manuscripts. The resulting structured knowledge base encompasses over 45,000 entities and 110,000 semantic triples, now indexed in the Chanakya Digital Sanskrit Commons.',
    doi: '10.1007/s42803-024-0012-4',
    arxivId: '2409.11204',
    source: 'University Repository',
    sources: ['University Repository', 'arXiv'],
    keywords: ['Knowledge Graphs', 'Digital Humanities', 'Sanskrit NLP', 'Indian Knowledge Systems', 'Formal Ontology'],
    citationCount: 22,
    savedByCount: 87,
    isSaved: false,
    school: 'School of Arts, Humanities and Social Sciences',
    department: 'Indian Knowledge Systems & Philosophy',
    primaryTopic: 'Digital Humanities & Knowledge Graphs',
    url: 'https://chanakyauniversity.edu.in/repo/2409.11204',
    addedDate: '2024-10-05'
  },
  {
    id: 'paper-105',
    title: 'Algorithmic Auditing and Fair Liability Frameworks for Foundation Models in Public Administration',
    authors: ['Dr. Siddharth Nambiar', 'Prof. K. R. Chanakya Murthy'],
    publicationYear: 2025,
    journalOrConference: 'Harvard Journal of Law & Technology (JOLT) Symposium',
    abstract: 'The deployment of generative AI and automated decision systems across civic services necessitates legally enforceable audits. We analyze statutory duties of care, evidentiary admissibility of algorithmic explanations, and comparative frameworks across India’s Digital Personal Data Protection Act (DPDP) and EU AI Act. We formulate a standardized compliance scorecard for administrative transparency.',
    doi: '10.2139/ssrn.4819021',
    source: 'Curated RSS',
    sources: ['Curated RSS', 'OpenAlex'],
    keywords: ['AI Governance', 'Algorithmic Bias', 'Administrative Law', 'Data Protection', 'Tech Policy'],
    citationCount: 34,
    savedByCount: 96,
    isSaved: false,
    school: 'School of Law, Governance and Public Policy',
    department: 'Cyber Law & Tech Governance',
    primaryTopic: 'AI Regulation and Public Policy',
    url: 'https://ssrn.com/abstract=4819021',
    addedDate: '2025-01-18'
  },
  {
    id: 'paper-106',
    title: 'Econometric Modeling of Micro-Credit Resilience in Southern Karnataka Agro-Climatic Clusters',
    authors: ['Pooja Venkatesh', 'Prof. Harish K. Bhat'],
    publicationYear: 2024,
    journalOrConference: 'Indian Journal of Agricultural Economics',
    abstract: 'Through a longitudinal panel study spanning 2018–2023 across 2,400 agrarian smallholders in rural Karnataka, we apply instrumental variable regression and spatial econometric autoregression to examine how micro-credit structures mitigate climate shocks. Results reveal that flexible seasonal repayment structures reduce debt-stress defaults by 32% compared to rigid monthly amortization.',
    doi: '10.5958/0974-0279.2024.0041.8',
    source: 'OpenAlex',
    sources: ['OpenAlex'],
    keywords: ['Econometrics', 'Microfinance', 'Agrarian Economics', 'Panel Data', 'Spatial Autoregression'],
    citationCount: 12,
    savedByCount: 45,
    isSaved: false,
    school: 'School of Management Sciences',
    department: 'Economics & Public Policy',
    primaryTopic: 'Rural Econometrics and Climate Finance',
    url: 'https://openalex.org/W43910248',
    addedDate: '2024-12-01'
  },
  {
    id: 'paper-107',
    title: 'High-Throughput In Silico Screening of Flavonoids Against SARS-CoV-2 Main Protease Variants',
    authors: ['Kavya Ranganathan', 'Dr. Meenakshi Sundaram'],
    publicationYear: 2024,
    journalOrConference: 'Journal of Biomolecular Structure and Dynamics',
    abstract: 'We report a comprehensive virtual screening workflow utilizing AutoDock Vina, smina, and molecular mechanics with generalized Born surface area (MM-GBSA) calculations to evaluate 450 natural phytochemicals. Two compounds, Epigallocatechin gallate (EGCG) and Hesperidin, showed sustained binding energies exceeding -9.8 kcal/mol across both Omicron and Delta protease conformers, supported by 200ns explicit solvent MD trajectories.',
    doi: '10.1080/07391102.2024.2389102',
    arxivId: '2407.09812',
    source: 'arXiv',
    sources: ['arXiv', 'Semantic Scholar'],
    keywords: ['Molecular Docking', 'SARS-CoV-2', 'Phytochemicals', 'Molecular Dynamics', 'CADD'],
    citationCount: 29,
    savedByCount: 78,
    isSaved: false,
    school: 'School of Biosciences',
    department: 'Biotechnology & Bioengineering',
    primaryTopic: 'Molecular Dynamics and Drug Screening',
    url: 'https://arxiv.org/abs/2407.09812',
    addedDate: '2024-08-20'
  },
  {
    id: 'paper-108',
    title: 'Deep Latent Space Interpolation for Zero-Shot Crystal Structure Generation',
    authors: ['Dr. Vikramaditya Roy', 'Dr. Ananya Deshmukh'],
    publicationYear: 2025,
    journalOrConference: 'Materials Today Communications',
    abstract: 'Designing novel crystalline materials with tailored bandgaps requires navigating discrete periodic symmetries. We present a space-group-constrained continuous normalizing flow model that enforces E(3) Euclidean equivariance. We synthesize 1,200 candidate inorganic perovskite compositions with high stability likelihood verified by density functional theory (DFT) calculations.',
    doi: '10.1016/j.mtcomm.2025.108920',
    arxivId: '2501.12903',
    source: 'Semantic Scholar',
    sources: ['Semantic Scholar', 'arXiv'],
    keywords: ['Equivariant Neural Networks', 'Materials Informatics', 'Normalizing Flows', 'Density Functional Theory'],
    citationCount: 15,
    savedByCount: 52,
    isSaved: false,
    school: 'School of Mathematics and Natural Sciences',
    department: 'Quantum Information & Applied Mathematics',
    primaryTopic: 'AI for Materials Science',
    url: 'https://semanticscholar.org/paper/mtcomm2025',
    addedDate: '2025-02-02'
  }
];

export const MOCK_COLLECTIONS: Collection[] = [
  {
    id: 'col-1',
    title: 'Deep Learning for Molecular Discovery',
    description: 'Graph neural networks, protein folding models, and geometric deep learning papers curated for our DMW lab project.',
    paperIds: ['paper-101', 'paper-107'],
    isPrivate: false,
    createdBy: 'Aarav Sharma',
    updatedAt: '2025-02-18'
  },
  {
    id: 'col-2',
    title: 'Privacy & Data Warehousing Benchmark',
    description: 'Foundational papers on differential privacy, federated learning, and enterprise health data governance.',
    paperIds: ['paper-103', 'paper-105'],
    isPrivate: false,
    createdBy: 'Aarav Sharma',
    updatedAt: '2025-02-12'
  },
  {
    id: 'col-3',
    title: 'Quantum & Topological Algorithms',
    description: 'Literature on persistent homology, topological data analysis, and quantum machine learning kernels.',
    paperIds: ['paper-102', 'paper-108'],
    isPrivate: true,
    createdBy: 'Dr. Vikramaditya Roy',
    updatedAt: '2025-02-25'
  }
];

export const MOCK_POSTS: CommunityPost[] = [
  {
    id: 'post-1',
    authorId: 'user-faculty-1',
    authorName: 'Dr. Meenakshi Sundaram',
    authorRole: 'faculty',
    authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=250',
    authorDept: 'Computational Genomics & Bioinformatics',
    school: 'School of Biosciences',
    createdAt: '2 hours ago',
    title: 'Call for Student Collaborators: Multimodal Single-Cell Omics & Graph Transformers',
    content: 'Our lab is expanding research into integrating scRNA-seq expression vectors with spatial proteomics manifolds using self-supervised graph transformers. We have 2 funded RA spots for 3rd/4th year engineering or master’s bioinformatics students with strong PyTorch / PyG skills. Check out our latest paper attached below for background on our benchmark methodology.',
    tags: ['Bioinformatics', 'GraphNeuralNetworks', 'StudentOpportunity', 'ResearchCall', 'scRNAseq'],
    attachedPaperId: 'paper-101',
    attachedPaper: MOCK_PAPERS[0],
    upvotes: 42,
    hasUpvoted: true,
    isSaved: true,
    comments: [
      {
        id: 'comm-101',
        authorId: 'user-student-1',
        authorName: 'Aarav Sharma',
        authorRole: 'student',
        authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
        authorDept: 'Computer Science & AI',
        content: 'Dr. Meenakshi, this aligns directly with my recent coursework in Data Mining! I have implemented GCN and GAT models on PyTorch Geometric. May I drop by your office at the Biosciences block on Monday afternoon with my repo links?',
        timestamp: '1 hour ago',
        upvotes: 8,
        hasUpvoted: false,
        replies: [
          {
            id: 'rep-201',
            authorId: 'user-faculty-1',
            authorName: 'Dr. Meenakshi Sundaram',
            authorRole: 'faculty',
            authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=250',
            authorDept: 'Computational Genomics & Bioinformatics',
            content: 'Certainly Aarav! Monday 2:30 PM works well. Please bring along your benchmark accuracy comparisons and your GitHub profile.',
            timestamp: '45 mins ago',
            upvotes: 5,
            hasUpvoted: true
          }
        ]
      },
      {
        id: 'comm-102',
        authorId: 'user-mem-6',
        authorName: 'Kavya Ranganathan',
        authorRole: 'student',
        authorAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
        authorDept: 'Biotechnology & Bioengineering',
        content: 'I would love to assist on the molecular conformation verification aspect. Our AutoDock Vina pipeline can evaluate binding affinity for candidates generated by the model.',
        timestamp: '30 mins ago',
        upvotes: 4,
        hasUpvoted: false,
        replies: []
      }
    ]
  },
  {
    id: 'post-2',
    authorId: 'user-researcher-1',
    authorName: 'Dr. Vikramaditya Roy',
    authorRole: 'researcher',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
    authorDept: 'Quantum Information & Applied Mathematics',
    school: 'School of Mathematics and Natural Sciences',
    createdAt: 'Yesterday',
    title: 'Topological Data Analysis vs. Traditional UMAP: When does topology genuinely preserve global manifold features?',
    content: 'We often see data science teams blindly applying UMAP or t-SNE for biological single-cell clustering. However, when the underlying manifold possesses non-trivial Betti numbers (e.g. continuous developmental loops, cyclical metabolic oscillations), persistent homology barcodes show that UMAP frequently tears the homology cycles. We published our comparison in the IOP paper below. What are your thoughts on integrating persistence diagrams directly into clustering loss functions?',
    tags: ['MachineLearning', 'TopologicalDataAnalysis', 'Mathematics', 'Clustering', 'DataScience'],
    attachedPaperId: 'paper-102',
    attachedPaper: MOCK_PAPERS[1],
    externalLink: 'https://arxiv.org/abs/2502.01238',
    upvotes: 29,
    hasUpvoted: false,
    isSaved: false,
    comments: [
      {
        id: 'comm-103',
        authorId: 'user-mem-7',
        authorName: 'Prof. Harish K. Bhat',
        authorRole: 'faculty',
        authorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=250',
        authorDept: 'Applied Statistics & Data Science',
        content: 'Spot on, Vikram. In our epidemiological modeling work on viral phylogenetics, UMAP collapse creates illusory cluster separations where continuity actually persists. We should co-organize an interdisciplinary seminar next month.',
        timestamp: '18 hours ago',
        upvotes: 11,
        hasUpvoted: true,
        replies: []
      }
    ]
  },
  {
    id: 'post-3',
    authorId: 'user-mem-3',
    authorName: 'Prof. Rajeshwar Shastri',
    authorRole: 'faculty',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
    authorDept: 'Indian Knowledge Systems & Philosophy',
    school: 'School of Arts, Humanities and Social Sciences',
    createdAt: '3 days ago',
    title: 'Digital Sanskrit Knowledge Graph Launch: 45,000 Verified Epistemological Triples',
    content: 'Pleased to announce that Chanakya University has officially released the first version of our open Sanskrit Digital Humanities Ontology. By bridging Navya-Nyaya causal logic with modern OWL-DL knowledge representations, we provide semantic query engines with reasoning primitives that predate Boolean algebra by centuries. Open for student projects on SPARQL endpoints.',
    tags: ['IndianKnowledgeSystems', 'DigitalHumanities', 'KnowledgeGraphs', 'Ontology', 'OpenScience'],
    attachedPaperId: 'paper-104',
    attachedPaper: MOCK_PAPERS[3],
    upvotes: 68,
    hasUpvoted: true,
    isSaved: false,
    comments: []
  }
];

export const MOCK_TOPIC_TRENDS: TopicTrend[] = [
  {
    id: 'trend-1',
    name: 'Graph Neural Networks in Bioinformatics',
    category: 'School of Engineering',
    paperCount: 68,
    growthPercentage: 142,
    isSpike: true,
    discussionCount: 31,
    weeklyActivity: [12, 18, 25, 34, 49, 68],
    monthlyData: [
      { month: 'Sep 2024', papers: 14, discussions: 5 },
      { month: 'Oct 2024', papers: 21, discussions: 8 },
      { month: 'Nov 2024', papers: 29, discussions: 12 },
      { month: 'Dec 2024', papers: 38, discussions: 17 },
      { month: 'Jan 2025', papers: 51, discussions: 24 },
      { month: 'Feb 2025', papers: 68, discussions: 31 }
    ],
    description: 'Surge in cross-disciplinary publications between Computer Science and Biosciences at Chanakya University, primarily focused on molecular property prediction and drug candidate docking.',
    keyResearchers: ['Dr. Meenakshi Sundaram', 'Aarav Sharma', 'Dr. Ananya Deshmukh']
  },
  {
    id: 'trend-2',
    name: 'Differential Privacy in Health Warehouses',
    category: 'School of Engineering',
    paperCount: 42,
    growthPercentage: 86,
    isSpike: false,
    discussionCount: 19,
    weeklyActivity: [8, 14, 20, 26, 35, 42],
    monthlyData: [
      { month: 'Sep 2024', papers: 10, discussions: 4 },
      { month: 'Oct 2024', papers: 15, discussions: 6 },
      { month: 'Nov 2024', papers: 22, discussions: 9 },
      { month: 'Dec 2024', papers: 28, discussions: 11 },
      { month: 'Jan 2025', papers: 36, discussions: 15 },
      { month: 'Feb 2025', papers: 42, discussions: 19 }
    ],
    description: 'Growing emphasis on compliant data mining architectures respecting India’s DPDP regulations and hospital EHR privacy.',
    keyResearchers: ['Dr. Ananya Deshmukh', 'Prof. Harish K. Bhat']
  },
  {
    id: 'trend-3',
    name: 'Digital Sanskrit Knowledge Graphs',
    category: 'School of Arts, Humanities and Social Sciences',
    paperCount: 29,
    growthPercentage: 115,
    isSpike: true,
    discussionCount: 24,
    weeklyActivity: [4, 7, 12, 16, 21, 29],
    monthlyData: [
      { month: 'Sep 2024', papers: 3, discussions: 2 },
      { month: 'Oct 2024', papers: 6, discussions: 4 },
      { month: 'Nov 2024', papers: 11, discussions: 8 },
      { month: 'Dec 2024', papers: 17, discussions: 13 },
      { month: 'Jan 2025', papers: 22, discussions: 18 },
      { month: 'Feb 2025', papers: 29, discussions: 24 }
    ],
    description: 'Distinctive research niche at Chanakya University applying modern NLP tokenization and ontology representations to ancient classical texts.',
    keyResearchers: ['Prof. Rajeshwar Shastri', 'Aarav Sharma']
  },
  {
    id: 'trend-4',
    name: 'Quantum Topological Algorithms',
    category: 'School of Mathematics and Natural Sciences',
    paperCount: 24,
    growthPercentage: 58,
    isSpike: false,
    discussionCount: 14,
    weeklyActivity: [6, 9, 13, 17, 20, 24],
    monthlyData: [
      { month: 'Sep 2024', papers: 7, discussions: 3 },
      { month: 'Oct 2024', papers: 10, discussions: 5 },
      { month: 'Nov 2024', papers: 13, discussions: 7 },
      { month: 'Dec 2024', papers: 16, discussions: 9 },
      { month: 'Jan 2025', papers: 20, discussions: 11 },
      { month: 'Feb 2025', papers: 24, discussions: 14 }
    ],
    description: 'Mathematical investigation into persistent homology for noise reduction in quantum kernel methods.',
    keyResearchers: ['Dr. Vikramaditya Roy']
  },
  {
    id: 'trend-5',
    name: 'Agrarian Econometrics & Climate Resilience',
    category: 'School of Management Sciences',
    paperCount: 31,
    growthPercentage: 45,
    isSpike: false,
    discussionCount: 12,
    weeklyActivity: [12, 15, 19, 23, 27, 31],
    monthlyData: [
      { month: 'Sep 2024', papers: 14, discussions: 4 },
      { month: 'Oct 2024', papers: 17, discussions: 6 },
      { month: 'Nov 2024', papers: 21, discussions: 8 },
      { month: 'Dec 2024', papers: 25, discussions: 9 },
      { month: 'Jan 2025', papers: 28, discussions: 10 },
      { month: 'Feb 2025', papers: 31, discussions: 12 }
    ],
    description: 'Empirical data modeling of smallholder farmer credit resilience across Karnataka agro-climatic zones.',
    keyResearchers: ['Pooja Venkatesh', 'Prof. Harish K. Bhat']
  }
];

export const MOCK_NOTIFICATIONS: PlatformNotification[] = [
  {
    id: 'notif-1',
    title: 'New paper match in your research area',
    description: '“Self-Supervised Graph Transformers for Polypharmacological Side-Effect Prediction” was added to the repository.',
    type: 'paper',
    timestamp: '15 mins ago',
    isRead: false,
    link: '/papers/paper-101'
  },
  {
    id: 'notif-2',
    title: 'Dr. Meenakshi Sundaram replied to your comment',
    description: '“Certainly Aarav! Monday 2:30 PM works well...” on the research call post.',
    type: 'discussion',
    timestamp: '45 mins ago',
    isRead: false,
    link: '/community/post-1'
  },
  {
    id: 'notif-3',
    title: 'New Follower',
    description: 'Dr. Ananya Deshmukh (Assistant Professor, CS & AI) followed your research profile.',
    type: 'follow',
    timestamp: '3 hours ago',
    isRead: true,
    link: '/members/user-mem-2'
  },
  {
    id: 'notif-4',
    title: 'Research Trend Alert',
    description: '“Graph Neural Networks in Bioinformatics” spiked by +142% activity this week in School of Engineering.',
    type: 'system',
    timestamp: 'Yesterday',
    isRead: true,
    link: '/trends/trend-1'
  }
];

export const MOCK_FLAGGED_ITEMS: FlaggedItem[] = [
  {
    id: 'flag-1',
    type: 'post',
    targetTitle: 'Automated Commercial Crypto Bot Promotion in Discussion Feed',
    authorName: 'Guest_User_9921',
    reportedBy: 'Dr. Ananya Deshmukh',
    reason: 'Commercial spam / unrelated financial solicitation in university scholarly feed.',
    timestamp: '2 hours ago',
    severity: 'high',
    status: 'pending'
  },
  {
    id: 'flag-2',
    type: 'spike',
    targetTitle: 'Abnormal Query Volume: 450 Rapid Searches in 60 seconds from IP 192.168.1.140',
    authorName: 'System Rate Limiter',
    reportedBy: 'Automated Watchdog',
    reason: 'Suspected scraper / automated crawler attempting bulk download of thesis abstracts.',
    timestamp: '5 hours ago',
    severity: 'medium',
    status: 'pending'
  },
  {
    id: 'flag-3',
    type: 'comment',
    targetTitle: 'Inappropriate language in paper review comment',
    authorName: 'Anonymous Student',
    reportedBy: 'Prof. Rajeshwar Shastri',
    reason: 'Violates academic conduct guidelines; derogatory remarks directed at peer peer-review.',
    timestamp: '1 day ago',
    severity: 'medium',
    status: 'reviewed'
  }
];

export const MOCK_CONVERSATIONS: AssistantConversation[] = [
  {
    id: 'conv-1',
    title: 'Graph Neural Networks in Bioinformatics',
    updatedAt: 'Just now',
    messages: [
      {
        id: 'msg-1',
        sender: 'user',
        content: 'Explain recent developments in machine learning for drug repurposing at Chanakya University and summarize key methods.',
        timestamp: '10:30 AM'
      },
      {
        id: 'msg-2',
        sender: 'assistant',
        content: `Recent research at Chanakya University, spearheaded by the **School of Biosciences** and the **School of Engineering**, has focused on self-supervised hierarchical graph transformers for polypharmacological side-effect prediction [1]. 

Key architectural breakthroughs include:
1. **Multi-Scale Scaffold Attention**: Instead of conventional virtual node embeddings, the architecture computes multi-hop atom-to-scaffold message passing, preserving spatial stereochemistry and macrocycle geometries.
2. **Off-Target Polypharmacology Screening**: By benchmarking against DrugBank and STITCH datasets, the model lowered false-positive off-target interactions by 28% while achieving an AUROC of 0.942 [1].
3. **Synergy with High-Throughput Docking**: Retrieved candidates are validated through downstream AutoDock Vina and explicit-solvent molecular dynamics trajectories to ensure thermodynamically stable binding poses [2].`,
        timestamp: '10:31 AM',
        citations: [
          {
            id: 'cit-1',
            number: 1,
            title: 'Self-Supervised Graph Transformers for Polypharmacological Side-Effect Prediction in Drug Repurposing',
            authors: 'Dr. Meenakshi Sundaram, Aarav Sharma, Dr. Vikramaditya Roy, Prof. Harish K. Bhat',
            year: 2025,
            source: 'IEEE TKDE / arXiv:2501.08942',
            retrievedPassage: 'By benchmarking against STITCH and DrugBank datasets, our approach achieves an AUROC of 0.942 and reduces false-positive off-target interactions by 28%. We validate retrieved candidates using molecular dynamics simulations.',
            url: 'https://arxiv.org/abs/2501.08942'
          },
          {
            id: 'cit-2',
            number: 2,
            title: 'High-Throughput In Silico Screening of Flavonoids Against SARS-CoV-2 Main Protease Variants',
            authors: 'Kavya Ranganathan, Dr. Meenakshi Sundaram',
            year: 2024,
            source: 'Journal of Biomolecular Structure and Dynamics',
            retrievedPassage: 'Two compounds showed sustained binding energies exceeding -9.8 kcal/mol across both Omicron and Delta protease conformers, supported by 200ns explicit solvent MD trajectories.',
            url: 'https://arxiv.org/abs/2407.09812'
          }
        ]
      }
    ]
  },
  {
    id: 'conv-2',
    title: 'Differential Privacy in Data Warehousing',
    updatedAt: 'Yesterday',
    messages: [
      {
        id: 'msg-3',
        sender: 'user',
        content: 'How does our university repository address patient privacy in healthcare data mining cohorts?',
        timestamp: 'Yesterday'
      },
      {
        id: 'msg-4',
        sender: 'assistant',
        content: `Chanakya University’s healthcare data warehousing protocols utilize **Rényi Differential Privacy (RDP)** integrated with zero-knowledge verifiable federated averaging [1]. 

Key design elements:
- **Strict Privacy Budget**: Queries operate under a cumulative ε=0.8 budget to comply with India's Digital Personal Data Protection Act (DPDP).
- **Statistical Utility Preservation**: Across 140,000 multi-hospital EHR records, analytical accuracy remained within 3.5% of centralized uncompressed baseline stores [1].
- **Regulatory Framework**: Institutional governance policies enforce cryptographic audit logging for all automated clinical queries [2].`,
        timestamp: 'Yesterday',
        citations: [
          {
            id: 'cit-3',
            number: 1,
            title: 'Decentralized Differential Privacy in Multicentric University Health Warehouses',
            authors: 'Dr. Ananya Deshmukh, Prof. Harish K. Bhat',
            year: 2024,
            source: 'ACM TODS',
            retrievedPassage: 'Tested across three institutional cohorts comprising 140,000 anonymized EHRs, our system maintains statistical query utility within 3.5% of centralized baselines while satisfying ε=0.8 strict privacy budgets.',
            url: 'https://semanticscholar.org/paper/3628109'
          },
          {
            id: 'cit-4',
            number: 2,
            title: 'Algorithmic Auditing and Fair Liability Frameworks for Foundation Models',
            authors: 'Dr. Siddharth Nambiar, Prof. K. R. Chanakya Murthy',
            year: 2025,
            source: 'Harvard JOLT Symposium',
            retrievedPassage: 'We analyze statutory duties of care, evidentiary admissibility of algorithmic explanations, and comparative frameworks across India’s DPDP and EU AI Act.',
            url: 'https://ssrn.com/abstract=4819021'
          }
        ]
      }
    ]
  }
];

export const MOCK_ADMIN_ANALYTICS = {
  overview: {
    totalMembers: 1482,
    totalPapers: 3418,
    totalSaves: 14920,
    totalPosts: 2840,
    totalComments: 8930,
    activeTopics: 74,
    monthlyActiveUsers: 1140,
    collaborationsFormed: 168
  },
  memberDistribution: [
    { name: 'Students', value: 980, color: '#345C87' },
    { name: 'Faculty', value: 245, color: '#B89453' },
    { name: 'Researchers', value: 215, color: '#172B49' },
    { name: 'Admins & Staff', value: 42, color: '#64748B' }
  ],
  departmentActivity: [
    { school: 'Engineering', papers: 1120, saves: 4890, discussions: 1240 },
    { school: 'Biosciences', papers: 840, saves: 3620, discussions: 680 },
    { school: 'Management', papers: 410, saves: 1940, discussions: 320 },
    { school: 'Natural Sciences', papers: 560, saves: 2410, discussions: 390 },
    { school: 'Law & Governance', papers: 290, saves: 1120, discussions: 180 },
    { school: 'Humanities & Arts', papers: 198, saves: 940, discussions: 140 }
  ],
  researchActivityTimeline: [
    { month: 'Sep 2024', papers: 210, saves: 820, discussions: 180 },
    { month: 'Oct 2024', papers: 260, saves: 1140, discussions: 240 },
    { month: 'Nov 2024', papers: 310, saves: 1490, discussions: 330 },
    { month: 'Dec 2024', papers: 280, saves: 1320, discussions: 290 },
    { month: 'Jan 2025', papers: 390, saves: 1890, discussions: 420 },
    { month: 'Feb 2025', papers: 460, saves: 2340, discussions: 510 }
  ],
  crossSchoolCollaborations: [
    { source: 'Engineering', target: 'Biosciences', weight: 46 },
    { source: 'Engineering', target: 'Natural Sciences', weight: 32 },
    { source: 'Biosciences', target: 'Natural Sciences', weight: 24 },
    { source: 'Engineering', target: 'Humanities', weight: 14 },
    { source: 'Law & Governance', target: 'Engineering', weight: 19 },
    { source: 'Management', target: 'Natural Sciences', weight: 11 }
  ]
};
