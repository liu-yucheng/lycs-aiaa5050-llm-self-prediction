// Copyright (C) 2026 Yucheng Liu. Released under the GNU AGPL 3.0 License.
// GNU AGPL 3.0 License: https://www.gnu.org/licenses/agpl-3.0.txt.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";

import { ExperimentService, hasCompleteReuse, hasReusableData } from "../lib/experiment.js";

/** The workspace of the repository. */
const repository = path.resolve(import.meta.dirname, "..");

/**
 * Create one temporary workspace with the inputs of the repository.
 *
 * @returns the workspace path.
 */
async function createWorkspace() {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), "llm-self-prediction-"));
  const inputs = path.join(workspace, "inputs");
  await fs.mkdir(path.join(inputs, "testing-dataset"), { recursive: true });
  for (const name of ["dataset-zh-32.json", "dataset-en-32.json"]) {
    await fs.copyFile(
      path.join(repository, "inputs", "testing-dataset", name),
      path.join(inputs, "testing-dataset", name),
    );
  }
  await fs.copyFile(
    path.join(repository, ".env.example"),
    path.join(workspace, ".env.example"),
  );
  await fs.copyFile(
    path.join(repository, "configs.env"),
    path.join(workspace, "configs.env"),
  );
  return workspace;
}

/**
 * Build one service for a workspace.
 *
 * @param workspace - the workspace path.
 * @returns the service.
 */
function createService(workspace) {
  return new ExperimentService({
    resolveWorkspace: async () => workspace,
    outputRoot: () => "",
  });
}

/**
 * Run one small dry run.
 *
 * @param workspace - the workspace path.
 * @returns the result.
 */
async function runDry(workspace) {
  const service = createService(workspace);
  return service.run({ id: "test" }, { dryRun: true, taskIds: ["Z001", "E001"], repetitions: 1 });
}

/**
 * Create one stub element of the test document.
 *
 * @param tagName - the tag name of the element.
 * @returns the stub element.
 */
