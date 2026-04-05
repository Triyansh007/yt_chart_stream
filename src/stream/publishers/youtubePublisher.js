//src/stream/publishers/youtubePublisher.js

const rtmpPublisher = require("./rtmpPublisher");

function buildYouTubeRtmpUrl(
  streamKey,
  baseUrl = "rtmp://a.rtmp.youtube.com/live2",
) {
  if (!streamKey) throw new Error("YouTube stream key is required");
  return `${baseUrl}/${streamKey}`;
}

function startYouTubeStream({
  streamKey = process.env.YOUTUBE_STREAM_KEY,
  rtmpUrl = process.env.YOUTUBE_RTMP_URL,
  ...rest
} = {}) {
  const url = rtmpUrl || buildYouTubeRtmpUrl(streamKey);

  rtmpPublisher.start({
    rtmpUrl: url,
    ...rest,
  });

  return getYouTubeStreamStatus();
}

function pushFrame(buffer) {
  return rtmpPublisher.pushFrame(buffer);
}

function stopYouTubeStream() {
  rtmpPublisher.stop();
}

function getYouTubeStreamStatus() {
  const status = rtmpPublisher.status();
  return {
    ...status,
    configured: Boolean(
      process.env.YOUTUBE_STREAM_KEY || process.env.YOUTUBE_RTMP_URL,
    ),
  };
}

module.exports = {
  startYouTubeStream,
  pushFrame,
  stopYouTubeStream,
  getYouTubeStreamStatus,
  buildYouTubeRtmpUrl,
};
