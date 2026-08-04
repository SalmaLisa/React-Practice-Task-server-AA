require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { MongoClient, ServerApiVersion } = require("mongodb");
const cloudinary = require("cloudinary").v2;

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ==========================
// Cloudinary
// ==========================

cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.API_KEY,
    api_secret: process.env.API_SECRET,
});

// ==========================
// Multer
// ==========================

const storage = multer.memoryStorage();

const upload = multer({
    storage: storage,
});

// ==========================
// MongoDB
// ==========================

const uri = `mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-zdvwy1g-shard-00-00.t3mwvsa.mongodb.net:27017,ac-zdvwy1g-shard-00-01.t3mwvsa.mongodb.net:27017,ac-zdvwy1g-shard-00-02.t3mwvsa.mongodb.net:27017/?ssl=true&replicaSet=atlas-n298yk-shard-0&authSource=admin&appName=Cluster0`;
// const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.t3mwvsa.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    },
});

async function run() {

    try {

        await client.connect();

        const database = client.db("ReactPrac");

        const sliderCollection = database.collection("slider");

        console.log("MongoDB Connected");

        // ==========================
        // Upload Slider
        // ==========================

        app.post("/slider", upload.single("image"), async (req, res) => {

            try {

               if (!req.file) {
    return res.status(400).json({
        message: "Please upload an image."
    });
}

const imageBuffer = req.file.buffer;

                const uploadResult = await new Promise((resolve, reject) => {

                    cloudinary.uploader.upload_stream(
                        {
                            folder: "slider-images",
                        },
                        (error, result) => {

                            if (error) reject(error);
                            else resolve(result);

                        }
                    ).end(imageBuffer);

                });

                const sliderData = {

                    name: req.body.name,
                    designation: req.body.designation,

                    image: uploadResult.secure_url,

                    public_id: uploadResult.public_id,

                    createdAt: new Date(),

                };

                const result = await sliderCollection.insertOne(sliderData);

                res.status(201).json({
    message: "Slider uploaded successfully",
    insertedId: result.insertedId,
    slider: sliderData
});

            } catch (error) {

                console.log(error);

                res.status(500).send({
                    message: "Upload Failed",
                });

            }

        });

        // ==========================
        // Get Slider
        // ==========================

        app.get("/slider", async (req, res) => {

            const result = await sliderCollection.find().toArray();

            res.send(result);

        });

        await database.command({ ping: 1 });

        console.log("Connected Successfully");

    } finally {

    }

}

run().catch(console.dir);

app.get("/", (req, res) => {

    res.send("Server Running");

});

app.listen(port, () => {

    console.log(`Server Running On ${port}`);

});