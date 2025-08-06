import { KokoroTTS, TextSplitterStream } from "kokoro-js";
import ffmpeg from "fluent-ffmpeg";
import crypto from "crypto";

//import fs promises
import fs from "fs/promises";

const MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX";

const tts = await KokoroTTS.from_pretrained(MODEL_ID, {
  dtype: "q8",
});

function splitText(text) {
  const lines = text.match(/\s*\S+/g);
  var splitter = new TextSplitterStream();
  for (const line of lines) {
    splitter.push(line);
  }
  splitter.close();
  return [...splitter];
}

async function generateSpeechFile(text) {
  const fileName = `./chunks/chunk-${crypto.randomUUID()}.mp3`;
  const audio = await tts.generate(text, {
    voice: "af_heart",
  });
  audio.save(fileName);
  console.log(`Saved a chunk in ${fileName}`);
  return fileName;
}

async function generate(text) {
  const sentences = splitText(text);
  const audioChunks = [];
  let counter = 0;
  console.log(`Generating ${sentences.length} audio chunks`);
  for (const sentence of sentences) {
    const fileName = await generateSpeechFile(sentence);
    audioChunks.push(fileName);
    counter++;
    console.log(`Generated ${fileName}. ${counter}/${sentences.length}`);
  }
  return audioChunks;
}

async function mergeChunks(chunks) {
  console.log(`Merging ${chunks.length} files.`);

  var mergeTask = new Promise((resolve, reject) => {
    const outFile = `./generated/output-${crypto.randomUUID()}.mp3`;
    let command = ffmpeg();
    chunks.forEach((element) => {
      command = command.input(element);
    });
    command
      .on("error", function (err) {
        console.log("An error occurred: " + err.message);
        reject(err);
      })
      .on("end", function () {
        console.log("Merging finished !");
        resolve(outFile);
      })
      .mergeToFile(outFile, ".");
  });

  let file = await mergeTask;
  console.log(`Files merged to ${file}`);
  return file;
}

async function cleanup(chunks) {
  console.log(`Deleting temporary files.`);
  chunks.forEach(async (chunk) => {
    await fs.unlink(chunk);
  });
  console.log(`Temporary files delete`);
}

export async function generateAudio(text) {
  console.log(`Generating audio.`);
  const startTime = performance.now();
  const chunks = await generate(text);
  const fileName = await mergeChunks(chunks);
  await cleanup(chunks);
  console.log(`Audio generated to ${fileName}`);
  const endTime = performance.now();

  const duration = endTime - startTime;
  // Convert milliseconds to seconds
  const durationInSeconds = duration / 1000;
  console.log(`Audio generated in ${durationInSeconds} seconds`);
  return fileName;
}
