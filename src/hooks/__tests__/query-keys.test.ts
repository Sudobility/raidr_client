import { describe, expect, it } from "vitest";
import { queryKeys } from "../query-keys";

describe("queryKeys", () => {
  it("nests under the raidr root", () => {
    expect(queryKeys.raidr.all()).toEqual(["raidr"]);
    expect(queryKeys.raidr.apiManifests({ q: "x" })).toEqual(["raidr", "apiManifests", { q: "x" }]);
    expect(queryKeys.raidr.manifest("api.example.com")).toEqual(["raidr", "manifest", "api.example.com"]);
    expect(queryKeys.raidr.sites()).toEqual(["raidr", "sites"]);
  });
});
