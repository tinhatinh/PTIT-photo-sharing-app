import { render, screen } from "@testing-library/react";
import App from "./App";

beforeEach(() => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: false,
      status: 401,
      headers: { get: () => "text/plain" },
      text: () => Promise.resolve("Unauthorized"),
    })
  );
});

afterEach(() => {
  jest.resetAllMocks();
});

test("renders Please Login and LoginRegister view when unauthenticated", async () => {
  render(<App />);
  expect(await screen.findByText(/Please Login/i)).toBeInTheDocument();
  expect(
    await screen.findByRole("button", { name: /Register Me/i })
  ).toBeInTheDocument();
});
