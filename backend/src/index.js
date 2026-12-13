import 'dotenv/config';
import { createApp } from './app.js';
const port = process.env.PORT || 4000; // Render injects PORT
createApp().listen(port, ()=>console.log(`backend listening on :${port}`));
