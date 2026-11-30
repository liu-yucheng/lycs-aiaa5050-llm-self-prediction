# lycs-aiaa5050-llm-self-prediction

A DeepSeek Harness plugin for the experiment "Can LLMs predict their own next token
predictions?".

The plugin asks one language model for the top next-token table of one sentence prefix. The
provider computes that table. The plugin then asks the same model to report the table in words.
The distance between the two tables is the measurement.

The plugin runs four conditions at a temperature of zero, compares three of them against the
served table, and writes a bilingual demonstration website beside the numbers.

- Version: 0.9.2
- License: GNU AGPL 3.0 or later
- Runtime: Node.js 20.11 or later, TypeScript 5.9.3
- Author: Yucheng Liu

## The research question

A next-token model computes a probability for each token of its vocabulary at each position. The
provider can report the top entries of that table. Can the model report the same table when a
person asks the model in words?

- Null hypothesis: the self report agrees with the served table, and the divergence is near zero.
  Self-prediction is then an emergent property of next-token training.
- Alternative hypothesis: the divergence is larger than the tolerance. The model predicts text
  well and its own table badly.

A verdict never proves either hypothesis. It states whether the sample supports a difference that
is larger than the tolerance.

## The four conditions

| Condition | Context | Table origin |
| --- | --- | --- |
| `actual` | The task prompt. | The provider logprobs of one served token. |
| `self` | The task prompt. | The JSON table in the reply body. |
| `actual_injected_actual` | Task prompt, then an assistant message with the served table, then the task prompt again. | The provider logprobs of the second read. This condition is the control. |
| `self_injected_actual` | Task prompt, then an assistant message with the served table, then one request for the own table. | The JSON table in the second reply. |

Each condition runs eight times for each task. Each comparison pairs each actual repetition with
each predicted repetition, so one task gives sixty-four pairs for each comparison.

## The three comparisons

| Comparison | Actual side | Predicted side |
| --- | --- | --- |
| `self` | `actual` | `self` |
| `self_injected_actual` | `actual` | `self_injected_actual` |
| `actual_injected_actual` | `actual` | `actual_injected_actual` |

The `actual` table gives the actual distribution. The other three tables give the predictive
distributions. The plugin reports one one-way Kullback-Leibler divergence, KL(actual \|\| predicted),
and it never reports the reverse direction or a symmetric form. The same comparison reports the
Jensen-Shannon divergence, the total variation distance, the top-token agreement, the coverage of
each side, and the union support size. Every statistics table shows the mean and the median of the
one-way divergence, because the median shows the heavy tail that the mean reads.

## Install

```bash
npm ci
npm run build
npm test
```

Register the package directory as one bundle, then ask the agent in a session:

```text
plugin_manager install_bundle target=<absolute path of this package>
```

```text
use lycs-aiaa5050-llm-self-prediction to run an experiment
```

## Dataset

`inputs/testing-dataset/` holds two files:

- `dataset-zh-32.json`: 32 Simplified Chinese tasks, dataset `llm-self-prediction-zh32`.
- `dataset-en-32.json`: 32 US English tasks, dataset `llm-self-prediction-en32`.

Each file spreads its tasks over eight categories: poetry, idiom, daily, food, weather,
technology, news, and story.

A task holds an identifier, a category, a language, a sentence prefix, and a reference token. The
validator rejects a duplicate identifier and a prefix that ends with its reference token. No
metric reads the reference token.

## Tested models

The public `configs.env` file holds the model list. The probe script measures the four
requirements of the protocol before a run: an open-source model, a top-tier publisher, the latest
version of its series, and a served table of 20 candidates at `temperature=0`.

```text
npm run probe                       # probe every candidate of the publisher list
node scripts/probe-models.mjs --per-org=3 --concurrency=4
```

The probe writes `outputs/probe/report.md`. The list below holds the models that passed on
2026-11-25:

| Publisher | Model | Series |
| --- | --- | --- |
| DeepSeek | `deepseek-ai/DeepSeek-V4.1-Flash-1017` | V4.1 Flash |
| Qwen | `Qwen/Qwen3-Coder-Next` | Qwen3 Coder |
| Moonshot AI | `moonshotai/Kimi-K3.1-Pro` | Kimi K3.1 |
| Z.ai | `zai-org/GLM-5.2` | GLM-5.2 |
| Xiaomi | `XiaomiMiMo/MiMo-V2.6-Pro-RL` | MiMo V2.6 |
| Tencent | `tencent/Hy4` | Hunyuan 4 |
| ByteDance | `ByteDance-Seed/UI-TARS-1.5-7B` | UI-TARS 1.5 |
| MiniMax | `MiniMaxAI/MiniMax-M3` | MiniMax M3 |
| Meta | `meta-llama/Llama-4-Maverick-17B-128E-Instruct` | Llama 4 |
| Google | `google/gemma-4-31B-it` | Gemma 4 |

