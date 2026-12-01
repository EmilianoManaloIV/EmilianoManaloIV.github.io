import { test } from "node:test";
import assert from "node:assert/strict";
import { runStudioJobs } from "../tools/studio-jobs.mjs";

const repo = "EmilianoManaloIV/EmilianoManaloIV.github.io";
const stateURL = `https://api.github.com/repos/${repo}/contents/studio-jobs.json`;
const stateBranch = "social-publishing-state";
const discordAPI = "https://discord.com/api/v10";
const amodeusId = "1576862150499242056";
const otherId = "444444444444444444";
const guildId = "1576818387529637888";
const riot = "riotgames";
const naughtyDog = "naughtydog";
const sony = "sonyinteractiveentertainmentglobal";
const scopely = "scopely";
const crystalDynamics = "crystaldynamics";
const absurdVentures = "absurdventures";
const boards = [riot, naughtyDog, sony, scopely, crystalDynamics, absurdVentures];
const boardReads = boards.map((board) => `board:${board}`);
const githubToken = "fake-studio-jobs-github-token";
const discordToken = "fake-amodeus-token";
const software = { channelId: "1576835792121233548" };
const technicalArt = { channelId: "1576835836706693140" };
const destinations = { software, technicalArt };
const amodeus = { id: amodeusId, bot: true };
const jobChannelOverwrite = { id: amodeusId, type: 1, allow: "3072", deny: "0" };
const liveEnv = {
  GITHUB_ACTIONS: "true",
  GITHUB_REPOSITORY: repo,
  GITHUB_REF: "refs/heads/main",
  GITHUB_EVENT_NAME: "schedule",
  GITHUB_TOKEN: githubToken,
  STUDIO_JOBS_PUBLISH: "true",
  DISCORD_BOT_TOKEN: discordToken,
};
const currentEnv = {
  ...liveEnv,
  GITHUB_EVENT_NAME: "workflow_dispatch",
  STUDIO_JOBS_CURRENT_OPENINGS: "true",
};
const messageId = "333333333333333333";
const seededState = {
  version: 1,
  baselines: Object.fromEntries(boards.map((board) => [board, []])),
  deliveries: [],
};
const legacyState = {
  version: 1,
  baselines: { [riot]: [2], [naughtyDog]: [], [sony]: [] },
  deliveries: [{
    feed: "software", keys: [riot + ":1"], channelId: software.channelId,
    claimedAt: "2026-11-28T16:23:00.000Z", status: "sent", messageId, deliveredAt: "2026-11-28T16:23:01.000Z",
  }],
};
const confirmed = ({ channelId }, date = new Date("2026-11-29T16:23:00Z"), overrides = {}) =>
  Response.json({ id: messageId, channel_id: channelId, timestamp: date.toISOString(), author: amodeus, ...overrides });
const snapshot = (jobs) => ({ jobs, meta: { total: jobs.length } });
const boardURL = (board) => `https://boards-api.greenhouse.io/v1/boards/${board}/jobs`;
const encode = (state) => Buffer.from(JSON.stringify(state)).toString("base64");

function job(board, id, title, location = "Los Angeles, CA") {
  return {
    id, internal_job_id: id, title, location: { name: location },
    absolute_url: `https://job-boards.greenhouse.io/${board}/jobs/${id}`,
  };
}

function publisher(t, {
  listings = {}, seeded = false, initialState = seeded ? seededState : null, identity = amodeus, metadata = {}, submit = confirmed, conflictAt,
} = {}) {
  let state = structuredClone(initialState);
  let revision = Number(state !== null);
  let date = new Date("2026-11-29T16:23:00Z");
  const sha = () => revision.toString(16).padStart(40, "0");
  const requests = [];
  const writes = [];
  const posts = [];
  const reports = [];
  const mockErrors = [];
  t.after(() => assert.deepEqual(mockErrors, []));

  function unexpected(message) {
    // The publisher catches fetch failures, so assert mock failures outside it too.
    mockErrors.push(message);
    throw new Error(message);
  }

  const fetch = async (url, options) => {
    const method = options.method ?? "GET";
    const board = boards.find((name) => url === boardURL(name));
    if (board && method === "GET") {
      requests.push(`board:${board}`);
      if (options.headers || options.body) unexpected("Public board request carried headers or a body");
      const data = listings[board] ?? snapshot([]);
      return data instanceof Response ? data : Response.json(data);
    }

    if ((url === `${stateURL}?ref=${stateBranch}` && method === "GET") ||
        (url === stateURL && method === "PUT")) {
      if (options.headers?.Authorization !== `Bearer ${githubToken}`) unexpected("Missing state authorization");
      requests.push(`state:${method}`);
      if (method === "GET") {
        return state ? Response.json({ type: "file", encoding: "base64", sha: sha(), content: encode(state) }) :
          new Response(null, { status: 404 });
      }

      const payload = JSON.parse(options.body);
      if (payload.branch !== stateBranch) unexpected("State write targeted the wrong branch");
      const next = JSON.parse(Buffer.from(payload.content, "base64").toString("utf8"));
      writes.push({ sha: payload.sha, state: next });
      if (payload.sha !== (state ? sha() : undefined)) unexpected("State write used a stale or missing SHA");
      if (writes.length === conflictAt) {
        return new Response(`conflict details: ${githubToken}`, { status: 409 });
      }
      state = next;
      revision++;
      return Response.json({ content: { sha: sha() } }, { status: revision === 1 ? 201 : 200 });
    }

    if (url.startsWith(discordAPI + "/") && options.headers?.Authorization !== "Bot " + discordToken) {
      unexpected("Incorrect Discord bot authorization");
    }
    if (url === discordAPI + "/users/@me" && method === "GET") {
      requests.push("verify:bot");
      return Response.json(identity);
    }
    for (const [feed, destination] of Object.entries(destinations)) {
      const endpoint = discordAPI + "/channels/" + destination.channelId;
      if (url === endpoint && method === "GET") {
        requests.push("verify:" + feed);
        return Response.json({
          type: 0, id: destination.channelId, guild_id: guildId, permission_overwrites: [jobChannelOverwrite],
          ...(typeof metadata[feed] === "function" ? metadata[feed]() : metadata[feed]),
        });
      }
      if (url === endpoint + "/messages" && method === "POST") {
        requests.push("post:" + feed);
        posts.push({ feed, payload: JSON.parse(options.body), claims: structuredClone(state?.deliveries) });
        return submit(destination, date);
      }
    }
    return unexpected(`Unexpected mocked request: ${method} ${url}`);
  };

  return {
    requests, writes, posts, reports,
    run: (env = liveEnv) => runStudioJobs(env, { fetch, report: (line) => reports.push(line), now: () => date }),
    setTime: (time) => { date = new Date(time); },
    nextDay: () => { date = new Date(date.getTime() + 86_400_000); },
    get state() { return state; },
  };
}

