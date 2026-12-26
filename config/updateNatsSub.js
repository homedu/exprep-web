import { fetchFile } from "../net/fetchClient.js"; // fetchFile only from Caddy Host

const path = "/sys/nats-sub.json" // from Caddy Host
const ns = await fetchFile(path);
await Bun.write("nats-sub.json", ns)
