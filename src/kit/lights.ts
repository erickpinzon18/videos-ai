import React from "react";

/**
 * Iluminación por "mundo". Cada escena usa una sola. Intensidades probadas con el tone mapping NEUTRAL del Stage.
 * - StudioLights: personas y objetos sobre azul marino (el look de los síntomas).
 * - HomeLights: interiores de casa, cálida (día) o azulada (noche).
 * - ClinicLights: consultorio / hospital, fría y pareja.
 * - BodyLights: dentro del cuerpo (órganos, vasos), suave para que los rojos no se laven.
 * - MicroLights: células, microbios y moléculas sobre azul.
 */
const h = React.createElement;

export const StudioLights: React.FC<{ rim?: string }> = ({ rim = "#7f9cff" }) =>
  h(React.Fragment, null,
    h("ambientLight", { intensity: 0.28, color: "#9fb0ff" }),
    h("directionalLight", { position: [3, 6, 7], intensity: 1.7, color: "#fff4ea" }),
    h("directionalLight", { position: [-5, 3, -6], intensity: 1.1, color: rim }),
    h("directionalLight", { position: [-4, 1, 5], intensity: 0.35, color: "#c8d4ff" }),
  );

export const HomeLights: React.FC<{ night?: boolean }> = ({ night = false }) =>
  night
    ? h(React.Fragment, null,
        h("ambientLight", { intensity: 0.22, color: "#6f80c8" }),
        h("directionalLight", { position: [-6, 5, 3], intensity: 0.9, color: "#9fb4ff" }),
        h("pointLight", { position: [1.5, 1.6, 1], intensity: 3.5, distance: 7, color: "#ffc98a" }),
      )
    : h(React.Fragment, null,
        h("ambientLight", { intensity: 0.35, color: "#ffe2c4" }),
        h("directionalLight", { position: [-6, 7, 4], intensity: 1.8, color: "#fff0d8" }),
        h("directionalLight", { position: [5, 2, 6], intensity: 0.45, color: "#ffd6b0" }),
      );

export const ClinicLights: React.FC = () =>
  h(React.Fragment, null,
    h("ambientLight", { intensity: 0.4, color: "#dfeaff" }),
    h("directionalLight", { position: [0, 9, 3], intensity: 1.5, color: "#f4f9ff" }),
    h("directionalLight", { position: [5, 3, 6], intensity: 0.6, color: "#cfe0ff" }),
    h("directionalLight", { position: [-5, 2, -4], intensity: 0.5, color: "#9fc4ff" }),
  );

export const BodyLights: React.FC = () =>
  h(React.Fragment, null,
    h("ambientLight", { intensity: 0.22, color: "#ffb0a0" }),
    h("directionalLight", { position: [-4, 6, 8], intensity: 1.25, color: "#fff0e6" }),
    h("directionalLight", { position: [5, -2, -6], intensity: 0.9, color: "#ff7a60" }),
  );

export const MicroLights: React.FC = () =>
  h(React.Fragment, null,
    h("ambientLight", { intensity: 0.25, color: "#8fa6ff" }),
    h("directionalLight", { position: [5, 8, 6], intensity: 1.6, color: "#ffffff" }),
    h("directionalLight", { position: [-6, -2, -4], intensity: 1.0, color: "#6f7dff" }),
  );
