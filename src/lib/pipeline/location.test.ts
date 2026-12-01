import { describe, expect, it } from "vitest";
import { locationFit } from "./location";

const vn = { locations: ["Vietnam", "Hanoi"], includeRemote: true };

describe("locationFit", () => {
  it.each([
    "Ho Chi Minh City, Ho Chi Minh City, Vietnam",
    "Hanoi",
    "Viet Nam",
    "Da Nang; Singapore",
  ])("treats %s as local", (location) => {
    expect(locationFit({ location, remote: false }, vn)).toBe("local");
  });

  it.each([
    "Worldwide",
    "Remote, Global",
    "LATAM, Europe, USA, Canada, APAC",
    "Asia",
    "Remote",
    "",
  ])("treats remote %j as open to Vietnam", (location) => {
    expect(locationFit({ location, remote: true }, vn)).toBe("remote-anywhere");
  });

  it.each([
    "US Only",
    "Remote, AMER",
    "Remote, Japan",
    "Europe, EMEA",
    "New York, NY",
    "Remote, Singapore",
  ])("rejects region-locked remote %j", (location) => {
    expect(locationFit({ location, remote: true }, vn)).toBeNull();
  });

  it("treats a remote job open to Vietnam among other countries as remote", () => {
    expect(
      locationFit(
        { location: "Singapore, Thailand, Vietnam", remote: true },
        vn,
      ),
    ).toBe("remote-anywhere");
  });

  it("drops a remote Vietnam job when the profile excludes remote", () => {
    expect(
      locationFit(
        { location: "Remote, Vietnam", remote: true },
        { ...vn, includeRemote: false },
      ),
    ).toBeNull();
  });

  it("rejects on-site jobs elsewhere", () => {
    expect(locationFit({ location: "Berlin", remote: false }, vn)).toBeNull();
    expect(
      locationFit({ location: "Worldwide", remote: false }, vn),
    ).toBeNull();
  });

  it("does not match 'sea' inside Seattle", () => {
    expect(
      locationFit({ location: "Seattle, WA", remote: true }, vn),
    ).toBeNull();
  });

  it("ignores remote jobs when the profile excludes remote", () => {
    expect(
      locationFit(
        { location: "Worldwide", remote: true },
        { ...vn, includeRemote: false },
      ),
    ).toBeNull();
  });
});
