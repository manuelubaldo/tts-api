import express from "express";
import { generateAudio } from "./tts.js";
import bodyParser from "body-parser";
import path from "path";

const PORT = 3000;

const jsonParser = bodyParser.json();

const app = express();

app.get("/", (req, res) => {
  res.send("hello world");
});

app.post("/api/tts/convert", jsonParser, async (req, res) => {
  const { text } = req.body;
  const fileGenerated = await generateAudio(text);
  const absolutePath = path.resolve(fileGenerated);
  res.sendFile(absolutePath);
});

app.listen(PORT, () => {
  console.log(`Started listening on port ${PORT}`);
});
