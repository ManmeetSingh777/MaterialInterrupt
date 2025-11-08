# Compare TTS Endpoints

> Learn which TTS endpoint to use for your use case.

### If you want to generate speech in real-time

We recommend using our WebSocket endpoint for real-time applications for a few reasons:

1. **Latency**: You can establish a WebSocket connection in advance, which means that you do not incur any connection latency when you start generating speech. (This usually saves you about 200ms.)
2. **Input Streaming**: You can stream in inputs while maintaining the prosody of the generated speech, which is useful when generating text inputs in real-time, such as with an LLM.
3. **Timestamps**: You can get timestamped transcripts for the generated speech to build features like subtitles or live transcripts. (For the `sonic` model, timestamps are only supported for languages `en`, `de`, `es`, and `fr`. For `sonic-preview`, timestamps are supported for all languages!)
4. **Multiplexing**: You can multiplex multiple conversations over a single connection.

### If you want to generate speech ahead of time

We recommend using our raw bytes (i.e. audio file) output endpoint, which can give you outputs in a variety of formats, such as WAV and MP3 (in addition to raw PCM audio).


Skip to main content
Cartesia Docs home pagedark logo

2025-04-16

Search...
Ctrl K
Homepage
Discord
Playground

Models
Agents
API Reference
Use the API
API Conventions
Concurrency and WebSocket Limits
API Status
GET
API Status and Version
TTS
Compare TTS Endpoints
POST
Text to Speech (Bytes)
POST
Text to Speech (SSE)
WSS
Text to Speech (WebSocket)

Working with WebSockets
Contexts
Context Flushing and Flush IDs
STT
POST
Speech-to-Text (Batch)
WSS
Speech-to-Text (Streaming)
Migrating From OpenAI Whisper to Cartesia Ink
Agents

Agents

Calls

Deployments

Metrics
Voices
GET
List Voices
POST
Clone Voice
DEL
Delete Voice
PATCH
Update Voice
GET
Get Voice
POST
Localize Voice
Voice Changer
POST
Voice Changer (Bytes)
POST
Voice Changer (SSE)
Auth
POST
Generate a New Access Token
Datasets
GET
List
POST
Create
GET
Get
PATCH
Update
DEL
Delete
GET
List files
POST
Upload file
DEL
Delete file
Fine Tunes
GET
List
POST
Create
GET
Get
DEL
Delete
GET
List Voices
Infill
POST
Infill (Bytes)
Pronunciation Dicts
GET
List
POST
Create
GET
Get
PATCH
Update
DEL
Delete
Text to Speech (Bytes)


Copy

Ask AI
curl --request POST \
  --url https://api.cartesia.ai/tts/bytes \
  --header 'Authorization: Bearer <token>' \
  --header 'Cartesia-Version: <cartesia-version>' \
  --header 'Content-Type: application/json' \
  --data '{
  "model_id": "<string>",
  "transcript": "<string>",
  "voice": {
    "mode": "id",
    "id": "<string>"
  },
  "language": "en",
  "generation_config": {
    "volume": 1,
    "speed": 1,
    "emotion": "neutral"
  },
  "output_format": {
    "container": "raw",
    "encoding": "pcm_f32le",
    "sample_rate": 8000
  },
  "save": false,
  "pronunciation_dict_id": "<string>",
  "speed": "normal"
}'

200

204

Copy

Ask AI
This response does not have an example.
TTS
Text to Speech (Bytes)

Copy page

POST
/
tts
/
bytes

Try it
Authorizations

TokenAuth
​
Authorization
stringheaderrequired
An Access Token

Headers
​
Cartesia-Version
enum<string>required
API version header. Must be set to the API version, e.g. '2024-06-10'.

Available options: 2024-06-10, 2024-11-13, 2025-04-16 
Example:
"2025-04-16"

Body
application/json
​
model_id
stringrequired
The ID of the model to use for the generation. See Models for available models.

​
transcript
stringrequired
​
voice
objectrequired
Show child attributes

​
output_format
objectrequired
RawOutputFormat
WAVOutputFormat
MP3OutputFormat
Show child attributes

​
language
enum<string>
The language that the given voice should speak the transcript in. For valid options, see Models.

Available options: en, fr, de, es, pt, zh, ja, hi, it, ko, nl, pl, ru, sv, tr, tl, bg, ro, ar, cs, el, fi, hr, ms, sk, da, ta, uk, hu, no, vi, bn, th, he, ka, id, te, gu, kn, ml, mr, pa 
​
generation_config
object
Configure the various attributes of the generated speech. These are only for sonic-3 and have no effect on earlier models.

See Volume, Speed, and Emotion in Sonic-3 for a guide on this option.

Show child attributes

​
save
boolean | nulldefault:false
Whether to save the generated audio file. When true, the response will include a Cartesia-File-ID header.

​
pronunciation_dict_id
string | null
The ID of a pronunciation dictionary to use for the generation. Pronunciation dictionaries are supported by sonic-3 models and newer.

