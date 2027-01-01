// So the server draws the phone layout for a phone, and nothing moves when the page wakes up.
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

export const isPhone = createIsomorphicFn()
  .server(() => /Mobi/.test(getRequestHeader("user-agent") ?? ""))
  .client(() => matchMedia("(max-width: 880px)").matches);
