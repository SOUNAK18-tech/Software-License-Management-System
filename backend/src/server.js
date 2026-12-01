
import dns from "dns";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// ==============================
// DNS CONFIGURATION
// ==============================

dns.setServers([
    "8.8.8.8",
    "8.8.4.4"
]);

// ==============================
// ENVIRONMENT CONFIGURATION
// ==============================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Correct path: backend/.env
const envPath = path.resolve(__dirname, "../.env");

const envResult = dotenv.config({
    path: envPath
});

if (envResult.error) {
    console.error("Error loading .env:", envResult.error.message);
} else {
    console.log(".env file loaded successfully");
}

console.log("MONGO_URI exists:", Boolean(process.env.MONGO_URI));

// Import application modules AFTER loading environment variables
const { default: app } = await import("./app.js");
const { connectDB } = await import("./config/db.js");

// ==============================
// SERVER CONFIGURATION
// ==============================

const PORT = Number(process.env.PORT) || 5000;

// ==============================
// START SERVER
// ==============================

async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error(
                "MONGO_URI is missing. Check backend/.env"
            );
        }

        await connectDB();

        app.listen(PORT, () => {
            console.log(
                `SLMS backend running at http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error(
            "Failed to start SLMS backend:",
            error.message
        );

        process.exit(1);
    }
}

startServer();