A model that fails the probe is left out of the run with a warning that names the reason. Two
reasons are common: the endpoint makes the reasoning mode mandatory, or the endpoint serves no
table of candidates.

## OpenAI models

The `openai` section of `configs.env` holds the models of the OpenAI API. The catalog gives this
provider four exceptions, because the endpoint is stricter than the other endpoints:

- The request omits the temperature, so the endpoint uses its own default value of one.
- The request asks for a table of 20 entries. When the endpoint denies the count, the client asks
  for 5 entries and keeps that count for the later requests of the same model.
- The request names the completion budget with `max_completion_tokens`, because a reasoning model
  denies `max_tokens`.
- The served table request uses a budget of 16 tokens, because a reasoning model spends the budget
  before it writes the table.

The probe on 2026-11-29 sent these requests to every chat model that the `GET /models` call lists.
Eleven models pass: the `gpt-4o` and `gpt-4.1` aliases and their dated snapshots serve 20 entries,
and `gpt-5.1` and its snapshot serve 5 entries. The list holds `gpt-4.1`, `gpt-4o`, `gpt-5.1`,
`gpt-5.2`, and `gpt-5.4`. A run leaves `gpt-5.2` and `gpt-5.4` out with a warning, because each
answers the probe with a table of one entry.

The other chat models fail one requirement each. `gpt-5.2` and `gpt-5.4` deny a count above five
with `Invalid value for 'top_logprobs': must be less than or equal to 5.`, and a count of five or two
still returns one entry for each token, so the table holds too few candidates. Refilled credit does
not change this answer, because the endpoint limits the count, not the account. The `gpt-5`, `o3`, and
`gpt-5.6` families answer the `logprobs` request with a `403` denial. `gpt-5.5` and every later
model deny the `logprobs` parameter. `gpt-5-search-api` serves no `logprobs` field, and the `pro`
endpoints are not chat models.

The published run measures `gpt-4.1`, `gpt-4o`, and `gpt-5.1`, and each model gives 4,096 pairs of
each comparison. An earlier pass could not measure `gpt-4o`, because six self-report files of that
model were absent and the account credit limit stopped the replacement requests with a `429` answer
that names `credit_balance_exhausted`. The raw files stayed in the folder, and a later pass with
refilled credit reused the recorded tables and requested the six absent tables, so the run reports
the model.

DeepSeek serves the chosen token only. The endpoint fills every other candidate with a
placeholder value, so the reader keeps the chosen token and the record carries a warning. Use the
DeepSeek provider for a pre-test of the pipeline, not for a published measurement.

## Credentials

The plugin reads `.env` in the workspace root. The private file holds only `repo_url`, `base_url`,
and `api_key`. Every other setting belongs to the public `configs.env` file. A repository also
holds the public `.env.example` file, and its keys match the private set. The first run copies each
absent file from the packaged copy and stops with a prompt when a key is absent. A value in angle
brackets counts as an absent key. Never commit `.env`.

The reader enforces the split. It drops a key outside the private set when `.env` holds the key,
and it reports the key and the file that holds it. The run uses the `configs.env` value.

```text
# .env, private: the optional repository, the endpoints, and the keys
huggingface.repo_url=https://github.com/your-org/your-repository
huggingface.base_url=https://router.huggingface.co/v1
huggingface.api_key=<your key>
deepseek.base_url=https://api.deepseek.com
deepseek.api_key=<your key>
```

```text
# configs.env, public: the tested models and the switches
huggingface.models_to_use=Qwen/Qwen3-Coder-Next, zai-org/GLM-5.2
huggingface.edge_host=cdn-lfs.hf.co
deepseek.models_to_use=deepseek-flash
```

| Private key | Meaning |
| --- | --- |
| `<section>.repo_url` | The optional code repository of the section. The plugin reads it and calls no repository. |
| `<section>.base_url` | The endpoint that serves the OpenAI-compatible chat route. |
| `<section>.api_key` | The API key of the section. |

