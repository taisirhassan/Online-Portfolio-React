import { createFileRoute } from '@tanstack/react-router';

import Bars from '#/components/case-study/Bars.tsx';
import CaseStudy, { Part } from '#/components/case-study/CaseStudy.tsx';
import ChipDiagram from '#/components/case-study/ChipDiagram.tsx';
import EngineTimeline from '#/components/projects/EngineTimeline.tsx';
import ModelStage from '#/components/work/ModelStage.tsx';
import type { Shot } from '#/data/experiences.ts';

const chip: [Shot] = [{ model: 'chip', alt: 'A chip package with its lid off' }];

const LlaccelPage = () => (
  <CaseStudy
    path="/projects/llaccel"
    lead="I designed a chip for language models and wrote a compiler for it in C++ with MLIR. I’ve only run the chip in simulation so far."
    figure={
      <ModelStage
        shots={chip}
        on
        sizes="(min-width: 1024px) 540px, 380px"
        className="mx-auto max-w-[460px]"
      />
    }
  >
    <Part title="From a model to a program">
      <p>
        My compiler takes a trained Llama or Qwen model and turns it into instructions for the chip.
        The computer running the simulation breaks your prompt into small pieces of text called
        tokens. The chip does the math to score possible next tokens, and the computer picks one.
      </p>
      <ChipDiagram />
    </Part>

    <Part title="Waiting for data">
      <p>
        The chip spent most of its time waiting for data. I recorded it generating one token with a
        small model I trained on Shakespeare. The memory engine was busy 73% of the time in the
        first run and 88% in the second. The matrix engine worked in short bursts in both.
      </p>
      <EngineTimeline />
      <p>
        I changed the compiler to load the next batch of weights while the chip was still
        multiplying the current batch. With that overlap in place, increasing the number of
        simultaneous memory requests from 16 to 32 made decoding 1.58× faster on this model.
      </p>
      <p>
        Both runs above allow 32 requests at once. Here are four of the 64 settings I tested,
        averaged over multiple tokens.
      </p>
      <Bars
        caption="Average clock cycles per token in simulation. Lower is faster."
        rows={[
          { label: 'No overlap, 16 requests', value: 107_405 },
          { label: 'Overlap, 16 requests', value: 94_339 },
          { label: 'No overlap, 32 requests', value: 69_751 },
          { label: 'Overlap, 32 requests', value: 59_572, highlight: true },
        ]}
      />
    </Part>

    <Part title="What went wrong">
      <p>
        <strong className="font-medium">Combining operations in hardware</strong> saved less than
        0.1% of the cycles in this test and added about 12% to the estimated chip area. The chip
        still had to wait for memory.
      </p>
      <p>
        <strong className="font-medium">Storing weights in 8 bits</strong> hurt the model’s
        predictions. My first attempt to fix that helped SmolLM2 on the text I’d used for tuning,
        but it did worse on new text.
      </p>
      <p>
        I started over with separate data for training, validation and testing. I measured the
        penalty using perplexity, a score that rises when the model is worse at predicting the next
        token. Compared with the original models, the extra perplexity fell from 41% to 12% for
        SmolLM2 and from 77% to 17% for Qwen2.5.
      </p>
    </Part>

    <Part title="Checking the output">
      <p>
        I checked the SystemVerilog design in Verilator against a separate program that does the
        same math with integers. All 44 compiled Llama and Qwen tests matched exactly. SmolLM2-135M
        and Qwen2.5-0.5B also matched for up to 64 tokens.
      </p>
      <p>
        An exact match can still make for some strange Shakespeare. Here’s how the small model from
        the recording continued the prompt “ROMEO:” in simulation.
      </p>
      <blockquote className="rounded-2xl bg-raised p-5 text-[1.25rem] leading-[1.45] sm:p-6">
        I will not be so stand to the people,
        <br />
        That we m…
      </blockquote>
    </Part>

    <Part title="The unfinished layout">
      <p>
        I haven’t made a physical chip. The design missed my 3 ns clock target by about 4 ns. The
        tool ran out of memory while working out the exact paths for the wires, so I don’t have a
        finished layout or final timing numbers.
      </p>
    </Part>
  </CaseStudy>
);

export const Route = createFileRoute('/projects/llaccel')({
  component: LlaccelPage,
});
