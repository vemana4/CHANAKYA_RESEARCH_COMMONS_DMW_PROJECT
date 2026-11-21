import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Mail, MapPin, Phone } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-white dark:bg-chanakya-dark-surface border-t border-chanakya-border dark:border-chanakya-dark-border mt-auto transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand Info */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-chanakya-navy flex items-center justify-center text-white font-serif font-bold text-base text-chanakya-gold">
                CU
              </div>
              <div>
                <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">
                  Chanakya University
                </h3>
                <p className="text-[11px] text-chanakya-gold font-medium">Research Commons</p>
              </div>
            </div>
            <p className="text-xs text-chanakya-slate leading-relaxed">
              Centralized research discovery, scholarly data mining, and institutional collaboration repository for faculty, scholars, and students.
            </p>
            <div className="pt-1 text-[11px] text-chanakya-slate space-y-1">
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-chanakya-gold shrink-0" />
                Bangalore, Karnataka, India
              </p>
              <p className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-chanakya-gold shrink-0" />
                research.commons@chanakyauniversity.edu.in
              </p>
            </div>
          </div>

          {/* Academic Schools */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-chanakya-navy dark:text-chanakya-gold mb-3">
              Academic Schools
            </h4>
            <ul className="space-y-2 text-xs text-chanakya-slate">
              <li><Link to="/research-areas" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">School of Engineering</Link></li>
              <li><Link to="/research-areas" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">School of Biosciences</Link></li>
              <li><Link to="/research-areas" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">School of Management Sciences</Link></li>
              <li><Link to="/research-areas" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">School of Mathematics & Natural Sciences</Link></li>
              <li><Link to="/research-areas" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">School of Law, Governance & Public Policy</Link></li>
              <li><Link to="/research-areas" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">School of Arts & Humanities</Link></li>
            </ul>
          </div>

          {/* Platform Features F1-F9 */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-chanakya-navy dark:text-chanakya-gold mb-3">
              Platform Features
            </h4>
            <ul className="space-y-2 text-xs text-chanakya-slate">
              <li><Link to="/search" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">F5 Unified Research Search</Link></li>
              <li><Link to="/library" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">F3 Institutional Research Library</Link></li>
              <li><Link to="/community" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">F2 Academic Discussions Feed</Link></li>
              <li><Link to="/recommendations" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">F6 Collaborative Recommendations</Link></li>
              <li><Link to="/trends" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">F7 Research Trends & Growth</Link></li>
              <li><Link to="/assistant" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">F8 AI Research Assistant</Link></li>
              <li><Link to="/admin/analytics" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">F9 Institutional Analytics</Link></li>
            </ul>
          </div>

          {/* Compliance & Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-chanakya-navy dark:text-chanakya-gold mb-3">
              Institutional Governance
            </h4>
            <ul className="space-y-2 text-xs text-chanakya-slate">
              <li><Link to="/about" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">About Research Commons</Link></li>
              <li><Link to="/members/directory" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">Faculty & Scholars Directory</Link></li>
              <li><Link to="/help" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">Help Centre & Guides</Link></li>
              <li><Link to="/privacy" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">Privacy & Data Governance</Link></li>
              <li><Link to="/terms" className="hover:text-chanakya-blue dark:hover:text-white transition-colors">Terms of Academic Use</Link></li>
              <li>
                <a
                  href="https://chanakyauniversity.edu.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-chanakya-gold hover:underline"
                >
                  Official Chanakya Portal <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="border-t border-chanakya-border dark:border-chanakya-dark-border mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-chanakya-slate gap-3">
          <p>
            © 2026–2027 Chanakya University. All rights reserved. Data Mining and Warehousing Mini-Project.
          </p>
          <div className="flex items-center gap-4">
            <span className="font-mono bg-chanakya-soft-grey dark:bg-slate-800 px-2.5 py-0.5 rounded text-[10px]">
              v1.0.0 Frontend Release (4 Roles)
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
