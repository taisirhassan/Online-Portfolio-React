import { createFileRoute } from '@tanstack/react-router';

import Bars from '#/components/case-study/Bars.tsx';
import CaseStudy, { Part } from '#/components/case-study/CaseStudy.tsx';
import Failover from '#/components/case-study/Failover.tsx';

const alt =
  'PiHive’s chat dashboard compares the Pis with OpenAI, Gemini and Snowflake. The Pis handled 31.7% of answers at 23.1 tokens per second.';

const Dashboard = () => (
  <div className="overflow-clip rounded-2xl">
    {/* Lazy, so the browser skips the one that's hidden */}
    <img
      src="/media/pihive-full-light.webp"
      alt={alt}
      width={1920}
      height={1200}
      loading="lazy"
      className="w-full [[data-theme=dark]_&]:hidden"
    />
    <img
      src="/media/pihive-full-dark.webp"
      alt={alt}
      width={1920}
      height={1200}
      loading="lazy"
      className="w-full not-[[data-theme=dark]_&]:hidden"
    />
  </div>
);

const reasons = [
  [
    'Request size',
    'The prompt and the space reserved for the answer add up to more than 3,584 tokens.',
  ],
  ['Code', 'The code blocks in the conversation total more than 400 lines.'],
  ['Long chat', 'The conversation has more than 40 messages.'],
  ['Full queue', 'The Pis are answering one request and two more are waiting.'],
  [
    'Outage',
    'The Pis are offline or restarting. If they stop mid-answer, the cloud picks up where they left off.',
  ],
] as const;

const PiHivePage = () => (
  <CaseStudy
    path="/projects/pihive"
    lead="Over a weekend, four of us built a cluster of eight Raspberry Pis to run models too big for a single Pi. I built the dashboard and wrote most of the code that routes requests and handles failures."
    figure={<Dashboard />}
  >
    <Part title="Losing a Pi">
      <p>
        Each Pi holds a piece of the model. Unplug one of the workers and Pi 1 spots the missing
        board in about 4 seconds. It finds the largest group that can still split the model and
        restarts it in another 7 to 11 seconds.
      </p>
      <Failover />
      <p>
        Try unplugging just Pi 8. If we split every layer of the model evenly, only four of the
        seven remaining boards can work together. Give each board whole layers and all seven can
        take part.
      </p>
      <p>
        The demo assumes the model fits on two Pis. In practice, if the remaining boards don’t have
        enough memory between them, the cloud takes over until enough Pis come back.
      </p>
    </Part>

    <Part title="Routing a request">
      <p>
        Apps send requests to a single address using OpenAI’s API format. The router tries the Pis
        first, with four cloud providers as backup. These are five reasons it might send a request
        to the cloud.
      </p>
      <dl className="grid gap-x-8 sm:grid-cols-[max-content_1fr]">
        {reasons.map(([name, what]) => (
          <div key={name} className="col-span-full grid grid-cols-subgrid py-1.5">
            <dt className="font-medium">{name}</dt>
            <dd className="text-soft">{what}</dd>
          </div>
        ))}
      </dl>
      <p>
        If a provider fails twice in a row, the router skips it for 30 seconds. That keeps the next
        request from waiting on the same outage.
      </p>
      <Bars
        caption="Results for 219 requests we logged at the hackathon"
        rows={[
          { label: 'Gemini', value: 104 },
          { label: 'Raspberry Pis', value: 66, highlight: true },
          { label: 'Cached answers', value: 20 },
          { label: 'OpenAI', value: 16 },
          { label: 'Snowflake', value: 2 },
          { label: 'Unanswered', value: 11 },
        ]}
      />
    </Part>

    <Part title="Getting all eight online">
      <p>
        <strong className="font-medium">Wi-Fi worked for two Pis.</strong> With four, the connection
        was unreliable. The boards have to exchange data for every token the model writes. We
        plugged them into a gigabit switch and got all eight working together.
      </p>
      <p>
        <strong className="font-medium">Restarting Pi 1 left the others hanging.</strong> They kept
        waiting for data on connections that had died. The program on Pi 1 now resets the other
        boards’ connections before it reloads the model.
      </p>
    </Part>

    <Part title="Sharing memory across Pis">
      <p>
        Gemma 3 1B fits on one Pi. We ran it on all eight and measured 10.7 tokens per second. When
        we give each board whole layers, the Pis take turns processing each token. Adding boards
        gives us more memory without speeding up that sequence.
      </p>
      <p>
        We fine-tuned Qwen3-30B-A3B on 2,734 questions answered by a larger cloud model. Even after
        we shrank it to 17 GB, it was too big for any one Pi. This model can split across at most
        four of our Pis, so the other four stay on standby.
      </p>
    </Part>
  </CaseStudy>
);

export const Route = createFileRoute('/projects/pihive')({
  component: PiHivePage,
});
