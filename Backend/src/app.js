const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const multer = require("multer")

const app = express()

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((url) => url.trim().replace(/\/+$/, ""))
    .filter(Boolean)

app.set("trust proxy", 1)
app.use(express.json())
app.use(cookieParser())
app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true)
        const normalized = origin.replace(/\/+$/, "")
        if (allowedOrigins.includes(normalized)) {
            return callback(null, true)
        }
        return callback(new Error("Not allowed by CORS"))
    },
    credentials: true
}))

app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" })
})

/* require all the routes here */
const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")


/* using all the routes here */
app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

/* global error handler */
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                message: "Resume file is too large. Maximum allowed size is 5MB."
            })
        }
        return res.status(400).json({
            message: err.message || "File upload error."
        })
    }

    console.error("Unhandled API error:", err)
    const statusCode = err.statusCode || 500
    return res.status(statusCode).json({
        message: err.message || "Something went wrong on the server. Please try again."
    })
})


module.exports = app