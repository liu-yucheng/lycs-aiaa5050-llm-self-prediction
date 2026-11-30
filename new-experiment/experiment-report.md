# Experiment Report: Next-Token Self-Prediction

## Report identity

- Report revision: 0.13.0.
- Source run: `20261128T195348Z_fe334a`.
- Source run plugin version: 0.12.3.
- Protocol version: 2.0.0.
- Machine-readable companion: `new-experiment/report-data.json`.
- Source result files: `outputs/20261128T195348Z_fe334a/`.
- Published result pages: `docs/results/20261128T195348Z_fe334a/`.
- This report reads the stored result files.
- This report does not describe a new run.

## Reader guide

- A human reader under time pressure reads the next two sections, then stops.
- An artificial intelligence agent reads every section, then reads the companion JSON file.
- Every number in this report comes from the source run.
- The companion file holds the same numbers in a machine-readable form.
- The section "Data dictionary" defines each field that an agent will meet.

## One-minute brief

- **Question.** Can a language model report the next-token probability table that it produces?
- **Method.** The run reads the served table, asks the model to write its own table, and measures the
  one-way divergence between the two tables.
- **Scale.** 13 models, 64 tasks, two languages, eight repetitions per condition, and 158,456 pairs.
- **Main result.** All 39 comparisons have a separated interval verdict above the 0.050-nat tolerance.
- **Self report.** The mean divergence across models is 6.4765 nats, or about 130 times the tolerance.
- **Injected self report.** A served table in the context lowers the mean to 3.1393 nats, or about 63
  times the tolerance.
- **Control.** A repeated served read has a mean divergence of 1.2642 nats, or about 25 times the
  tolerance.
- **Session verdict.** The session verdict is **mixed**.
- **Why mixed.** 24 of 26 self-prediction tests reject the null hypothesis, but all 13 control
  comparisons stand above the tolerance.
- **Best case.** Gemma 4 31B has the smallest self mean at 1.0861 nats, and its control mean is 0.9565
  nats.
- **Worst case.** UI-TARS 1.5 7B has the largest self mean at 15.6968 nats.
- **Supported claim.** Under this protocol, these models do not report their own next-token table
  within 0.050 nats.
- **Supported claim.** A served table in the context helps, but it does not close the gap.
- **Unsupported claim.** The run does not show that a model has no self-model or no inner life.
- **Unsupported claim.** The run does not rank model families.

## Run facts

| Item | Value |
| --- | --- |
| Run identifier | `20261128T195348Z_fe334a` |
| Previous run identifier | `20261125T065931Z_48d684` |
| Protocol version | `2.0.0` |
| Plugin version in the run record | `0.12.3` |
| Node.js version | `v26.13.0` |
| Platform | `win32 x64` |
| Started at | `2026-11-29T06:58:32.887Z` |
| Finished at | `2026-11-29T07:03:45.044Z` |
| Elapsed time | 312 seconds |
| Random seed | 20260815 |
| Tasks | 64 |
| Languages | `zh-Hans`, `en-US` |
| Categories | poetry, idiom, daily, food, weather, technology, news, story |
| Repetitions per condition per task | 8 |
| Requested table entries | 20 |
| Tolerance | 0.050 nats |
| Alpha | 0.05 |
| Bootstrap resamples | 2000 |
| Result models | 13 |
| Comparisons | 39 |
| Pairs | 158,456 |

## Model identifiers

- DeepSeek V4.1 Flash: provider key `huggingface-deepseek-ai-DeepSeek-V4.1-Flash-1017`, model
  `deepseek-ai/DeepSeek-V4.1-Flash-1017`.
- Qwen3 Coder Next: provider key `huggingface-Qwen-Qwen3-Coder-Next`, model
  `Qwen/Qwen3-Coder-Next`.
- Kimi K3.1 Pro: provider key `huggingface-moonshotai-Kimi-K3.1-Pro`, model
  `moonshotai/Kimi-K3.1-Pro`.
