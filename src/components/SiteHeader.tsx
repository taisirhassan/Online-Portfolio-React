import { Link, useLocation } from '@tanstack/react-router';
import { Moon, SquareTerminal, Sun } from 'lucide-react';
import { cn } from 'tailwind-variants';

import SectionLink from '#/components/SectionLink.tsx';
import { useActiveSection } from '#/hooks/useActiveSection.ts';
import { useTheme } from '#/theme.ts';

const sections = [
  { id: 'work', label: 'Work' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills', className: 'max-sm:hidden' },
  // The narrowest phones don't have room for it; "Email me" is right below
  { id: 'contact', label: 'Contact', className: 'max-[380px]:hidden' },
];

const sectionIds = sections.map((s) => s.id);

const navLink =
  'inline-flex min-h-11 items-center rounded-full px-2 text-soft transition-colors hover:text-ink aria-[current]:text-ink sm:px-3.5';

const iconButton =
  'grid size-11 shrink-0 place-items-center rounded-full text-soft transition-colors hover:bg-raised hover:text-ink';

interface SiteHeaderProps {
  onOpenTerminal: () => void;
}

const SiteHeader = ({ onOpenTerminal }: SiteHeaderProps) => {
  const { toggleTheme } = useTheme();
  const isHome = useLocation({ select: (location) => location.pathname === '/' });
  // Above the first section (the hero) nothing is active
  const activeSection = useActiveSection(sectionIds, { enabled: isHome });

  return (
    <header className="sticky top-0 z-40 bg-paper/85 backdrop-blur-lg">
      <a
        href="#main"
        className="absolute -top-14 left-3 z-50 rounded-full bg-ink px-4 py-2 font-medium text-paper focus:top-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-15 max-w-page items-center px-gutter">
        <SectionLink to="top" className="mr-auto shrink-0 font-semibold tracking-[-0.01em]">
          Taisir Hassan
        </SectionLink>
        <nav aria-label="Sections" className="flex">
          {sections.map(({ id, label, className }) => (
            <SectionLink
              key={id}
              to={id}
              className={cn(navLink, className)}
              aria-current={activeSection === id ? 'location' : undefined}
            >
              {label}
            </SectionLink>
          ))}
          <Link to="/now" className={cn(navLink, 'max-sm:hidden')}>
            Now
          </Link>
        </nav>
        <button
          type="button"
          className={cn(iconButton, 'ml-2 max-sm:hidden')}
          onClick={onOpenTerminal}
          aria-label="Open terminal"
          aria-keyshortcuts="Meta+K Control+K"
          title="Terminal (⌘K or Ctrl K)"
        >
          <SquareTerminal size={19} aria-hidden="true" />
        </button>
        <button type="button" className={cn(iconButton, '-mr-3')} onClick={toggleTheme}>
          {/* CSS picks one, because the page is prerendered before anyone's theme is known */}
          <span className="not-[[data-theme=dark]_&]:hidden">
            <Sun size={19} aria-hidden="true" />
            <span className="sr-only">Switch to light theme</span>
          </span>
          <span className="[[data-theme=dark]_&]:hidden">
            <Moon size={19} aria-hidden="true" />
            <span className="sr-only">Switch to dark theme</span>
          </span>
        </button>
      </div>
    </header>
  );
};

export default SiteHeader;
