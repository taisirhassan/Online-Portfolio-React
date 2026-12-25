import { X } from 'lucide-react';
import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';

import { SOCIAL_LINKS, RESUMES } from '#/constants.ts';
import { playEnter, playKeyClick } from '#/utils/sound.ts';

interface CommandContext {
  navigate: (id: string) => void;
  setTheme: (mode: 'dark' | 'light') => void;
}

interface Command {
  /** How it's typed, shown in `help` */
  usage: string;
  summary: string;
  /** Lines to print after the echoed input, or 'clear' to wipe the history */
  run: (arg: string | undefined, ctx: CommandContext) => ReactNode[] | 'clear';
}

const openTab = (url: string) => window.open(url, '_blank', 'noopener');

const goTo = (id: string, summary: string): Command => ({
  usage: id,
  summary,
  run: (_, ctx) => {
    ctx.navigate(id);
    return [];
  },
});

// The single source of truth for the terminal: `help` is generated from this table
const commands: Record<string, Command> = {
  help: { usage: 'help', summary: 'List commands', run: () => [<Help key="help" />] },
  whoami: {
    usage: 'whoami',
    summary: 'Introduce me',
    run: () => [
      'I’m Taisir Hassan, a third-year computer engineering student at the University of Waterloo. I write flight software for Waterloo Rocketry and graduate in May 2028.',
    ],
  },
  work: goTo('work', 'See where I’ve worked'),
  projects: goTo('projects', 'Browse my projects'),
  skills: goTo('skills', 'See my skills and education'),
  contact: goTo('contact', 'Find my email and links'),
  top: goTo('top', 'Return to the top'),
  now: goTo('now', 'See what I’m working on'),
  resume: {
    usage: 'resume [sw|hw]',
    summary: 'Open my software (sw) or hardware (hw) resume',
    run: (arg) => {
      const resume = arg === 'hw' || arg === 'hardware' ? RESUMES.hardware : RESUMES.software;
      openTab(resume.file);
      return [`opening ${resume.label.toLowerCase()}…`];
    },
  },
  github: {
    usage: 'github',
    summary: 'Open my GitHub profile',
    run: () => {
      openTab(SOCIAL_LINKS.github);
      return [];
    },
  },
  linkedin: {
    usage: 'linkedin',
    summary: 'Open my LinkedIn profile',
    run: () => {
      openTab(SOCIAL_LINKS.linkedin);
      return [];
    },
  },
  theme: {
    usage: 'theme [dark|light]',
    summary: 'Choose dark or light mode',
    run: (arg, ctx) => {
      if (arg !== 'dark' && arg !== 'light') return ['Usage: theme [dark|light]'];
      ctx.setTheme(arg);
      return [`Theme switched to ${arg}`];
    },
  },
  clear: { usage: 'clear', summary: 'Clear the screen', run: () => 'clear' },
};

const Help = () => (
  <>
    Available commands:
    <dl className="grid gap-x-6 pl-4 sm:grid-cols-[max-content_1fr]">
      {Object.values(commands).map((c) => (
        <Fragment key={c.usage}>
          <dt className="text-ink">{c.usage}</dt>
          <dd className="max-sm:mb-1.5">{c.summary}</dd>
        </Fragment>
      ))}
    </dl>
  </>
);

interface TerminalOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onTheme: (mode: 'dark' | 'light') => void;
}

const prompt = '$';

interface HistoryLine {
  id: string;
  text: ReactNode;
}

const toLine = (text: ReactNode): HistoryLine => ({ id: crypto.randomUUID(), text });

const TerminalOverlay = ({ isOpen, onClose, onNavigate, onTheme }: TerminalOverlayProps) => {
  const [history, setHistory] = useState(() => [toLine('Type “help” to list commands.')]);
  const [buffer, setBuffer] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // A native modal dialog: it sits in the top layer, makes the page inert and restores focus on
  // close. CSS animates it both ways (transition-discrete keeps it painted while it fades out)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  const print = (...lines: ReactNode[]) => {
    const added = lines.map(toLine);
    setHistory((h) => [...h, ...added]);
  };

  const exec = (raw: string) => {
    const line = raw.trim();
    if (!line) return;
    const echo = `${prompt} ${line}`;
    const [cmd = '', arg] = line.toLowerCase().split(/\s+/, 2);
    const command = Object.hasOwn(commands, cmd) ? commands[cmd] : undefined;
    if (!command) {
      print(echo, `command not found: ${cmd}`);
      return;
    }
    const output = command.run(arg, { navigate: onNavigate, setTheme: onTheme });
    if (output === 'clear') setHistory([]);
    else print(echo, ...output);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    // Enter also confirms a word in Japanese, Chinese and other input methods
    if (e.nativeEvent.isComposing) return;
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      playKeyClick();
    }
    if (e.key === 'Enter') {
      playEnter();
      exec(buffer);
      setBuffer('');
      e.preventDefault();
    }
  };

  // Ctrl/Cmd+K toggling is handled by the root layout; Esc and clicks outside close it natively (closedby)
  return (
    <dialog
      ref={dialogRef}
      aria-label="Terminal"
      onClose={onClose}
      closedby="any"
      className="m-auto h-[min(500px,80dvh)] w-[min(680px,calc(100vw-32px))] translate-y-3 flex-col overflow-hidden rounded-3xl bg-raised text-ink opacity-0 shadow-2xl shadow-black/25 transition-[opacity,translate,display,overlay] transition-discrete duration-200 backdrop:bg-black/40 open:flex open:translate-y-0 open:opacity-100 starting:open:translate-y-3 starting:open:opacity-0"
    >
      <div className="flex items-center justify-between py-2 pr-2 pl-5">
        <h2 className="font-medium">Terminal</h2>
        <button
          type="button"
          className="grid size-11 place-items-center rounded-full text-soft transition-colors hover:text-ink"
          onClick={onClose}
          aria-label="Close terminal"
        >
          <X size={19} aria-hidden="true" />
        </button>
      </div>

      {/* column-reverse keeps the view pinned to the newest line with no scroll effect. The prompt's
          label fills the space below the output, so clicking there focuses it */}
      <div className="flex flex-1 flex-col-reverse overflow-y-auto px-5 pb-5 font-mono text-[0.9rem] leading-relaxed">
        <div className="flex min-h-full flex-col">
          <div role="log" aria-label="Terminal output">
            {history.map((line) => (
              <div key={line.id} className="whitespace-pre-wrap text-soft">
                {line.text}
              </div>
            ))}
          </div>
          <label className="flex flex-1 cursor-text items-start gap-2 pt-1">
            <span className="shrink-0">{prompt}</span>
            <input
              ref={inputRef}
              value={buffer}
              onChange={(e) => setBuffer(e.target.value)}
              onKeyDown={onKeyDown}
              aria-label="Terminal input"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              className="min-w-0 flex-1 border-b border-line bg-transparent outline-none focus-visible:border-ink"
            />
          </label>
        </div>
      </div>
    </dialog>
  );
};

export default TerminalOverlay;