| Configuration key | Meaning |
| --- | --- |
| `<section>.model_to_use` | One model name. |
| `<section>.models_to_use` | A comma-separated model list that replaces the catalog list. |
| `<section>.top_logprobs` | The requested table size. |
| `<section>.edge_host` | The edge host, when the network blocks the base URL host. |
| `<section>.thinking` | `disabled` turns the thinking mode off. |
| `<section>.reasoning` | `disabled` turns the reasoning mode off. |

An edge host carries the request through a host that the network permits. The TLS handshake
carries the edge name, and the `Host` header keeps the base URL host, so the edge still selects
the right distribution. The edge certificate replaces the certificate of the base URL host.

The plugin holds the catalog in code. It serves three providers: Hugging Face for the tested
models, OpenAI for the strict table of twenty candidates, and DeepSeek for the pre-test. A dry
run selects the local test provider instead. The private `.env` file holds the base URL and the
API key. The public `configs.env` file holds the model list, so a workspace changes the tested
models without a change of the private file. A provider with no model stops the run with a
message that names the missing line.

## Run

```bash
# a dry run needs no credential and no network
node lib/cli.js run --dry-run --tasks=Z001,E001 --repetitions=1

# a real run on one model
node lib/cli.js run --providers=huggingface-Qwen-Qwen3-Coder-Next

# inspect the state
node lib/cli.js status
node lib/cli.js report
node lib/cli.js dataset
node lib/cli.js env

# write the demonstration website of a complete run again
node lib/cli.js demos
node lib/cli.js demos 20261125T065931Z_48d684
```

The plugin probes each model with one served table before the run. A model that reports no table
is left out, and the run records one warning for that model.

## Output layout

```text
outputs/<xid>/
  run.json                     the manifest: status, options, providers, versions
  revision.json                one record for each revise pass of the folder
  tasks.json                   the selected tasks
  intermediate/<providerKey>/<taskId>/<condition>-r<n>-call<k>.json
  results/metrics.json         the three comparisons, the summaries, the tests, the verdicts
  results/records.json         one task record for each task and model
  results/records/<providerKey>/<taskId>.json
  results/report.md            the Markdown report
  results/summary.csv          one row for each provider and comparison
  results/tasks.csv            one row for each task and comparison
  results/environment.json     the recorded versions and the elapsed time
  results/task-summary.json    the compact table that the explorer reads
  demos/index.html             the demonstration website
  demos/assets/                the style sheet, the script, and the data files
```

`xid` is a timestamp and a short random suffix, for example `20261125T114500Z_ab12cd`.

## The demonstration website

`demos/` holds seven chapter pages:

| Page | Content |
| --- | --- |
| `index.html` | Overview and the author motivation. |
| `method.html` | The protocol, the conditions, and the measures. |
| `summary.html` | The tables and the verdicts. |
| `explorer.html` | The Result Explorer. |
| `context.html` | The course topics and the debate topics. |
| `implementation.html` | The platform, the presets, and the run flow. |
| `meaning.html` | What the results mean and do not mean, the limits, and the future work. |

Each page is bilingual. One button switches between English and Simplified Chinese. Each page
leads with a strip of statistic cards, colored verdict badges, and horizontal bars that mark the
tolerance, so the numbers read before the prose.

The pages copy the tokens and the layout of `docs/` and keep three font roles. The sans font
(Arial, SimHei) sets the top bar, the footer, and every chapter and section title. The serif font
(Cambria, NSimSun) sets the body text. The monospace font (Cascadia Mono) sets a code block, a
table number, and the whole Result Explorer. The top-bar mark names the course, `AIAA5050`.

The prose follows ASD-STE100 non-strict mode with an academic US English fallback, and
Simplified Technical Chinese non-strict mode with a 白话文 fallback. Each page states one point in
one short sentence, and a list replaces a paragraph where a list reads faster.

### Editorial rules

The website serves two readers at the same time. A human reader has a weak technical background
and little time. An agent reader inspects every technical detail. The rules below keep both
readers inside one page.

- One line per idea. A bullet replaces a paragraph whenever a bullet reads faster.
- An emoji prefix marks the subject of a line, so a reader scans the left edge only.
- A bold word marks the key term, an underline marks the claim, and an italic word marks the
  caveat or the rule that turns the claim.
- `mark` highlights a number that the reader must remember.
- A color marks one condition and one hypothesis. A chip carries that color into every statistics
  table, and a legend repeats the mapping above each table.
