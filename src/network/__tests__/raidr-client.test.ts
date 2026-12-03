import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MockNetworkClient } from "@sudobility/di/mocks";
import { createRaidrClient, RaidrClient } from "../raidr-client";

const BASE_URL = "https://api.raidr.test";
const KEY = "write-key";

describe("RaidrClient", () => {
  let client: RaidrClient;
  let network: MockNetworkClient;

  beforeEach(() => {
    network = new MockNetworkClient();
    client = createRaidrClient(network, `${BASE_URL}/`);
  });

  afterEach(() => {
    network.reset();
  });

  it("GETs the catalog with query params and no api key", async () => {
    const url = `${BASE_URL}/api/v1/manifests?q=example&limit=10&offset=20`;
    network.setMockResponse(url, { data: { success: true, data: [] } }, "GET");
    await client.getManifests({ q: "example", limit: 10, offset: 20 });
    const call = network.getRequests().at(-1)!;
    expect(call.url).toBe(url);
    expect(call.options?.headers?.["X-API-Key"]).toBeUndefined();
  });

  it("PUTs with the api key header", async () => {
    const url = `${BASE_URL}/api/v1/skills/api.example.com`;
    network.setMockResponse(url, { data: { success: true } }, "PUT");
    await client.upsertSkill(KEY, "api.example.com", {
      name: "x",
      markdown: "y",
    });
    const call = network.getRequests().at(-1)!;
    expect(call.method).toBe("PUT");
    expect(call.options?.headers?.["X-API-Key"]).toBe(KEY);
    expect(JSON.parse(call.body as string)).toEqual({
      name: "x",
      markdown: "y",
    });
  });

  it("encodes the origin in site paths", async () => {
    const url = `${BASE_URL}/api/v1/sites/https%3A%2F%2Fwww.example.com`;
    network.setMockResponse(url, { data: { success: true } }, "GET");
    await client.getSite("https://www.example.com");
    expect(network.getRequests().at(-1)!.url).toBe(url);
  });

  it("builds documentation urls without a request", () => {
    expect(client.skillMarkdownUrl("api.example.com")).toBe(
      `${BASE_URL}/api/v1/skills/api.example.com/SKILL.md`,
    );
    expect(client.utcpProxyUrl("api.example.com")).toBe(
      `${BASE_URL}/utcp/api.example.com`,
    );
    expect(network.getRequests()).toHaveLength(0);
  });
});

describe("RaidrClient manifest auth", () => {
  it("fetches the public summary without credentials", async () => {
    const network = new MockNetworkClient();
    const client = createRaidrClient(network, BASE_URL);
    const url = `${BASE_URL}/api/v1/manifests/api.example.com/summary`;
    network.setMockResponse(url, { data: { success: true } }, "GET");
    await client.getManifestSummary("api.example.com");
    const call = network.getRequests().at(-1)!;
    expect(call.url).toBe(url);
    expect(call.options?.headers?.["X-API-Key"]).toBeUndefined();
  });

  it("sends an entity API key on the full manifest when given one", async () => {
    const network = new MockNetworkClient();
    const client = createRaidrClient(network, BASE_URL);
    const url = `${BASE_URL}/api/v1/manifests/api.example.com`;
    network.setMockResponse(url, { data: { success: true } }, "GET");
    await client.getManifest("api.example.com", "raidr_abc");
    expect(network.getRequests().at(-1)!.options?.headers?.["X-API-Key"]).toBe(
      "raidr_abc",
    );
    await client.getManifest("api.example.com");
    expect(
      network.getRequests().at(-1)!.options?.headers?.["X-API-Key"],
    ).toBeUndefined();
  });
});

