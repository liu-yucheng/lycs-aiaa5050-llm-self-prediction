# lycs-aiaa5050-llm-self-prediction

🧠 A DeepSeek Harness plugin for the experiment "Can LLMs predict their own next token predictions?".

🎯 It asks one model for one next-token table, asks the same model to report that table, and measures the distance.

📦 Version `0.13.7` · 🪪 GNU AGPL 3.0 or later · 🟢 Node.js 20.11 or later · ✍️ Yucheng Liu

## ⚡ Quick start

- 🛠️ Install the dependencies and build: `npm ci` then `npm run build`.
- ✅ Run the checks: `npm test`.
- 🔌 Register the package as one bundle: `plugin_manager install_bundle target=<absolute path of this package>`.
- ▶️ Ask the agent in a session: `use lycs-aiaa5050-llm-self-prediction to run an experiment`.
- 🧪 Try a dry run with no credential and no network:
  `node lib/cli.js run --dry-run --tasks=Z001,E001 --repetitions=1`.

## 🔍 What it measures

- 4️⃣ Four conditions: `actual`, `self`, `actual_injected_actual` (the control), and `actual_injected_self`.
- 🔁 Eight repetitions of each condition for each task, at `temperature=0`.
- 🧮 Three comparisons against `actual`: `self`, `actual_injected_self`, and `actual_injected_actual`.
- 🔗 Each actual repetition pairs with each predicted repetition, so one task gives 64 pairs per comparison.
- 📏 One one-way divergence KL(actual || predicted), with Jensen-Shannon, total variation, and top-token agreement.
- 🎯 Bootstrap of 2000 resamples at seed `20260815`, tolerance `0.05` nats, and one one-sided Wilcoxon test.
- 🧭 Each comparison gets one verdict: `indistinguishable`, `separated`, or `inconclusive`.
- 👉 Protocol and reply rules: `docs/protocol.html`. Measures and test: `docs/measures.html`.

## 🗂️ Dataset

- 🇨🇳 `inputs/testing-dataset/dataset-zh-32.json`: 32 Simplified Chinese tasks.
- 🇺🇸 `inputs/testing-dataset/dataset-en-32.json`: 32 US English tasks.
- 🏷️ Eight categories: poetry, idiom, daily, food, weather, technology, news, and story.
- ✅ The validator rejects a duplicate identifier and a prefix that ends with its reference token.

## 🤖 Models

- 🧪 The probe checks four requirements before a run and writes `outputs/probe/report.md`.
- 📋 `configs.env` holds the model list: ten Hugging Face models and three OpenAI chat models.
- 🚫 A model that fails the probe is left out with one warning that names the reason.
- 🩺 DeepSeek serves the chosen candidate only; use it for a pre-test, not for a published measurement.
- 👉 The OpenAI exceptions and the served table sizes: `docs/protocol.html`.

## 🔐 Credentials

- 🔒 `.env` is private; it holds `repo_url`, `base_url`, and `api_key` only. Never commit `.env`.
- 🌐 `configs.env` is public; it holds the model list and the switches.
- 🧷 A key outside the private set is dropped with a warning, and the run uses the `configs.env` value.
- 📄 The first run copies an absent file from the packaged copy and stops when a key is absent.

```text
# .env, private: the optional repository, the endpoints, and the keys
huggingface.repo_url=https://github.com/your-org/your-repository
huggingface.base_url=https://router.huggingface.co/v1
huggingface.api_key=<your key>
deepseek.base_url=https://api.deepseek.com
deepseek.api_key=<your key>
```

## ▶️ Run

```bash
node lib/cli.js run --providers=huggingface-Qwen-Qwen3-Coder-Next
node lib/cli.js status
node lib/cli.js report
node lib/cli.js dataset
node lib/cli.js env
node lib/cli.js demos
```

- 📁 One run writes one folder `outputs/<xid>/`.
- 🔁 A run on an existing folder revises it and appends one record to `revision.json`.
- 🏷️ `rename --session=<xid>` moves the folder to a fresh identifier.