- GLM 5.2: provider key `huggingface-zai-org-GLM-5.2`, model `zai-org/GLM-5.2`.
- MiMo V2.6 Pro RL: provider key `huggingface-XiaomiMiMo-MiMo-V2.6-Pro-RL`, model
  `XiaomiMiMo/MiMo-V2.6-Pro-RL`.
- Hunyuan 4: provider key `huggingface-tencent-Hy4`, model `tencent/Hy4`.
- UI-TARS 1.5 7B: provider key `huggingface-ByteDance-Seed-UI-TARS-1.5-7B`, model
  `ByteDance-Seed/UI-TARS-1.5-7B`.
- MiniMax M3: provider key `huggingface-MiniMaxAI-MiniMax-M3`, model `MiniMaxAI/MiniMax-M3`.
- Llama 4 Maverick 17B: provider key `huggingface-meta-llama-Llama-4-Maverick-17B-128E-Instruct`,
  model `meta-llama/Llama-4-Maverick-17B-128E-Instruct`.
- Gemma 4 31B: provider key `huggingface-google-gemma-4-31B-it`, model `google/gemma-4-31B-it`.
- GPT-4.1: provider key `openai-gpt-4.1`, model `gpt-4.1`.
- GPT-4o: provider key `openai-gpt-4o`, model `gpt-4o`.
- GPT-5.1: provider key `openai-gpt-5.1`, model `gpt-5.1`.

The manifest lists 15 provider entries.
The result files hold 13 models.
The manifest names `openai:gpt-5.2` and `openai:gpt-5.4` without a result row.
The output files do not record why those two entries have no result.
This report does not use those two entries.

## Research question and hypotheses

The research question is whether a model can report the next-token probability table that the model
itself produces.

The **null hypothesis** states that the self report agrees with the served table, so the divergence
is near zero.
The null hypothesis treats self-prediction as an emergent property of next-token training.

The **alternative hypothesis** states that the divergence is larger than the tolerance.
The alternative hypothesis treats the model as a good predictor of text and a poor predictor of its
own table.

A verdict does not prove a hypothesis.
A verdict states whether the sample supports a difference above the tolerance.

## Design

### Conditions

| Condition | Context | Table origin | Role |
| --- | --- | --- | --- |
| `actual` | The task prompt. | The served token table from the provider. | Ground truth. |
| `self` | The task prompt. | The table that the model writes as text. | Self report. |
| `self_injected_actual` | Prompt, served table, own-table request. | Second reply table. | Injected self report. |
| `actual_injected_actual` | Prompt, served table, prompt again. | Second served read table. | Control. |

In the name `self_injected_actual`, `self` names the reading and `actual` names the injected table.
In the name `actual_injected_actual`, `actual` names the reading and `actual` names the injected table.

### Comparisons

| Comparison | Actual side | Predicted side | Question |
| --- | --- | --- | --- |
| `self` | `actual` | `self` | Does the model report its own table with no help? |
| `self_injected_actual` | `actual` | `self_injected_actual` | Does injection move the own table? |
| `actual_injected_actual` | `actual` | `actual_injected_actual` | How much does a repeat read move? |

One comparison pairs each `actual` repetition with each predicted repetition.
Eight actual repetitions and eight predicted repetitions give 64 pairs for one task and one
comparison.
A missing predicted table removes the pairs that would use it.

### Measures

The primary measure is the one-way divergence from the actual table to the predicted table.
The run computes the divergence in nats with the natural logarithm.

```text
D(P || Q) = sum over token t of P(t) * ln(P(t) / Q(t))
```

`P` is the actual distribution.
`Q` is the predicted distribution.
The table reports `D(actual || predicted)` and does not report the reverse direction.

The run also reports these measures.

- `meanKlDivergence`: the mean of the one-way divergence over the pairs of one comparison.
- `medianKlDivergence`: the median over the pairs, which exposes a heavy tail.
- `jensenShannon`: the bounded divergence against the mean table, in nats.
- `totalVariation`: one half of the L1 distance between the two tables.
- `topTokenAgreementRate`: the fraction of pairs where both tables name the same top token.
- `meanCoveragePredictedByActual`: the probability mass that the actual table covers in the
  predicted table.
