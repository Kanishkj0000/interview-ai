const multer = require("multer")


const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    },
    fileFilter: (req, file, cb) => {
        const isPdf =
            file.mimetype === "application/pdf" ||
            file.originalname.toLowerCase().endsWith(".pdf")

        if (!isPdf) {
            const err = new Error("Only PDF resume files are supported.")
            err.statusCode = 400
            return cb(err)
        }

        cb(null, true)
    }
})


module.exports = upload