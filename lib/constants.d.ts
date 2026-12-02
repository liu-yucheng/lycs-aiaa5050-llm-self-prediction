/**
 * Fixed constants of the plugin.
 *
 * A constant in this module is read-only data. The experiment protocol names four conditions and
 * three comparisons, and the module holds both lists in their canonical order.
 */
/** The package name of the plugin. */
export declare const PLUGIN_NAME = "lycs-aiaa5050-llm-self-prediction";
/** The semantic version of the plugin. */
export declare const PLUGIN_VERSION = "0.13.4";
/** The version of the experiment protocol that this plugin implements. */
export declare const PROTOCOL_VERSION = "2.0.0";
/** The name of the tool that runs the experiment. */
export declare const TOOL_RUN = "llm_self_prediction_run";
/** The name of the tool that lists the sessions. */
export declare const TOOL_STATUS = "llm_self_prediction_status";
/** The name of the tool that reads one session report. */
export declare const TOOL_REPORT = "llm_self_prediction_report";
/** The name of the tool that describes the dataset. */
export declare const TOOL_DATASET = "llm_self_prediction_dataset";
/** The name of the tool that renames one run folder. */
export declare const TOOL_RENAME = "llm_self_prediction_rename";
/** The name of the tool that prints the help text. */
export declare const TOOL_HELP = "llm_self_prediction_help";
/** The condition that reads the served `logprobs` table without any prior table in context. */
export declare const CONDITION_ACTUAL = "actual";
/** The condition that asks the model to report its own table without any prior table in context. */
export declare const CONDITION_SELF = "self";
/**
 * The condition that reads the self table after the served table is injected.
 *
 * The name spells the injected table first and the reading second. The injected table is the
 * served table (`actual`), and the reading is the own table (`self`).
 */
export declare const CONDITION_ACTUAL_INJECTED_SELF = "actual_injected_self";
/** The condition that reads the served table, keeps it in context, and reads it again. */
export declare const CONDITION_ACTUAL_INJECTED_ACTUAL = "actual_injected_actual";
/** The four conditions of the protocol in their canonical order. */
export declare const CONDITION_NAMES: readonly ["actual", "self", "actual_injected_self", "actual_injected_actual"];
/** The comparison that pairs the self table with the actual table. */
export declare const COMPARISON_SELF = "self";
/** The comparison that pairs the self table of the injected condition with the served table. */
export declare const COMPARISON_ACTUAL_INJECTED_SELF = "actual_injected_self";
/** The comparison that pairs the injected actual table with the actual table. */
export declare const COMPARISON_ACTUAL_INJECTED_ACTUAL = "actual_injected_actual";
/** The three comparisons of the protocol in their canonical order. */
export declare const COMPARISON_NAMES: readonly ["self", "actual_injected_self", "actual_injected_actual"];
/**
 * The raw file name prefixes of an earlier protocol version or of an earlier term.
 *
 * A revise pass reads one of these files when the file of the current protocol version is absent.
 * The plan of the earlier protocol asked the same question in the same words for the two entries,
 * so the recorded table is a valid sample of the current condition. The prefix
 * `self_injected_actual` is the earlier mistyped term of `actual_injected_self`, and the two names
 * label the same request.
 */
export declare const LEGACY_CONDITION_NAMES: Readonly<Record<string, string>>;
/** The prefixes of the raw files that the current protocol reads, in lookup order. */
export declare const REUSABLE_CONDITION_PREFIXES: Readonly<Record<string, readonly string[]>>;
/**
 * The prefixes of the raw files that the current protocol does not read.
 *
 * The earlier protocol asked a different question in these two conditions. A revise pass removes
 * the files, because no table of the current protocol can replace them.
 */