test("preview reads only the curated boards and ranks relevant local and U.S.-remote jobs by career level (task 0020)", async (t) => {
  const mock = publisher(t, { listings: {
    [riot]: snapshot([
      { ...job(riot, 1, "Senior Software Engineer"), absolute_url: "https://www.riotgames.com/en/work-with-us/job/1?gh_jid=1" },
      job(riot, 2, "Gameplay Programmer", "Beverly Hills, CA"),
      job(riot, 3, "Software Engineer Intern", "Remote (United States)"),
      job(riot, 4, "Gameplay Engineer, New Grad", "San Francisco, CA; Santa Monica, CA"),
      job(riot, 5, "Software Engineer", "Remote"),
      job(riot, 6, "Software Engineer", "Remote (Canada)"),
      job(riot, 7, "Software Engineer", "San Francisco, CA"),
      job(riot, 8, "Software Engineer Manager"),
      job(riot, 9, "Character Artist"),
      { ...job(riot, 11, "Software Engineer Interest Form"), internal_job_id: null },
      { ...job(riot, 10, "Software Engineer"), absolute_url: "https://example.invalid/riotgames/jobs/10" },
    ]),
    [naughtyDog]: snapshot([
      job(naughtyDog, 1, "Senior Technical Artist"),
      job(naughtyDog, 2, "Junior Technical Artist", "Culver City, CA"),
    ]),
    [sony]: snapshot([
      job(sony, 1, "Technical Art Intern", "Remote — US"),
    ]),
  } });

  // Credentials alone do not opt into delivery.
  const { STUDIO_JOBS_PUBLISH: _publish, ...previewEnv } = liveEnv;
  assert.equal(await mock.run(previewEnv), true);
  assert.deepEqual(mock.requests, boardReads);
  assert.deepEqual(mock.reports, [
    "Preview · New Studio openings · #software-jobs\n" +
      "• Riot Games — Software Engineer Intern — Remote (United States)\n<https://job-boards.greenhouse.io/riotgames/jobs/3>\n" +
      "• Riot Games — Gameplay Engineer, New Grad — San Francisco, CA; Santa Monica, CA\n<https://job-boards.greenhouse.io/riotgames/jobs/4>\n" +
      "• Riot Games — Gameplay Programmer — Beverly Hills, CA\n<https://job-boards.greenhouse.io/riotgames/jobs/2>\n" +
      "• Riot Games — Senior Software Engineer — Los Angeles, CA\n<https://www.riotgames.com/en/work-with-us/job/1?gh_jid=1>",
    "Preview · New Studio openings · #technical-art-jobs\n" +
      "• Naughty Dog — Junior Technical Artist — Culver City, CA\n<https://job-boards.greenhouse.io/naughtydog/jobs/2>\n" +
      "• Sony Interactive Entertainment — Technical Art Intern — Remote — US\n<https://job-boards.greenhouse.io/sonyinteractiveentertainmentglobal/jobs/1>\n" +
      "• Naughty Dog — Senior Technical Artist — Los Angeles, CA\n<https://job-boards.greenhouse.io/naughtydog/jobs/1>",
  ]);
});

test("preview reports empty boards without accessing state or Discord (task 0020)", async (t) => {
  const mock = publisher(t);
  assert.equal(await mock.run({ STUDIO_JOBS_PUBLISH: "false" }), true);
  assert.deepEqual(mock.requests, boardReads);
  assert.deepEqual(mock.reports, [
    "Preview · #software-jobs: no matching jobs",
    "Preview · #technical-art-jobs: no matching jobs",
  ]);
});