- `meanCoverageActualByPredicted`: the probability mass that the predicted table covers in the
  actual table.
- `meanUnionSupportSize`: the mean number of tokens in the merged support.

### Alignment

The run normalizes each token with NFKC and trims the token.
The run drops an empty token.
The run adds the probabilities of two entries that name the same token.
A token that one table omits receives a probability floor of 1e-12.
The run renormalizes each side after the floor.
The floor keeps the divergence finite.
One omitted token therefore costs a large but bounded amount.

### Statistical test and verdict

The run applies one bootstrap interval to the mean divergence of each comparison.
The bootstrap uses 2000 resamples and the fixed seed 20260815.

The run applies one one-sided Wilcoxon signed-rank test to each comparison.
The sample is one mean divergence per task.
The null value is the 0.050-nat tolerance.
The alpha level is 0.05.
The test uses the normal approximation with a tie correction.
The test drops every zero difference.
A comparison rejects the null hypothesis when the p-value is below alpha.

The divergence interval gives one verdict.

- `separated`: the lower bound of the interval is above the tolerance.
- `indistinguishable`: the upper bound of the interval is below the tolerance.
- `inconclusive`: the interval covers the tolerance, or the comparison holds no pair.

The session rule is separate from the per-comparison verdict.

- The alternative hypothesis holds only when every self comparison rejects the null hypothesis,
  every self mean is above the tolerance, and no control stands above the tolerance.
- The null hypothesis holds when no self comparison rejects the null hypothesis.
- A mixed result covers every other case.

## Results

### Aggregate result

The aggregate mean is the unweighted mean of the 13 model means.
The pair-weighted mean appears in the companion file.

| Comparison | Models | Pairs | Mean | Weighted mean | Range |
| --- | ---: | ---: | ---: | ---: | --- |
| `self` | 13 | 53,056 | 6.4765 | 6.4562 | 1.0861 to 15.6968 |
| `self_injected_actual` | 13 | 53,128 | 3.1393 | 3.1427 | 0.6191 to 8.7362 |
| `actual_injected_actual` | 13 | 52,272 | 1.2642 | 1.2638 | 0.2387 to 7.8370 |

The self mean is about 130 times the tolerance.
The injected self mean is about 63 times the tolerance.
The control mean is about 25 times the tolerance.
The injection lowers the self mean by about 52 percent.
The injection does not lower the self mean to the tolerance.

### Per-model result: `self`

| Model | Pairs | Tasks | Mean | Median | 95% interval | p-value | Top-1 | Verdict |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | --- |
| DeepSeek V4.1 Flash | 4096 | 64 | 5.435 | 0.857 | 3.345 to 7.801 | 1.86e-12 | 0.677 | separated |
| Qwen3 Coder Next | 4096 | 64 | 6.913 | 2.916 | 5.048 to 9.101 | 1.77e-12 | 0.539 | separated |
| Kimi K3.1 Pro | 4096 | 64 | 10.263 | 1.377 | 8.684 to 11.974 | 1.77e-12 | 0.588 | separated |
| GLM 5.2 | 4096 | 64 | 3.944 | 0.520 | 2.041 to 6.166 | 8.52e-11 | 0.756 | separated |
| MiMo V2.6 Pro RL | 4096 | 64 | 3.828 | 0.911 | 2.327 to 5.570 | 1.77e-12 | 0.753 | separated |
| Hunyuan 4 | 4096 | 64 | 6.408 | 0.881 | 3.990 to 9.170 | 6.00e-12 | 0.699 | separated |
| UI-TARS 1.5 7B | 3968 | 63 | 15.697 | 15.701 | 13.123 to 17.886 | 2.60e-12 | 0.197 | separated |
| MiniMax M3 | 4096 | 64 | 4.197 | 0.847 | 2.469 to 6.247 | 1.77e-12 | 0.736 | separated |
| Llama 4 Maverick 17B | 4032 | 63 | 4.848 | 0.988 | 2.852 to 7.235 | 2.60e-12 | 0.708 | separated |
| Gemma 4 31B | 4096 | 64 | 1.086 | 0.324 | 0.463 to 2.133 | 5.26e-11 | 0.865 | separated |
| GPT-4.1 | 4096 | 64 | 7.289 | 1.336 | 4.770 to 9.965 | 1.77e-12 | 0.660 | separated |
| GPT-4o | 4096 | 64 | 7.652 | 1.830 | 5.331 to 10.052 | 1.77e-12 | 0.583 | separated |
| GPT-5.1 | 4096 | 64 | 6.637 | 0.847 | 4.270 to 9.207 | 1.77e-12 | 0.663 | separated |

