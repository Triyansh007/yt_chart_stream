//src/stream/encoder/ffmpegEncoder.js
const { spawn } = require("node:child_process");
const profile = require("./videoProfile");

class FFmpegEncoder {
  constructor() {
    this.process = null;
    this.rtmpUrl = null;
    this.startedAt = null;
  }

  start({
    rtmpUrl,
    width = profile.width,
    height = profile.height,
    fps = profile.fps,
    bitrate = profile.bitrate,
    preset = profile.preset,
    gop = profile.gop,
  }) {
    if (this.process) return this.process;

    if (!rtmpUrl) {
      throw new Error("RTMP url is required to start FFmpeg encoder");
    }

    const ffmpegPath = process.env.FFMPEG_PATH || "ffmpeg";

    const args = [
      "-fflags",
      "+genpts",
      "-max_interleave_delta",
      "0",
      "-hide_banner",
      "-loglevel",
      "warning",
      "-y",

      "-thread_queue_size",
      "512",
      "-f",
      "image2pipe",
      "-vcodec",
      "png",
      "-framerate",
      String(fps),
      "-i",
      "pipe:0",

      "-thread_queue_size",
      "512",
      "-f",
      "lavfi",
      "-i",
      `anullsrc=channel_layout=stereo:sample_rate=${profile.audioSampleRate}`,

      "-c:v",
      "libx264",
      "-preset",
      preset,
      "-pix_fmt",
      "yuv420p",

      "-r",
      String(fps),
      "-g",
      String(gop),

      "-b:v",
      bitrate,
      "-maxrate",
      bitrate,
      "-bufsize",
      "9000k",

      "-c:a",
      "aac",
      "-b:a",
      profile.audioBitrate,
      "-ar",
      String(profile.audioSampleRate),

      "-f",
      "flv",
      rtmpUrl,
    ];

    this.rtmpUrl = rtmpUrl;
    this.startedAt = new Date().toISOString();

    this.process = spawn(ffmpegPath, args, {
      stdio: ["pipe", "pipe", "pipe"],
    });

    this.process.stderr.on("data", (buf) => {
      const text = buf.toString().trim();
      if (text) console.error("[ffmpeg]", text);
    });

    this.process.on("close", () => {
      this.process = null;
      this.rtmpUrl = null;
      this.startedAt = null;
    });

    return this.process;
  }

  writeFrame(buffer) {
    if (!this.process || !this.process.stdin.writable) return false;
    return this.process.stdin.write(buffer);
  }

  isRunning() {
    return Boolean(this.process && this.process.exitCode === null);
  }

  status() {
    return {
      running: this.isRunning(),
      rtmpUrl: this.rtmpUrl,
      startedAt: this.startedAt,
    };
  }

  stop() {
    if (!this.process) return;

    try {
      this.process.stdin.end();
    } catch {}

    try {
      this.process.kill("SIGINT");
    } catch {}

    this.process = null;
    this.rtmpUrl = null;
    this.startedAt = null;
  }
}

module.exports = new FFmpegEncoder();
