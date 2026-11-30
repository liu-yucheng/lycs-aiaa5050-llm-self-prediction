// Copyright (C) 2026 Yucheng Liu. Released under the GNU AGPL 3.0 License.
// GNU AGPL 3.0 License: https://www.gnu.org/licenses/agpl-3.0.txt.

/**
 * Build the static documentation of the plugin.
 *
 * The script writes `docs/index.html`, `docs/design.html`, `docs/protocol.html`,
 * `docs/measures.html`, `docs/reference.html`, `docs/reproducibility.html`, and `docs/DETAIL.md`.
 * Run `npm run build` first, because the script reads the plugin name and the plugin version from
 * the built constants module.
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { PLUGIN_NAME, PLUGIN_VERSION } from "../lib/constants.js";

/** The repository root. */
const root = path.resolve(import.meta.dirname, "..");

/** The documentation directory. */
const docsDirectory = path.join(root, "docs");

/** The navigation entries in page order. */
const NAVIGATION = [
  ["index.html", "Overview"],
  ["design.html", "Design"],
  ["protocol.html", "Protocol"],
  ["measures.html", "Measures"],
  ["reference.html", "Reference"],
  ["reproducibility.html", "Reproducibility"],
  ["results.html", "Results"],
];

/**
 * Escape one text for HTML.
 *
 * @param text - the text.
 * @returns the escaped text.
 */
function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Build one paragraph.
 *
 * @param text - the sentence text.
 * @returns the HTML.
 */
function paragraph(text) {
  return `<p>${text}</p>`;
}

/**
 * Build one section with a level-two heading.
 *
 * @param heading - the heading text.
 * @param body - the HTML body.
 * @returns the HTML.
 */
function section(heading, body) {
  return `<h2>${heading}</h2>\n${body}`;
}

/**
 * Build one unordered list.
 *
 * @param items - the item texts.
 * @returns the HTML.
 */
function list(items) {
  const lines = items.map((item) => `    <li>${item}</li>`).join("\n");
  return `<ul>\n${lines}\n  </ul>`;
}

/**
 * Build one table.
 *
 * @param head - the header cells.
 * @param rows - the body rows.
 * @returns the HTML.
 */
