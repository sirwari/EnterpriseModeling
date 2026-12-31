import { fileURLToPath } from "node:url";
import { createApi } from "./api.ts";

const port = Number(process.env.AGENT_PORT ?? 8791);
createApi(fileURLToPath(new URL("../", import.meta.url))).listen(port, "127.0.0.1",
  () => console.log("agent server on http://127.0.0.1:" + port));
