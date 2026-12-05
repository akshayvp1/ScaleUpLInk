import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("../../src/hooks/useCurrentUser", () => ({
  useCurrentUser: () => ({ id: "me-123", name: "Me" }),
}));

import ProfileLink from "../../src/components/common/ProfileLink";

const renderLink = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe("ProfileLink", () => {
  it("links to another member's profile", () => {
    renderLink(<ProfileLink userId="user-9" name="Asha">Asha</ProfileLink>);
    expect(screen.getByRole("link", { name: "View Asha's profile" })).toHaveAttribute("href", "/profile/user-9");
  });

  it("links your own name to your own profile page", () => {
    renderLink(<ProfileLink userId="me-123" name="Me">Me</ProfileLink>);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/profile");
  });

  it("renders plain text when there is no user id", () => {
    renderLink(<ProfileLink userId={null}>Someone</ProfileLink>);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Someone")).toBeInTheDocument();
  });

  it("runs onNavigate and doesn't trigger the surrounding row", () => {
    const onNavigate = vi.fn();
    const onRowClick = vi.fn();
    renderLink(
      <div onClick={onRowClick}>
        <ProfileLink userId="user-9" name="Asha" onNavigate={onNavigate}>Asha</ProfileLink>
      </div>
    );
    fireEvent.click(screen.getByRole("link"));
    expect(onNavigate).toHaveBeenCalledOnce();
    expect(onRowClick).not.toHaveBeenCalled();
  });
});
