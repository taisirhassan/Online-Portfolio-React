import type { ComponentProps, MouseEvent } from 'react';

import { useGoToSection } from '#/hooks/useGoToSection.ts';

interface SectionLinkProps extends Omit<ComponentProps<'a'>, 'href' | 'onClick'> {
  /** Id of an element on the home page; "top" is the page itself */
  to: string;
}

/** Link to a section of the home page, from any page */
const SectionLink = ({ to, children, ...props }: SectionLinkProps) => {
  const goToSection = useGoToSection();

  const onClick = (e: MouseEvent) => {
    // New-tab and download clicks stay with the browser
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    void goToSection(to);
  };

  return (
    <a {...props} href={to === 'top' ? '/' : `/#${to}`} onClick={onClick}>
      {children}
    </a>
  );
};

export default SectionLink;