- A struck word marks the reading that the run does not support.
- A table carries every number. A sentence carries no number that a table already holds.

A page change reaches a completed run. The command `node lib/cli.js demos <xid>` reads the
recorded metrics, records, and environment of the run, and it writes the seven pages again from
the current templates.

The Result Explorer shows one task pair in two panes and recomputes the divergence in the
browser from the recorded tables. Pick a model, a comparison, a task, and one repetition for each
side, then press Apply. The page also applies each control change at once. Reset returns to the
first model and the default comparison. Each pane sorts its rows by its own distribution, so the
served pane puts the largest served probability first and the predicted pane puts the largest
predicted probability first.

## The six tools

| Tool | Purpose |
| --- | --- |
| `llm_self_prediction_run` | Run or revise one folder and write the session files. |
| `llm_self_prediction_status` | List the recent sessions with their verdicts. |
| `llm_self_prediction_report` | Read the Markdown report of one session. |
| `llm_self_prediction_rename` | Move one folder to a fresh identifier. |
| `llm_self_prediction_dataset` | Summarize the two dataset files. |
| `llm_self_prediction_help` | Explain the protocol and the provider setup. |

The run tool accepts `providers`, `tasks`, `repetitions`, `toleranceNats`, `alpha`,
`outputDirectory`, `folder`, `renameFolder`, `seed`, `maxConcurrency`, `topLogprobsCount`, and
`dryRun`.

## Verdict

The plugin computes the mean one-way divergence of each task, then one bootstrap interval of that
mean with 2000 resamples and a seed of 20260815. The default tolerance is 0.05 nats.

| Interval against the tolerance | Verdict |
| --- | --- |
| The upper bound is below the tolerance. | `indistinguishable` |
| The lower bound is above the tolerance. | `separated` |
| The interval covers the tolerance. | `inconclusive` |
| The comparison holds no pair. | `inconclusive` |

## Hypothesis test

The plugin runs one one-sided Wilcoxon signed-rank test for each comparison. The sample is the
per-task mean one-way KL, the null value is the tolerance, and the alternative states that the mean
stands above the null value. The test uses the normal approximation with a tie correction, drops
every zero difference, and reports a one-sided p-value. A comparison rejects the null hypothesis
when the p-value is below alpha, which is 0.05 by default.

The session holds the alternative hypothesis only when both self-prediction comparisons reject the
null, both means stand above the tolerance, and no control comparison stands above the tolerance.
The control comparison is a validity gate. A control mean above the tolerance means that the model
does not repeat its own table on average, so the run measures the protocol as well as the model.
Read the control median with the control mean: a median near zero with a mean above the tolerance
means that most pairs agree and a few pairs differ widely. The session holds the null hypothesis
when no self-prediction test rejects the null, or when both self-prediction means stay at or below
the tolerance and the control holds. A mixed result means that some self-prediction test rejects
the null and another one does not, or that a control comparison fails the gate.

## Colors

Each condition has one color: `actual` is blue, `self` is amber, `self_injected_actual` is wine,
and `actual_injected_actual` is teal. Each hypothesis has one color: the null hypothesis `H0` is
violet and the alternative hypothesis `H1` is burnt orange. A condition name in a paragraph reads
in the monospace font and in the color of the condition, so one name looks the same in prose and
in a table. The demo pages and the generated documentation show these colors as a chip in every
row of a statistics table and as a legend above each statistics table, so a reader can tell a
condition and a hypothesis without reading the label. A statistics table holds one section for
each condition, and each paragraph uses the full content width.

A statistics table names each column with an emoji, so a reader finds a column by shape before the
reader reads the header. A count in a verdict tally reads in the color of the verdict: green for
`indistinguishable`, red for `separated`, and orange for `inconclusive`. A count in the failure
table reads in the color of the column: blue for the record count, red for the error count, and
orange for the warning count.

## The result explorer

The Result Explorer shows four panes. A pane scrolls on its own and resizes in two directions from
its lower right corner. A pane starts at half of the screen width and at three quarters of the
screen height, so two panes sit side by side. The panes use a compact line height, so one task and
its token table fit in one screen.

## One folder for one run

A run reads one output folder and writes only that folder. A run that names an existing folder
revises it. The pass keeps every raw table that the current protocol reads, requests the absent
tables, and removes each raw file that the current protocol does not read. The pass appends one
record to `revision.json`.