test("live delivery requires the repository's main Actions workflow (task 0020)", async (t) => {
  const mock = publisher(t);
  for (const overrides of [
    { GITHUB_ACTIONS: "false" },
    { GITHUB_REPOSITORY: "test/fork" },
    { GITHUB_REF: "refs/heads/task/0020-studio-job-feeds" },
  ]) {
    await assert.rejects(mock.run({ ...liveEnv, ...overrides }), /require this repository's main workflow/);
  }
  assert.deepEqual(mock.requests, []);
});

test("a live run with no complete boards leaves state and Discord untouched (task 0020)", async (t) => {
  const mock = publisher(t, { listings: {
    [riot]: new Response(githubToken, { status: 503 }),
    [naughtyDog]: new Response("invalid JSON"),
    [sony]: { jobs: [], meta: { total: 1 } },
    [scopely]: new Response(null, { status: 429 }),
    [crystalDynamics]: new Response(null, { status: 503 }),
    [absurdVentures]: new Response(null, { status: 503 }),
  } });
  assert.equal(await mock.run(), false);
  assert.deepEqual(mock.requests, boardReads);
  assert.deepEqual(mock.reports, [
    "Riot Games: Read Greenhouse board returned HTTP 503",
    "Naughty Dog: Read Greenhouse board returned invalid JSON",
    "Sony Interactive Entertainment: incomplete Greenhouse response",
    "Scopely: Read Greenhouse board returned HTTP 429",
    "Crystal Dynamics: Read Greenhouse board returned HTTP 503",
    "Absurd Ventures: Read Greenhouse board returned HTTP 503",
  ]);
});

test("first live run seeds complete boards, including empty ones, and seeds recovered boards before posting their jobs (task 0020)", async (t) => {
  const existing = job(riot, 1, "Software Engineer");
  const reclassified = job(riot, 2, "Recruiter");
  const listings = {
    [riot]: snapshot([existing, reclassified]),
    [naughtyDog]: { jobs: [job(naughtyDog, 1, "Junior Technical Artist")], meta: { total: 2 } },
  };
  const mock = publisher(t, { listings });
  assert.equal(await mock.run(), false);
  assert.deepEqual(mock.state, {
    version: 1,
    baselines: { [riot]: [1, 2], [sony]: [], [scopely]: [], [crystalDynamics]: [], [absurdVentures]: [] },
    deliveries: [],
  });
  assert.equal(mock.writes.length, 1);
  assert.equal(mock.writes[0].sha, undefined);
  assert.deepEqual(mock.requests.slice(boardReads.length), ["verify:bot", "state:GET", "state:PUT"]);
  assert.match(mock.reports.join("\n"), /Naughty Dog: incomplete Greenhouse response/);

  listings[riot] = snapshot([existing, { ...reclassified, title: "Associate Software Engineer" }]);
  listings[naughtyDog] = snapshot([job(naughtyDog, 1, "Junior Technical Artist")]);
  listings[sony] = snapshot([job(sony, 1, "New Grad Software Engineer", "Anaheim, CA")]);
  const requestCount = mock.requests.length;
  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.state.baselines, {
    [riot]: [1, 2], [sony]: [], [scopely]: [], [crystalDynamics]: [], [absurdVentures]: [], [naughtyDog]: [1],
  });
  assert.deepEqual(mock.posts.map(({ feed }) => feed), ["software"]);
  assert.deepEqual(mock.state.deliveries.map(({ keys }) => keys), [[`${sony}:1`]]);
  assert.deepEqual(mock.requests.slice(requestCount), [
    ...boardReads,
    "verify:bot", "state:GET", "state:PUT", "verify:software", "state:PUT", "verify:software", "post:software", "state:PUT",
  ]);
});

test("Amodeus sends one bounded digest per channel with mentions disabled and skips previously sent job IDs (tasks 0020 and 0024)", async (t) => {
  const junior = job(riot, 1, "Junior Software Engineer @everyone https://example.invalid/apply scam.invalid");
  const listings = {
    [riot]: snapshot([
      junior, junior, job(riot, 2, "Senior Software Engineer"),
      job(riot, 3, "Software Engineer"), job(riot, 4, "Gameplay Programmer"),
      job(riot, 5, "Graphics Programmer"), job(riot, 6, "Tools Engineer"),
    ]),
    [naughtyDog]: snapshot([job(naughtyDog, 1, "Junior Technical Artist")]),
  };
  const mock = publisher(t, { listings, seeded: true });
  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.requests.slice(boardReads.length), [
    "verify:bot", "state:GET", "verify:software", "state:PUT", "verify:software", "post:software", "state:PUT",
    "verify:technicalArt", "state:PUT", "verify:technicalArt", "post:technicalArt", "state:PUT",
  ]);
  assert.deepEqual(mock.posts.map(({ feed }) => feed), ["software", "technicalArt"]);
  for (const { feed, payload, claims } of mock.posts) {
    assert.deepEqual(payload.allowed_mentions, { parse: [] });
    assert.ok(payload.content.length <= 2000);
    assert.equal(claims.at(-1).status, "pending");
    assert.equal(claims.at(-1).channelId, destinations[feed].channelId);
  }
  assert.match(mock.posts[0].payload.content, /@everyone/);
  assert.doesNotMatch(mock.posts[0].payload.content, /example\.invalid|scam\.invalid/);
  assert.deepEqual(mock.state.deliveries.map(({ keys, status, messageId }) => ({ keys, status, messageId })), [
    { keys: [1, 3, 4, 5, 6].map((id) => `${riot}:${id}`), status: "sent", messageId },
    { keys: [`${naughtyDog}:1`], status: "sent", messageId },
  ]);

  // A title change keeps the same identity, and the job left out of the first digest stays eligible.
  listings[riot].jobs[0] = { ...junior, title: "Gameplay Engineer Intern" };
  assert.equal(await mock.run({ ...liveEnv, GITHUB_EVENT_NAME: "workflow_dispatch" }), true);
  assert.equal(mock.posts.length, 2, "manual rerun cannot send a second digest that day");
  mock.nextDay();
  assert.equal(await mock.run(), true);
  assert.equal(mock.posts.length, 3);
  assert.deepEqual(mock.state.deliveries.at(-1).keys, [`${riot}:2`]);
  const requestCount = mock.requests.length;
  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.requests.slice(requestCount), [...boardReads, "verify:bot", "state:GET"]);
});

