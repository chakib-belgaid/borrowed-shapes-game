import { expect, test } from "bun:test";
test("the browser shell has a title and mobile viewport", async () => {
  const html = await Bun.file("index.html").text();
  expect(html).toContain("<title>Borrowed Shapes");
  expect(html).toContain("width=device-width");
});
