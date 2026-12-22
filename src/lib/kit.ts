import { PNG_SIZES } from "./avatar";
import { zip } from "./zip";

// Server only (pulls in the WASM renderer through the callers): every size as PNG, the SVG, the share code and a README.
export async function brandKit(code: string, svg: string, origin: string, render: (svg: string, size: number) => Promise<Uint8Array>) {
  const enc = new TextEncoder();
  const files: { name: string; data: Uint8Array }[] = [
    { name: "avatar.svg", data: enc.encode(svg) },
    { name: "share-code.txt", data: enc.encode(`${code}\n`) },
    {
      name: "README.txt",
      data: enc.encode(
        `Personas by a6n\n\nEdit this avatar: ${origin}/create?face=${code}\nShare code: ${code}\n\navatar.svg scales to any size.\npng/ holds the same avatar at ${PNG_SIZES.join(", ")} px (transparent unless a background was set).\n`,
      ),
    },
  ];
  for (const size of PNG_SIZES) files.push({ name: `png/avatar-${size}.png`, data: await render(svg, size) });
  return zip(files);
}
