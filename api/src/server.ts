import "dotenv/config";
import { createApp, getPort } from "./app.js";

const app = createApp();
const port = getPort();

app.listen(port, () => {
  console.log(`Finances API listening on http://localhost:${port}`);
});
