import { askGoogle, GOOGLE_API } from "./google-api";
import { findProblem, SessionError } from "./problem";

const MODEL = "models/gemini-live-1";
const SOCKET = `wss://${GOOGLE_API}/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained`;
const CONNECT_TIMEOUT_MS = 15_000;

/** The parts of Gemini's messages that this app uses. */
type ServerMessage = {
  setupComplete?: object;
  serverContent?: {
    modelTurn?: { parts?: { inlineData?: { data: string } }[] };
    inputTranscription?: { text?: string };
    outputTranscription?: { text?: string };
    interrupted?: boolean;
    turnComplete?: boolean;
  };
  toolCall?: { functionCalls?: ToolCall[] };
};

type ToolCall = { id: string; name: string; args: unknown };

type LiveEvents = {
  /** Speech from the character: 16-bit samples at 24 kHz. */
  onAudio: (samples: Int16Array) => void;
  onTranscript: (speaker: "learner" | "character", text: string) => void;
  /** The learner started talking over the character. */
  onInterrupted: () => void;
  onTurnComplete: () => void;
  /** The character used one of its tools. It carries on talking meanwhile. */
  onToolCall: (name: string, args: unknown) => void;
  /** The connection ended without us closing it. */
  onLost: (error: SessionError) => void;
};

export type LiveConnection = {
  sendAudio: (samples: ArrayBuffer, sampleRate: number) => void;
  /** Tells the character something without making it speak. */
  addNote: (text: string) => void;
  /** Tells the character something it should answer straight away. */
  prompt: (text: string) => void;
  close: () => void;
};

/** Swaps the key for a token that can start one session. */
async function createToken(apiKey: string, signal: AbortSignal) {
  const { name } = await askGoogle<{ name: string }>("auth_tokens", {
    apiKey,
    body: { uses: 1 },
    signal,
  });
  return name;
}

/** Opens a voice conversation. Resolves once Gemini is ready to listen. */
export async function connectLive({
  apiKey,
  instructions,
  voice,
  tools,
  signal,
  onAudio,
  onTranscript,
  onInterrupted,
  onTurnComplete,
  onToolCall,
  onLost,
}: LiveEvents & {
  apiKey: string;
  instructions: string;
  voice: string;
  /** Function declarations, in the format Gemini documents. */
  tools: object[];
  signal: AbortSignal;
}): Promise<LiveConnection> {
  const token = await createToken(apiKey, signal);
  signal.throwIfAborted();

  const socket = new WebSocket(`${SOCKET}?access_token=${encodeURIComponent(token)}`);
  socket.binaryType = "arraybuffer";
  const send = (message: object) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };
  const close = () => {
    socket.onmessage = null;
    socket.onclose = null;
    socket.close(1000);
  };

  socket.onopen = () =>
    send({
      setup: {
        model: MODEL,
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
            languageCode: "en-US",
          },
        },
        systemInstruction: { parts: [{ text: instructions }] },
        ...(tools.length > 0 && { tools: [{ functionDeclarations: tools }] }),
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        // Learners pause to find words, so wait a little longer than usual.
        realtimeInputConfig: {
          automaticActivityDetection: {
            endOfSpeechSensitivity: "END_SENSITIVITY_LOW",
            silenceDurationMs: 1000,
          },
        },
      },
    });

  function receive({ serverContent, toolCall }: ServerMessage) {
    const calls = toolCall?.functionCalls ?? [];
    for (const { name, args } of calls) onToolCall(name, args);
    if (calls.length > 0) {
      send({
        toolResponse: {
          functionResponses: calls.map(({ id, name }) => ({
            id,
            name,
            response: { result: "saved" },
            scheduling: "SILENT",
          })),
        },
      });
    }

    if (!serverContent) return;
    const { modelTurn, inputTranscription, outputTranscription } = serverContent;
    if (inputTranscription?.text) onTranscript("learner", inputTranscription.text);
    if (outputTranscription?.text) onTranscript("character", outputTranscription.text);
    for (const { inlineData } of modelTurn?.parts ?? []) {
      if (inlineData) onAudio(decodeSamples(inlineData.data));
    }
    if (serverContent.interrupted) onInterrupted();
    if (serverContent.turnComplete) onTurnComplete();
  }

  await new Promise<void>((resolve, reject) => {
    let ready = false;
    const giveUp = (reason: unknown) => {
      clearTimeout(timeout);
      close();
      reject(reason);
    };
    const timeout = setTimeout(
      () => giveUp(new SessionError("connection", "Gemini took too long to answer")),
      CONNECT_TIMEOUT_MS,
    );
    signal.addEventListener("abort", () => giveUp(signal.reason), { once: true });

    socket.onmessage = ({ data }: MessageEvent<string | ArrayBuffer>) => {
      const text = typeof data === "string" ? data : new TextDecoder().decode(data);
      const message: ServerMessage = JSON.parse(text);
      if (message.setupComplete) {
        ready = true;
        clearTimeout(timeout);
        resolve();
      }
      receive(message);
    };
    socket.onclose = ({ code, reason }) => {
      const error = new SessionError(findProblem(reason), `Closed ${code}: ${reason}`);
      if (ready) onLost(error);
      else giveUp(error);
    };
  });

  return {
    sendAudio: (samples, sampleRate) =>
      send({
        realtimeInput: {
          audio: {
            data: encodeBase64(samples),
            mimeType: `audio/pcm;rate=${sampleRate}`,
          },
        },
      }),
    addNote: (text) =>
      send({
        clientContent: {
          turns: [{ role: "user", parts: [{ text }] }],
          turnComplete: false,
        },
      }),
    prompt: (text) => send({ realtimeInput: { text } }),
    close,
  };
}

function encodeBase64(buffer: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}

function decodeSamples(base64: string) {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  return new Int16Array(bytes.buffer, 0, bytes.length >> 1);
}
