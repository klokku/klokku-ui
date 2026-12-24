import {cleanup, fireEvent, render, screen, waitFor} from "@testing-library/react";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import {afterEach, beforeEach, expect, it, vi} from "vitest";
import {CurrentProfileProvider} from "@/hooks/currentProfileContext";
import {paths} from "@/pages/links";
import ProtectedRoute from "./ProtectedRoute";

const location = {href: ""};

beforeEach(() => {
    location.href = "";
    vi.stubGlobal("location", location);
    vi.stubGlobal("localStorage", {getItem: () => null, setItem: () => {}, removeItem: () => {}});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

function renderProtectedPage() {
    render(
        <MemoryRouter>
            <CurrentProfileProvider>
                <Routes>
                    <Route path={paths.root.path} element={<ProtectedRoute>Protected page</ProtectedRoute>}/>
                    <Route path={paths.createProfile.path} element="Create profile page"/>
                </Routes>
            </CurrentProfileProvider>
        </MemoryRouter>
    );
}

it.each([
    ["502", () => Promise.resolve(new Response(null, {status: 502}))],
    ["503", () => Promise.resolve(new Response(null, {status: 503}))],
    ["504", () => Promise.resolve(new Response(null, {status: 504}))],
    ["a network error", () => Promise.reject(new TypeError("Failed to fetch"))],
])("offers a retry instead of redirecting on %s", async (_, fail) => {
    const fetch = vi.fn().mockImplementationOnce(fail).mockImplementationOnce(fail)
        .mockResolvedValueOnce(Response.json({uid: "profile-a"}));
    vi.stubGlobal("fetch", fetch);
    renderProtectedPage();

    expect(await screen.findByText("Klokku is temporarily unavailable")).toBeInTheDocument();
    expect(screen.queryByText("Protected page")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", {name: "Retry"}));
    expect(screen.queryByRole("button", {name: "Retry"})).not.toBeInTheDocument();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Klokku is temporarily unavailable")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", {name: "Retry"}));
    expect(await screen.findByText("Protected page")).toBeInTheDocument();
    expect(location.href).toBe("");
});

it.each([
    ["the session is invalid", 401],
    // Klokku without authentication answers 500 when no profile is selected yet
    ["no profile is selected", 500],
])("redirects to the start page when %s", async (_, status) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, {status})));
    renderProtectedPage();

    await waitFor(() => expect(location.href).toBe(paths.start.path));
    expect(screen.queryByText("Protected page")).not.toBeInTheDocument();
});

it("redirects to profile creation when the user has no profile", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, {status: 403})));
    renderProtectedPage();

    expect(await screen.findByText("Create profile page")).toBeInTheDocument();
    expect(location.href).toBe("");
});