test("one daily digest uses the UTC date Discord delivered it (task 0020)", async (t) => {
  const listings = { [riot]: snapshot([job(riot, 1, "Gameplay Engineer")]) };
  const mock = publisher(t, { listings, seeded: true, submit: (destination, date) =>
    confirmed(destination, new Date(date.getTime() + 86_400_000)) });
  assert.equal(await mock.run(), true);
  assert.equal(mock.state.deliveries[0].deliveredAt.slice(0, 10), "2026-11-30");
  mock.nextDay();
  listings[riot].jobs.push(job(riot, 2, "Associate Software Engineer"));
  listings[riot].meta.total++;
  assert.equal(await mock.run(), true);
  assert.equal(mock.posts.length, 1);
});

test("reposted job variations share one opening while a new eligible location can qualify (task 0020)", async (t) => {
  const listings = { [sony]: snapshot([
    { ...job(sony, 1, "Application Security Engineer", "Remote"), internal_job_id: 10 },
    { ...job(sony, 2, "Gameplay Engineer", "Remote - US"), internal_job_id: 20 },
    { ...job(sony, 3, "Gameplay Engineer", "Santa Monica, CA"), internal_job_id: 20 },
  ]) };
  const mock = publisher(t, { listings, seeded: true });
  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.state.deliveries[0].keys, [sony + ":20"]);
  assert.match(mock.posts[0].payload.content, /jobs\/2>/);
  listings[sony] = snapshot([
    { ...job(sony, 4, "Application Security Engineer", "Remote — United States"), internal_job_id: 10 },
    { ...job(sony, 5, "Gameplay Engineer", "Santa Monica, CA"), internal_job_id: 20 },
  ]);
  mock.nextDay();
  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.state.deliveries[1].keys, [sony + ":10"]);
  assert.match(mock.posts[1].payload.content, /jobs\/4>/);
});

test("live delivery requires the Amodeus token before any request (task 0024)", async (t) => {
  const mock = publisher(t);
  const { DISCORD_BOT_TOKEN: _token, ...missingToken } = liveEnv;
  await assert.rejects(mock.run(missingToken), /DISCORD_BOT_TOKEN/);
  assert.deepEqual(mock.requests, []);
});

test("a token for a different Discord identity cannot reach the ledger or job channels (task 0024)", async (t) => {
  for (const [description, identity] of [
    ["another bot named Amodeus", { id: otherId, bot: true, username: "Amodeus" }],
    ["account without the bot flag", { id: amodeusId, bot: false }],
  ]) {
    await t.test(description, async (t) => {
      const mock = publisher(t, {
        identity, seeded: true, listings: { [riot]: snapshot([job(riot, 1, "Gameplay Engineer")]) },
      });
      await assert.rejects(mock.run(), /Discord token does not belong to Amodeus/);
      assert.deepEqual(mock.requests, [...boardReads, "verify:bot"]);
      assert.deepEqual(mock.state, seededState);
    });
  }
});

test("only the pinned Studio text channel with Amodeus's member permissions can claim jobs (task 0024)", async (t) => {
  const destinationError = /does not match the configured Studio destination/;
  const permissionError = /requires View Channel and Send Messages/;
  for (const [description, metadata, error, overrides] of [
    ["wrong guild", { guild_id: otherId }, destinationError],
    ["wrong channel", { id: technicalArt.channelId }, destinationError],
    ["wrong channel type", { type: 2 }, destinationError],
    ["former channel setting cannot override the pinned channel", { id: technicalArt.channelId }, destinationError, {
      STUDIO_JOBS_SOFTWARE_CHANNEL_ID: technicalArt.channelId,
    }],
    ["missing overwrite", { permission_overwrites: [] }, permissionError],
    ["overwrite for another member", { permission_overwrites: [{ ...jobChannelOverwrite, id: otherId }] }, permissionError],
    ["role overwrite", { permission_overwrites: [{ ...jobChannelOverwrite, type: 0 }] }, permissionError],
    ["missing View Channel", { permission_overwrites: [{ ...jobChannelOverwrite, allow: "2048" }] }, permissionError],
    ["missing Send Messages", { permission_overwrites: [{ ...jobChannelOverwrite, allow: "1024" }] }, permissionError],
    ["explicitly denied Send Messages", { permission_overwrites: [{ ...jobChannelOverwrite, deny: "2048" }] }, permissionError],
  ]) {
    await t.test(description, async (t) => {
      const mock = publisher(t, {
        seeded: true,
        listings: { [riot]: snapshot([job(riot, 1, "Gameplay Engineer")]) },
        metadata: { software: metadata },
      });
      assert.equal(await mock.run({ ...liveEnv, ...overrides }), false);
      assert.deepEqual(mock.requests.slice(boardReads.length), ["verify:bot", "state:GET", "verify:software"]);
      assert.deepEqual(mock.state, seededState);
      assert.match(mock.reports.join("\n"), error);
    });
  }
});

test("losing Amodeus's channel permissions after the claim releases the unsent digest (task 0024)", async (t) => {
  let checks = 0;
  const mock = publisher(t, {
    seeded: true,
    listings: { [riot]: snapshot([job(riot, 1, "Gameplay Engineer")]) },
    metadata: { software: () => ({ permission_overwrites: ++checks === 1 ? [jobChannelOverwrite] : [] }) },
  });
  assert.equal(await mock.run(), false);
  assert.deepEqual(mock.requests.slice(boardReads.length), [
    "verify:bot", "state:GET", "verify:software", "state:PUT", "verify:software", "state:PUT",
  ]);
  assert.deepEqual(mock.state, seededState);
  assert.deepEqual(mock.posts, []);
});

