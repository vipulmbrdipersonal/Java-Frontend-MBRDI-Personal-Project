
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

const IMAGE_DIRECTORY = path.resolve(
  currentDirectory,
  "../public/assets/images"
);

const API_URL = "https://commons.wikimedia.org/w/api.php";

const MAX_RETRIES = 5;
const VEHICLE_DELAY = 5000;
const USER_AGENT =
  "MercedesVehicleIntelligence/1.0 (vehicle image downloader)";

const vehicles = [
  "A-Class",
  "A-Class Sedan",
  "B-Class",
  "C-Class",
  "E-Class",
  "S-Class",
  "Mercedes-Maybach S-Class",
  "CLA",
  "CLE Coupe",
  "CLE Cabriolet",
  "CLS",
  "AMG GT",
  "AMG GT 4-Door Coupe",
  "Mercedes-AMG SL",
  "GLA",
  "GLB",
  "GLC",
  "GLC Coupe",
  "GLE",
  "GLE Coupe",
  "GLS",
  "G-Class",
  "Mercedes-Maybach GLS",
  "EQA",
  "EQB",
  "EQE",
  "EQE SUV",
  "EQS",
  "EQS SUV",
  "G 580 Electric",
  "Mercedes-AMG A 35",
  "Mercedes-AMG A 45 S",
  "Mercedes-AMG C 43",
  "Mercedes-AMG C 63",
  "Mercedes-AMG E 53",
  "Mercedes-AMG E 63",
  "Mercedes-AMG S 63",
  "Mercedes-AMG GLA 35",
  "Mercedes-AMG GLB 35",
  "Mercedes-AMG GLC 43",
  "Mercedes-AMG GLC 63",
  "Mercedes-AMG GLE 53",
  "Mercedes-AMG GLE 63",
  "Mercedes-AMG GLS 63",
  "Mercedes-AMG G 63",
  "Mercedes-AMG EQE",
  "Mercedes-AMG EQS",
  "Mercedes-Maybach EQS SUV",
  "Mercedes-Maybach S 680",
  "Mercedes-Benz V-Class",
  "Mercedes-Benz Sprinter"
];

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function createFilename(name) {
  return name
    .toLowerCase()
    .replace(/^mercedes-(benz|amg)-/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") + ".jpg";
}

function existsAndValid(file) {
  try {
    return (
      fs.existsSync(file) &&
      fs.statSync(file).size > 10000
    );
  } catch {
    return false;
  }
}

function getRetryDelay(response, attempt) {
  const retryAfter = response?.headers?.get("retry-after");

  if (retryAfter) {
    const seconds = Number(retryAfter);

    if (Number.isFinite(seconds)) {
      return Math.max(seconds * 1000, 3000);
    }

    const retryDate = Date.parse(retryAfter);

    if (!Number.isNaN(retryDate)) {
      return Math.max(retryDate - Date.now(), 3000);
    }
  }

  return Math.min(10000 * (2 ** attempt), 120000);
}

async function fetchWithRetry(url, options = {}, description = "Request") {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          "User-Agent": USER_AGENT,
          ...options.headers
        }
      });

      if (response.ok) {
        return response;
      }

      const retryable =
        response.status === 429 ||
        response.status === 500 ||
        response.status === 502 ||
        response.status === 503 ||
        response.status === 504;

      if (!retryable || attempt === MAX_RETRIES) {
        throw new Error(`HTTP ${response.status}`);
      }

      const delay = getRetryDelay(response, attempt);

      console.log(
        `${description}: HTTP ${response.status}. Retrying in ${Math.ceil(delay / 1000)} seconds (${attempt + 1}/${MAX_RETRIES})`
      );

      await response.body?.cancel();
      await sleep(delay);

    } catch (error) {
      if (
        error.message.startsWith("HTTP ") ||
        attempt === MAX_RETRIES
      ) {
        throw error;
      }

      const delay = Math.min(10000 * (2 ** attempt), 120000);

      console.log(
        `${description}: Network error. Retrying in ${Math.ceil(delay / 1000)} seconds.`
      );

      await sleep(delay);
    }
  }

  throw new Error(`${description}: Maximum retries exceeded`);
}

async function findImage(vehicle) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `Mercedes-Benz ${vehicle}`,
    gsrnamespace: "6",
    gsrlimit: "10",
    prop: "imageinfo",
    iiprop: "url|mime"
  });

  const response = await fetchWithRetry(
    `${API_URL}?${params}`,
    {},
    `Searching ${vehicle}`
  );

  const data = await response.json();

  const pages = Object.values(data.query?.pages || {});

  const result = pages
    .map(page => page.imageinfo?.[0])
    .find(info =>
      info &&
      info.mime === "image/jpeg" &&
      info.url
    );

  if (!result) {
    throw new Error("No JPEG image found");
  }

  return result.url;
}

async function downloadImage(vehicle) {
  const filename = createFilename(vehicle);
  const destination = path.join(IMAGE_DIRECTORY, filename);

  if (existsAndValid(destination)) {
    console.log(`SKIPPED: ${filename}`);
    return true;
  }

  try {
    const imageUrl = await findImage(vehicle);

    const response = await fetchWithRetry(
      imageUrl,
      {},
      `Downloading ${vehicle}`
    );

    const contentType =
      response.headers.get("content-type") || "";

    if (!contentType.toLowerCase().includes("image/jpeg")) {
      throw new Error(`Unexpected content type: ${contentType}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    if (buffer.length < 10000) {
      throw new Error("Image file is too small");
    }

    fs.writeFileSync(destination, buffer);

    console.log(`DOWNLOADED: ${filename}`);

    return true;

  } catch (error) {
    console.error(`FAILED: ${vehicle} - ${error.message}`);
    return false;
  }
}

async function main() {
  fs.mkdirSync(IMAGE_DIRECTORY, { recursive: true });

  console.log("\n======================================");
  console.log(" MERCEDES-BENZ IMAGE DOWNLOADER");
  console.log("======================================\n");

  let successful = 0;
  let failed = 0;

  for (const vehicle of vehicles) {
    const result = await downloadImage(vehicle);

    if (result) {
      successful++;
    } else {
      failed++;
    }

    await sleep(VEHICLE_DELAY);
  }

  console.log("\n======================================");
  console.log(" DOWNLOAD SUMMARY");
  console.log("======================================");
  console.log(`Total: ${vehicles.length}`);
  console.log(`Successful: ${successful}`);
  console.log(`Failed: ${failed}`);
  console.log(`Folder: ${IMAGE_DIRECTORY}`);
  console.log("======================================\n");
}

main().catch(error => {
  console.error("Downloader error:", error.message);
});
