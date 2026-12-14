import { Config } from "@remotion/cli/config";

// WebGL por Metal (ANGLE) en Mac; sin esto three.js renderiza por software y lento
Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setConcurrency(4);