test("an unconfirmed Discord submission stays pending and never replays the claimed jobs (tasks 0020 and 0024)", async (t) => {
  for (const [description, submit, receipt] of [
    ["transport lost after the request", () => { throw new Error("connection reset with " + discordToken + githubToken); }],
    ["response came from a different channel", () => confirmed(technicalArt), {
      deliveredChannelId: technicalArt.channelId,
    }],
    ["response named a different author", (destination, date) => confirmed(destination, date, {
      author: { id: otherId, bot: true },
    }), {}],
    ["response did not identify the author as a bot", (destination, date) => confirmed(destination, date, {
      author: { id: amodeusId, bot: false },
    }), {}],
    ["response was authored through a webhook", (destination, date) => confirmed(destination, date, {
      webhook_id: otherId,
    }), {}],
    ["HTTP error contains a secret", () => new Response(discordToken, { status: 502 })],
  ]) {
    await t.test(description, async (t) => {
      const mock = publisher(t, {
        seeded: true, submit, listings: { [riot]: snapshot([job(riot, 1, "Gameplay Engineer")]) },
      });
      assert.equal(await mock.run(), false);
      const expected = ["verify:bot", "state:GET", "verify:software", "state:PUT", "verify:software", "post:software"];
      if (receipt) expected.push("state:PUT");
      assert.deepEqual(mock.requests.slice(boardReads.length), expected);
      assert.equal(mock.state.deliveries.length, 1);
      const [claim] = mock.state.deliveries;
      assert.deepEqual(claim.keys, [`${riot}:1`]);
      assert.equal(claim.status, "pending");
      assert.equal(claim.messageId, receipt ? messageId : undefined);
      assert.equal(claim.deliveredChannelId, receipt?.deliveredChannelId);
      if (receipt && !receipt.deliveredChannelId) {
        assert.match(mock.reports.join("\n"), /Discord did not confirm Amodeus as the sender/);
      }
      assert.match(mock.reports.join("\n"), /claim remains pending/);
      assert.ok(!mock.reports.join("\n").includes(discordToken));
      assert.ok(!mock.reports.join("\n").includes(githubToken));

      const requestCount = mock.requests.length;
      mock.nextDay();
      await mock.run();
      assert.deepEqual(mock.requests.slice(requestCount), [...boardReads, "verify:bot", "state:GET"]);
      assert.deepEqual(mock.state.deliveries, [claim]);
      assert.match(mock.reports.join("\n"), /pending digest\(s\) require manual reconciliation/);
    });
  }
});

test("a state SHA conflict blocks an unclaimed send and preserves a claim if confirmation conflicts (task 0020)", async (t) => {
  for (const [description, conflictAt] of [["claim conflict", 1], ["confirmation conflict", 2]]) {
    await t.test(description, async (t) => {
      const mock = publisher(t, {
        seeded: true, conflictAt, listings: { [riot]: snapshot([job(riot, 1, "Gameplay Engineer")]) },
      });
      await assert.rejects(mock.run(), { message: "Write Studio jobs state returned HTTP 409" });
      assert.equal(mock.writes.length, conflictAt);
      assert.equal(mock.writes[0].sha, "1".padStart(40, "0"));
      if (conflictAt === 1) {
        assert.deepEqual(mock.requests.slice(boardReads.length), ["verify:bot", "state:GET", "verify:software", "state:PUT"]);
        assert.deepEqual(mock.state.deliveries, []);
      } else {
        assert.deepEqual(mock.requests.slice(boardReads.length), ["verify:bot", "state:GET", "verify:software", "state:PUT", "verify:software", "post:software", "state:PUT"]);
        assert.equal(mock.writes[1].sha, "2".padStart(40, "0"));
        assert.equal(mock.state.deliveries[0].status, "pending");
        await mock.run();
        assert.equal(mock.posts.length, 1);
        assert.equal(mock.writes.length, 2);
      }
    });
  }
});

test("current-openings preview ranks expanded roles and shows only verified application links from approved locations (task 0023)", async (t) => {
  const mock = publisher(t, { listings: {
    [scopely]: snapshot([
      { ...job(scopely, 1, "Senior Data Scientist", "US - Culver City, CA"),
        absolute_url: "https://job-boards.greenhouse.io/scopely/jobs/1?gh_jid=1" },
      job(scopely, 2, "Data Science Intern", "US - Irvine, CA"),
      job(scopely, 3, "Pipeline Tools Engineer", "US - San Francisco, CA"),
      job(scopely, 4, "Junior Data Scientist", "Remote/Flexible"),
      job(scopely, 5, "Junior Data Scientist", "Remote/Flexible - Canada"),
      { ...job(scopely, 6, "Data Science Intern", "US - Culver City, CA"),
        absolute_url: "https://job-boards.greenhouse.io/scopely/jobs/6?gh_jid=7" },
      { ...job(scopely, 7, "Data Science Intern", "US - Culver City, CA"),
        absolute_url: "https://job-boards.greenhouse.io/absurdventures/jobs/7?gh_jid=7" },
      job(scopely, 8, "Junior Technical Game Designer", "US - United States"),
    ]),
    [crystalDynamics]: snapshot([
      { ...job(crystalDynamics, 1, "Associate Pipeline Tools Engineer", "Remote/Flexible - United States"),
        absolute_url: "https://boards.greenhouse.io/crystaldynamics/jobs/1?gh_jid=1" },
      job(crystalDynamics, 2, "Game Designer, Technical", "Remote/Flexible - US"),
      job(crystalDynamics, 3, "Technical Game Designer", "Santa Monica"),
      job(crystalDynamics, 4, "Data Scientist Manager", "Remote/Flexible - United States"),
      job(crystalDynamics, 5, "Technical Game Designer", "US - Culver City, CA"),
    ]),
    [absurdVentures]: snapshot([
      job(absurdVentures, 1, "Senior VFX Artist", "Santa Monica"),
      job(absurdVentures, 2, "VFX Intern", "Santa Monica"),
      job(absurdVentures, 3, "Junior Technical Game Designer", "Santa Monica"),
      job(absurdVentures, 4, "Game Designer", "Santa Monica"),
      job(absurdVentures, 5, "VFX Artist - Animated Series", "Santa Monica"),
      job(absurdVentures, 6, "Visual Effects Artist - Feature Film", "Santa Monica"),
    ]),
  } });

  assert.equal(await mock.run({ STUDIO_JOBS_CURRENT_OPENINGS: "true" }), true);
  assert.deepEqual(mock.requests, boardReads);
  assert.deepEqual(mock.writes, []);
  assert.deepEqual(mock.posts, []);
  assert.deepEqual(mock.reports, [
    "Preview · Currently open in Studio · #software-jobs\n" +
      "• Scopely — Data Science Intern — US - Irvine, CA\n<https://job-boards.greenhouse.io/scopely/jobs/2>\n" +
      "• Crystal Dynamics — Associate Pipeline Tools Engineer — Remote/Flexible - United States\n" +
      "<https://boards.greenhouse.io/crystaldynamics/jobs/1>\n" +
      "• Scopely — Senior Data Scientist — US - Culver City, CA\n<https://job-boards.greenhouse.io/scopely/jobs/1>",
    "Preview · Currently open in Studio · #technical-art-jobs\n" +
      "• Absurd Ventures — VFX Intern — Santa Monica\n<https://job-boards.greenhouse.io/absurdventures/jobs/2>\n" +
      "• Absurd Ventures — Junior Technical Game Designer — Santa Monica\n<https://job-boards.greenhouse.io/absurdventures/jobs/3>\n" +
      "• Crystal Dynamics — Game Designer, Technical — Remote/Flexible - US\n<https://job-boards.greenhouse.io/crystaldynamics/jobs/2>\n" +
      "• Absurd Ventures — Senior VFX Artist — Santa Monica\n<https://job-boards.greenhouse.io/absurdventures/jobs/1>",
  ]);
});

