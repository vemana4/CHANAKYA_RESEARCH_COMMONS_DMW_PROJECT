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
      name: 'School of Engineering',
      dean: 'Prof. R. Venkataraman',
      areas: ['Graph Neural Networks', 'Distributed Systems', 'IoT & Edge Computing', 'Differential Privacy'],
      desc: 'Focusing on scalable machine learning systems, privacy-preserving healthcare analytics, and cyber-physical security.'
    },
    {
      name: 'School of Biosciences',
      dean: 'Dr. Meenakshi Sundaram',
      areas: ['Single-Cell Genomics', 'CRISPR Screening', 'Protein Conformation Prediction', 'CADD & Molecular Dynamics'],
      desc: 'Advancing multi-omics AI, natural product screening against pathogens, and structural bioinformatics.'
    },
    {
      name: 'School of Management Sciences',
      dean: 'Dr. Ramesh Chandra',
      areas: ['Rural Econometrics', 'Agrarian Microfinance', 'Sustainable Supply Chains', 'Carbon Credit Modeling'],
      desc: 'Empirical data analysis of rural Karnataka agrarian resilience and financial inclusion technologies.'
    },
    {
      name: 'School of Mathematics and Natural Sciences',
      dean: 'Prof. Harish K. Bhat',
      areas: ['Quantum Algorithms', 'Topological Data Analysis', 'Bayesian Inference', 'Materials Informatics'],
      desc: 'Mathematical foundations of persistent homology, quantum error mitigation, and stochastic modeling.'
    },
    {
      name: 'School of Law, Governance and Public Policy',
      dean: 'Prof. K. R. Chanakya Murthy',
      areas: ['AI Accountability & Auditing', 'Digital Data Protection (DPDP)', 'Cyber Law', 'Algorithmic Ethics'],
      desc: 'Developing regulatory frameworks and administrative scorecards for public deployment of foundation models.'
    },
    {
      name: 'School of Arts, Humanities and Social Sciences',
      dean: 'Prof. Rajeshwar Shastri',
      areas: ['Digital Sanskrit Humanities', 'Indian Knowledge Systems', 'Formal Ontology', 'Manuscript NLP'],
      desc: 'Bridging classical Indian epistemology (Nyaya-Vaisheshika) with modern semantic web representations.'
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
          <div key={s.name} className="p-6 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border space-y-3 shadow-card">
            <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
              {s.name}
            </h3>
            <p className="text-xs text-chanakya-slate leading-relaxed">
              {s.desc}
            </p>
            <div className="space-y-1.5 pt-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-chanakya-slate">Core Research Thrusts:</span>
              <div className="flex flex-wrap gap-1.5">
                {s.areas.map((a) => (
                  <span key={a} className="text-[11px] px-2.5 py-0.5 rounded-md bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-navy dark:text-slate-200">
                    {a}
                  </span>
                ))}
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
      q: 'What role credentials can I use for demonstration?',
      a: 'Preconfigured demo accounts are provided: Student (student@demo.edu), Faculty (faculty@demo.edu), Researcher (researcher@demo.edu), and Admin (admin@demo.edu). Password for all is demo123.'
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
              Campus Headquarters
            </h3>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-chanakya-gold shrink-0 mt-0.5" />
              <span>Chanakya University, Bangalore Campus, Karnataka, India</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-chanakya-gold shrink-0" />
              <span>research.commons@chanakyauniversity.edu.in</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-chanakya-gold shrink-0" />
              <span>+91 80 2345 6789</span>
            </p>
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