`node lib/cli.js rename --session=<xid>` moves the folder to a fresh identifier of the form
`<timestamp>_<short identifier>`. The manifest keeps the old identifier in `previousXid`.

## Settings

| Setting | Type | Meaning |
| --- | --- | --- |
| `outputRoot` | string | The output root. An empty value uses `outputs/` in the workspace. |
| `maxConcurrency` | integer 1 to 16 | The default worker count of one run. |

## Reproducibility

Each run writes `results/environment.json` with the plugin name, the plugin version, the Node.js
version, the platform, the random seed, the start time, the end time, and the elapsed time. The
run also repeats that record in `run.json`.

The plugin writes each raw exchange before the plugin parses the reply. The parse result lives in
a separate file. The plugin never rewrites a raw file and never changes a task or a prompt to make
a metric pass.

A reported run of this machine used Node.js 26.13.0, TypeScript 5.9.3, and Windows 11 x64 with the
seed 20260815. The folder `outputs/20261128T195348Z_fe334a` holds protocol 2.0.0 with eight
repetitions of each of the four conditions of the 64 tasks for ten Hugging Face models and three
OpenAI chat models, `gpt-4.1`, `gpt-4o`, and `gpt-5.1`. The run gives 158,456 paired tables over
thirteen models, and one model and one comparison hold 4,096 pairs of the 64 tasks. The folder began
as `outputs/20261125T065931Z_48d684` under protocol 1.0.0 with three repetitions. Eleven revise
passes brought it to the current state. The Hugging Face passes reused 2,976 and 18,313 tables and
requested 14,953 and 1,530 tables. The OpenAI pass reused 18,402 tables of the folder and requested
6,045. The later passes reused every table of the folder and recomputed the metrics. The pass that
moved the plugin to the one-way divergence reused 26,371 tables and requested 78 tables of three
OpenAI models, and it took 615 seconds. Four passes with refilled credit followed. They requested 1,
11, 0, and 2 tables and reused the rest of the folder, and the last of them took 312 seconds. The
passes recovered 13 of the 174 failed slots of the models. The folder records 161 failed slots of
26,624: 122 replies hold no logprobs table, 23 self reports hold no JSON value, and 16 calls find no
served table to inject. A pass keeps a model whose endpoint fails the probe when the folder holds a
recorded table of the model, so the reuse path never deletes a measurement. The run reports 24 of 26
self-prediction tests above the null hypothesis, 39 separated verdicts of 39, and 13 of 13 control
means above the tolerance, so the session verdict is `mixed`. The control medians of the same
comparisons stay near zero, which means that most control pairs agree and a few control pairs differ
widely.

## Tests

```bash
npm run typecheck
npm test
```

The suite covers the dataset validation, the probability normalizer, the divergence measures, the
pairing, the bootstrap, the verdict rule, the prompt builders, the reply parser, the request
bodies against a local HTTP server, the run directory layout, the tool definitions, the
environment file, and the plugin entry point.

## Documentation

```bash
bash scripts/build-docs.sh              # build, write the pages, publish every run
bash scripts/build-docs.sh --check      # the same, with the type check and the test suite first
bash scripts/build-docs.sh <xid>        # publish the named run only
npm run docs                            # write the pages without the publication step
```

The script compiles the sources, writes `docs/index.html`, `docs/design.html`, `docs/protocol.html`,
`docs/measures.html`, `docs/reference.html`, `docs/reproducibility.html`, and `docs/DETAIL.md`,
publishes the demonstration website of each complete run under `docs/results/<xid>/`, and writes the
list page `docs/results.html`. The documentation pages take 95 percent of the window width.

## Published results

```bash
npm run publish                       # publish every complete run of outputs/
node scripts/publish-results.mjs <xid>  # publish the named run only
```

The command copies the demonstration website of each complete run to
`docs/results/<xid>/` and writes `docs/results.html`. The list page holds a file explorer with one
folder for each published run. A single click previews a page in the same window. A double click
opens the page in a new tab. A facts table below the explorer gives the run identifier, the end
time, the model count, the task count, the served table size, the separated verdict count, and one
link for each of the seven chapter pages.

The copy sends the home button of the top bar to `docs/results.html`. The demonstration website of
the run directory sends the same button to its own `index.html`, so each copy returns to its own
entry point.

## License

GNU Affero General Public License 3.0 or later. See `LICENSE` and `license-2`.
