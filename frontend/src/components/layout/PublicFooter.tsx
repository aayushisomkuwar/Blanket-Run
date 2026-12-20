import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../common/Logo';

export function PublicFooter() {
  return (
    <footer className="border-t border-[#E7E5DF] bg-[#263D32] text-[#FCFBF7]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo tone="light" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#FCFBF7]/80">
              Every donation deserves a destination. Connecting collection centres,
              community shelters, and volunteers to coordinate winter relief with
              dignity and clarity.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="font-sans text-xs font-semibold tracking-wide text-[#D99A61]">
                Platform
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#FCFBF7]/80">
                <li>
                  <a href="/#how-it-works" className="hover:text-[#FCFBF7] transition-colors">
                    How it works
                  </a>
                </li>
                <li>
                  <a href="/#roles" className="hover:text-[#FCFBF7] transition-colors">
                    Platform roles
                  </a>
                </li>
                <li>
                  <a href="/#our-impact" className="hover:text-[#FCFBF7] transition-colors">
                    Our impact
                  </a>
                </li>
                <li>
                  <a href="/#about" className="hover:text-[#FCFBF7] transition-colors">
                    About
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-sans text-xs font-semibold tracking-wide text-[#D99A61]">
                Get involved
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#FCFBF7]/80">
                <li>
                  <Link to="/signup?role=collection_centre" className="hover:text-[#FCFBF7] transition-colors">
                    Collection Centres
                  </Link>
                </li>
                <li>
                  <Link to="/signup?role=shelter" className="hover:text-[#FCFBF7] transition-colors">
                    Shelters
                  </Link>
                </li>
                <li>
                  <Link to="/signup?role=volunteer" className="hover:text-[#FCFBF7] transition-colors">
                    Volunteers
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-[#FCFBF7] transition-colors">
                    Member sign in
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-sans text-xs font-semibold tracking-wide text-[#D99A61]">
                Organization
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#FCFBF7]/80">
                <li>
                  <a href="/#about" className="hover:text-[#FCFBF7] transition-colors">
                    About us
                  </a>
                </li>
                <li>
                  <a href="mailto:hello@blanketrun.example" className="hover:text-[#FCFBF7] transition-colors">
                    Contact
                  </a>
                </li>
                <li>
                  <a href="/#about" className="hover:text-[#FCFBF7] transition-colors">
                    Privacy
                  </a>
                </li>
                <li>
                  <a href="/#about" className="hover:text-[#FCFBF7] transition-colors">
                    Terms
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#FCFBF7]/15 pt-6 text-xs text-[#FCFBF7]/65 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Blanket Run. Humanitarian winter coordination platform.</p>
          <div className="flex items-center gap-5">
            <span>Demonstration frontend</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#FCFBF7] transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#FCFBF7] transition-colors"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
