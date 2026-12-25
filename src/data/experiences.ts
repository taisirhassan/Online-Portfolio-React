/** File name shared by a model's still (public/renders) and GLB (public/models) */
export type ModelName =
  | 'cybercab'
  | 'car'
  | 'satellite'
  | 'rocket'
  | 'vault'
  | 'shield'
  | 'chip'
  | 'cubes'
  | 'phone';

export type CompanyId =
  | 'microsoft'
  | 'tesla'
  | 'bitgo'
  | 'telesat'
  | 'rocketry'
  | 'cohere'
  | 'playfair';

/** A 3D object standing for a role */
export interface Shot {
  model: ModelName;
  /** What the model shows, for people who can't see it */
  alt: string;
  /** What its animation does, as a button label */
  action?: string;
  /** For animations that stop halfway, like an open door: the label that plays the rest */
  undo?: string;
  /** Tells it apart from the role's other models */
  name?: string;
}

export interface Experience {
  /** Also the role's anchor on the page and the key of its logo */
  id: CompanyId;
  company: string;
  role: string;
  period: string;
  location: string;
  /** What the role came down to, in one plain sentence */
  summary: string;
  /** The result to remember, shown large */
  result?: { figure: string; of: string };
  /** Specifics from the resume. Roles without any are listed in brief at the end */
  highlights?: string[];
  /** The first one is what the page opens with */
  shots: [Shot, ...Shot[]];
}

// Newest first
export const experiences: Experience[] = [
  {
    id: 'microsoft',
    company: 'Microsoft',
    role: 'Security Software Engineering Intern',
    period: 'May to Aug 2026',
    location: 'Redmond, WA',
    summary: 'I helped companies enforce their data policies in AI apps through Microsoft Purview.',
    result: { figure: '3 languages', of: 'supported directly by Microsoft, up from 1' },
    highlights: [
      'I built and shipped Purview’s software development kits for Go and Java.',
      'In Python and C#, I changed how Purview scans AI agents’ prompts and replies so the checks run in parallel.',
      'I improved how Purview collects Anthropic activity logs so companies can review AI use.',
    ],
    shots: [
      {
        model: 'shield',
        alt: 'A shield with a keyhole, made of four panes in red, green, blue and yellow',
        action: 'Break it apart',
      },
    ],
  },
  {
    id: 'tesla',
    company: 'Tesla',
    role: 'Software Integration Engineer Intern, AI Platforms',
    period: 'Jan to May 2026',
    location: 'Palo Alto, CA',
    summary: 'I worked on how AutoShift decides whether to put the car in drive or reverse.',
    result: { figure: '20–30%', of: 'fewer AutoShift false negatives' },
    highlights: [
      'I moved AutoShift from BEV3D to a neural network and helped roll it out. False positives fell by up to 10%.',
      'My C++ tool generates code to handle incoming CAN bus messages. It replaced tens of thousands of lines.',
    ],
    shots: [
      {
        model: 'cybercab',
        name: 'Cybercab',
        alt: 'A gold two-seat robotaxi with butterfly doors',
        action: 'Open the doors',
        undo: 'Close the doors',
      },
      { model: 'car', name: 'Sedan', alt: 'A red electric sedan' },
    ],
  },
  {
    id: 'bitgo',
    company: 'BitGo',
    role: 'Software Engineering Intern, Hardware Security Module Team',
    period: 'Sept to Dec 2025',
    location: 'Remote',
    summary:
      'I added a way for several parties to sign a crypto transaction offline in BitGo’s vault.',
    result: { figure: '25%', of: 'lower latency for multi-party signing' },
    highlights: [
      'To support EdDSA and ECDSA offline, I connected BitGoJS to C signing code through Rust.',
      'I moved the cryptography into separate processes. The interface stopped freezing and became 35% more responsive.',
    ],
    shots: [
      {
        model: 'vault',
        alt: 'A blue vault with gold fittings and gold inside',
        action: 'Open the vault',
        undo: 'Close the vault',
      },
    ],
  },
  {
    id: 'telesat',
    company: 'Telesat',
    role: 'Onboard Payload Embedded Software Engineering Co-op',
    period: 'Jan to Apr 2025',
    location: 'Ottawa, ON',
    summary:
      'I simulated the communications equipment on a satellite and connected the hardware to ground systems.',
    highlights: [
      'The Versal FPGA and SX4000 simulators ran in Docker. I set them up with Ansible and custom WSL kernels.',
      'I connected Ciena routers and modem banks and routed traffic to the ground systems with SR-MPLS over VPP.',
    ],
    shots: [
      {
        model: 'satellite',
        alt: 'A communications satellite with two solar wings',
        action: 'Fold and unfold the panels',
      },
    ],
  },
  {
    id: 'rocketry',
    company: 'Waterloo Rocketry',
    role: 'Electrical Team Member',
    period: 'May 2024 to now',
    location: 'Waterloo, ON',
    summary: 'I write our rockets’ flight software and design navigation hardware.',
    result: { figure: '15%', of: 'less noise in sensor readings' },
    highlights: [
      'I wrote and tested C and C++ firmware for Borealis and Aurora on PIC18 and STM32 chips.',
      'Our satellite navigation receiver uses an FPGA. I designed its APB bridge and SPI controller in SystemVerilog.',
    ],
    shots: [
      {
        model: 'rocket',
        alt: 'A white and gold sounding rocket on its launch rail',
        action: 'Launch it',
      },
    ],
  },
  {
    id: 'cohere',
    company: 'Cohere',
    role: 'Data Quality Specialist',
    period: 'May 2023 to Aug 2024',
    location: 'Toronto, ON',
    summary:
      'I reviewed the text and code used to train language models and cut inconsistencies in the data by 25%.',
    shots: [
      {
        model: 'cubes',
        alt: 'A block of white cubes with a few coral ones pulled out',
        action: 'Pull the bad samples',
      },
    ],
  },
  {
    id: 'playfair',
    company: 'Playfair Technologies',
    role: 'Junior Full-Stack Developer',
    period: 'Jan to Apr 2022',
    location: 'Toronto, ON',
    summary:
      'I built a React Native app that showed trading signals from over a billion social posts and used Docker to cut deployment time by 40%.',
    shots: [
      {
        model: 'phone',
        alt: 'A candlestick chart rising out of a phone screen',
        action: 'Redraw the chart',
      },
    ],
  },
];

export const education = {
  school: 'University of Waterloo',
  degree: 'BASc in Honours Computer Engineering, with a minor in Combinatorics & Optimization',
  graduation: 'Expected graduation May 2028',
  notes: [
    '3.7 cumulative GPA',
    'Undergraduate research assistant studying ways to simplify logic circuits',
    'Secretary and founding member of the IEEE student branch',
  ],
};