test("only a manual workflow dispatch can publish current openings (task 0023)", async (t) => {
  const mock = publisher(t);
  for (const event of ["schedule", "push", undefined]) {
    await assert.rejects(mock.run({ ...currentEnv, GITHUB_EVENT_NAME: event }), /requires a manually dispatched workflow/);
  }
  assert.deepEqual(mock.requests, []);
});

test("current openings wait for all boards before touching state and include the recovered board on retry (task 0023)", async (t) => {
  const listings = {
    [scopely]: snapshot([job(scopely, 1, "Data Science Intern", "US - Culver City, CA")]),
    [absurdVentures]: new Response(null, { status: 503 }),
  };
  const mock = publisher(t, { listings, initialState: legacyState });

  assert.equal(await mock.run(currentEnv), false);
  assert.deepEqual(mock.requests, boardReads);
  assert.deepEqual(mock.state, legacyState);
  assert.match(mock.reports.join("\n"), /Absurd Ventures: Read Greenhouse board returned HTTP 503/);
  assert.match(mock.reports.join("\n"), /current-openings edition requires a complete snapshot/);

  listings[absurdVentures] = snapshot([job(absurdVentures, 1, "VFX Intern", "Santa Monica")]);
  assert.equal(await mock.run(currentEnv), true);
  assert.deepEqual(mock.state.baselines, {
    ...legacyState.baselines, [scopely]: [1], [crystalDynamics]: [], [absurdVentures]: [1],
  });
  assert.deepEqual(mock.state.deliveries.slice(0, 1), legacyState.deliveries);
  assert.deepEqual(mock.posts.map(({ feed, payload, claims }) => {
    const { keys, status, edition } = claims.at(-1);
    assert.match(payload.content, /^Currently open in Studio/);
    return { feed, keys, status, edition };
  }), [
    { feed: "software", keys: [scopely + ":1"], status: "pending", edition: "current-openings" },
    { feed: "technicalArt", keys: [absurdVentures + ":1"], status: "pending", edition: "current-openings" },
  ]);
  assert.ok(mock.state.deliveries.every(({ status }) => status === "sent"));
});

test("scheduled and current digests share old receipts and daily limits while each channel gets its own kickoff (task 0023)", async (t) => {
  const softwareListings = [
    { ...job(riot, 11, "Associate Software Engineer"), internal_job_id: 1 },
    job(riot, 2, "Software Engineer"),
    job(riot, 3, "Gameplay Engineer"),
  ];
  const artListings = [
    job(scopely, 1, "Senior VFX Artist"),
    ...[2, 3, 4, 5, 6, 7].map((id) => job(scopely, id, "VFX Intern")),
  ];
  const listings = {
    [riot]: snapshot(softwareListings.slice()),
    [scopely]: snapshot(artListings.slice(0, 6)),
  };
  const mock = publisher(t, { listings, initialState: legacyState });

  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.state.baselines, {
    ...legacyState.baselines, [scopely]: [1, 2, 3, 4, 5, 6], [crystalDynamics]: [], [absurdVentures]: [],
  });
  assert.deepEqual(mock.state.deliveries.slice(0, 1), legacyState.deliveries);
  assert.deepEqual(mock.posts.map(({ feed }) => feed), ["software"]);

  assert.equal(await mock.run(currentEnv), true);
  assert.deepEqual(mock.posts.map(({ feed }) => feed), ["software", "technicalArt"]);
  assert.ok(mock.reports.includes("#software-jobs: daily digest already sent"));
  assert.equal(mock.posts[1].payload.content.match(/^• /gm).length, 5);
  assert.ok(mock.posts[1].payload.content.length <= 2000);

  const fourth = job(riot, 4, "Data Science Intern");
  listings[riot] = snapshot([...softwareListings, fourth]);
  listings[scopely] = snapshot(artListings);
  assert.equal(await mock.run(), true);
  assert.equal(mock.posts.length, 2);
  assert.ok(mock.reports.includes("#technical-art-jobs: daily digest already sent"));

  mock.nextDay();
  assert.equal(await mock.run(currentEnv), true);
  assert.deepEqual(mock.posts.map(({ feed }) => feed), ["software", "technicalArt", "software"]);
  assert.ok(mock.reports.includes("#technical-art-jobs: current-openings digest already sent"));

  const fifth = job(riot, 5, "Gameplay Engineer");
  const repostedFourth = { ...job(riot, 14, fourth.title), internal_job_id: fourth.internal_job_id };
  listings[riot] = snapshot([...softwareListings, repostedFourth, fifth]);
  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.posts.map(({ feed }) => feed), ["software", "technicalArt", "software", "technicalArt"]);

  mock.nextDay();
  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.state.deliveries.slice(1).map(({ feed, keys, edition, status }) => ({ feed, keys, edition, status })), [
    { feed: "software", keys: [riot + ":3"], edition: undefined, status: "sent" },
    { feed: "technicalArt", keys: [2, 3, 4, 5, 6].map((id) => scopely + ":" + id), edition: "current-openings", status: "sent" },
    { feed: "software", keys: [riot + ":4", riot + ":2"], edition: "current-openings", status: "sent" },
    { feed: "technicalArt", keys: [scopely + ":7"], edition: undefined, status: "sent" },
    { feed: "software", keys: [riot + ":5"], edition: undefined, status: "sent" },
  ]);
  const requestCount = mock.requests.length;
  assert.equal(await mock.run(currentEnv), true);
  assert.deepEqual(mock.requests.slice(requestCount), [...boardReads, "verify:bot", "state:GET"]);
});