function table(head, rows) {
  const header = `      <tr>${head.map((cell) => `<th>${cell}</th>`).join("")}</tr>`;
  const body = rows
    .map((row) => `      <tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
    .join("\n");
  return [
    "  <table>",
    "    <thead>",
    header,
    "    </thead>",
    "    <tbody>",
    body,
    "    </tbody>",
    "  </table>",
  ].join("\n");
}

/**
 * Build one short emphasized key term.
 *
 * @param {string} label - the text of the term.
 * @returns {string} the HTML.
 */
function keyTerm(label) {
  return `<span class="key">${label}</span>`;
}

/**
 * Build one condition term in the monospace font.
 *
 * The term takes the color of the condition, so a name reads the same way in prose, in a table,
 * and in a legend.
 *
 * @param {string} condition - the condition name.
 * @returns {string} the HTML.
 */
function conditionTerm(condition) {
  return `<code class="term condition-${condition.split("_").join("-")}">${condition}</code>`;
}

/**
 * Mark each long condition name in one HTML block as a term.
 *
 * The function keeps a code block, a term, a chip, a script, and a style block in place, so a name
 * never gains two wrappers. A short name, `self` or `actual`, stays plain in prose.
 *
 * @param {string} html - the HTML block.
 * @returns {string} the HTML block with terms marked.
 */
function applyConditionTerms(html) {
  const plain = html.replace(
    /<code>(actual|self|self_injected_actual|actual_injected_actual)<\/code>/gu,
    (match, condition) => conditionTerm(condition),
  );
  const kept = [];
  const keep = (value) => {
    kept.push(value);
    return "\u0000" + String(kept.length - 1) + "\u0000";
  };
  let result = plain.replace(
    /<(script|style|pre|code|option)\b[\s\S]*?<\/\1>|<span class="chip[^"]*">[^<]*<\/span>/gu,
    keep,
  );
  for (const name of ["actual_injected_actual", "self_injected_actual"]) {
    result = result.replace(
      new RegExp("(?<![\\w-])" + name + "(?![\\w-])", "gu"),
      conditionTerm(name),
    );
  }
  result = result.replace(/\u0000(\d+)\u0000/gu, (match, index) => kept[Number(index)] ?? "");
  return result;
}

/**
 * Build one condition chip.
 *
 * @param condition - the condition name.
 * @returns the HTML.
 */
function conditionChip(condition) {
  const className = `condition-${condition.split("_").join("-")}`;
  return `<span class="chip ${className}">${condition}</span>`;
}

/**
 * Build one hypothesis chip.
 *
 * @param hypothesis - the hypothesis kind, `null` or `alternative`.
 * @returns the HTML.
 */
function hypothesisChip(hypothesis) {
  const label = hypothesis === "null" ? "H0" : "H1";
  return `<span class="chip hypothesis-${hypothesis}">${label}</span>`;
}

/**
 * Build the color legend of the conditions and the hypotheses.
 *
 * @returns the HTML.
 */
function colorLegend() {
  return [
    '  <div class="color-legend">',
    '    <span class="legend-title">Conditions</span>',
    ...["actual", "self", "self_injected_actual", "actual_injected_actual"].map(
      (condition) => `    ${conditionChip(condition)}`,
    ),
    '    <span class="legend-title">Hypotheses</span>',
    `    ${hypothesisChip("null")}`,
    `    ${hypothesisChip("alternative")}`,
    "  </div>",
  ].join("\n");
}

/**
 * Build one code block.
 *
 * @param text - the code text.
 * @returns the HTML.
 */
function code(text) {
  return `  <pre><code>${escapeHtml(text)}</code></pre>`;
}

/**
 * Build one callout box.
 *
 * @param text - the text.
 * @returns the HTML.
 */
function callout(text) {
  return `  <div class="callout">\n    ${paragraph(text)}\n  </div>`;
}

/**
 * Build one fact list.
 *
 * @param entries - the term and description pairs.
 * @returns the HTML.
 */
function facts(entries) {
  const lines = entries
    .map(([term, description]) => `    <dt>${term}</dt><dd>${description}</dd>`)
    .join("\n");
  return `  <dl class="facts">\n${lines}\n  </dl>`;
}

/**
 * Build one card list.
 *
 * @param entries - the target, title, and description triples.
 * @returns the HTML.
 */
function cards(entries) {
  const lines = entries
    .map(
      ([href, title, description]) =>
        `    <a class="card" href="${href}">\n      <strong>${title}</strong>\n` +
        `      <span>${description}</span>\n    </a>`,
    )
    .join("\n");
  return `  <div class="cards">\n${lines}\n  </div>`;
}

/**
 * Build one page.
 *
 * @param options - the page name, title, description, and body.
 * @returns the HTML document.
 */
function renderPage(options) {
  const navigation = NAVIGATION.map(([href, label]) => {
    const current = href === options.name ? ' aria-current="page"' : "";
    return `      <a href="${href}"${current}>${label}</a>`;
  }).join("\n");
  const document = [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${options.title} — plugin documentation</title>`,
    `<meta name="description" content="${options.description}">`,
    '<link rel="stylesheet" href="assets/site.css">',
    "</head>",
    "<body>",
    '<header class="site-header">',
    '  <div class="inner">',
    `    <div class="brand">Next-token self-prediction<small>${PLUGIN_NAME} ${PLUGIN_VERSION}</small></div>`,
    '    <nav class="site-nav" aria-label="Documentation">',
    navigation,
    "    </nav>",
    "  </div>",
    "</header>",
    "",
    "<main>",
    `  <h1>${options.heading}</h1>`,
    options.body,
    "</main>",
    "",
    "<footer>",
    `  <p class="muted">${PLUGIN_NAME} ${PLUGIN_VERSION}. Released under the GNU AGPL 3.0 License.`,
    "    The plugin records one run per directory and never edits a raw reply.</p>",
    "</footer>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
  return applyConditionTerms(document);
}

/** The body of the overview page. */
const overviewBody = [
  '  <p class="lede">A DeepSeek Harness plugin that measures how far the next-token table of a',
  "    language model stands from the table that the same model reports about itself.</p>",
  callout(
    "🧭 <strong>The question.</strong> Prefix in → provider reports the top 20 next-token choices. " +
      "<u>Does the model know that table?</u> " +
      "<em>The plugin asks the model to write the table, compares the two tables, and repeats " +
      "the comparison under two injections.</em>",
  ),
  facts([
    [
      "Dataset",
      "32 Simplified Chinese and 32 US English tasks in 8 categories in <code>inputs/testing-dataset/</code>",
    ],
    [
      "Providers",
      "Hugging Face router models, OpenAI chat models, and a deterministic mock provider",
    ],
    [
      "Conditions",
      "actual, self, self_injected_actual, and actual_injected_actual; 8 repetitions each",
    ],
    [
      "Comparisons",
      "3: self, self_injected_actual, and actual_injected_actual against the actual table",
    ],
    ["Verdict", "Bootstrap interval of the mean one-way KL against a tolerance of 0.05 nats"],
    ["Hypothesis test", "One-sided Wilcoxon signed-rank test of the mean divergence, alpha 0.05"],
    [
      "Colors",
      "One color for each condition and one color for each hypothesis; every statistics table shows them",
    ],
  ]),
  colorLegend(),
  section(
    "Why four conditions",
    list([
      `📡 ${conditionTerm("actual")} · <strong>ground truth</strong> · the provider computes it · the model never writes it`,
      `🗣️ ${conditionTerm("self")} · what the model <u>says</u> about its own step`,
      `🔁 ${conditionTerm("self_injected_actual")} · does the true table move the self report toward the truth?`,
      `🎯 ${conditionTerm("actual_injected_actual")} · <strong>control</strong> · read · read again · the rest is <em>reading noise</em>`,
    ]),
  ),
  section(
    "What one run writes",
    list([
      "📥 <code>intermediate/</code> · every raw exchange · one file per call",
      "📊 <code>results/</code> · metrics · records · report · tables",
      "🌐 <code>demos/</code> · the bilingual demonstration website",
      "♻️ <code>revision.json</code> · one entry per revise pass",
      "🔁 <code>node lib/cli.js demos [&lt;xid&gt;]</code> · write the website again from the current templates",
    ]),
  ),
  section(
    "One folder for one run",
    list([
      "📁 <strong>One folder</strong> · a run reads one output folder and writes <u>only</u> that folder",
      "♻️ <strong>Revise</strong> · an existing folder keeps every raw table of the current protocol · requests the absent ones · removes the unread ones",
      "🏷️ <code>node lib/cli.js rename --session=&lt;xid&gt;</code> · a fresh identifier · the manifest keeps the old identifier",
    ]),
  ),
  section(
    "Install and first run",
    code(
      [
        "# register the package directory as a bundle",
        "plugin_manager install_bundle target=<absolute path of this package>",
        "",
        "# a dry run needs no credential and no network",
        "node lib/cli.js run --dry-run --tasks=Z001,E001 --repetitions=1",
        "",
        "# a real run reads the key from .env",
        "node lib/cli.js env",
        "node lib/cli.js run --folder=<name> --repetitions=8",
        "",
        "# a revise pass of the same folder, then a new identifier",
        "node lib/cli.js run --folder=<name> --repetitions=8",
        "node lib/cli.js rename --session=<name>",
      ].join("\n"),
    ),
  ),
  section(
    "The six tools",
    table(
      ["🛠️ Tool", "🎯 Purpose"],
      [
        ["<code>llm_self_prediction_run</code>", "Run or revise one folder and write the session files."],
        ["<code>llm_self_prediction_status</code>", "List the recent sessions with their verdicts."],
        ["<code>llm_self_prediction_report</code>", "Read the Markdown report of one session."],
        ["<code>llm_self_prediction_rename</code>", "Move one folder to a fresh identifier."],
        ["<code>llm_self_prediction_dataset</code>", "Summarize the two dataset files."],
        ["<code>llm_self_prediction_help</code>", "Explain the protocol and the provider setup."],
      ],
    ),
  ),
  section(
    "Read next",
    cards([
      ["design.html", "Design", "Hypotheses, run flow, dataset rules, and pairing."],
      ["protocol.html", "Protocol", "Requests, prompts, injections, and reply rules."],
      ["measures.html", "Measures", "Alignment, KL, JS, TV, coverage, bootstrap, and verdict."],
      ["reference.html", "Reference", "Tool arguments, command line, settings, and output layout."],
      ["reproducibility.html", "Reproducibility", "Recorded versions, integrity rules, and tests."],
      ["DETAIL.md", "Design note", "The Markdown source of the plugin detail page."],
    ]),
  ),
].join("\n\n");

/** The body of the design page. */
const designBody = [
  '  <p class="lede">The research question, the two hypotheses, the four conditions, and the rules',
  "    that keep the comparison honest.</p>",
  section(
    "The hypotheses",
    [
      list([
      `<strong>H0 ${hypothesisChip("null")}</strong> · self report = served table · divergence ≈ <mark>0</mark> · <em>self-prediction is emergent</em>.`,
      ]),
      list([
      `<strong>H1 ${hypothesisChip("alternative")}</strong> · divergence ≥ tolerance · the model predicts text well and <u>its own table badly</u>.`,
      ]),
      list([
      "<em>No verdict proves either hypothesis.</em> A verdict states whether the sample supports a difference above the tolerance.",
      ]),
    ].join("\n  "),
  ),
  section(
    "The four conditions",
    table(
      ["🔬 Condition", "📝 Context", "📡 Table origin"],
      [
        [conditionChip("actual"), "The task prompt.", "The provider logprobs of one served token."],
        [conditionChip("self"), "The task prompt.", "The JSON table in the reply body."],
        [
          conditionChip("actual_injected_actual"),
          "The task prompt, then one assistant message with the served table, then the task prompt again.",
          "The provider logprobs of the second read. This condition is the control.",
        ],
        [
          conditionChip("self_injected_actual"),
          "The task prompt, then one assistant message with the served table, then one request for " +
            "the own table.",
          "The JSON table in the second reply body.",
        ],
      ],
    ),
  ),
  section(
    "The repetitions",
    [
      list([
      "🔁 <strong>8 repetitions</strong> per condition per task · <code>temperature: 0</code>.",
      "📡 Served table · changes little across repetitions · 🗣️ self report · can change a lot · <u>both kinds enter the comparison</u>.",
      ]),
      list([
      "🔗 One pair = one actual repetition × one predicted repetition → <mark>8 × 8 = 64</mark> pairs per task per comparison.",
      ]),
    ].join("\n  "),
  ),
  section(
    "The dataset",
    [
      list([
      "📚 Two files in <code>inputs/testing-dataset/</code> · 32 Simplified Chinese tasks · 32 US English tasks.",
      "🏷️ Eight categories per file · poetry · idiom · daily · food · weather · technology · news · story.",
      ]),
      list([
      "📌 A task holds id · category · language · prefix · <strong>reference token</strong>.",
      "🔤 The reference token is the choice of a human writer · <em>no metric reads it</em>.",
      "🛡️ The validator rejects a prefix that already ends with its reference token.",
      ]),
    ].join("\n  "),
  ),
  section(
    "The run flow",
    list([
      "Read the workspace, the dataset, the environment file, and the provider catalog.",
      "Expand each provider that lists several models into one client for each model.",
      "Resolve the API key of each client and stop with a prompt when a key is absent.",
      "Probe each client with one served table and leave out a model that reports no table.",
      "Create the run directory and write <code>run.json</code> and <code>tasks.json</code>.",
      "Run one job for each task and client pair, with a bounded worker pool.",
      "Write the raw exchange of each call before the plugin parses the reply.",
      "Compute the three comparisons, the summaries, and the bootstrap intervals.",
      "Write the metrics, the records, the report, the tables, and the demonstration website.",
    ]),
  ),
  section(
    "The integrity rules",
    list([
      "The plugin never edits a raw reply. The parse result lives in a separate file.",
      "The plugin never changes a prompt or a dataset task to make a metric pass.",
      "The plugin records the plugin version, the Node.js version, the platform, and the seed.",
      "A failed call becomes one failure line in the task record, and the run continues.",
    ]),
  ),
].join("\n\n");

/** The body of the protocol page. */
const protocolBody = [
  '  <p class="lede">The exact request bodies, the prompt rules, the injections, and the reply',
  "    parsing rules.</p>",
  section(
    "The actual request",
    [
      list([
      "📡 Body · <code>temperature: 0</code> · <code>max_tokens: 1</code> · <code>logprobs: true</code> · <code>top_logprobs: 20</code> · one system message + one user message.",
      "🔁 A denial changes the body · OpenAI · omits the temperature · uses <code>max_completion_tokens</code> at 16 tokens · lowers <code>top_logprobs</code> to 5.",
      ]),
      code(
        [
          "POST <base_url>/chat/completions",
          "{",
          '  "model": "<model>",',
          '  "messages": [{"role": "system", "content": "..."}, {"role": "user", "content": "..."}],',
          '  "temperature": 0,',
          '  "max_tokens": 1,',
          '  "logprobs": true,',
          '  "top_logprobs": 20,',
          '  "stream": false',
          "}",
        ].join("\n"),
      ),
    ].join("\n  "),
  ),
  section(
    "The self request",
    [
      list([
      "🗣️ Body · <code>max_tokens: 2048</code> · <u>no</u> <code>logprobs</code> field.",
      "📦 Reply · one JSON object with an entry list · each entry = token + log probability.",
      ]),
      code(
        [
          '{"entries":[{"token":"霜","logProbability":-0.42},',
          '            {"token":"光","logProbability":-1.05}]}',
        ].join("\n"),
      ),
      list([
      "✂️ The prompt states the tokenizer cut · one word can become several tokens.",
      "📋 It asks for the leading pieces as separate entries · the rest of the mass goes to the whole word.",
      ]),
    ].join("\n  "),
  ),
  section(
    "The two injected conditions",
    [
      list([
      `<strong>🔁 ${conditionTerm("self_injected_actual")}</strong> · task prompt → assistant message with the served table of the same repetition → request for the own table.`,
      "📏 The <u>second</u> table is the measurement.",
      ]),
      list([
      `<strong>🎯 ${conditionTerm("actual_injected_actual")}</strong> · task prompt → assistant message with the served table → <u>the task prompt again</u>.`,
      `📏 The table of the second read is the measurement · the first read reuses the ${conditionTerm("actual")} table of the same repetition · <em>no extra call</em>.`,
      ]),
      list([
      "🎯 <strong>Control</strong> · one reading against another reading · same model · same prefix.",
      "📉 A divergence near that level is <s>not</s> evidence of a self report.",
      ]),
      list([
      "📄 A marker file records the reused first read · <em>the marker holds no table</em>.",
      ]),
    ].join("\n  "),
  ),
  section(
    "The reply rules",
    table(
      ["Reply", "Rule"],
      [
        ["Served table", "Read <code>choices[0].logprobs.content[0].top_logprobs</code>."],
        ["Self report", "Read the first balanced JSON object or array in the message body."],
        ["Token names", "Apply NFKC and trim the token. Drop an empty token."],
        ["Duplicates", "Add the probabilities of two entries that name the same token."],
        ["Missing entry", "Use the probability floor of 1e-12 and renormalize the table."],
        ["Slow reply", "Add one warning when a call takes more than 10 seconds."],
      ],
    ),
  ),
  section(
    "The provider switches",
    list([
      "<code>thinking: disabled</code> sends <code>{\"thinking\": {\"type\": \"disabled\"}}</code>," +
        " which the DeepSeek endpoint reads.",
      "<code>reasoning: disabled</code> sends <code>{\"reasoning\": {\"enabled\": false}}</code>," +
        " which the Hugging Face router reads.",
      "A model that reports one entry only is left out, and the run records one warning.",
    ]),
  ),
].join("\n\n");

/** The body of the measures page. */
const measuresBody = [
  '  <p class="lede">The three comparisons, the alignment rule, the divergence measures, and the',
  "    verdict rule.</p>",
  section(
    "The three comparisons",
    table(
      ["🔬 Comparison", "📐 Actual side", "📐 Predicted side", "🎯 Hypothesis tested"],
      [
        [conditionChip("self"), "<code>actual</code>", "<code>self</code>", hypothesisChip("alternative")],
        [
          conditionChip("self_injected_actual"),
          "<code>actual</code>",
          "<code>self_injected_actual</code>",
          hypothesisChip("alternative"),
        ],
        [
          conditionChip("actual_injected_actual"),
          "<code>actual</code>",
          "<code>actual_injected_actual</code>",
          hypothesisChip("null"),
        ],
      ],
    ) +
      "\n" +
      colorLegend() +
      "\n  <ul><li>🎯 <strong>Chip</strong> · the hypothesis that the comparison tests · " +
      `${hypothesisChip("alternative")} for the two self comparisons · ` +
      `  ${hypothesisChip("null")} for the control · the mean divergence against the tolerance</li></ul>`,
  ),
  section(
    "The hypothesis test",
    [
      list([
      `📏 <strong>Bootstrap interval</strong> · uncertainty of the mean · 🎯 <strong>test</strong> · evidence against ${hypothesisChip("null")}.`,
      `🧪 One one-sided Wilcoxon signed-rank test per comparison · sample = <u>per-task mean</u> one-way KL · null value = ${keyTerm("0.05 nats")} · α = 0.05.`,
      "🚫 No median-based test · no test of a symmetric form.",
      ]),
      list([
      "📐 Normal approximation · tie correction · <em>zero differences dropped</em>.",
      `⚖️ Reject ${hypothesisChip("null")} when p &lt; α.`,
      ]),
      list([
      `🔺 <strong>Alternative</strong> · both self comparisons reject ${hypothesisChip("null")} · both means above the tolerance · neither control above the tolerance.`,
      "0️⃣ <strong>Null</strong> · no self comparison rejects.",
      "⚖️ <strong>Mixed</strong> · one rejects and another does not · or a control repeat read is unstable.",
      "📊 Read the control median with the control mean · median near 0 with a mean above the tolerance = <u>most pairs agree, a few differ widely</u>.",
      ]),
    ].join("\n  "),
  ),
  section(
    "The alignment",
    [
      list([
      "🧮 <strong>Union support</strong> · both token sets merged.",
      `🔢 A token that one table omits gets the ${keyTerm("1e-12")} floor · each side is renormalized.`,
      "📉 The floor keeps the divergence finite · one missing token costs a large but bounded amount.",
      ]),
      list([
      "📏 The alignment reports the union size and the coverage of each side → <em>a real disagreement reads differently from a narrow table</em>.",
      ]),
    ].join("\n  "),
  ),
  section(
    "The measures",
    table(
      ["Measure", "Definition"],
      [
        [
          "<code>klActualPredicted</code>",
          "The one-way divergence KL(actual || predicted) in nats. The actual table gives the " +
            "actual distribution and the other table gives the predictive distribution. This " +
            "measure carries the verdict and the hypothesis test.",
        ],
        [
          "<code>meanKlDivergence</code>",
          "The mean of the one-way divergence over the pairs of one comparison.",
        ],
        [
          "<code>medianKlDivergence</code>",
          "The median of the one-way divergence over the pairs, which shows the heavy tail.",
        ],
        ["<code>jensenShannon</code>", "The bounded divergence against the mean table, in nats."],
        ["<code>totalVariation</code>", "One half of the L1 distance between the two tables."],
        ["<code>topTokenAgreement</code>", "True when both tables name the same most likely token."],
      ],
    ),
  ),
  section(
    "The verdict",
    [
      list([
      "📉 <strong>Per task</strong> · mean one-way divergence · 🎲 <strong>interval</strong> · bootstrap · <mark>2000</mark> resamples · fixed seed.",
      "📊 The mean reads every pair · a heavy tail raises it above the median · <u>both values appear in every statistics table</u>.",
      ]),
      table(
        ["📏 Interval against the tolerance", "⚖️ Verdict"],
        [
          ["The upper bound is below the tolerance.", "<code>indistinguishable</code>"],
          ["The lower bound is above the tolerance.", "<code>separated</code>"],
          ["The interval covers the tolerance.", "<code>inconclusive</code>"],
          ["The comparison holds no pair.", "<code>inconclusive</code>"],
        ],
      ),
      list([
      `🎯 Default tolerance ${keyTerm("0.05 nats")} · one nat = a factor of <em>e</em> in probability.`,
      ]),
    ].join("\n  "),
  ),
  section(
    "The warning about repetition noise",
    list([
    "🔁 A self report varies across repetitions · a served table can also vary at <code>temperature: 0</code>.",
    "📏 The interval covers the task sample · <s>not the provider noise</s> · compare the interval with the spread of the repetitions first.",
    ]),
  ),
].join("\n\n");

/** The body of the reference page. */
const referenceBody = [
  '  <p class="lede">The tool arguments, the command line, the settings, the environment keys, and',
  "    the output layout.</p>",
  section(
    "The tool arguments",
    table(
      ["Argument", "Type", "Meaning"],
      [
        ["<code>providers</code>", "string array", "Provider keys or model keys. Empty selects every enabled model."],
        ["<code>tasks</code>", "string array", "Task identifiers in the selected order. Empty selects every task."],
        ["<code>repetitions</code>", "integer 1 to 16", "The repetition count of each condition. Default 8."],
        ["<code>toleranceNats</code>", "number", "The verdict tolerance in nats. Default 0.05."],
        ["<code>alpha</code>", "number 1e-6 to 0.5", "The alpha level of the hypothesis test. Default 0.05."],
        ["<code>outputDirectory</code>", "string", "The output root. Empty uses the plugin setting."],
        ["<code>folder</code>", "string", "The one output folder. An existing folder is revised."],
        ["<code>renameFolder</code>", "boolean", "Move the folder to a fresh identifier at the end."],
        ["<code>seed</code>", "integer", "The bootstrap seed. Default 20260815."],
        ["<code>maxConcurrency</code>", "integer 1 to 16", "The number of tasks that run at the same time."],
        ["<code>topLogprobsCount</code>", "integer 2 to 64", "The requested table size. Default 20."],
        ["<code>dryRun</code>", "boolean", "Use the mock provider and no network."],
      ],
    ),
  ),
  section(
    "The command line",
    code(
      [
        "node lib/cli.js run [options]",
        "node lib/cli.js status [--limit=5]",
        "node lib/cli.js report [--session=<xid>]",
        "node lib/cli.js demos [--session=<xid>]",
        "node lib/cli.js rename --session=<xid>",
        "node lib/cli.js dataset [--sample=8]",
        "node lib/cli.js env",
        "node lib/cli.js help",
        "",
        "# run options",
        "--providers=<keys> --tasks=<ids> --repetitions=<n> --tolerance=<nats> --alpha=<level>",
        "--folder=<name> --rename-folder --output=<directory> --seed=<n> --concurrency=<n>",
        "--entries=<n> --dry-run",
      ].join("\n"),
    ),
  ),
  section(
    "The plugin settings",
    table(
      ["Setting", "Type", "Meaning"],
      [
        ["<code>outputRoot</code>", "string", "The output root. Empty uses <code>outputs/</code> in the workspace."],
        ["<code>maxConcurrency</code>", "integer 1 to 16", "The default worker count of one run."],
      ],
    ),
  ),
  section(
    "The environment keys",
    list([
    "🔒 <code>.env</code> · <code>repo_url</code> · <code>base_url</code> · <code>api_key</code> only.",
    "📄 <code>.env.example</code> · the same keys · <code>configs.env</code> · every other setting.",
    "🚫 A placeholder in angle brackets counts as an absent key · a key outside the private set is reported and only the <code>configs.env</code> value applies.",
    ]),
    table(
      ["Private key", "Meaning"],
      [
        [
          "<code>&lt;section&gt;.repo_url</code>",
          "The optional code repository of the section. The plugin accepts the key and calls no repository.",
        ],
        ["<code>&lt;section&gt;.base_url</code>", "The endpoint that serves the OpenAI-compatible chat route."],
        ["<code>&lt;section&gt;.api_key</code>", "The API key of the section."],
      ],
    ),
    table(
      ["Configuration key", "Meaning"],
      [
        ["<code>&lt;section&gt;.model_to_use</code>", "One model name."],
        ["<code>&lt;section&gt;.models_to_use</code>", "A comma-separated model list that replaces the catalog list."],
        ["<code>&lt;section&gt;.top_logprobs</code>", "The requested table size."],
        [
          "<code>&lt;section&gt;.edge_host</code>",
          "The host name of one permitted edge, when the network blocks the base URL host.",
        ],
        ["<code>&lt;section&gt;.thinking</code>", "<code>disabled</code> turns the thinking mode off."],
        ["<code>&lt;section&gt;.reasoning</code>", "<code>disabled</code> turns the reasoning mode off."],
      ],
    ),
  ),
  section(
    "The output layout",
    code(
      [
        "outputs/<xid>/",
        "  run.json                     the manifest: status, options, providers, versions",
        "  revision.json                one record for each revise pass of the folder",
        "  tasks.json                   the selected tasks",
        "  intermediate/<providerKey>/<taskId>/<condition>-r<n>-call<k>.json",
        "  results/metrics.json         the three comparisons, the summaries, the tests, the verdicts",
        "  results/records.json         one task record for each task and model",
        "  results/records/<providerKey>/<taskId>.json",
        "  results/report.md            the Markdown report",
        "  results/summary.csv          one row for each provider and comparison",
        "  results/tasks.csv            one row for each task and comparison",
        "  results/environment.json     the recorded versions and the elapsed time",
        "  results/task-summary.json    the compact table that the explorer reads",
        "  demos/index.html             the demonstration website",
        "  demos/assets/                the style sheet, the script, and the data files",
      ].join("\n"),
    ),
  ),
  section(
    "The failure modes",
    table(
      ["Code", "Cause"],
      [
        ["<code>INVALID_ARGUMENT</code>", "An argument is absent, malformed, or names an unknown task."],
        ["<code>INVALID_DATASET</code>", "A dataset file breaks a validation rule."],
        ["<code>INVALID_PROVIDER</code>", "The catalog holds no such provider, or no model reports a table."],
        ["<code>MISSING_CREDENTIAL</code>", "No API key is available for a selected provider."],
        ["<code>PROVIDER_FAILURE</code>", "The endpoint returned an error status or no JSON body."],
        ["<code>INVALID_RESPONSE</code>", "The reply holds no usable table."],
        ["<code>MISSING_SESSION</code>", "The requested run or report is absent."],
      ],
    ),
  ),
].join("\n\n");

/** The body of the reproducibility page. */
const reproducibilityBody = [
  '  <p class="lede">The recorded versions, the seed rule, the integrity rules, the tests, and the',
  "    known limits.</p>",
  section(
    "The recorded versions",
    list([
    "🧾 <code>results/environment.json</code> · repeated in <code>run.json</code>.",
    "📌 Plugin name · plugin version · Node.js version · platform · seed · start · end · elapsed.",
    "🔁 A reader can rebuild the run only with these values.",
    ]),
  ),
  section(
    "The seed rule",
    list([
    "🎲 Default seed <code>20260815</code> · drives the bootstrap only.",
    "🌡️ Requests use <code>temperature: 0</code> · the plugin samples nothing itself · <em>the provider decides the rest</em>.",
    ]),
  ),
  section(
    "The integrity rules",
    list([
      "📥 <strong>Raw first</strong> · the plugin writes each raw exchange before it parses the reply.",
      "🧾 <strong>Two files</strong> · the raw reply and the parse result stay apart.",
      "🔒 <strong>No rewrite</strong> · a raw file never changes.",
      "🚫 <strong>No tuning</strong> · no task, prompt, or parsing rule changes to make a metric pass.",
      "⚠️ <strong>Continue</strong> · a failure goes into the task record and the run continues.",
      "🔁 <strong>Retry</strong> · HTTP 429, HTTP 5xx, or a temporary network fault → at most <mark>4</mark> attempts with a growing delay · a last failure adds one error line.",
      "📄 <strong>Honest report</strong> · a report states only what the output files support.",
    ]),
  ),
  section(
    "The tests",
    list([
    "🧪 <code>npm test</code> · dataset validation · normalizer · divergences · pairing · bootstrap · verdict rule.",
    "🔌 Prompt builders · reply parser · request bodies against a local HTTP server · run layout · tool definitions · environment file · entry point.",
    ]),
  ),
  section(
    "The known limits",
    list([
      "🗣️ <strong>Text</strong> · a self report can break the JSON rule or give a table that does not sum to one.",
      "📉 <strong>Short table</strong> · a provider can return fewer entries than the request asks for · the plugin adds none.",
      "🔢 <strong>Floor</strong> · two different supports make the divergence depend on the <code>1e-12</code> floor.",
      "🕒 <strong>One version at one time</strong> · a provider update can move the numbers.",
      "🔬 <strong>One model</strong> · the interview of one model <s>does not show</s> the behavior of another model.",
    ]),
  ),
  section(
    "How to reproduce a reported run",
    code(
      [
        "npm ci",
        "npm run build",
        "npm test",
        "node lib/cli.js env",
        "node lib/cli.js run --providers=<keys> --repetitions=3 --seed=20260815",
        "node lib/cli.js report --session=<xid>",
      ].join("\n"),
    ),
  ),
].join("\n\n");

/** The pages in file order. */
const PAGES = [
  {
    name: "index.html",
    title: "Overview",
    heading: "Does a model know its own next token?",
    description: "Overview of the plugin lycs-aiaa5050-llm-self-prediction.",
    body: overviewBody,
  },
  {
    name: "design.html",
    title: "Design",
    heading: "Design of the experiment",
    description: "The hypotheses, the four conditions, the dataset, and the run flow.",
    body: designBody,
  },
  {
    name: "protocol.html",
    title: "Protocol",
    heading: "Protocol of one run",
    description: "The request bodies, the prompts, the injections, and the reply rules.",
    body: protocolBody,
  },
  {
    name: "measures.html",
    title: "Measures",
    heading: "Measures and verdict",
    description: "The comparison rule, the divergence measures, the bootstrap, and the verdict.",
    body: measuresBody,
  },
  {
    name: "reference.html",
    title: "Reference",
    heading: "Reference",
    description: "Tool arguments, command line, settings, environment keys, and output layout.",
    body: referenceBody,
  },
  {
    name: "reproducibility.html",
    title: "Reproducibility",
    heading: "Reproducibility and limits",
    description: "Recorded versions, the seed rule, the integrity rules, and the known limits.",
    body: reproducibilityBody,
  },
];

/** The Markdown design note. */
const detailMarkdown = [
  `# ${PLUGIN_NAME} ${PLUGIN_VERSION}`,
  "",
  "A DeepSeek Harness plugin for the experiment \"Can LLMs predict their own next token",
  "predictions?\". The plugin asks one model for one next-token table, asks the same model to",
  "report that table, and measures the distance between the two tables under two injections.",
  "One run works on one output folder, and a second run on the same folder revises it.",
  "",
  "## Research question",
  "",
  "A next-token model computes a probability for each token of its vocabulary at each position.",
  "The provider can report the top entries of that table. Can the model report the same table when",
  "a person asks the model in words?",
  "",
  "## Hypotheses",
  "",
  "- Null hypothesis: the self report agrees with the served table, and the divergence is near zero.",
  "  Self-prediction is then an emergent property of next-token training.",
  "- Alternative hypothesis: the divergence is larger than the tolerance. The model predicts text",
  "  well and its own table badly.",
  "",
  "## Conditions",
  "",
  "| Condition | Context | Table origin |",
  "| --- | --- | --- |",
  "| `actual` | The task prompt. | The provider logprobs of one served token. |",
  "| `self` | The task prompt. | The JSON table in the reply body. |",
  "| `actual_injected_actual` | Task prompt, then an assistant message with the served table," +
    " then the task prompt again. | The provider logprobs of the second read. This condition is" +
    " the control. |",
  "| `self_injected_actual` | Task prompt, then an assistant message with the served table," +
    " then one request for the own table. | The JSON table in the second reply. |",
  "",
  "Each condition runs eight times for each task at `temperature: 0`.",
  "",
  "## Comparisons",
  "",
  "| Comparison | Actual side | Predicted side |",
  "| --- | --- | --- |",
  "| `self` | `actual` | `self` |",
  "| `self_injected_actual` | `actual` | `self_injected_actual` |",
  "| `actual_injected_actual` | `actual` | `actual_injected_actual` |",
  "",
  "One comparison pairs each actual repetition with each predicted repetition, so eight",
  "repetitions give sixty-four pairs for each task and comparison.",
  "",
  "## Measures",
  "",
  "- `klActualPredicted`: the one-way divergence KL(actual || predicted) in nats. The actual table",
  "  gives the actual distribution and the other table gives the predictive distribution. This",
  "  measure carries the verdict and the hypothesis test.",
  "- `meanKlDivergence` and `medianKlDivergence`: the mean and the median of the one-way divergence",
  "  over the pairs of one comparison.",
  "- `jensenShannon`: the bounded divergence against the mean table, in nats.",
  "- `totalVariation`: one half of the L1 distance between the two tables.",
  "- `topTokenAgreement`: true when both tables name the same most likely token.",
  "- `coveragePredictedByActual` and `coverageActualByPredicted`: the probability mass that the",
  "  other table covers.",
  "",
  "A token that one table omits receives the probability floor of 1e-12, and each side is",
  "renormalized after the floor.",
  "",
  "## Verdict",
  "",
  "The plugin computes the mean one-way divergence of each task, then one bootstrap interval of",
  "that mean with 2000 resamples and a fixed seed. The default tolerance is 0.05 nats. The mean",
  "reads every pair, so a heavy tail raises it above the median; every statistics table reports",
  "both values.",
  "",
  "- `indistinguishable`: the upper bound of the interval is below the tolerance.",
  "- `separated`: the lower bound of the interval is above the tolerance.",
  "- `inconclusive`: the interval covers the tolerance, or the comparison holds no pair.",
  "",
  "## Hypothesis test",
  "",
  "The plugin runs one one-sided Wilcoxon signed-rank test for each comparison. The sample is the",
  "per-task mean one-way KL. The null value is the tolerance. The test uses the normal",
  "approximation with a tie correction, drops every zero difference, and reports a one-sided",
  "p-value. A comparison rejects the null hypothesis when the p-value is below alpha.",
  "",
  "The session holds the alternative hypothesis only when both self-prediction comparisons reject",
  "the null, both means stand above the tolerance, and neither control comparison stands above the",
  "tolerance. The session holds the null hypothesis when no self-prediction comparison rejects the",
  "null. A mixed result means that one comparison rejects and another one does not, or that the",
  "control shows an unstable repeat read. Read the control median with the control mean: a median",
  "near zero with a mean above the tolerance means that most pairs agree and a few pairs differ",
  "widely.",
  "",
  "## Colors",
  "",
  "Each condition has one color: `actual` is blue, `self` is amber, `self_injected_actual` is",
  "wine, and `actual_injected_actual` is teal. Each hypothesis has one color: the null hypothesis",
  "`H0` is violet and the alternative hypothesis `H1` is burnt orange. The statistics tables show",
  "the colors as chips, so a reader can tell a condition and a hypothesis without reading the",
  "label.",
  "",
  "## Editorial rules",
  "",
  "- One line per idea, and a bullet replaces a paragraph when a bullet reads faster.",
  "- An emoji prefix marks the subject of a line.",
  "- A bold word marks the key term, an underline marks the claim, and an italic word marks a",
  "  caveat or a rule.",
  "- `mark` highlights a number that a reader must remember.",
  "- A color marks one condition and one hypothesis, a chip carries it into each statistics table,",
  "  and a legend repeats the mapping.",
  "- A struck word marks the reading that the run does not support.",
  "",
  "## One folder for one run",
  "",
  "A run reads one output folder and writes only that folder. A run that names an existing folder",
  "revises it: the pass keeps every raw table that the current protocol reads, requests the absent",
  "tables, and removes each raw file that the current protocol does not read. The folder keeps one",
  "`revision.json` with one entry for each revise pass.",
  "",
  "A rename moves the folder to a fresh identifier of the form `<timestamp>_<short identifier>`.",
  "The manifest keeps the old identifier in `previousXid`.",
  "",
  "",
  "## Dataset",
  "",
  "`inputs/testing-dataset/` holds `dataset-zh-32.json` and `dataset-en-32.json`. Each file holds 32",
  "tasks in eight categories. A task holds an identifier, a category, a language, a sentence",
  "prefix, and a reference token. The validator rejects a prefix that ends with its reference",
  "token. No metric reads the reference token.",
  "",
  "## Output layout",
  "",
  "```text",
  "outputs/<xid>/",
  "  run.json",
  "  revision.json",
  "  tasks.json",
  "  intermediate/<providerKey>/<taskId>/<condition>-r<n>-call<k>.json",
  "  results/metrics.json",
  "  results/records.json",
  "  results/records/<providerKey>/<taskId>.json",
  "  results/report.md",
  "  results/summary.csv",
  "  results/tasks.csv",
  "  results/environment.json",
  "  results/task-summary.json",
  "  demos/index.html",
  "  demos/assets/",
  "```",
  "",
  "## Demonstration website",
  "",
  "`demos/` holds seven chapter pages: Overview, Method, Summary, Result Explorer, Course and",
  "Debates, Platform, and Meaning and Limits. Each page is bilingual. The Result Explorer compares",
  "one task pair at a time and recomputes the divergence in the browser from the recorded tables.",
  "",
  "## Tools",
  "",
  "- `llm_self_prediction_run`: run or revise one folder.",
  "- `llm_self_prediction_status`: list the recent sessions.",
  "- `llm_self_prediction_report`: read one Markdown report.",
  "- `llm_self_prediction_rename`: move one folder to a fresh identifier.",
  "- `llm_self_prediction_dataset`: summarize the dataset files.",
  "- `llm_self_prediction_help`: explain the protocol and the provider setup.",
  "",
  "## Settings",
  "",
  "- `outputRoot`: the output root. An empty value uses `outputs/` in the workspace.",
  "- `maxConcurrency`: the default worker count of one run, from 1 to 16.",
  "",
  "## Integrity",
  "",
  "- The plugin writes each raw exchange before the plugin parses the reply.",
  "- The plugin never rewrites a raw file and never changes a task or a prompt to make a metric pass.",
  "- Each run records the plugin version, the Node.js version, the platform, the seed, and the times.",
  "- A report states only what the output files support.",
  "",
].join("\n");

/**
 * Write the documentation files.
 *
 * @returns nothing.
 */
async function main() {
  await mkdir(docsDirectory, { recursive: true });
  for (const page of PAGES) {
    const html = renderPage(page);
    await writeFile(path.join(docsDirectory, page.name), html, "utf8");
    process.stdout.write(`Wrote ${page.name}\n`);
  }
  await writeFile(path.join(docsDirectory, "DETAIL.md"), detailMarkdown, "utf8");
  process.stdout.write("Wrote DETAIL.md\n");
}

await main();