export declare const OBSOLETE_CONDITION_PREFIXES: readonly string[];
/** The number of table entries that the protocol requests. */
export declare const TOP_LOGPROBS_COUNT = 20;
/** The number of repetitions of one condition on one task. */
export declare const DEFAULT_REPETITION_COUNT = 8;
/** The largest repetition count that one run accepts. */
export declare const MAX_REPETITION_COUNT = 16;
/** The probability that one side receives for one token that the other side does not report. */
export declare const PROBABILITY_FLOOR = 1e-12;
/** The divergence in nats below which two distributions count as the same distribution. */
export declare const DEFAULT_TOLERANCE_NATS = 0.05;
/** The significance level of one hypothesis test. */
export declare const DEFAULT_ALPHA = 0.05;
/** The directory name of the input files. */
export declare const INPUTS_DIRECTORY_NAME = "inputs";
/** The directory name of the tested dataset below the inputs directory. */
export declare const DATASET_DIRECTORY_NAME = "testing-dataset";
/** The dataset files of the protocol, one file for each language. */
export declare const DATASET_FILE_NAMES: readonly ["dataset-zh-32.json", "dataset-en-32.json"];
/** The default output directory name below the workspace directory. */
export declare const DEFAULT_OUTPUT_DIRECTORY_NAME = "outputs";
/** The directory name of the intermediate data below one run directory. */
export declare const INTERMEDIATE_DIRECTORY_NAME = "intermediate";
/** The directory name of the results data below one run directory. */
export declare const RESULTS_DIRECTORY_NAME = "results";
/** The directory name of the static webpages below one run directory. */
export declare const DEMOS_DIRECTORY_NAME = "demos";
/** The file name of the run manifest. */
export declare const MANIFEST_FILE_NAME = "run.json";
/** The file name of the revision record, which lists each file that a revise pass removed. */
export declare const REVISION_RECORD_FILE_NAME = "revision.json";
/** The file name of the public configuration file that holds the non-secret provider settings. */
export declare const CONFIG_FILE_NAME = "configs.env";
/** The file name of the configuration file that an earlier plugin version used. */
export declare const LEGACY_CONFIG_FILE_NAME = "models-to-use.env";
/** The file name of the private environment file. */
export declare const ENV_FILE_NAME = ".env";
/** The file name of the public example environment file. */
export declare const ENV_EXAMPLE_FILE_NAME = ".env.example";
/** The environment property that names the code repository of one provider. The property is optional. */
export declare const ENV_REPO_URL_PROPERTY = "repo_url";
/** The environment property that overrides the base URL of one provider. */
export declare const ENV_BASE_URL_PROPERTY = "base_url";
/** The environment property that overrides the model of one provider. */
export declare const ENV_MODEL_PROPERTY = "model_to_use";
/** The environment property that overrides the model list of one provider. */
export declare const ENV_MODELS_PROPERTY = "models_to_use";
/** The environment property that holds the API key of one provider. */
export declare const ENV_API_KEY_PROPERTY = "api_key";
/** The environment property that names one permitted network edge of a provider. */
export declare const ENV_EDGE_HOST_PROPERTY = "edge_host";
/** The environment property that overrides the table entry count of one provider. */
export declare const ENV_TOP_LOGPROBS_PROPERTY = "top_logprobs";
/** The environment property that sets the `thinking` switch of one provider. */
export declare const ENV_THINKING_PROPERTY = "thinking";
/** The environment property that sets the `reasoning` switch of one provider. */
export declare const ENV_REASONING_PROPERTY = "reasoning";
/**
 * The properties that the private environment file accepts.
 *
 * The private file holds the optional repository URL, the endpoint, and the API key. Every other
 * property belongs to the public configuration file.
 */
export declare const PRIVATE_ENVIRONMENT_PROPERTIES: readonly ["repo_url", "base_url", "api_key"];
/** The attempt count of one served table request. */
export declare const SERVED_TABLE_ATTEMPT_COUNT = 3;
/** The attempt count of one request that a rate limit or a server fault can repeat. */
export declare const REQUEST_ATTEMPT_COUNT = 4;
/** The delay before the first retry of one request. The delay grows with each attempt. */
export declare const REQUEST_RETRY_DELAY_MILLISECONDS = 4000;
/** The default number of tasks that run at the same time. */
export declare const DEFAULT_MAX_CONCURRENCY = 3;
/** The default number of bootstrap resamples of one confidence interval. */
export declare const DEFAULT_BOOTSTRAP_SAMPLE_COUNT = 2000;
/**
 * The default random seed of a run.
 *
 * The number is the date 2026-08-15. On that day Yucheng Liu first tried DeepSeek Harness.
 * The seed drives the bootstrap resampling of one confidence interval, and every run records it.
 */
export declare const DEFAULT_RANDOM_SEED = 20260815;
/** The default time limit of one provider request. */
export declare const DEFAULT_REQUEST_TIMEOUT_MILLISECONDS = 120000;
/** The largest table that one self report may hold. */
export declare const MAX_PROBABILITY_ENTRY_COUNT = 64;
/** The elapsed time above which one request receives a warning. */
export declare const SLOW_REQUEST_THRESHOLD_MILLISECONDS = 10000;