test("an unconfirmed kickoff pauses only its channel across days and modes (task 0023)", async (t) => {
  const listings = {
    [riot]: snapshot([job(riot, 1, "Software Engineer")]),
    [absurdVentures]: snapshot([job(absurdVentures, 1, "VFX Intern", "Santa Monica")]),
  };
  const mock = publisher(t, {
    listings,
    seeded: true,
    submit: (destination, date) => destination === software
      ? new Response(null, { status: 502 }) : confirmed(destination, date),
  });

  assert.equal(await mock.run(currentEnv), false);
  assert.deepEqual(mock.posts.map(({ feed }) => feed), ["software", "technicalArt"]);
  const [pending, sent] = mock.state.deliveries;
  assert.equal(pending.status, "pending");
  assert.equal(pending.edition, "current-openings");
  assert.equal(sent.status, "sent");
  assert.equal(sent.edition, "current-openings");

  mock.nextDay();
  listings[riot] = snapshot([...listings[riot].jobs, job(riot, 2, "Data Scientist")]);
  listings[absurdVentures] = snapshot([...listings[absurdVentures].jobs, job(absurdVentures, 2, "VFX Artist", "Santa Monica")]);
  const requestCount = mock.requests.length;
  assert.equal(await mock.run(currentEnv), false);
  assert.deepEqual(mock.requests.slice(requestCount), [...boardReads, "verify:bot", "state:GET"]);
  assert.equal(await mock.run(), false);
  assert.deepEqual(mock.posts.map(({ feed }) => feed), ["software", "technicalArt", "technicalArt"]);
  assert.deepEqual(mock.state.deliveries.slice(0, 2), [pending, sent]);
  assert.deepEqual(mock.state.deliveries[2].keys, [absurdVentures + ":2"]);
});

test("a withdrawn kickoff can be replaced once after the daily cap in its own channel (task 0024)", async (t) => {
  const softwareJobs = [
    job(riot, 1, "Software Engineer"),
    job(riot, 2, "Gameplay Engineer"),
  ];
  const artJobs = [
    job(absurdVentures, 1, "VFX Intern", "Santa Monica"),
    job(absurdVentures, 2, "VFX Artist", "Santa Monica"),
  ];
  const deliveredAt = "2026-11-29T15:00:01.000Z";
  const original = {
    edition: "current-openings", status: "sent",
    claimedAt: "2026-11-29T15:00:00.000Z", deliveredAt,
  };
  const withdrawn = {
    ...original, feed: "software", channelId: software.channelId, keys: [riot + ":1"],
    messageId: "1577023743870636167", withdrawnAt: "2026-11-29T16:00:00.000Z",
  };
  const surviving = {
    ...original, feed: "technicalArt", channelId: technicalArt.channelId, keys: [absurdVentures + ":1"],
    messageId: "666666666666666666",
  };
  const regular = {
    ...legacyState.deliveries[0], keys: [riot + ":2"],
  };
  const initialState = { ...seededState, deliveries: [regular, withdrawn, surviving] };
  const mock = publisher(t, {
    initialState,
    listings: { [riot]: snapshot(softwareJobs), [absurdVentures]: snapshot(artJobs) },
  });

  // The withdrawn receipt still occupies its UTC date's slot.
  assert.equal(await mock.run(currentEnv), true);
  assert.ok(mock.reports.includes("#software-jobs: daily digest already sent"));
  assert.deepEqual(mock.posts, []);
  assert.deepEqual(mock.writes, []);

  mock.nextDay();
  let requestCount = mock.requests.length;
  assert.equal(await mock.run(currentEnv), true);
  assert.deepEqual(mock.requests.slice(requestCount), [
    ...boardReads, "verify:bot", "state:GET",
    "verify:software", "state:PUT", "verify:software", "post:software", "state:PUT",
  ]);
  assert.deepEqual(mock.posts.map(({ feed }) => feed), ["software"]);
  assert.deepEqual(mock.posts[0].payload.allowed_mentions, { parse: [] });
  assert.deepEqual(mock.state.deliveries, [
    ...initialState.deliveries,
    {
      feed: "software", keys: [riot + ":1"], channelId: software.channelId, edition: "current-openings",
      claimedAt: "2026-11-30T16:23:00.000Z", status: "sent", messageId, deliveredAt: "2026-11-30T16:23:00.000Z",
    },
  ]);

  // The next UTC day rules out the daily cap as the reason the replacement cannot replay.
  mock.nextDay();
  requestCount = mock.requests.length;
  assert.equal(await mock.run(currentEnv), true);
  assert.deepEqual(mock.requests.slice(requestCount), [...boardReads, "verify:bot", "state:GET"]);
  assert.equal(mock.writes.length, 2);
});

