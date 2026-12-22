import { afterEach, expect, it, vi } from "vitest";
import { loadWorldPetFrame } from "./worldPetFrame";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// @lat: [[world-preview#Pet library#Cached previews follow pet identity]]
it("uses the preview for each catalog pet even when the fallback sheet is shared", async () => {
  const urls: string[] = [];
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      naturalWidth = 192;
      naturalHeight = 208;
      async decode(): Promise<void> {
        urls.push(this.src);
      }
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: vi.fn(),
  } as unknown as ReturnType<HTMLCanvasElement["getContext"]>);
  const sprite = "https://assets.petdex.dev/shared/base.webp";
  const first = {
    id: "petdex:first",
    name: "First",
    creator: null,
    spritesheetUrl: sprite,
  } as const;
  const second = { ...first, id: "petdex:second", name: "Second" } as const;
  const [a, b] = await Promise.all([
    loadWorldPetFrame(first),
    loadWorldPetFrame(second),
  ]);
  expect(b).not.toBe(a);
  expect(await loadWorldPetFrame(first)).toBe(a);
  expect(urls).toEqual([
    "https://assets.petdex.dev/pets/first/preview.webp",
    "https://assets.petdex.dev/pets/second/preview.webp",
  ]);
});
