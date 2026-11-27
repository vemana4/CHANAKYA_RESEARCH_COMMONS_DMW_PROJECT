import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { UNIVERSITY_SCHOOLS } from '../../mock-data';
import { useAppStore } from '../../stores/useAppStore';
import { PaperCard } from '../../components/papers/PaperCard';
import { 
  Building2, 
  BookOpen, 
  Users, 
  ShieldCheck, 
  GraduationCap, 
  MapPin, 
  Mail, 
  Phone, 
  CheckCircle2, 
  ExternalLink,
  HelpCircle,
  FileText
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 space-y-10 animate-fade-in">
      <div className="space-y-3">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-chanakya-gold">
          About the Platform
        </span>
        <h1 className="font-serif font-bold text-3xl sm:text-4xl text-chanakya-navy dark:text-white">
          Chanakya Research Commons
        </h1>
        <p className="text-sm text-chanakya-slate leading-relaxed">
          Developed as part of the <strong>Data Mining and Warehousing Mini-Project (2026–27)</strong> at Chanakya University, Bangalore.
        </p>
      </div>

      <div className="prose dark:prose-invert text-xs sm:text-sm text-chanakya-text/90 dark:text-slate-300 leading-relaxed space-y-4">
        <p>
          Chanakya Research Commons is designed to serve as a decentralized, open academic collaboration nexus. In contemporary universities, scholarly literature, faculty grant projects, student dissertations, and preprint annotations are often siloed across disparate platforms. 
        </p>
        <p>
          By consolidating bibliographic metadata from open scholarly APIs (arXiv, OpenAlex, Semantic Scholar) with Chanakya University’s local repositories and community discussions, this application provides an integrated discovery engine.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-800 space-y-2">
          <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
            Institutional Values
          </h3>
          <p className="text-xs text-chanakya-slate leading-relaxed">
            Grounded in Indian Knowledge Systems, computational rigor, and multidisciplinary discovery as championed by Chanakya University.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-800 space-y-2">
          <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
            Open Scholarly Science
          </h3>
          <p className="text-xs text-chanakya-slate leading-relaxed">
            Respecting FAIR (Findable, Accessible, Interoperable, and Reusable) data principles with standardized DOI, arXiv, and ORCID indexing.
          </p>
        </div>
      </div>

      <div className="pt-6 border-t border-chanakya-border dark:border-slate-800 flex items-center justify-between text-xs">
        <a
          href="https://chanakyauniversity.edu.in"
          target="_blank"
          rel="noopener noreferrer"
          className="text-chanakya-gold font-semibold hover:underline flex items-center gap-1.5"
        >
          <span>Visit Official Chanakya University Website</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
        <Link to="/auth" className="text-chanakya-navy dark:text-white font-semibold hover:underline">
          Access Member Portal →
        </Link>
      </div>
    </div>
  );
};