## 📁 Output

```text
outputs/<xid>/
  run.json                    status, options, providers, versions
  revision.json               one record for each revise pass of the folder
  results/metrics.json        the comparisons, the summaries, the tests, the verdicts
  results/report.md           the Markdown report
  demos/index.html            the demonstration website
```

- 🖥️ The website holds seven bilingual chapter pages and one Result Explorer.
- 👉 The full tree, the tool arguments, and the settings: `docs/reference.html`.

## 🧰 Tools

- 🧪 `llm_self_prediction_run`: run or revise one folder and write the session files.
- 📋 `llm_self_prediction_status`: list the recent sessions with their verdicts.
- 🧾 `llm_self_prediction_report`: read the Markdown report of one session.
- 🏷️ `llm_self_prediction_rename`: move one folder to a fresh identifier.
- 🗂️ `llm_self_prediction_dataset`: summarize the two dataset files.
- ❓ `llm_self_prediction_help`: explain the protocol and the provider setup.
- ⚙️ Run options: `providers`, `tasks`, `repetitions`, `toleranceNats`, `alpha`, `folder`, `seed`, and `dryRun`.

## 📊 Published run

- 📅 `outputs/20261128T195348Z_fe334a`, protocol 2.0.0, Node.js 26.13.0, seed `20260815`.
- 📈 13 models, 64 tasks, and 158,456 paired tables; one model and one comparison hold 4,096 pairs.
- 🧭 39 of 39 comparisons are `separated`, and all 13 control means stand above the tolerance.
- ⚖️ The session verdict is `mixed`.
- 🧪 24 of 26 self-prediction tests stand above the null value.
- 🔁 Eleven revise passes moved the folder from three to eight repetitions and recovered 13 of 174 failed slots.
- 🔗 Pages and numbers: `docs/results/20261128T195348Z_fe334a/` and the list page `docs/results.html`.

## ✅ Checks

- ✅ `npm run typecheck`
- ✅ `npm test`
- 📚 `bash scripts/build-docs.sh --check` runs the type check and the test suite first.

## 📚 Documentation

- 🧭 `bash scripts/build-docs.sh` builds the pages and publishes every run.
- 🧭 `bash scripts/build-docs.sh <xid>` publishes the named run only.
- 🖥️ `npm run docs` writes the pages without the publication step.
- 🌐 `npm run publish` publishes every complete run of `outputs/` to `docs/results/`.
- 🗂️ Pages: `index.html`, `design.html`, `protocol.html`, `measures.html`, `reference.html`,
  `reproducibility.html`, and `DETAIL.md` under `docs/`.

## 📄 Where the details live

| Detail | Place |
| --- | --- |
| Four conditions, repetitions, run flow, integrity rules | `docs/design.html` |
| Requests, reply rules, provider switches | `docs/protocol.html` |
| Measures, test, verdict rule | `docs/measures.html` |
| Tool arguments, settings, output tree, failure modes | `docs/reference.html` |
| Versions, seed, tests, known limits | `docs/reproducibility.html` |
| Published runs, chapter pages, Result Explorer | `docs/results.html` |

## ⚖️ License

GNU Affero General Public License 3.0 or later. See `LICENSE` and `license-2`.

## Copyright

### Textual and Code Contents

```text
Copyright (C) 2026 Yucheng Liu. Under the AGPL 3.0 License.
AGPL 3.0 License: https://www.gnu.org/licenses/agpl-3.0.txt .
```

- [The AGPL 3.0 License.](./LICENSE)

### Non-textual or Non-code Contents

```text
Copyright (C) 2026 Yucheng Liu. Under the CC-BY-SA 4.0 License.
CC-BY-SA 4.0 License: https://creativecommons.org/licenses/by-sa/4.0/legalcode.txt .
```

- [The CC-BY-SA 4.0 License.](./license-2)