function createElementStub(tagName) {
  const listeners = new Map();
  const element = {
    tagName: String(tagName).toUpperCase(),
    id: "",
    textContent: "",
    className: "",
    src: "",
    type: "",
    hidden: false,
    checked: false,
    disabled: false,
    style: {},
    children: [],
    addEventListener(type, handler) {
      listeners.set(type, handler);
    },
    removeEventListener() {},
    appendChild(child) {
      element.children.push(child);
      return child;
    },
    setAttribute() {},
    getAttribute() {
      return null;
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    dispatch(type, event) {
      const handler = listeners.get(type);
      if (handler) {
        handler(event ?? { target: element });
      }
    },
    /** The stored inner HTML of the element. */
    html: "",
  };
  Object.defineProperty(element, "innerHTML", {
    get() {
      return element.html;
    },
    set(value) {
      element.html = String(value);
      element.children = [];
    },
  });
  let explicitValue = "";
  Object.defineProperty(element, "value", {
    get() {
      if (explicitValue !== "") {
        return explicitValue;
      }
      return element.children.length > 0 ? String(element.children[0].value) : "";
    },
    set(value) {
      explicitValue = String(value);
    },
  });
  return element;
}

/**
 * Run the browser script of one demonstration site against a stub document.
 *
 * @param demosDirectory - the demo directory of the run.
 * @returns the stub elements of the page, keyed by id.
 */
async function runBrowserScript(demosDirectory) {
  const elementIds = [
    "explorer-controls",
    "select-model",
    "select-comparison",
    "select-task",
    "select-task-b",
    "select-actual",
    "select-predicted",
    "toggle-compare",
    "label-task-b",
    "explorer-status",
    "explorer-stats",
    "apply-selection",
    "reset-selection",
    "pane-a",
    "pane-b",
    "pane-c",
    "pane-d",
  ];
  const registry = new Map(elementIds.map((id) => [id, createElementStub("div")]));
  for (const [id, element] of registry) {
    element.id = id;
  }
  const head = createElementStub("head");
  const documentStub = {
    readyState: "complete",
    documentElement: createElementStub("html"),
    head,
    body: createElementStub("body"),
    getElementById(id) {
      return registry.get(id) ?? null;
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    addEventListener() {},
    createElement(tagName) {
      return createElementStub(tagName);
    },
  };
  const context = vm.createContext({
    document: documentStub,
    console,
    Promise,
    setTimeout,
    clearTimeout,
    JSON,
    Math,
    Date,
    Number,
    String,
    Boolean,
    Object,
    Array,
    isFinite,
    parseInt,
    parseFloat,
    encodeURIComponent,
    decodeURIComponent,
  });
  context.window = context;
  context.localStorage = { getItem: () => null, setItem: () => {} };
  head.appendChild = (element) => {
    const file = path.join(demosDirectory, element.src);
    vm.runInContext(readFileSync(file, "utf8"), context, { filename: file });
    if (typeof element.onload === "function") {
      element.onload();
    }
    return element;
  };
  const script = await fs.readFile(path.join(demosDirectory, "assets", "app.js"), "utf8");
  vm.runInContext(script, context, { filename: "app.js" });
  await new Promise((resolve) => setTimeout(resolve, 50));
  return registry;
}

test("each demo page reads as short bullets with emphasized key terms", async () => {
  const workspace = await createWorkspace();
  const result = await runDry(workspace);
  const pages = [
    "index.html",
    "method.html",
    "summary.html",
    "explorer.html",
    "context.html",
    "implementation.html",
    "meaning.html",
  ];
  const paragraphed = [];
  for (const name of pages) {
    const html = await fs.readFile(path.join(result.demosPath, "..", name), "utf8");
    const body = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    const paragraphCount = body.match(/<p[ >]/gu)?.length ?? 0;
    if (paragraphCount > 4) {
      paragraphed.push(`${name}:${paragraphCount}`);
    }
    assert.equal(body.includes("<strong>"), true, `no strong text in ${name}`);
    assert.equal(body.includes("<ul>"), true, `no list in ${name}`);
  }
  assert.deepEqual(paragraphed, []);
  const overview = await fs.readFile(result.demosPath, "utf8");
  assert.equal(overview.includes("<mark>") || overview.includes('<span class="key'), true);
  const style = await fs.readFile(path.join(result.demosPath, "..", "assets", "style.css"), "utf8");
  assert.equal(style.includes("mark {"), true);
  assert.equal(style.includes("span.key"), true);
  assert.equal(style.includes("main.page {"), true);
});

test("the explorer script fills the panes and the test card without an error", async () => {
  const workspace = await createWorkspace();
  const result = await runDry(workspace);
  const demos = path.dirname(result.demosPath);
  const registry = await runBrowserScript(demos);
  const status = registry.get("explorer-status");
  const stats = registry.get("explorer-stats");
  assert.equal(status.className.includes("bad"), false, status.textContent);
  assert.equal(status.textContent.includes("not defined"), false, status.textContent);
  assert.equal(stats.html.includes("stat-value"), true);
  assert.equal(stats.html.includes("🧮"), true);
  const pane = registry.get("pane-a");
  assert.equal(pane.html.includes("<h4>"), true);
  assert.equal(pane.html.includes('<span class="chip condition-actual">'), true);
  const style = await fs.readFile(path.join(demos, "assets", "style.css"), "utf8");
  assert.equal(style.includes("resize: both;"), true);
  assert.equal(style.includes("height: 75vh;"), true);
  assert.equal(style.includes("width: calc(50vw - 1.2rem);"), true);
  const summary = await fs.readFile(path.join(demos, "summary.html"), "utf8");
  assert.equal(summary.includes('<td class="number separated">'), true);
  assert.equal(summary.includes('<td class="number errors">'), true);
  assert.equal(summary.includes("🔬 Comparison"), true);
  assert.equal(summary.includes("📉 Mean one-way KL"), true);
});

test("a dry run writes the intermediate, results, and demos directories", async () => {
  const workspace = await createWorkspace();
  const result = await runDry(workspace);
  for (const name of ["intermediate", "results", "demos"]) {
    const stat = await fs.stat(path.join(result.directory, name));
    assert.equal(stat.isDirectory(), true);
  }
  for (const name of ["run.json", "tasks.json"]) {
    const stat = await fs.stat(path.join(result.directory, name));
    assert.equal(stat.isFile(), true);
  }
  for (const name of [
    "metrics.json",
    "records.json",
    "report.md",
    "summary.csv",
    "tasks.csv",
    "environment.json",
    "task-summary.json",
  ]) {
    const stat = await fs.stat(path.join(result.directory, "results", name));
    assert.equal(stat.isFile(), true, name);
  }
});

test("a dry run writes one raw file for each call of each condition", async () => {
  const workspace = await createWorkspace();
  const result = await runDry(workspace);
  const providerDirectories = await fs.readdir(path.join(result.directory, "intermediate"));
  assert.equal(providerDirectories.length, 1);
  const taskDirectories = await fs.readdir(
    path.join(result.directory, "intermediate", providerDirectories[0]),
  );
  assert.deepEqual(taskDirectories.sort(), ["E001", "Z001"]);
  const files = await fs.readdir(
    path.join(result.directory, "intermediate", providerDirectories[0], "Z001"),
  );
  assert.equal(files.filter((name) => name.endsWith(".json")).length, 5);
  assert.ok(files.includes("actual-r1-call1.json"));
  assert.ok(files.includes("self-r1-call1.json"));
  assert.ok(files.includes("actual_injected_self-r1-call1.json"));
  assert.ok(files.includes("actual_injected_actual-r1-call1.json"));
  assert.ok(files.includes("actual_injected_actual-r1-call2.json"));
});

test("the metrics hold the three comparisons and their verdicts", async () => {
  const workspace = await createWorkspace();
  const result = await runDry(workspace);
  assert.equal(result.metrics.taskCount, 2);
  assert.equal(result.metrics.providers.length, 1);
  const provider = result.metrics.providers[0];
  assert.deepEqual(
    provider.comparisons.map((entry) => entry.comparison),
    ["self", "actual_injected_self", "actual_injected_actual"],
  );
  assert.deepEqual(
    provider.verdicts.map((entry) => entry.comparison),
    ["self", "actual_injected_self", "actual_injected_actual"],
  );
  assert.equal(provider.comparisons[0].pairCount, 2);
  assert.equal(provider.comparisons[0].hypothesis.testName, "wilcoxon_signed_rank");
  assert.equal(Number.isFinite(provider.comparisons[0].hypothesis.pValue), true);
  const records = JSON.parse(
    await fs.readFile(path.join(result.directory, "results", "records.json"), "utf8"),
  );
  assert.equal(records.length, 2);
  assert.equal(records[0].comparisons.self.length, 1);
  assert.equal(records[0].comparisons.actual_injected_actual.length, 1);
  assert.equal(records[0].predictions.actual_injected_actual[0].rawFileNames.length, 1);
  assert.match(records[0].predictions.actual_injected_actual[0].rawFileNames[0], /call2\.json$/u);
});

test("the report and the demo site exist after a dry run", async () => {
  const workspace = await createWorkspace();
  const result = await runDry(workspace);
  const report = await fs.readFile(result.reportPath, "utf8");
  assert.match(report, /actual_injected_self|Hypothesis test/u);
  const demos = await fs.readFile(result.demosPath, "utf8");
  assert.match(demos, /<html/iu);
  for (const name of ["method.html", "summary.html", "explorer.html", "context.html"]) {
    const stat = await fs.stat(path.join(result.demosPath, "..", name));
    assert.equal(stat.isFile(), true, name);
  }
});

test("every condition name reads as a colored term in the demo site", async () => {
  const workspace = await createWorkspace();
  const result = await runDry(workspace);
  const pages = ["index.html", "method.html", "summary.html", "meaning.html", "implementation.html"];
  for (const name of pages) {
    const html = await fs.readFile(path.join(result.demosPath, "..", name), "utf8");
    assert.equal(html.includes("`"), false, `a literal backtick in ${name}`);
  }
  const overview = await fs.readFile(result.demosPath, "utf8");
  assert.match(overview, /<code class="term condition-actual-injected-self">actual_injected_self<\/code>/u);
  assert.match(overview, /<code class="term condition-actual-injected-actual">actual_injected_actual<\/code>/u);
  const summary = await fs.readFile(path.join(result.demosPath, "..", "summary.html"), "utf8");
  const tables = summary.match(/<table[\s\S]*?<\/table>/gu) ?? [];
  assert.equal(tables.length >= 3, true);
  const legendCount = summary.match(/<div class="color-legend">/gu)?.length ?? 0;
  assert.equal(legendCount >= 1, true);
  const sections = summary.match(/<h3><span data-lang="en"><span class="chip condition-/gu) ?? [];
  assert.equal(sections.length, 3);
  assert.match(summary, /<span class="chip condition-self">self<\/span>/u);
});

test("the run manifest records the protocol and turns complete", async () => {
  const workspace = await createWorkspace();
  const result = await runDry(workspace);
  const manifest = JSON.parse(await fs.readFile(path.join(result.directory, "run.json"), "utf8"));
  assert.equal(manifest.xid, result.xid);
  assert.equal(manifest.status, "complete");
  assert.equal(manifest.options.dryRun, true);
  assert.equal(manifest.options.repetitionCount, 1);
  assert.equal(manifest.environment.pluginVersion.length > 0, true);
  assert.equal(manifest.datasetIds.length, 2);
  assert.equal(manifest.protocolVersion.length > 0, true);
  assert.equal(manifest.options.revise, false);
  assert.equal(manifest.options.folder, manifest.xid);
  assert.equal(manifest.revisions.length, 1);
  assert.equal(result.reuse.requestedRecordCount > 0, true);
  assert.equal(result.reuse.reusedRecordCount, 0);
});

test("the status and report readers find the run", async () => {
  const workspace = await createWorkspace();
  const result = await runDry(workspace);
  const service = createService(workspace);
  const statuses = await service.status({ id: "test" }, undefined, 5);
  assert.equal(statuses.length, 1);
  assert.equal(statuses[0].xid, result.xid);
  assert.equal(statuses[0].taskCount, 2);
  assert.equal(statuses[0].verdicts.length, 1);
  const report = await service.report({ id: "test" });
  assert.equal(report.xid, result.xid);
  assert.ok(report.report.includes("Reproducibility"));
});

test("an unknown task identifier stops the run before any directory is written", async () => {
  const workspace = await createWorkspace();
  const service = createService(workspace);
  await assert.rejects(
    () => service.run({ id: "test" }, { dryRun: true, taskIds: ["NOPE"], repetitions: 1 }),
    /NOPE/u,
  );
  const outputRoot = path.join(workspace, "outputs");
  const entries = await fs.readdir(outputRoot).catch(() => []);
  assert.deepEqual(entries, []);
});

test("a second run revises the same folder and reuses its tables", async () => {
  const workspace = await createWorkspace();
  const service = createService(workspace);
  const first = await service.run(
    { id: "test" },
    { dryRun: true, taskIds: ["Z001"], repetitions: 1, folder: "first-run" },
  );
  assert.equal(path.basename(first.directory), "first-run");
  assert.equal(first.reuse.reusedRecordCount, 0);

  const second = await service.run(
    { id: "test" },
    { dryRun: true, taskIds: ["Z001"], repetitions: 2, folder: "first-run" },
  );
  assert.equal(second.directory, first.directory);
  assert.equal(second.xid, "first-run");
  assert.equal(second.reuse.reusedRecordCount, 4);
  assert.equal(second.reuse.requestedRecordCount, 4);
  assert.deepEqual(await fs.readdir(path.join(workspace, "outputs")), ["first-run"]);

  const taskDirectory = path.join(
    second.directory,
    "intermediate",
    (await fs.readdir(path.join(second.directory, "intermediate")))[0],
    "Z001",
  );
  const files = await fs.readdir(taskDirectory);
  assert.ok(files.includes("self-r2-call1.json"));
  const manifest = JSON.parse(await fs.readFile(path.join(second.directory, "run.json"), "utf8"));
  assert.equal(manifest.options.revise, true);
  assert.equal(manifest.previousXid, "first-run");
  assert.equal(manifest.revisions.length, 2);
  const revision = JSON.parse(
    await fs.readFile(path.join(second.directory, "revision.json"), "utf8"),
  );
  assert.equal(revision.revisions.length, 2);
  assert.equal(revision.revisions[1].reuse.reusedRecordCount, 4);
});

test("a revise pass reuses a legacy table of an earlier protocol version", async () => {
  const workspace = await createWorkspace();
  const service = createService(workspace);
  const first = await service.run(
    { id: "test" },
    { dryRun: true, taskIds: ["Z001"], repetitions: 1, folder: "legacy-run" },
  );
  const providerDirectory = (
    await fs.readdir(path.join(first.directory, "intermediate"))
  )[0];
  const taskDirectory = path.join(first.directory, "intermediate", providerDirectory, "Z001");
  await fs.rename(
    path.join(taskDirectory, "actual-r1-call1.json"),
    path.join(taskDirectory, "plain_actual-r1-call1.json"),
  );
  await fs.rename(
    path.join(taskDirectory, "self-r1-call1.json"),
    path.join(taskDirectory, "plain_self-r1-call1.json"),
  );
  await fs.rename(
    path.join(taskDirectory, "actual_injected_self-r1-call1.json"),
    path.join(taskDirectory, "self_injected_actual-r1-call1.json"),
  );
  await fs.writeFile(path.join(taskDirectory, "injected_self-r1-call1.json"), "{}\n", "utf8");
  await fs.writeFile(path.join(taskDirectory, "injected_actual-r1-call2.json"), "{}\n", "utf8");

  const second = await service.run(
    { id: "test" },
    { dryRun: true, taskIds: ["Z001"], repetitions: 1, folder: "legacy-run" },
  );
  assert.equal(second.xid, "legacy-run");
  assert.equal(second.reuse.reusedRecordCount, 3);
  assert.equal(second.reuse.droppedFileCount, 3);
  const files = await fs.readdir(taskDirectory);
  assert.equal(files.includes("injected_self-r1-call1.json"), false);
  assert.equal(files.includes("injected_actual-r1-call2.json"), false);
  assert.equal(files.includes("self_injected_actual-r1-call1.json"), false);
  assert.equal(files.includes("actual_injected_self-r1-call1.json"), true);
});

test("a rename moves the folder to a fresh identifier", async () => {
  const workspace = await createWorkspace();
  const service = createService(workspace);
  const first = await service.run(
    { id: "test" },
    { dryRun: true, taskIds: ["Z001"], repetitions: 1, folder: "old-name" },
  );
  const renamed = await service.rename({ id: "test" }, undefined, "old-name");
  assert.equal(renamed.previousXid, "old-name");
  assert.match(renamed.xid, /^\d{8}T\d{6}Z_[0-9a-f]{6}$/u);
  assert.equal(path.basename(renamed.directory), renamed.xid);
  assert.deepEqual(await fs.readdir(path.join(workspace, "outputs")), [renamed.xid]);
  const manifest = JSON.parse(await fs.readFile(path.join(renamed.directory, "run.json"), "utf8"));
  assert.equal(manifest.xid, renamed.xid);
  assert.equal(manifest.previousXid, "old-name");
  assert.equal(manifest.options.folder, renamed.xid);
  const metrics = JSON.parse(
    await fs.readFile(path.join(renamed.directory, "results", "metrics.json"), "utf8"),
  );
  assert.equal(metrics.xid, renamed.xid);
  assert.equal(first.xid, "old-name");
});

test("a complete reused table set needs no request", () => {
  const makeRecord = (condition, repetition) => ({
    condition,
    repetition,
    requestedAt: "2026-01-01T00:00:00.000Z",
    elapsedMilliseconds: 1,
    distribution: { entries: [{ token: "a", logProbability: 0 }] },
    source: "provider_logprobs",
    rawFileNames: [`${condition}-r${repetition}-call1.json`],
    endpoint: "https://example.test",
    requestBody: {},
  });
  const fullRecords = (repetitionCount) => ({
    actual: Array.from({ length: repetitionCount }, (unused, index) => makeRecord("actual", index + 1)),
    self: Array.from({ length: repetitionCount }, (unused, index) => makeRecord("self", index + 1)),
    actual_injected_self: Array.from(
      { length: repetitionCount },
      (unused, index) => makeRecord("actual_injected_self", index + 1),
    ),
    actual_injected_actual: Array.from(
      { length: repetitionCount },
      (unused, index) => makeRecord("actual_injected_actual", index + 1),
    ),
  });
  const providerName = "mock-provider";
  const complete = {
    tasks: new Map([[providerName, new Map([["Z001", { records: fullRecords(8) }]])]]),
    droppedFileNames: [],
    reusedRecordCount: 32,
  };
  const partial = {
    tasks: new Map([[providerName, new Map([["Z001", { records: { actual: fullRecords(8).actual } }]])]]),
    droppedFileNames: [],
    reusedRecordCount: 8,
  };
  assert.equal(hasCompleteReuse(complete, providerName, 1, 8), true);
  assert.equal(hasCompleteReuse(partial, providerName, 1, 8), false);
  assert.equal(hasCompleteReuse(complete, "absent-provider", 1, 8), false);
  assert.equal(hasCompleteReuse(complete, providerName, 2, 8), false);
});

test("a partial reused table set keeps the tables of a model that fails the probe", () => {
  const record = {
    condition: "actual",
    repetition: 1,
    requestedAt: "2026-01-01T00:00:00.000Z",
    elapsedMilliseconds: 1,
    distribution: { entries: [{ token: "a", logProbability: 0 }] },
    source: "provider_logprobs",
    rawFileNames: ["actual-r1-call1.json"],
    endpoint: "https://example.test",
    requestBody: {},
  };
  const providerName = "mock-provider";
  const partial = {
    tasks: new Map([[providerName, new Map([["Z001", { records: { actual: [record] } }]])]]),
    droppedFileNames: [],
    reusedRecordCount: 1,
  };
  assert.equal(hasReusableData(partial, providerName), true);
  assert.equal(hasReusableData(partial, "absent-provider"), false);
});

test("the dataset summary describes both files", async () => {
  const workspace = await createWorkspace();
  const service = createService(workspace);
  const summaries = await service.datasetSummary({ id: "test" }, undefined, 2);
  assert.equal(summaries.length, 2);
  for (const summary of summaries) {
    assert.equal(summary.taskCount, 32);
    assert.equal(summary.sample.length, 2);
  }
});
