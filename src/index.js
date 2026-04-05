//src/index.js
require("dotenv").config();

const logger = require("./utils/logger");
const { bootstrap } = require("./core/bootstrap");
const { createApp } = require("./core/app");

async function main() {
  try {
    await bootstrap();

    const app = createApp();
    const port = Number(process.env.PORT || 8080);

    app.listen(port, () => {
      logger.info(`YT Chart System running on http://localhost:${port}`);
    });
  } catch (err) {
    logger.error({ err }, "Application startup failed");
    process.exit(1);
  }
}

main();