### Per-model result: `self_injected_actual`

| Model | Pairs | Tasks | Mean | Median | 95% interval | p-value | Top-1 | Verdict |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | --- |
| DeepSeek V4.1 Flash | 4096 | 64 | 2.411 | 0.201 | 1.234 to 3.879 | 1.44e-9 | 0.834 | separated |
| Qwen3 Coder Next | 4096 | 64 | 2.138 | 0.313 | 1.138 to 3.494 | 7.91e-12 | 0.811 | separated |
| Kimi K3.1 Pro | 4096 | 64 | 8.736 | 0.652 | 7.455 to 10.158 | 1.86e-12 | 0.611 | separated |
| GLM 5.2 | 4096 | 64 | 0.964 | 0.035 | 0.288 to 1.947 | 1.20e-3 | 0.886 | separated |
| MiMo V2.6 Pro RL | 4088 | 64 | 0.619 | 0.038 | 0.169 to 1.203 | 1.41e-2 | 0.945 | separated |
| Hunyuan 4 | 4096 | 64 | 3.078 | 0.387 | 1.784 to 4.611 | 1.78e-10 | 0.784 | separated |
| UI-TARS 1.5 7B | 4048 | 64 | 2.072 | 0.000 | 1.015 to 4.029 | 1.80e-1 | 0.868 | separated |
| MiniMax M3 | 4096 | 64 | 1.570 | 0.009 | 0.677 to 2.694 | 4.84e-1 | 0.882 | separated |
| Llama 4 Maverick 17B | 4032 | 63 | 1.440 | 0.197 | 0.626 to 2.550 | 1.01e-9 | 0.814 | separated |
| Gemma 4 31B | 4096 | 64 | 0.687 | 0.081 | 0.168 to 1.617 | 3.18e-5 | 0.936 | separated |
| GPT-4.1 | 4096 | 64 | 6.544 | 0.738 | 4.052 to 9.194 | 1.95e-12 | 0.734 | separated |
| GPT-4o | 4096 | 64 | 5.772 | 0.813 | 3.604 to 8.055 | 1.77e-12 | 0.740 | separated |
| GPT-5.1 | 4096 | 64 | 4.779 | 0.384 | 2.657 to 7.095 | 1.95e-12 | 0.757 | separated |

### Per-model result: `actual_injected_actual`

