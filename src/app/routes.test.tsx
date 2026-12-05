import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GET } from "./api/health/route";
import ErrorPage from "./error";
import NotFound from "./not-found";
import robots from "./robots";
import sitemap from "./sitemap";

describe("health route", () => {
  it("reports ok and is never cached", async () => {
    const response = GET();
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "ok" });
  });
});

describe("robots and sitemap", () => {
  it("point to each other using the configured site URL", () => {
    expect(robots().sitemap).toBe("http://localhost:3000/sitemap.xml");
    expect(sitemap()[0]?.url).toBe("http://localhost:3000");
  });
});

describe("NotFound", () => {
  it("explains what happened and offers a way back", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
  });
});

describe("ErrorPage", () => {
  it("lets the visitor retry without exposing error details", async () => {
    const reset = vi.fn();
    render(<ErrorPage error={new Error("secret internal detail")} reset={reset} />);
    expect(screen.queryByText(/secret internal detail/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
