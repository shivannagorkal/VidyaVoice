import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const USERS_FILE_PATH = path.join(__dirname, "..", "users.json");

/**
 * Reads users list from the users.json file database.
 * @returns {Array}
 */
export function readUsers() {
  try {
    if (!fs.existsSync(USERS_FILE_PATH)) {
      return [];
    }
    const data = fs.readFileSync(USERS_FILE_PATH, "utf8");
    return JSON.parse(data || "[]");
  } catch (e) {
    console.error("Error reading users file:", e);
    return [];
  }
}

/**
 * Writes users list to the users.json file database.
 * @param {Array} users 
 */
export function writeUsers(users) {
  try {
    fs.writeFileSync(USERS_FILE_PATH, JSON.stringify(users, null, 2), "utf8");
  } catch (e) {
    console.error("Error writing users file:", e);
  }
}
