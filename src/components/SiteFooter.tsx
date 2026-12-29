import { Link } from '@tanstack/react-router';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

import { Github, Linkedin } from '#/components/BrandIcons.ts';
import LocalTime from '#/components/LocalTime.tsx';
import { button, textLink } from '#/components/ui/button.ts';
import { CONTACT_EMAIL, RESUMES, SOCIAL_LINKS } from '#/constants.ts';

const SiteFooter = () => {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked; the mailto link still works
    }
  };

  return (
    <footer
      id="contact"
      aria-labelledby="contact-title"
      className="mx-auto max-w-page px-gutter pt-[clamp(104px,14vw,200px)] pb-10"
    >
      <h2 id="contact-title" className="type-title">
        Send me an email
      </h2>
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        className={`mt-5 block w-fit text-[clamp(1.2rem,3.4vw,2.4rem)] tracking-[-0.02em] ${textLink}`}
      >
        {CONTACT_EMAIL}
      </a>
      <div className="mt-8 flex flex-wrap gap-2.5">
        <button type="button" onClick={() => void copyEmail()} className={button()}>
          {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
          <span aria-live="polite">{copied ? 'Copied' : 'Copy email'}</span>
        </button>
        <a
          href={SOCIAL_LINKS.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className={button()}
        >
          <Linkedin size={17} aria-hidden="true" /> LinkedIn
        </a>
        <a
          href={SOCIAL_LINKS.github}
          target="_blank"
          rel="noopener noreferrer"
          className={button()}
        >
          <Github size={17} aria-hidden="true" /> GitHub
        </a>
      </div>

      <div className="mt-24 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4 border-t border-line pt-6 text-[1rem]">
        <LocalTime />
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li>
            <a href={RESUMES.software.file} className={textLink}>
              {RESUMES.software.label}
            </a>
          </li>
          <li>
            <a href={RESUMES.hardware.file} className={textLink}>
              {RESUMES.hardware.label}
            </a>
          </li>
          <li>
            <Link to="/now" className={textLink}>
              Now
            </Link>
          </li>
          <li>
            <a
              href={SOCIAL_LINKS.sourceCode}
              target="_blank"
              rel="noopener noreferrer"
              className={textLink}
            >
              Source code
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
};

export default SiteFooter;