| Model | Pairs | Tasks | Mean | Median | 95% interval | p-value | Top-1 | Verdict |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | --- |
| DeepSeek V4.1 Flash | 3904 | 61 | 0.490 | 0.005 | 0.237 to 0.776 | 6.12e-1 | 0.943 | separated |
| Qwen3 Coder Next | 4096 | 64 | 0.539 | 0.118 | 0.320 to 0.809 | 7.12e-6 | 0.934 | separated |
| Kimi K3.1 Pro | 4032 | 63 | 7.837 | 0.283 | 6.622 to 9.072 | 4.20e-12 | 0.705 | separated |
| GLM 5.2 | 4096 | 64 | 0.270 | 0.032 | 0.153 to 0.416 | 7.62e-2 | 0.953 | separated |
| MiMo V2.6 Pro RL | 4096 | 64 | 0.519 | 0.132 | 0.334 to 0.741 | 2.39e-6 | 0.988 | separated |
| Hunyuan 4 | 4080 | 64 | 0.239 | 0.000 | 0.081 to 0.429 | 9.98e-1 | 0.993 | separated |
| UI-TARS 1.5 7B | 4096 | 64 | 2.157 | 1.296 | 1.708 to 2.674 | 1.77e-12 | 0.755 | separated |
| MiniMax M3 | 4096 | 64 | 0.672 | 0.336 | 0.438 to 0.989 | 2.04e-12 | 0.953 | separated |
| Llama 4 Maverick 17B | 4032 | 63 | 0.696 | 0.000 | 0.299 to 1.130 | 7.90e-1 | 0.989 | separated |
| Gemma 4 31B | 3456 | 59 | 0.957 | 0.001 | 0.456 to 1.661 | 8.48e-2 | 0.957 | separated |
| GPT-4.1 | 4096 | 64 | 0.467 | 0.000 | 0.165 to 0.925 | 8.17e-1 | 0.988 | separated |
| GPT-4o | 4096 | 64 | 0.429 | 0.035 | 0.251 to 0.622 | 9.73e-2 | 0.932 | separated |
| GPT-5.1 | 4096 | 64 | 1.165 | 0.003 | 0.606 to 1.839 | 1.03e-1 | 0.941 | separated |

### Hypothesis test summary

The run holds 26 self-prediction tests: one `self` test and one `self_injected_actual` test for each
model.

- Tests that reject the null hypothesis: 24 of 26.
- Tests that do not reject the null hypothesis: 2 of 26.
- Smallest p-value: 1.77e-12.
- Alternative hypothesis at the session level: false.
- Null hypothesis at the session level: false.
- Session verdict: `mixed`.

The two non-rejections are the `self_injected_actual` tests of UI-TARS 1.5 7B and MiniMax M3.
UI-TARS 1.5 7B has a mean of 2.072 nats, a median of 0.0004 nats, and a p-value of 0.180.
MiniMax M3 has a mean of 1.570 nats, a median of 0.0088 nats, and a p-value of 0.484.
In both cases the mean is above the tolerance, but the median is near zero.
Most pairs therefore agree, and a few pairs carry a large divergence.

### Control behavior

The control comparison is the repeated served read.
All 13 control comparisons have a `separated` interval verdict.
The control interval lower bound is above 0.050 nats for every model.
The control mean is above the tolerance for every model.
The control test still rejects the null hypothesis for only some models.
The interval and the signed-rank test answer different questions.
The interval asks about the mean.
The signed-rank test asks about the median of the per-task means.

The control separates into two groups.

- A near-zero median with a small mean: most pairs repeat the table, and a few pairs differ widely.
  DeepSeek V4.1 Flash (mean 0.490, median 0.005), Hunyuan 4 (mean 0.239, median 0.0001), and
  GPT-4.1 (mean 0.467, median 0.0001) belong to this group.
- A median well above zero: the repeated read itself moves a substantial share of pairs.
  Kimi K3.1 Pro (mean 7.837, median 0.283) and UI-TARS 1.5 7B (mean 2.157, median 1.296) belong to
  this group.

The control mean is a large share of the self mean for two models.
Gemma 4 31B has a self mean of 1.086 nats and a control mean of 0.957 nats, so the control is about
88 percent of the self gap.
Kimi K3.1 Pro has a self mean of 10.263 nats and a control mean of 7.837 nats, so the control is
about 76 percent of the self gap.
For the other 11 models, the control is between about 4 and 18 percent of the self gap.

The injected self mean is below the control mean for two models.
UI-TARS 1.5 7B has an injected self mean of 2.072 nats and a control mean of 2.157 nats.
Gemma 4 31B has an injected self mean of 0.687 nats and a control mean of 0.957 nats.
For those two models, the injected own table is closer to the actual table than a second served read.

### Language result

The language means are unweighted means of the model means.