describe("RaidrClient crawl queue and site associations", () => {
  it("reads a site's API manifests and skills with the origin encoded", async () => {
    const network = new MockNetworkClient();
    const client = createRaidrClient(network, BASE_URL);
    const apiManifests = `${BASE_URL}/api/v1/sites/https%3A%2F%2Fsuno.com/manifests`;
    const skills = `${BASE_URL}/api/v1/sites/https%3A%2F%2Fsuno.com/skills`;
    network.setMockResponse(apiManifests, { data: { success: true, data: [] } }, "GET");
    network.setMockResponse(
      skills,
      { data: { success: true, data: [] } },
      "GET",
    );
    await client.getSiteManifests("https://suno.com");
    expect(network.getRequests().at(-1)!.url).toBe(apiManifests);
    await client.getSiteSkills("https://suno.com");
    expect(network.getRequests().at(-1)!.url).toBe(skills);
  });

  it("lists the queue publicly and enqueues with the write key", async () => {
    const network = new MockNetworkClient();
    const client = createRaidrClient(network, BASE_URL);
    const list = `${BASE_URL}/api/v1/crawl-jobs?status=queued&limit=5`;
    network.setMockResponse(list, { data: { success: true, data: [] } }, "GET");
    await client.getCrawlJobs({ status: "queued", limit: 5 });
    expect(
      network.getRequests().at(-1)!.options?.headers?.["X-API-Key"],
    ).toBeUndefined();

    const post = `${BASE_URL}/api/v1/crawl-jobs`;
    network.setMockResponse(
      post,
      { data: { success: true, data: [] } },
      "POST",
    );
    await client.enqueueCrawlJobs(KEY, {
      origins: ["https://suno.com"],
      force: true,
    });
    const call = network.getRequests().at(-1)!;
    expect(call.method).toBe("POST");
    expect(call.options?.headers?.["X-API-Key"]).toBe(KEY);
    expect(JSON.parse(call.body as string)).toEqual({
      origins: ["https://suno.com"],
      force: true,
    });
  });
});

describe("RaidrClient API docs", () => {
  it("reads docs with an optional entity key and executes with a POST body", async () => {
    const network = new MockNetworkClient();
    const client = createRaidrClient(network, BASE_URL);
    const summary = `${BASE_URL}/api/v1/apis/api.example.com/summary`;
    network.setMockResponse(summary, { data: { success: true } }, "GET");
    await client.getApiSummary("api.example.com");
    expect(
      network.getRequests().at(-1)!.options?.headers?.["X-API-Key"],
    ).toBeUndefined();

    const full = `${BASE_URL}/api/v1/apis/api.example.com`;
    network.setMockResponse(full, { data: { success: true } }, "GET");
    await client.getApiDoc("api.example.com", "raidr_key");
    expect(network.getRequests().at(-1)!.options?.headers?.["X-API-Key"]).toBe(
      "raidr_key",
    );

    const exec = `${BASE_URL}/api/v1/apis/api.example.com/execute`;
    network.setMockResponse(exec, { data: { success: true } }, "POST");
    await client.executeApi("api.example.com", {
      endpointId: "GET /v1/x",
      params: { a: 1 },
      userToken: "t",
    });
    const call = network.getRequests().at(-1)!;
    expect(call.method).toBe("POST");
    expect(JSON.parse(call.body as string)).toEqual({
      endpointId: "GET /v1/x",
      params: { a: 1 },
      userToken: "t",
    });
  });

  it("routes a free-text request with a POST body and entity key", async () => {
    const network = new MockNetworkClient();
    const client = createRaidrClient(network, BASE_URL);
    const url = `${BASE_URL}/api/v1/route`;
    network.setMockResponse(url, { data: { success: true } }, "POST");
    await client.route(
      { query: "make an image", originHints: ["example.com"], limit: 5 },
      "raidr_key",
    );
    const call = network.getRequests().at(-1)!;
    expect(call.url).toBe(url);
    expect(call.method).toBe("POST");
    expect(call.options?.headers?.["X-API-Key"]).toBe("raidr_key");
    expect(JSON.parse(call.body as string)).toEqual({
      query: "make an image",
      originHints: ["example.com"],
      limit: 5,
    });

    await client.route({ query: "make an image" });
    expect(
      network.getRequests().at(-1)!.options?.headers?.["X-API-Key"],
    ).toBeUndefined();
  });

  it("looks a skill up by slug", async () => {
    const network = new MockNetworkClient();
    const client = createRaidrClient(network, BASE_URL);
    const url = `${BASE_URL}/api/v1/skills/by-name/api-example-com`;
    network.setMockResponse(url, { data: { success: true } }, "GET");
    await client.getSkillByName("api-example-com");
    expect(network.getRequests().at(-1)!.url).toBe(url);
  });
});

describe("RaidrClient API flow", () => {
  it("reads one host's flow links", async () => {
    const network = new MockNetworkClient();
    const client = createRaidrClient(network, BASE_URL);
    const url = `${BASE_URL}/api/v1/apis/api.example.com/flow`;
    network.setMockResponse(
      url,
      {
        data: {
          success: true,
          data: { apiHost: "api.example.com", links: [], external: [] },
        },
      },
      "GET",
    );
    await client.getApiFlow("api.example.com");
    expect(network.getRequests().at(-1)!.url).toBe(url);
  });
});
