// Pure sample excerpts for the 30-second interactive first-run sandbox.
// No runtime imports so Node tests can verify every sample directly.

export type SandboxWord = {
  id: string;
  word: string;
  sentence: string;
  paper: string;
  hintZh: string;
  hintEn: string;
};

export type SandboxExcerpt = {
  paper: string;
  year: string;
  before: string;
  word: SandboxWord;
  after: string;
};

export const SANDBOX_EXCERPTS: readonly SandboxExcerpt[] = [
  {
    paper: "Attention Is All You Need",
    year: "2017",
    before: "We employ a residual connection around each of the two sub-layers, followed by layer ",
    word: {
      id: "transformer-normalization",
      word: "normalization",
      sentence: "We employ a residual connection around each of the two sub-layers, followed by layer normalization.",
      paper: "Attention Is All You Need",
      hintZh: "归一化",
      hintEn: "scaling values to a standard range",
    },
    after: ".",
  },
  {
    paper: "Deep Residual Learning for Image Recognition",
    year: "2015",
    before: "The degradation problem is not caused by overfitting, and we adopt batch ",
    word: {
      id: "resnet-normalization",
      word: "normalization",
      sentence: "The degradation problem is not caused by overfitting, and we adopt batch normalization right after each convolution.",
      paper: "Deep Residual Learning for Image Recognition",
      hintZh: "第 2 篇论文再次遇见",
      hintEn: "met again in a 2nd paper",
    },
    after: " right after each convolution.",
  },
  {
    paper: "Deep Residual Learning for Image Recognition",
    year: "2015",
    before: "For deeper networks we modify the building block as a ",
    word: {
      id: "resnet-bottleneck",
      word: "bottleneck",
      sentence: "For deeper networks we modify the building block as a bottleneck design to mitigate training overhead.",
      paper: "Deep Residual Learning for Image Recognition",
      hintZh: "瓶颈结构",
      hintEn: "narrowest capacity point",
    },
    after: " design to ",
  },
];

export const SANDBOX_EXTRA_WORD: SandboxWord = {
  id: "resnet-mitigate",
  word: "mitigate",
  sentence: "For deeper networks we modify the building block as a bottleneck design to mitigate training overhead.",
  paper: "Deep Residual Learning for Image Recognition",
  hintZh: "缓解；减轻",
  hintEn: "make less severe",
};