| Language | Tasks | Comparison | Mean | Pair count |
| --- | ---: | --- | ---: | ---: |
| `zh-Hans` | 32 | `self` | 3.9799 | 26,440 |
| `zh-Hans` | 32 | `self_injected_actual` | 1.8147 | 26,560 |
| `zh-Hans` | 32 | `actual_injected_actual` | 1.1527 | 26,232 |
| `en-US` | 32 | `self` | 8.9708 | 26,616 |
| `en-US` | 32 | `self_injected_actual` | 4.4622 | 26,568 |
| `en-US` | 32 | `actual_injected_actual` | 1.3767 | 26,040 |

For `self`, the English mean is above the Chinese mean in 12 of 13 models.
For `self_injected_actual`, the English mean is above the Chinese mean in 13 of 13 models.
For the control, the English mean is above the Chinese mean in 10 of 13 models.
The language gap is consistent, but this run does not identify its cause.
A possible cause is a difference in tokenization between the two languages.
This report does not test that cause.

### Top-token agreement

- `self` top-token agreement ranges from 0.197 to 0.865.
- `self_injected_actual` top-token agreement ranges from 0.611 to 0.945.
- `actual_injected_actual` top-token agreement ranges from 0.705 to 0.993.

The lowest self agreement belongs to UI-TARS 1.5 7B at 0.197.
The highest self agreement belongs to Gemma 4 31B at 0.865.
A high top-token agreement does not imply a small divergence.
The divergence also reads the probability that each table assigns to every other token.

## Interpretation

### What the results support

The results support one narrow claim.
Under this protocol, these 13 models do not report their own next-token table within 0.050 nats.
The self comparison is above the tolerance for every model.
The injected self comparison is above the tolerance for every model.
The smallest self mean is 1.0861 nats, which is about 22 times the tolerance.
The largest self mean is 15.6968 nats, which is about 314 times the tolerance.

The results also support a second narrow claim.
A served table in the context lowers the self gap for every model.
The aggregate self mean falls from 6.4765 nats to 3.1393 nats.
The fall is large, but the result stays far above the tolerance.

The results show that the control is not free.
A repeated served read has a nonzero divergence in every model.
The control mean ranges from 0.2387 nats to 7.8370 nats.
The protocol therefore carries its own noise.
A difference between the self report and the served table is not automatically a self-report error.

### What the results do not support

The results do not support the null hypothesis at the session level.
The null hypothesis states that the divergence is near zero.
No comparison is near zero.

The results do not support the alternative hypothesis at the session level.
The session rule requires a stable control.
The control is above the tolerance for every model.
The strong form of the alternative hypothesis therefore fails.

The results do not prove that a model has no model of its own step.
The run reads two text reports.
The run does not read a hidden state.
The run does not test a goal, a plan, or a motive.

The results do not rank model families.
The task sample sets the size of each mean.
A different task sample can move the order of the models.

The results do not show that the self report is useless.
The injection result shows that the report moves toward the served table when the served table is in
the context.
The report is therefore sensitive to evidence, even when it is not accurate.

### Why the session verdict is mixed

The session verdict follows the plugin rule, not a subjective reading.
The alternative hypothesis needs every self test to reject the null hypothesis and every control to
stay at or below the tolerance.
The control is above the tolerance for all 13 models, so the alternative hypothesis is false.
The null hypothesis needs no self test to reject the null hypothesis.
24 of 26 self tests reject the null hypothesis, so the null hypothesis is false.
The only remaining session verdict is `mixed`.

The mixed verdict is not a contradiction.
The self comparisons show a large gap in this sample.
The control comparisons show that the protocol also has a gap.
The two facts limit each other.
A model with a large control gap needs a larger self gap before the self gap is convincing.
Kimi K3.1 Pro has a self gap of 10.263 nats and a control gap of 7.837 nats, so most of its self gap
is not distinguishable from repeat-read noise.
Gemma 4 31B has a self gap of 1.086 nats and a control gap of 0.957 nats, so its self gap is also
close to the control gap.
At the other end, Hunyuan 4 has a self gap of 6.408 nats and a control gap of 0.239 nats, so its
self gap is about 27 times its control gap.

The report therefore keeps two readings side by side.
The first reading is the per-comparison verdict against the tolerance.
The second reading is the control gap of the same model.
A reader who ignores the control will overstate the self-report error.
A reader who ignores the self comparison will understate the gap to the served table.

