const express = require("express")
const cors = require("cors")
const mongoose = require("mongoose")
const dotenv = require("dotenv")
// const bodyParser = require("body-parser")
const app = express()
const Routes = require("./routes/route.js")

dotenv.config();

if (!process.env.MONGO_URL) {
    console.error("Missing MONGO_URL in backend/.env")
    process.exit(1)
}

const PORT = process.env.PORT || 5000
const HOST = process.env.HOST || "127.0.0.1"
console.log("Backend config:", { PORT, HOST, MONGO_URL: process.env.MONGO_URL?.startsWith("mongodb") ? "<hidden>" : process.env.MONGO_URL })

// app.use(bodyParser.json({ limit: '10mb', extended: true }))
// app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }))

app.use(express.json({ limit: '10mb' }))
app.use(cors())

mongoose
    .connect(process.env.MONGO_URL, {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
    .then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.log("NOT CONNECTED TO NETWORK", err))

// health check / friendly root response
app.get('/', (req, res) => {
    res.status(200).json({ status: 'ok', message: 'Backend running' });
});

app.use('/', Routes);

app.listen(PORT, HOST, () => {
    console.log(`Server started at http://${HOST}:${PORT}`)
})