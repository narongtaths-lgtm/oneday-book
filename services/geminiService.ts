import { GoogleGenAI, Type, Schema } from "@google/genai";
import { MASTER_PROMPT } from "../constants";
import { GeneratedScript, VoiceName } from "../types";

// Initialize Gemini Client
const getClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    bookTitle: { type: Type.STRING },
    sections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING },
          title: { type: Type.STRING },
          content: { type: Type.STRING },
        },
        required: ["type", "title", "content"],
      },
    },
  },
  required: ["bookTitle", "sections"],
};

export const generateScript = async (bookName: string): Promise<GeneratedScript> => {
  const ai = getClient();
  
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: `เขียนสคริปต์สรุปหนังสือเรื่อง: "${bookName}"`,
    config: {
      systemInstruction: MASTER_PROMPT,
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      thinkingConfig: { thinkingBudget: 4096 },
    },
  });

  const text = response.text;
  if (!text) throw new Error("No script generated");
  
  try {
    return JSON.parse(text) as GeneratedScript;
  } catch (e) {
    console.error("Failed to parse JSON", text);
    throw new Error("Failed to parse script JSON");
  }
};

export const generateSpeech = async (text: string, voice: VoiceName): Promise<ArrayBuffer> => {
  const ai = getClient();

  // Note: For very long text, we might need to chunk requests, 
  // but for now we try sending the full text. 
  // Gemini 2.5 Flash TTS usually handles decent length, 
  // but if it exceeds limits, we might need to split by sections.
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: {
      parts: [{ text: text }],
    },
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voice },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  
  if (!base64Audio) {
    throw new Error("No audio generated. The script might be too long for a single request.");
  }

  // Convert base64 to ArrayBuffer
  const binaryString = atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  return bytes.buffer;
};

// Manually decode Raw PCM (16-bit, 24kHz, Mono)
export const decodeAudioData = async (
  arrayBuffer: ArrayBuffer,
  ctx: AudioContext
): Promise<AudioBuffer> => {
  const pcmData = new Int16Array(arrayBuffer);
  const sampleRate = 24000; // Gemini TTS Standard
  const channels = 1;
  
  const audioBuffer = ctx.createBuffer(channels, pcmData.length, sampleRate);
  const channelData = audioBuffer.getChannelData(0);
  
  // Convert Int16 to Float32
  for (let i = 0; i < pcmData.length; i++) {
    channelData[i] = pcmData[i] / 32768.0;
  }
  
  return audioBuffer;
};

// Create a WAV Blob from Raw PCM Data for downloading
export const createWavBlob = (pcmData: ArrayBuffer): Blob => {
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  
  const dataSize = pcmData.byteLength;
  const fileSize = 36 + dataSize;
  
  // RIFF chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, fileSize, true);
  writeString(view, 8, 'WAVE');
  
  // fmt sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, numChannels, true); // NumChannels
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true); // ByteRate
  view.setUint16(32, numChannels * (bitsPerSample / 8), true); // BlockAlign
  view.setUint16(34, bitsPerSample, true); // BitsPerSample
  
  // data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);
  
  // Combine header and data
  const blob = new Blob([header, pcmData], { type: 'audio/wav' });
  return blob;
};

const writeString = (view: DataView, offset: number, string: string) => {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
};