​
speed
enum<string>default:normaldeprecated
Use generation_config.speed for sonic-3.
Speed setting for the model. Defaults to normal.
This feature is experimental and may not work for all voices.
Influences the speed of the generated speech. Faster speeds may reduce hallucination rate.

Available options: slow, normal, fast 
Response

200

audio/wav
OK

The response is of type file.

Compare TTS Endpoints
Previous
Text to Speech (SSE)
Next
Ask a question...

Powered by Mintlify
Text to Speech (Bytes) - Cartesia Docs

Skip to main content
Cartesia Docs home pagedark logo

2025-04-16

Search...
Ctrl K
Homepage
Discord
Playground

Models
Agents
API Reference
Use the API
API Conventions
Concurrency and WebSocket Limits
API Status
GET
API Status and Version
TTS
Compare TTS Endpoints
POST
Text to Speech (Bytes)
POST
Text to Speech (SSE)
WSS
Text to Speech (WebSocket)

Working with WebSockets
Contexts
Context Flushing and Flush IDs
STT
POST
Speech-to-Text (Batch)
WSS
Speech-to-Text (Streaming)
Migrating From OpenAI Whisper to Cartesia Ink
Agents

Agents

Calls

Deployments

Metrics
Voices
GET
List Voices
POST
Clone Voice
DEL
Delete Voice
PATCH
Update Voice
GET
Get Voice
POST
Localize Voice
Voice Changer
POST
Voice Changer (Bytes)
POST
Voice Changer (SSE)
Auth
POST
Generate a New Access Token
Datasets
GET
List
POST
Create
GET
Get
PATCH
Update
DEL
Delete
GET
List files
POST
Upload file
DEL
Delete file
Fine Tunes
GET
List
POST
Create
GET
Get
DEL
Delete
GET
List Voices
Infill
POST
Infill (Bytes)
Pronunciation Dicts
GET
List
POST
Create
GET
Get
PATCH
Update
DEL
Delete

On this page
Concurrency limits by subscription plan
Text-to-Speech (TTS) Concurrency
Interpreting concurrency limits
WebSocket limits
WebSocket timeouts
Speech-to-Text (STT) Concurrency
Use the API
Concurrency and WebSocket Limits

Copy page

Learn about concurrency limits and timeouts with the Cartesia API.

Your account is subject to two types of rate limits: WebSocket limits and generation concurrency limits.
​
Concurrency limits by subscription plan
Your subscription plan determines how many requests can be processed simultaneously. Sonic Text-to-Speech (TTS) and Ink Speech-to-Text (STT) each have separate concurrency limits with the same values per plan.
Plan	TTS Concurrent Requests	STT Concurrent Requests
Free	2	8
Pro	3	12
Startup	5	20
Scale	15	60
Enterprise	Custom	Custom
Sonic (Text-to-Speech) and Ink (Speech-to-Text) services have separate concurrent request limits. For example, if you’re on the Scale plan, you can have up to 15 concurrent TTS requests AND 60 concurrent STT requests running simultaneously.
​
Text-to-Speech (TTS) Concurrency
We measure TTS generation concurrency in terms of the number of unique contexts active at a given time.
For HTTP endpoints, each request is treated as a separate context and counts toward your concurrency limit.
For WebSockets, a unique context_id defines a context—sending additional requests with the same context_id does not increase your concurrency usage. This is because requests to the same context are processed sequentially.
If you exceed your TTS concurrency limit, you will receive a 429 Too Many Requests error. You can check your concurrency limit and upgrade it on the playground at play.cartesia.ai.
​
Interpreting concurrency limits
How you interpret your TTS concurrency limit depends on how you’re using the Sonic model family.
Conversational use cases

Non-conversational use cases

​
WebSocket limits
You don’t need to worry about WebSocket limits if you’re only using the HTTP API.
We limit the number of parallel WebSocket connections to 10X your concurrency limit. For example, if you have a concurrency limit of 15, you can have up to 150 parallel WebSocket connections.
If you exceed your WebSocket limit, you will receive a 429 Too Many Requests error on trying to open a new WebSocket connection.
Usually, when users run into WebSocket limits (even at scale), it’s because they’re not properly closing idle connections. Beyond closing idle connections, you can also create a connection pool to ensure you don’t exceed your WebSocket limit.
​
WebSocket timeouts
We close idle WebSocket connections after 5 minutes. We recommend closing and re-opening a new websocket connection when connections stay idle longer than 5 minutes.
​
Speech-to-Text (STT) Concurrency
Each active transcription stream counts as one concurrent request, regardless of whether you’re using HTTP or WebSocket connections.
One stream equals one HTTP or WebSocket connection
Each concurrent transcription counts toward your STT concurrency limit
If you exceed your STT concurrency limit, you will receive a 429 Too Many Requests error.
API Conventions
Previous
API Status and Version
Next
Ask a question...

