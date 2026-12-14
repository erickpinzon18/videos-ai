import React from "react";
import { defineEpisode } from "../../src/engine/types";
import { ramp } from "../../src/engine/timing";
import { C } from "../../src/engine/theme";
import * as K from "../../src/kit";
import { Cast } from "../../src/kit";
import { Showroom } from "../../src/catalog/Showroom";
import words from "./words.json";

/**
 * Infarto: señales y qué hacer (~55 s). Episodio de prueba de la biblioteca completa:
 * escenarios, personas con síntomas, rayos X, vaso por dentro, corazón, gráficos 2D y el Dr. Vic Armenta como presentador.
 * Fuentes: PMID 35166796 (JAMA 2022), 32363989 (JAHA 2020), 23024005 (Heart 2012).
 */
export default defineEpisode({
  slug: "infarto",
  title: "Infarto: señales y qué hacer",
  words,
  audio: "ep/infarto/audio.wav",
  tail: 1.2,
  cover: { frame: (t) => t.w("infarto") + 22, lines: ["¿Te aprieta", "*el pecho?", "Puede ser un infarto"] },
  sfx: (t) => [
    { at: t.w("Ojo") - 4, src: "sfx/whoosh.wav", volume: 0.5 },
    { at: t.w("rompe") - 2, src: "sfx/thump.wav", volume: 0.5 },
    { at: t.w("morir") - 2, src: "sfx/heartbeat.wav", volume: 0.4 },
    { at: t.w("Llama") - 2, src: "sfx/chime.wav", volume: 0.45 },
    { at: t.w("Compártelo") - 2, src: "sfx/pop.wav", volume: 0.4 },
  ],
  scenes: (t) => [
    {
      // GANCHO: en la oficina, opresión en el pecho
      id: "gancho",
      from: 0,
      render: ({ f, abs }) => (
        <Showroom f={f} world="home" cam={[{ f: 0, pos: [1.6, 1.6, 1.6], look: [0.4, 1.2, -0.5], fov: 40 }, { f: 120, pos: [1.0, 1.5, 0.9], look: [0.45, 1.25, -0.45], fov: 36 }]}>
          <K.Oficina f={f} />
          <Cast.Abuelo
            f={f}
            pose="hold_chest"
            from="stand"
            blend={ramp(abs, 8, 24)}
            face="dolor"
            faceFrom="neutral"
            faceBlend={ramp(abs, 10, 26)}
            outfit="oficina"
            symptoms={[{ kind: "dolor", type: "opresivo", at: "pecho_centro", intensity: ramp(abs, t.w("aprieta"), t.w("pecho")) }]}
            position={[0.5, 0, -0.5]}
            rotation={[0, 0.6, 0]}
          />
        </Showroom>
      ),
    },
    {
      // rayos X: el corazón dentro de la persona
      id: "rayos-x",
      from: t.w("Ojo") - 2,
      flash: true,
      render: ({ f, abs }) => (
        <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0.35, 1.32, 2.0], look: [0, 1.25, 0], fov: 34 }, { f: 60, pos: [0.15, 1.32, 1.35], look: [0.03, 1.27, 0], fov: 32 }]}>
          <K.Estudio />
          <Cast.Abuelo f={f} pose="heart_attack" face="dolor_fuerte" outfit="oficina" xray={ramp(abs, t.w("Ojo"), t.w("puede"))} inside={<K.XrayOrgans f={f} show={["corazon", "pulmones"]} highlight={{ corazon: 1 }} />} rotation={[0, 0.25, 0]} />
        </Showroom>
      ),
      labels: [{ text: "Infarto", at: t.w("infarto") - 2, x: 50, y: 74, tone: "red" }],
    },
    {
      // dentro de la arteria: la placa se rompe y se forma el coágulo
      id: "arteria",
      from: t.w("Pasa") - 2,
      fadeIn: 8,
      render: ({ f, abs }) => {
        const clot = ramp(abs, t.w("coágulo") - 4, t.w("llegar"));
        return (
          <K.Stage f={f} bg={C.bloodDeep} cam={[{ f: 0, pos: [-2.2, 0.9, 12.5], look: [0, -1.3, 0], fov: 40 }, { f: 230, pos: [0.6, 0.2, 10], look: [0, -1.5, 0], fov: 38 }]} creep={0.0006}>
            <K.VesselLights />
            <K.VesselWalls f={f} />
            <K.Plaque f={f} grow={ramp(abs, t.w("placa") - 6, t.w("grasa") + 6)} rupture={ramp(abs, t.w("rompe") - 2, t.w("rompe") + 16)} />
            <K.PlateletPlug progress={clot} />
            <K.RedCellFlow f={f} count={110} slow={clot} />
            <K.PlateletFlow f={f} count={20} slow={clot} />
            <K.Bokeh f={f} />
          </K.Stage>
        );
      },
      labels: [
        { text: "Placa de grasa", at: t.w("placa") - 2, until: t.w("coágulo") - 2, x: 50, y: 70, tone: "gold" },
        { text: "Coágulo", at: t.w("coágulo") - 2, x: 50, y: 70, tone: "red" },
      ],
    },
    {
      // el músculo sin oxígeno
      id: "corazon",
      from: t.w("Sin") - 2,
      fadeIn: 8,
      render: ({ f, abs }) => (
        <Showroom f={f} world="body" cam={[{ f: 0, pos: [0, 0.15, 4.4], look: [0, 0.1, 0], fov: 35 }, { f: 110, pos: [0.4, 0.05, 3.4], look: [0.1, 0, 0], fov: 34 }]}>
          <K.Heart f={f} blockage={ramp(abs, t.w("oxígeno"), t.w("morir") + 6)} rotation={[0, -0.25, 0]} />
        </Showroom>
      ),
      labels: [{ text: "Sin oxígeno", at: t.w("oxígeno") - 2, x: 50, y: 74, tone: "red" }],
    },
    {
      // señales: dolor que se va al brazo, cuello y mandíbula
      id: "senales",
      from: t.w("Las") - 2,
      fadeIn: 6,
      render: ({ f, abs }) => (
        <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0.5, 1.35, 2.8], look: [0.05, 1.2, 0], fov: 36 }, { f: 190, pos: [0.25, 1.35, 2.2], look: [0.05, 1.25, 0], fov: 34 }]}>
          <K.Estudio />
          <Cast.Paciente
            f={f}
            pose="heart_attack"
            face="dolor"
            symptoms={[
              { kind: "dolor", type: "opresivo", at: "pecho_centro", intensity: ramp(abs, t.w("dolor") - 4, t.w("opresión")) },
              { kind: "dolor", type: "irradiado", path: "pecho_brazo_izq", progress: ramp(abs, t.w("brazo") - 10, t.w("izquierdo") + 10) * 1.3 },
              { kind: "dolor", type: "irradiado", path: "pecho_mandibula", progress: ramp(abs, t.w("cuello") - 8, t.w("mandíbula") + 10) * 1.3, color: "#ff7a3a" },
            ]}
            rotation={[0, 0.3, 0]}
          />
        </Showroom>
      ),
      labels: [
        { text: "Brazo izquierdo", at: t.w("brazo") - 2, until: t.w("cuello") - 2, x: 66, y: 66, tone: "red" },
        { text: "Cuello y mandíbula", at: t.w("cuello") - 2, x: 50, y: 19, tone: "red" },
      ],
    },
    {
      // otras señales: falta de aire, sudor frío, náuseas
      id: "otras",
      from: t.w("Falta") - 2,
      render: ({ f, abs }) => (
        <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0.3, 1.5, 2.0], look: [0, 1.4, 0], fov: 34 }]}>
          <K.Estudio />
          <Cast.Paciente
            f={f}
            pose="breathe_fast"
            face={abs < t.w("náuseas") - 4 ? "preocupacion" : "nausea"}
            faceFrom="preocupacion"
            faceBlend={ramp(abs, t.w("náuseas") - 4, t.w("náuseas") + 6)}
            symptoms={[
              { kind: "falta_aire", intensity: ramp(abs, t.w("Falta") - 2, t.w("aire")) },
              { kind: "fiebre", intensity: ramp(abs, t.w("sudor") - 2, t.w("frío")) },
              { kind: "nausea", intensity: ramp(abs, t.w("náuseas") - 2, t.w("náuseas") + 8) },
            ]}
            rotation={[0, 0.2, 0]}
          />
        </Showroom>
      ),
      overlay: () => (
        <K.Checklist
          y={62}
          title="Otras señales"
          items={[
            { text: "Falta de aire", at: t.w("Falta") - 2, icon: "lung" },
            { text: "Sudor frío", at: t.w("sudor") - 2, icon: "drop" },
            { text: "Náuseas", at: t.w("náuseas") - 2, icon: "stomach" },
          ]}
        />
      ),
    },
    {
      // en mujeres: náuseas, falta de aire, dolor entre los omóplatos
      id: "mujeres",
      from: t.w("En", 2) - 2,
      fadeIn: 6,
      render: ({ f, abs }) => (
        <Showroom f={f} world="studio" cam={[{ f: 0, pos: [-1.2, 1.35, 2.4], look: [0, 1.2, 0], fov: 36 }, { f: 170, pos: [-1.6, 1.4, 1.4], look: [0, 1.25, 0], fov: 34 }]}>
          <K.Estudio />
          <Cast.Pacienta
            f={f}
            pose="hold_back"
            face="dolor"
            symptoms={[
              { kind: "nausea", intensity: ramp(abs, t.w("náuseas", 2) - 2, t.w("náuseas", 2) + 8) },
              { kind: "falta_aire", intensity: ramp(abs, t.w("falta", 2) - 2, t.w("aire", 2)) },
              { kind: "dolor", type: "sordo", at: "espalda", intensity: ramp(abs, t.w("omóplatos") - 10, t.w("omóplatos")) },
            ]}
            rotation={[0, -1.6, 0]}
          />
        </Showroom>
      ),
      labels: [{ text: "Entre los omóplatos", at: t.w("omóplatos") - 2, x: 50, y: 70, tone: "red" }],
      overlay: () => <K.Source at={t.w("mujeres")} text="JAHA 2020 · PMID 32363989" />,
    },
    {
      // no esperes: llama a emergencias
      id: "llama",
      from: t.w("No") - 2,
      flash: true,
      render: ({ f, abs }) => (
        <Showroom f={f} world="home" cam={[{ f: 0, pos: [1.5, 1.55, 2.5], look: [-0.3, 1.15, -0.6], fov: 40 }, { f: 130, pos: [0.9, 1.5, 1.7], look: [-0.3, 1.25, -0.6], fov: 36 }]}>
          <K.Sala f={f} />
          <Cast.Abuela
            f={f}
            pose={abs < t.w("Llama") - 4 ? "stand" : "phone"}
            from="stand"
            blend={ramp(abs, t.w("Llama") - 4, t.w("Llama") + 8)}
            face="preocupacion"
            holdR={abs >= t.w("Llama") - 4 ? <K.Phone f={f} ring={0} text="911" rotation={[0, Math.PI / 2, 0]} scale={1.2} /> : undefined}
            position={[-0.3, 0, -0.6]}
            rotation={[0, 0.5, 0]}
          />
        </Showroom>
      ),
      overlay: () => <K.IconPop name="phone" at={t.w("emergencias") - 2} x={74} y={40} size={170} color="#ff5a5a" />,
      labels: [{ text: "No esperes", at: t.w("esperes") - 2, until: t.w("Llama") - 2, x: 50, y: 19, tone: "red" }],
    },
    {
      // hospital: el electrocardiograma
      id: "hospital",
      from: t.w("hospital") - 8,
      fadeIn: 8,
      render: ({ f }) => (
        <Showroom f={f} world="clinic" cam={[{ f: 0, pos: [1.6, 1.5, 1.4], look: [0.4, 1.1, -1.2], fov: 40 }]}>
          <K.CuartoHospital f={f} hr={112} ecg="infarto" />
          <Cast.Abuelo f={f} pose="lie_back" face="cansancio" outfit="bata_paciente" position={[0, 0.62, -0.75]} rotation={[0.45, 0, 0]} shadow={false} />
          <Cast.Enfermera f={f} pose="take_pulse" position={[-0.75, 0, -0.55]} rotation={[0, 1.1, 0]} />
        </Showroom>
      ),
      overlay: () => (
        <>
          <K.ECGLine at={t.w("electrocardiograma") - 2} y={26} type="infarto" label="Electrocardiograma" bpm={112} color="#ff5a5a" />
          <K.IconPop name="clock" at={t.w("minutos") - 2} x={84} y={36} size={130} />
        </>
      ),
    },
    {
      // tiempo: mientras antes, más corazón se salva
      id: "tiempo",
      from: t.w("Mientras") - 2,
      fadeIn: 6,
      render: ({ f, abs }) => (
        <K.Stage f={f} bg={C.bloodDeep} cam={[{ f: 0, pos: [0.8, 0.6, 11.5], look: [0, -1.3, 0], fov: 40 }]} creep={0.0006}>
          <K.VesselLights />
          <K.VesselWalls f={f} />
          <K.Plaque f={f} grow={1} rupture={1} />
          <K.PlateletPlug progress={1 - ramp(abs, t.w("destapa") - 4, t.w("arteria", 2) + 14)} />
          <K.RedCellFlow f={f} count={120} slow={1 - ramp(abs, t.w("destapa"), t.w("salva"))} />
          <K.Bokeh f={f} />
        </K.Stage>
      ),
      labels: [{ text: "Arteria destapada", at: t.w("destapa") + 4, x: 50, y: 30, tone: "gold" }],
    },
    {
      // cierre: el Dr. Vic Armenta explica el dato y pide compartir
      id: "dr-vic",
      from: t.w("Tratarlo") - 2,
      flash: true,
      render: ({ f, abs }) => {
        const share = t.w("Compártelo");
        return (
          <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0.45, 1.38, 2.7], look: [0, 1.38, 0], fov: 34 }, { f: 120, pos: [0.15, 1.45, 2.1], look: [0, 1.42, 0], fov: 33 }]}>
            <K.Estudio />
            <Cast.DrVic
              f={f}
              angles={K.poseTrack(abs, [
                [0, "explain"],
                [t.w("muertes") - 4, "point_left"],
                [share - 2, "thumbs_up"],
              ])}
              talk={1}
              face={abs < share - 2 ? "hablar" : "sonrisa"}
              faceFrom="hablar"
              faceBlend={ramp(abs, share - 2, share + 8)}
              rotation={[0, 0.15, 0]}
            />
          </Showroom>
        );
      },
      overlay: () => (
        <>
          <K.BarChart
            at={t.w("antes", 2) - 2}
            until={t.w("Compártelo") - 2}
            x={50}
            y={72}
            w={80}
            h={11}
            title="Mortalidad a 7 años"
            unit="%"
            bars={[
              { label: "Antes de 3 h", value: 26, color: "#3dd16a" },
              { label: "Después de 3 h", value: 37, color: "#ff5a5a" },
            ]}
          />
          <K.Source at={t.w("Tratarlo")} until={t.w("Compártelo") - 2} text="Heart 2012 · PMID 23024005" />
          <K.Headline at={t.w("salvar") - 2} y={76} lines={["Puede", "*salvar una vida"]} size={84} />
          <K.Source at={t.w("Tratarlo")} y={89} text="Dr. Vic Armenta" />
        </>
      ),
    },
  ],
});