test("a later Amodeus receipt cannot be withdrawn to reopen the edition again (task 0024)", async (t) => {
  const mock = publisher(t, {
    initialState: { ...seededState, deliveries: [{
      ...legacyState.deliveries[0], edition: "current-openings", withdrawnAt: "2026-11-28T16:30:00.000Z",
    }] },
    listings: { [riot]: snapshot([job(riot, 1, "Software Engineer")]) },
  });

  await assert.rejects(mock.run(currentEnv), /Invalid Studio jobs state file/);
  assert.deepEqual(mock.writes, []);
  assert.deepEqual(mock.posts, []);
});

test("regular digests still deduplicate jobs from a withdrawn kickoff (task 0024)", async (t) => {
  const withdrawn = {
    ...legacyState.deliveries[0], messageId: "1577023743870636167",
    edition: "current-openings", withdrawnAt: "2026-11-28T16:30:00.000Z",
  };
  const mock = publisher(t, {
    initialState: { ...seededState, deliveries: [withdrawn] },
    listings: { [riot]: snapshot([job(riot, 1, "Software Engineer"), job(riot, 2, "Gameplay Engineer")]) },
  });

  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.posts.map(({ claims }) => claims.at(-1).keys), [[riot + ":2"]]);
  assert.deepEqual(mock.state.deliveries[0], withdrawn);
});

test("scheduled digests reach both channels only from 5 a.m. to noon Pacific in winter and summer (task 0025)", async (t) => {
  const listings = {
    [riot]: snapshot([job(riot, 1, "Software Engineer")]),
    [naughtyDog]: snapshot([job(naughtyDog, 1, "Junior Technical Artist")]),
  };
  for (const [season, date, beforeStart, start, beforeNoon, noon] of [
    ["winter", "2026-01-15", "12:59:59.999", "13:00:00", "19:59:59.999", "20:00:00"],
    ["summer", "2026-07-15", "11:59:59.999", "12:00:00", "18:59:59.999", "19:00:00"],
  ]) {
    for (const [pacificTime, utcTime, canPost] of [
      ["4:59:59.999 a.m.", beforeStart, false],
      ["5 a.m.", start, true],
      ["11:59:59.999 a.m.", beforeNoon, true],
      ["noon", noon, false],
    ]) {
      await t.test(`${season} at ${pacificTime}`, async (t) => {
        const mock = publisher(t, { listings, seeded: true });
        mock.setTime(`${date}T${utcTime}Z`);

        assert.equal(await mock.run(), true);
        assert.deepEqual(mock.posts.map(({ feed }) => feed), canPost ? ["software", "technicalArt"] : []);
        if (!canPost) {
          assert.deepEqual(mock.requests, []);
          assert.match(mock.reports.join("\n"), /outside the .* Pacific posting window/);
        }
      });
    }
  }
});

test("manual dispatch posts off-hours and its daily cap resets at UTC midnight (task 0025)", async (t) => {
  const manualEnv = { ...liveEnv, GITHUB_EVENT_NAME: "workflow_dispatch" };
  const first = job(riot, 1, "Software Engineer");
  const second = job(riot, 2, "Gameplay Programmer");
  const listings = { [riot]: snapshot([first]) };
  const mock = publisher(t, { listings, seeded: true });

  mock.setTime("2026-07-15T23:00:00Z"); // 4 p.m. Pacific
  assert.equal(await mock.run(manualEnv), true);
  assert.equal(mock.posts.length, 1);

  listings[riot] = snapshot([first, second]);
  mock.setTime("2026-07-15T23:59:59.999Z");
  assert.equal(await mock.run(manualEnv), true);
  assert.equal(mock.posts.length, 1);
  assert.ok(mock.reports.includes("#software-jobs: daily digest already sent"));

  mock.setTime("2026-07-16T00:00:00Z"); // Still July 15 in Pacific time.
  assert.equal(await mock.run(manualEnv), true);
  assert.equal(mock.posts.length, 2);
  assert.deepEqual(mock.state.deliveries.map(({ keys }) => keys), [[riot + ":1"], [riot + ":2"]]);
});

test("a scheduled digest delayed until noon releases its claim and can post the next morning (task 0025)", async (t) => {
  let preflights = 0;
  const mock = publisher(t, {
    seeded: true,
    listings: { [riot]: snapshot([job(riot, 1, "Software Engineer")]) },
    metadata: { software: () => {
      // Cross noon during the destination check after the pending claim is saved.
      if (++preflights === 2) mock.setTime("2026-07-15T19:00:00Z");
    } },
  });

  mock.setTime("2026-07-15T18:59:59.999Z");
  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.posts, []);
  assert.deepEqual(mock.writes.map(({ state }) => state.deliveries.map(({ status }) => status)), [["pending"], []]);
  assert.deepEqual(mock.state, seededState);

  mock.setTime("2026-07-16T12:00:00Z");
  assert.equal(await mock.run(), true);
  assert.deepEqual(mock.posts.map(({ feed }) => feed), ["software"]);
  assert.deepEqual(mock.state.deliveries.map(({ keys, status }) => ({ keys, status })), [
    { keys: [riot + ":1"], status: "sent" },
  ]);
});
