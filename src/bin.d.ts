// Vite on Cloudflare loads a .bin import as bytes.
declare module "*.bin" {
  const data: ArrayBuffer;
  export default data;
}
