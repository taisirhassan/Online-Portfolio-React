import Section from '#/components/Section.tsx';
import { education } from '#/data/experiences.ts';
import { SKILLS } from '#/data/skills.ts';

const Skills = () => (
  <Section id="skills" title="Technical skills and education">
    <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[1.55fr_1fr]">
      <dl>
        {SKILLS.map(({ area, items }) => (
          <div
            key={area}
            className="grid gap-x-8 gap-y-1 border-t border-line py-5 sm:grid-cols-[11rem_1fr]"
          >
            <dt className="font-medium">{area}</dt>
            <dd className="text-soft">{items.join(', ')}</dd>
          </div>
        ))}
      </dl>
      <div className="border-t border-line pt-5">
        <h3 className="type-heading">{education.school}</h3>
        <p className="mt-3">{education.degree}</p>
        <p className="mt-1 text-soft">{education.graduation}</p>
        <ul className="mt-5 flex list-disc flex-col gap-2 pl-5 text-soft marker:text-line">
          {education.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
    </div>
  </Section>
);

export default Skills;