export const ResearchAreasPage: React.FC = () => {
  const schoolDetails = [
    {
      name: 'School of Mathematics and Natural Sciences',
      dean: 'Prof. Dileep Prabhakar Jatkar',
      designation: 'Dean & Distinguished Professor (Ph.D. Theoretical Physics)',
      coverImage: '/official/schools/school-mathematics-natural-sciences.jpg',
      deanPhoto: '/official/faculty/prof-dileep-jatkar.jpg',
      areas: ['High-Energy Theoretical Physics', 'String Theory', 'AdS/CFT Holographic Duality', 'Quantum Entanglement', 'Applied Mathematics'],
      desc: 'Foundational investigations into quantum gravity, non-equilibrium quantum criticality, cosmological horizons, and mathematical physics.'
    },
    {
      name: 'School of Biosciences',
      dean: 'Prof. H. S. Subramanya',
      designation: 'Pro Vice-Chancellor & Dean (Ph.D. IISc Bengaluru)',
      coverImage: '/official/schools/school-biosciences.jpg',
      deanPhoto: '/official/faculty/prof-hs-subramanya.jpg',
      areas: ['Macromolecular Crystallography', 'Cryo-EM Structural Biology', 'DNA Repair Enzymology', 'Mycobacterial Physiology', 'Host-Pathogen Biology'],
      desc: 'High-resolution structure determination, antimicrobial resistance mechanisms, and structural biophysics advancing healthcare breakthroughs.'
    },
    {
      name: 'School of Engineering',
      dean: 'Prof. Shobana Padmanabhan',
      designation: 'Director of Academics & Professor (Ph.D. CSE, SMIEEE)',
      coverImage: '/official/schools/school-engineering.jpg',
      deanPhoto: '/official/faculty/prof-shobana-padmanabhan.jpg',
      areas: ['Software Architecture', 'Distributed Systems', 'Cloud Data Lakehouses', 'High-Performance Computing', 'Computer Science Pedagogy'],
      desc: 'Scalable distributed consensus protocols, multi-cloud data warehousing, resilient indexing, and modern computing architectures.'
    },
    {
      name: 'School of Management Sciences',
      dean: 'Prof. Rajendra Bandi',
      designation: 'Dean & Professor (Ph.D. Northwestern University)',
      coverImage: '/official/schools/school-management-sciences.jpg',
      deanPhoto: '/official/faculty/prof-rajendra-bandi.jpg',
      areas: ['Digital Transformation', 'ICT for Development', 'Enterprise Systems Strategy', 'Financial Inclusion', 'Econometric Modeling'],
      desc: 'Empirical research on rural microfinance solvency, technology adoption, digital governance, and sustainable business architectures.'
    },
    {
      name: 'School of Law, Governance and Public Policy',
      dean: 'Prof. Chetan Basavaraj Singai',
      designation: 'Dean & Professor (Ph.D., NEP 2020 Drafting Committee)',
      coverImage: '/official/schools/school-law-governance.jpg',
      deanPhoto: '/official/faculty/prof-chetan-singai.jpg',
      areas: ['Higher Education Governance', 'NEP 2020 Implementation', 'Environmental Jurisprudence', 'Constitutional Law', 'Public Trust Doctrine'],
      desc: 'Institutional regulatory frameworks, public policy evaluation, environmental clearance governance, and legal accountability.'
    },
    {
      name: 'School of Arts, Humanities and Social Sciences',
      dean: 'Prof. Sandeep Nair',
      designation: 'Dean & Professor (Ph.D. Social Sciences)',
      coverImage: '/official/schools/school-arts-humanities.jpg',
      deanPhoto: '/official/faculty/prof-sandeep-nair.jpg',
      areas: ['Indian Knowledge Systems (IKS)', 'Paninian Computational Grammar', 'Digital Sanskrit NLP', 'Sociology of Development', 'Agrarian Transitions'],
      desc: 'Bridging classical Indian epistemological frameworks with contemporary computational linguistics and societal development studies.'
    }
  ];

  return (
    <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 space-y-10 animate-fade-in">
      <div className="space-y-2">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-chanakya-gold">
          Academic Structure
        </span>
        <h1 className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white">
          Chanakya University Academic Schools & Research Areas
        </h1>
        <p className="text-xs sm:text-sm text-chanakya-slate">
          Explore research hubs, ongoing laboratories, and active grant initiatives across our six academic schools.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {schoolDetails.map((s) => (
          <div key={s.name} className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border overflow-hidden shadow-card flex flex-col justify-between">
            {/* School Banner Image */}
            <div className="h-40 relative overflow-hidden bg-slate-900">
              <img
                src={s.coverImage}
                alt={s.name}
                className="w-full h-full object-cover filter brightness-95"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <h3 className="absolute bottom-3 left-4 right-4 font-serif font-bold text-base sm:text-lg text-white leading-tight drop-shadow-md">
                {s.name}
              </h3>
            </div>

            <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                {/* Dean with Portrait Photo */}
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 border border-chanakya-border/60">
                  <img
                    src={s.deanPhoto}
                    alt={s.dean}
                    className="w-11 h-11 rounded-xl object-cover border border-chanakya-border shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-serif font-bold text-xs text-chanakya-navy dark:text-white truncate">
                      {s.dean}
                    </p>
                    <p className="text-[10px] text-chanakya-slate truncate">
                      {s.designation}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-chanakya-slate leading-relaxed">
                  {s.desc}
                </p>

                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-chanakya-slate">Core Research Thrusts:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {s.areas.map((a) => (
                      <span key={a} className="text-[10px] px-2 py-0.5 rounded-md bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-navy dark:text-slate-200">
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-chanakya-border/60 dark:border-slate-800 flex justify-end">
                <Link
                  to={`/search?q=${encodeURIComponent(s.name.replace('School of ', ''))}`}
                  className="text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline"
                >
                  Search Papers from this School →
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PublicPublicationsPage: React.FC = () => {
  const { papers } = useAppStore();

  return (
    <div className="max-w-6xl mx-auto py-12 px-4 sm:px-6 space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-chanakya-gold">
            Open Scholarly Repository
          </span>
          <h1 className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white">
            Indexed University Publications
          </h1>
          <p className="text-xs text-chanakya-slate mt-1">
            Browse peer-reviewed journal papers, conference proceedings, and open preprints.
          </p>
        </div>
        <Link
          to="/search"
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light shrink-0"
        >
          Open Advanced Search
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {papers.map((p) => (
          <PaperCard key={p.id} paper={p} />
        ))}
      </div>
    </div>
  );
};

export const HelpCentrePage: React.FC = () => {
  const faqs = [
    {
      q: 'How do I save papers to my personal research library?',
      a: 'Browse any paper card in Unified Search, Publications, or Community feed and click the Bookmark icon (LIB-01). You can also organize saved papers into custom collections with private annotations.'
    },
    {
      q: 'How does the Research Assistant cite papers?',
      a: 'The Chanakya AI Research Assistant grounds its answers using vector similarity across indexed university papers, displaying citation numbers [1], [2] with authors, year, and expandable source text passages.'
    },
    {
      q: 'Can I follow professors and researchers?',
      a: 'Yes. Visit the Member Directory or any scholar profile and click "+ Follow" (MEMBER-01). Their new publications and discussion posts will appear in your "Following" feed.'
    },
    {
      q: 'How do I sign in or register an account?',
      a: 'Sign in on the unified Sign In portal (/auth) using your registered institutional email & password — your Student, Faculty, Researcher, or Administrator workspace opens automatically — or sign in via Supabase Email OTP.'
    }
  ];

  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 space-y-8 animate-fade-in">
      <div>
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-chanakya-gold">
          Documentation & Support
        </span>
        <h1 className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white">
          Help Centre & Platform Guides
        </h1>
        <p className="text-xs text-chanakya-slate mt-1">
          Frequently asked questions and instructions on using Chanakya Research Commons.
        </p>
      </div>

      <div className="space-y-4">
        {faqs.map((f, i) => (
          <div key={i} className="p-5 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border space-y-2">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-chanakya-gold shrink-0" />
              {f.q}
            </h3>
            <p className="text-xs text-chanakya-text/80 dark:text-slate-300 leading-relaxed pl-6">
              {f.a}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 space-y-8 animate-fade-in">
      <div>
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-chanakya-gold">
          Get in Touch
        </span>
        <h1 className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white">
          University Contact & Deanery of Research
        </h1>
        <p className="text-xs text-chanakya-slate mt-1">
          Have an inquiry regarding repository deposits, data mining projects, or academic partnerships?
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4 text-xs text-chanakya-slate">
          <div className="p-5 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border space-y-3">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
              Official Campus Headquarters
            </h3>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-chanakya-gold shrink-0 mt-0.5" />
              <span>Chanakya University, Global Campus, NH-648, Brigade Orchards Spine Rd, Haraluru-Polanahalli, Devanahalli, Bengaluru – 562110, Karnataka, India</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-chanakya-gold shrink-0" />
              <span>info@chanakyauniversity.edu.in</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-chanakya-gold shrink-0" />
              <span>admissions@chanakyauniversity.edu.in</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-chanakya-gold shrink-0" />
              <span>General Helpline: +91 8550 8550 92</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-chanakya-gold shrink-0" />
              <span>Office of the Registrar: +91 80 3123 3107</span>
            </p>
            <div className="pt-2 border-t border-chanakya-border/60 dark:border-slate-800 text-[11px] text-chanakya-slate">
              <span>Established under The Chanakya University Act, 2021 (Karnataka Act No. 37 of 2021).</span>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="p-6 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border space-y-4">
          <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
            Dispatch Research Query
          </h3>
          {submitted ? (
            <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Inquiry dispatched to Research Directorate successfully.</span>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="space-y-3 text-xs">
              <input
                type="text"
                required
                placeholder="Your Full Name"
                className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white"
              />
              <input
                type="email"
                required
                placeholder="Institutional Email"
                className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white"
              />
              <textarea
                required
                rows={3}
                placeholder="Your message or collaboration inquiry..."
                className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light"
              >
                Submit Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => (
  <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 space-y-6 animate-fade-in text-xs sm:text-sm text-chanakya-text/90 dark:text-slate-300 leading-relaxed">
    <h1 className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white">
      Privacy & Data Governance Policy
    </h1>
    <p>
      Chanakya University is committed to safeguarding scholar privacy and upholding India's <strong>Digital Personal Data Protection (DPDP) Act 2023</strong>. Research queries, saved literature, and peer annotations are processed with cryptographic safeguards.
    </p>
    <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white mt-4">
      Data Mining & Model Training Safeguards
    </h3>
    <p>
      Data mined across open scholarly feeds (arXiv, OpenAlex) respects publisher copyright and fair-use educational exemptions under Indian copyright law.
    </p>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 space-y-6 animate-fade-in text-xs sm:text-sm text-chanakya-text/90 dark:text-slate-300 leading-relaxed">
    <h1 className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white">
      Terms of Academic Use
    </h1>
    <p>
      By accessing the Chanakya Research Commons, users agree to uphold academic integrity, cite original authors appropriately, and refrain from scraping or automated denial-of-service activities.
    </p>
  </div>
);