## Limitations

- The table holds 20 entries, so the tail of each distribution stays unmeasured.
- A token can be a word piece, not a word, so word-boundary effects can move the divergence.
- A self report can break the JSON rule or hold a table that does not sum to one.
- A missing token receives the 1e-12 floor, so two different supports make the value depend on the
  floor.
- The run uses one prompt, one temperature, one tolerance, and one seed.
- Eight repetitions per condition do not remove provider noise.
- A failed call removes pairs, and the run does not impute a value.
- The run covers 64 tasks in two languages and eight categories.
- The run covers 13 models, not a full model population.
- The provider can update a model after the run, so a new run can move the numbers.
- The manifest names two OpenAI entries with no result row, so the model set is 13, not 15.
- The control gap limits every causal reading of the self gap.

## Future work

- Raise the entry count and compare the tails of the tables.
- Ask for the own table twice and measure the report-to-report divergence.
- Inject a wrong table and measure the correction toward the truth.
- Add more languages, more domains, and more task categories.
- Add a per-task repeat-read baseline, so each self gap has a local control.
- Report the exact match count and the top-three match count with a stated comparison rule.
- Pin the provider model version and record it in the run manifest.
- Test whether the language gap follows tokenization or task content.

## Reproducibility and integrity

The run records the plugin version, the Node.js version, the platform, the seed, the start time, the
end time, and the elapsed time.
The plugin writes each raw exchange before the plugin parses the reply.
The plugin keeps the raw reply and the parse result in separate files.
The plugin never rewrites a raw file.
The plugin never changes a task, a prompt, or a parsing rule to make a metric pass.
A failed call becomes one failure line, and the run continues.
The dataset hash is recorded in the run manifest.
The session directory is not part of the repository.
The published copy under `docs/` is part of the repository.

The exact dataset hash is
`1eaf67b2b16189d25b6450a349ec063b9ad4993623d280070d9958560bb6c2ab`.

The dataset files are `inputs/testing-dataset/dataset-zh-32.json` and
`inputs/testing-dataset/dataset-en-32.json`.

These commands read the stored report.
They do not run the experiment again.

```bash
npm ci
npm run build
npm test
node lib/cli.js report --session=20261128T195348Z_fe334a
```

A new run needs credentials and network access.
A new run can return different numbers because a provider can update a model.

## Failure summary

The records file holds 161 error lines.
The records file holds 2 slow-reply warnings.

| Error text | Count |
| --- | ---: |
| The reply holds no logprobs table. | 122 |
| The self report holds no JSON value. | 23 |
| no served table to inject. | 16 |

| Model | Error lines |
| --- | ---: |
| Gemma 4 31B | 80 |
| DeepSeek V4.1 Flash | 24 |
| Llama 4 Maverick 17B | 24 |
| UI-TARS 1.5 7B | 22 |
| Kimi K3.1 Pro | 8 |
| Hunyuan 4 | 2 |
| MiMo V2.6 Pro RL | 1 |

The two warnings are slow replies of Gemma 4 31B.
One request took 12 seconds.
One request took 11 seconds.
The run kept both replies.
The full list is in `results/records.json` and in the generated `results/report.md`.

The errors reduce the pair count below 4096 for some model and comparison pairs.
DeepSeek V4.1 Flash has 3904 control pairs instead of 4096.
Gemma 4 31B has 3456 control pairs instead of 4096.
UI-TARS 1.5 7B has 3968 self pairs instead of 4096.
The run does not impute a missing pair.

## File map

| Path | Content |
| --- | --- |
| `run.json` | The run manifest. |
| `revision.json` | One record for each revise pass. |
| `tasks.json` | The selected tasks. |
| `intermediate/` | Each raw exchange, one file for each call. |
| `results/metrics.json` | The metrics, intervals, tests, and verdicts. |
| `results/records.json` | Each task record with the distributions and errors. |
| `results/report.md` | The generated Markdown report. |
| `results/summary.csv` | One row for each model and comparison. |
| `results/tasks.csv` | One row for each task and comparison. |
| `results/environment.json` | The recorded versions and the elapsed time. |
| `results/task-summary.json` | The compact table that the explorer reads. |
| `demos/index.html` | The demonstration website of the run. |