Powered by Mintlify
Concurrency and WebSocket Limits - Cartesia Docs


Skip to main content
Cartesia Docs home pagedark logo

2025-04-16

Search...
Ctrl K
Homepage
Discord
Playground

Models
Agents
API Reference
Use the API
API Conventions
Concurrency and WebSocket Limits
API Status
GET
API Status and Version
TTS
Compare TTS Endpoints
POST
Text to Speech (Bytes)
POST
Text to Speech (SSE)
WSS
Text to Speech (WebSocket)

Working with WebSockets
Contexts
Context Flushing and Flush IDs
STT
POST
Speech-to-Text (Batch)
WSS
Speech-to-Text (Streaming)
Migrating From OpenAI Whisper to Cartesia Ink
Agents

Agents

Calls

Deployments

Metrics
Voices
GET
List Voices
POST
Clone Voice
DEL
Delete Voice
PATCH
Update Voice
GET
Get Voice
POST
Localize Voice
Voice Changer
POST
Voice Changer (Bytes)
POST
Voice Changer (SSE)
Auth
POST
Generate a New Access Token
Datasets
GET
List
POST
Create
GET
Get
PATCH
Update
DEL
Delete
GET
List files
POST
Upload file
DEL
Delete file
Fine Tunes
GET
List
POST
Create
GET
Get
DEL
Delete
GET
List Voices
Infill
POST
Infill (Bytes)
Pronunciation Dicts
GET
List
POST
Create
GET
Get
PATCH
Update
DEL
Delete

On this page
Input Format
Example
Output
Cancelling Requests
Working with WebSockets
Contexts

Copy page

This is a hands-on guide to input streaming using WebSocket contexts. For a conceptual overview of how input streaming works in Sonic, see the input streaming guide.
In many real time use cases, you don’t have your transcripts available upfront—like when you’re generating them using an LLM. For these cases, Sonic supports input streaming.
The context IDs you pass to the Cartesia API identify speech contexts. Contexts maintain prosody between their inputs—so you can send a transcript in multiple parts and receive seamless speech in return.
To stream in inputs on a context, just pass a continue flag (set to true) for every input that you expect will be followed by more inputs. (By default, this flag is set to false.)
To finish a context, just set continue to false. If you do not know the last transcript in advance, you can send an input with an empty transcript and continue set to false.
Contexts automatically expire 1 second after the last audio output is streamed out. Attempting to send another input on the same context ID after expiry is not supported.
​
continue
booleandefault:false
Whether this input may be followed by more inputs.
​
Input Format
Inputs on the same context must keep all fields except transcript, continue, and duration the same.
Transcripts are concatenated verbatim, so make sure they form a valid transcript when joined together. Make sure to include any spaces between words or punctuations as necessary. For example, in languages with spaces, you should include a space at the end of the preceding transcript, e.g. transcript 1 is Thanks for coming, and transcript 2 is it was great to see you.
​
Example
Let’s say you’re trying to generate speech for “Hello, Sonic! I’m streaming inputs.” You should stream in the following inputs (repeated fields omitted for brevity). Note: all other fields (e.g. model_id, language) are required and should be passed unchanged between requests with input streaming.
Input Streaming

Report incorrect code

Copy

Ask AI
{"transcript": "Hello, Sonic!", "continue": true, "context_id": "happy-monkeys-fly"}
{"transcript": " I'm streaming ", "continue": true, "context_id": "happy-monkeys-fly"}
{"transcript": "inputs.", "continue": false, "context_id": "happy-monkeys-fly"}
If you don’t know the last transcript in advance, you can send an input with an empty transcript and continue set to false:
Input Streaming

Report incorrect code

Copy

Ask AI
{"transcript": "Hello, Sonic!", "continue": true, "context_id": "happy-monkeys-fly"}
{"transcript": " I'm streaming ", "continue": true, "context_id": "happy-monkeys-fly"}
{"transcript": "inputs.", "continue": true, "context_id": "happy-monkeys-fly"}
{"transcript": "", "continue": false, "context_id": "happy-monkeys-fly"}
​
Output
You will only receive done: true after outputs for the entire context have been returned.
Outputs for a given context will always be in order of the inputs you streamed in. (That is, if you send input A and then input B on a context, you will first receive the chunks corresponding to input A, and then the chunks corresponding to input B.)
​
Cancelling Requests
You may also cancel outgoing requests through the websocket.
To cancel a request, send a JSON message with the following structure:
WebSocket Request

Report incorrect code

Copy

Ask AI
{
  "context_id": "happy-monkeys-fly",
  "cancel": true
}
When you send a cancel request:
It will only halt requests that have not begun generating a response yet.
Any currently generating request will continue sending responses until completion.
The context_id in the cancel request should match the context_id of the request you want to cancel.
Text to Speech (WebSocket)
Previous
Context Flushing and Flush IDs
Next
Ask a question...

Powered by Mintlify
Contexts - Cartesia Docs