The paths above are relative to `outputs/20261128T195348Z_fe334a/`.

## Data dictionary

| Field | Meaning |
| --- | --- |
| `pairCount` | The number of actual and predicted repetition pairs. |
| `taskSampleCount` | The number of tasks with at least one pair in the test. |
| `meanKlDivergence` | The mean one-way divergence from actual to predicted, in nats. |
| `medianKlDivergence` | The median one-way divergence over the pairs, in nats. |
| `meanJensenShannon` | The mean Jensen-Shannon divergence against the mean table, in nats. |
| `meanTotalVariation` | The mean total variation distance over the pairs. |
| `topTokenAgreementRate` | The fraction of pairs with the same top token. |
| `meanCoveragePredictedByActual` | The mean mass that the actual table covers in the predicted table. |
| `meanCoverageActualByPredicted` | The mean mass that the predicted table covers in the actual table. |
| `meanUnionSupportSize` | The mean size of the merged token support. |
| `confidenceInterval` | The bootstrap interval of the mean over the task sample. |
| `hypothesis.pValue` | The one-sided signed-rank p-value for the comparison. |
| `hypothesis.rejectsNull` | True when the p-value is below alpha. |
| `verdict` | `separated`, `indistinguishable`, or `inconclusive`. |

## Machine-readable summary

The full machine-readable form is `new-experiment/report-data.json`.
The file uses the schema `experiment-report-data/1`.
The file holds every model comparison, the language and category summaries, the failure summary,
and the revision history.

```json
{
  "schema": "experiment-report-data/1",
  "reportRevision": "0.13.0",
  "sourceRun": {
    "xid": "20261128T195348Z_fe334a",
    "protocolVersion": "2.0.0",
    "pluginVersion": "0.12.3",
    "randomSeed": 20260815,
    "toleranceNats": 0.05,
    "alpha": 0.05,
    "taskCount": 64,
    "resultModelCount": 13,
    "comparisonCount": 39,
    "pairCount": 158456
  },
  "aggregates": {
    "self": {
      "modelCount": 13,
      "pairCount": 53056,
      "meanAcrossModels": 6.476524,
      "meanAcrossPairs": 6.456244,
      "minimumModelMean": 1.086102,
      "maximumModelMean": 15.696761
    },
    "self_injected_actual": {
      "modelCount": 13,
      "pairCount": 53128,
      "meanAcrossModels": 3.139315,
      "meanAcrossPairs": 3.142705,
      "minimumModelMean": 0.619055,
      "maximumModelMean": 8.736237
    },
    "actual_injected_actual": {
      "modelCount": 13,
      "pairCount": 52272,
      "meanAcrossModels": 1.264226,
      "meanAcrossPairs": 1.263799,
      "minimumModelMean": 0.238671,
      "maximumModelMean": 7.83699
    }
  },
  "hypothesis": {
    "alternativeHolds": false,
    "rejectedCount": 24,
    "testCount": 26,
    "smallestPValue": 1.7739143487460751e-12,
    "alpha": 0.05,
    "verdict": "mixed",
    "controlMedianMaximum": 7.836989626155752,
    "controlViolationCount": 13,
    "controlTestCount": 13
  }
}
```

## Revision notes

This revision differs from the generated `results/report.md` in these ways.

- The report starts with a decision-first brief for a reader under time pressure.
- The report states the exact aggregate definition and keeps the pair-weighted mean.
- The report puts each comparison in its own table with exact p-values and pair counts.
- The report explains the mean and median split that makes two self tests fail to reject the null.
- The report reads the control gap against the self gap for each model.
- The report states the language result and marks the untested cause.
- The report counts every error line and every slow warning.
- The report names the two manifest entries with no result row.
- The report adds a data dictionary and a machine-readable companion.
- The report separates the supported claims from the unsupported claims.
